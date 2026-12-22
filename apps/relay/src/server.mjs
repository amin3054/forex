import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { isIP } from 'node:net';
import { resolve } from 'node:path';
import { ReplayGuard } from './replay-guard.mjs';
import { isValidBearerToken, SYMBOL_ALLOWLIST, validatePayload } from './validation.mjs';

export const MAX_BODY_BYTES = 32 * 1024;
export const UPSTREAM_PATH = '/api/v1/ingest/mt5/quotes';
const UPSTREAM_TIMEOUT_MS = 8_000;
const TOKEN_MIN_BYTES = 32;
const TOKEN_SYNTAX = /^[A-Za-z0-9._~-]{32,256}$/;
const DOMAIN_LABEL = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;

function responseJson(response, status, body) {
  response.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
    'content-length': Buffer.byteLength(JSON.stringify(body)),
  });
  response.end(JSON.stringify(body));
}

function validHost(host) {
  if (typeof host !== 'string' || host.length > 253 || host !== host.toLowerCase() || isIP(host) !== 0) return false;
  if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local')) return false;
  const labels = host.split('.');
  return labels.length >= 2 && labels.every((label) => DOMAIN_LABEL.test(label));
}

function parseUpstream(value, hosts) {
  if (typeof value !== 'string' || value.length > 2048) return null;
  let url;
  try { url = new URL(value); } catch { return null; }
  if (url.protocol !== 'https:' || url.username || url.password || url.port && url.port !== '443') return null;
  if (!validHost(url.hostname) || !hosts.includes(url.hostname)) return null;
  if (url.pathname !== UPSTREAM_PATH || url.search || url.hash) return null;
  return url;
}

export function loadConfig(env = process.env) {
  const configuredHosts = (env.RELAY_UPSTREAM_ALLOWED_HOSTS ?? '')
    .split(',').map((host) => host.trim()).filter(Boolean);
  const hostsAreValid = configuredHosts.length > 0
    && configuredHosts.every((host) => validHost(host))
    && new Set(configuredHosts).size === configuredHosts.length;
  const upstreamUrl = hostsAreValid ? parseUpstream(env.RELAY_UPSTREAM_URL, configuredHosts) : null;
  const localToken = env.RELAY_LOCAL_TOKEN ?? '';
  const upstreamToken = env.RELAY_UPSTREAM_TOKEN ?? '';
  const tokensValid = Buffer.byteLength(localToken) >= TOKEN_MIN_BYTES
    && TOKEN_SYNTAX.test(localToken)
    && Buffer.byteLength(upstreamToken) >= TOKEN_MIN_BYTES
    && TOKEN_SYNTAX.test(upstreamToken)
    && !isValidBearerToken(localToken, upstreamToken);
  const port = env.RELAY_PORT === undefined || env.RELAY_PORT === '' ? 8765 : Number(env.RELAY_PORT);
  const allowedSymbols = (env.RELAY_ALLOWED_SYMBOLS ?? SYMBOL_ALLOWLIST.join(','))
    .split(',').map((symbol) => symbol.trim()).filter(Boolean);
  const symbolsValid = allowedSymbols.length > 0 && allowedSymbols.length <= 12
    && new Set(allowedSymbols).size === allowedSymbols.length
    && allowedSymbols.every((symbol) => SYMBOL_ALLOWLIST.includes(symbol));

  if (!Number.isInteger(port) || port < 1 || port > 65535 || !tokensValid || !upstreamUrl || !symbolsValid) return null;
  return Object.freeze({
    port,
    localToken,
    upstreamToken,
    upstreamUrl,
    allowedSymbols,
    stateFile: resolve(env.RELAY_STATE_FILE || './data/replay-state.json'),
  });
}

async function readBoundedBody(request) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) return null;
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

function bearerFrom(request) {
  const value = request.headers.authorization;
  if (typeof value !== 'string' || !value.startsWith('Bearer ')) return null;
  return value.slice(7);
}

export function createRelayServer({ env = process.env, fetchImpl = globalThis.fetch, stateFile } = {}) {
  const config = loadConfig(env);
  const replayGuard = new ReplayGuard(stateFile ? resolve(stateFile) : config?.stateFile ?? resolve('./data/replay-state.json'));
  let queue = Promise.resolve();

  const server = createServer((request, response) => {
    if (request.method === 'GET' && request.url === '/health') {
      responseJson(response, 200, { status: 'ok', configured: config !== null });
      return;
    }
    if (request.url !== '/quotes') {
      responseJson(response, 404, { error: 'NOT_FOUND' });
      return;
    }
    if (request.method !== 'POST') {
      responseJson(response, 405, { error: 'METHOD_NOT_ALLOWED' });
      return;
    }
    if (!config) {
      responseJson(response, 503, { error: 'RELAY_UNCONFIGURED' });
      return;
    }
    if (!isValidBearerToken(bearerFrom(request), config.localToken)) {
      responseJson(response, 401, { error: 'UNAUTHORIZED' });
      return;
    }
    if (!/^application\/json(?:\s*;|\s*$)/i.test(request.headers['content-type'] ?? '')) {
      responseJson(response, 415, { error: 'UNSUPPORTED_MEDIA_TYPE' });
      return;
    }
    const declaredLength = request.headers['content-length'];
    if (declaredLength !== undefined && (!/^\d+$/.test(declaredLength) || Number(declaredLength) > MAX_BODY_BYTES)) {
      responseJson(response, 413, { error: 'BODY_TOO_LARGE' });
      request.resume();
      return;
    }

    const bodyPromise = readBoundedBody(request);
    const task = queue.then(async () => {
      if (response.destroyed || response.writableEnded) return;
      const rawBody = await bodyPromise;
      if (rawBody === null) {
        responseJson(response, 413, { error: 'BODY_TOO_LARGE' });
        return;
      }
      let payload;
      try { payload = JSON.parse(rawBody.toString('utf8')); } catch {
        responseJson(response, 400, { error: 'INVALID_JSON' });
        return;
      }
      const validation = validatePayload(payload, { allowedSymbols: config.allowedSymbols });
      if (!validation.ok) {
        responseJson(response, 422, { error: 'INVALID_QUOTE_BATCH', details: validation.errors });
        return;
      }

      const digest = createHash('sha256').update(rawBody).digest('hex');
      await replayGuard.load();
      const sourceTimes = Object.fromEntries(payload.quotes.map((quote) => [quote.symbol, Date.parse(quote.timestamp)]));
      const replayStatus = replayGuard.inspect(payload.relay_id, payload.sequence, digest, sourceTimes);
      if (replayStatus === 'duplicate') {
        responseJson(response, 200, { accepted: true, duplicate: true });
        return;
      }
      if (replayStatus === 'replay') {
        responseJson(response, 409, { error: 'REPLAY_REJECTED' });
        return;
      }
      if (replayStatus === 'conflict') {
        responseJson(response, 409, { error: 'SEQUENCE_CONFLICT' });
        return;
      }
      if (replayStatus === 'timestamp-replay') {
        responseJson(response, 409, { error: 'SOURCE_TIMESTAMP_REGRESSION' });
        return;
      }

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);
      timer.unref?.();
      let upstreamResponse;
      try {
        upstreamResponse = await fetchImpl(config.upstreamUrl, {
          method: 'POST',
          redirect: 'manual',
          signal: controller.signal,
          headers: {
            authorization: `Bearer ${config.upstreamToken}`,
            'content-type': 'application/json',
            'idempotency-key': `${payload.relay_id}:${payload.sequence}`,
          },
          body: rawBody,
        });
      } catch {
        responseJson(response, 502, { error: 'UPSTREAM_UNAVAILABLE' });
        return;
      } finally {
        clearTimeout(timer);
      }
      if (upstreamResponse.status >= 300 && upstreamResponse.status < 400) {
        await upstreamResponse.body?.cancel();
        responseJson(response, 502, { error: 'UPSTREAM_REDIRECT_BLOCKED' });
        return;
      }
      if (!upstreamResponse.ok) {
        await upstreamResponse.body?.cancel();
        responseJson(response, 502, { error: 'UPSTREAM_REJECTED' });
        return;
      }
      await upstreamResponse.body?.cancel();
      await replayGuard.commit(payload.relay_id, payload.sequence, digest, sourceTimes);
      responseJson(response, 200, { accepted: true, duplicate: false });
    });
    queue = task.catch(() => {});
    task.catch(() => {
      if (!response.headersSent && !response.destroyed) responseJson(response, 503, { error: 'RELAY_TEMPORARY_FAILURE' });
    });
  });

  server.maxConnections = 32;
  server.requestTimeout = 10_000;
  server.headersTimeout = 5_000;

  return { server, configured: config !== null, config };
}
