import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRelayServer, loadConfig, MAX_BODY_BYTES } from '../src/server.mjs';
import { ReplayGuard } from '../src/replay-guard.mjs';
import { isValidBearerToken, SYMBOL_ALLOWLIST, validatePayload } from '../src/validation.mjs';

const placeholderToken = 'test-only-placeholder-token-not-a-secret';

test('quote validation fails closed for absent or malformed batches', () => {
  assert.deepEqual(validatePayload(null).errors, ['BODY_MUST_BE_OBJECT']);
  assert.ok(validatePayload({ relay_id: '', sequence: 0, quotes: [] }).errors.includes('INVALID_RELAY_ID'));
  assert.ok(validatePayload({ relay_id: 'test-relay', sequence: 0, quotes: [] }).errors.includes('INVALID_SEQUENCE'));
  assert.ok(validatePayload({ relay_id: 'test-relay', sequence: 1, quotes: [] }).errors.includes('INVALID_BATCH_SIZE'));
  assert.ok(validatePayload({ relay_id: 'test-relay', sequence: 1, quotes: Array(13).fill(null) }).errors.includes('INVALID_BATCH_SIZE'));
  assert.equal(SYMBOL_ALLOWLIST.length, 12);
});

test('quote validation rejects unapproved symbols and missing source fields without market values', () => {
  const result = validatePayload({
    relay_id: 'test-relay',
    sequence: 1,
    quotes: [{ symbol: 'NOT_IN_ALLOWLIST', broker_symbol: 'BROKER_SYMBOL', timestamp: 'not-a-utc-time' }],
  });
  assert.equal(result.ok, false);
  for (const code of ['SYMBOL_NOT_ALLOWED', 'INVALID_SOURCE_TIMESTAMP', 'INVALID_BID', 'INVALID_ASK', 'INVALID_LAST', 'INVALID_SPREAD']) {
    assert.ok(result.errors.includes(code), `expected ${code}`);
  }
});

test('bearer token comparisons accept exact equality and reject missing or unequal tokens', () => {
  assert.equal(isValidBearerToken(placeholderToken, placeholderToken), true);
  assert.equal(isValidBearerToken(`${placeholderToken}x`, placeholderToken), false);
  assert.equal(isValidBearerToken(undefined, placeholderToken), false);
  assert.equal(isValidBearerToken(placeholderToken, ''), false);
});

test('configuration remains disabled unless separate credentials and an exact approved HTTPS endpoint are configured', () => {
  assert.equal(loadConfig({}), null);
  const env = {
    RELAY_LOCAL_TOKEN: placeholderToken,
    RELAY_UPSTREAM_TOKEN: 'separate-test-only-placeholder-token',
    RELAY_UPSTREAM_URL: 'https://collector.example.invalid/api/v1/ingest/mt5/quotes',
    RELAY_UPSTREAM_ALLOWED_HOSTS: 'collector.example.invalid',
  };
  assert.ok(loadConfig(env));
  assert.equal(loadConfig({ ...env, RELAY_UPSTREAM_URL: 'http://collector.example.invalid/api/v1/ingest/mt5/quotes' }), null);
  assert.equal(loadConfig({ ...env, RELAY_UPSTREAM_URL: 'https://different.example.invalid/api/v1/ingest/mt5/quotes' }), null);
  assert.equal(loadConfig({ ...env, RELAY_UPSTREAM_URL: 'https://collector.example.invalid/other' }), null);
  assert.equal(loadConfig({ ...env, RELAY_UPSTREAM_TOKEN: placeholderToken }), null);
});

test('durable replay guard accepts only increasing sequences and exact duplicates', async (t) => {
  const directory = await mkdtemp(join(tmpdir(), 'forexcockpit-relay-test-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const stateFile = join(directory, 'replay-state.json');
  const firstGuard = new ReplayGuard(stateFile);
  const digest = 'a'.repeat(64);
  const sourceTimes = { EURUSD: 1_000 };
  await firstGuard.load();
  assert.equal(firstGuard.inspect('test-relay', 100, digest, sourceTimes), 'new');
  await firstGuard.commit('test-relay', 100, digest, sourceTimes);
  assert.equal(firstGuard.inspect('test-relay', 100, digest, sourceTimes), 'duplicate');
  assert.equal(firstGuard.inspect('test-relay', 100, 'b'.repeat(64)), 'conflict');
  assert.equal(firstGuard.inspect('test-relay', 99, digest), 'replay');
  assert.equal(firstGuard.inspect('test-relay', 101, digest, { EURUSD: 999 }), 'timestamp-replay');
  assert.equal(firstGuard.inspect('test-relay', 101, digest, { EURUSD: 1_000 }), 'new');
  const restartedGuard = new ReplayGuard(stateFile);
  await restartedGuard.load();
  assert.equal(restartedGuard.inspect('test-relay', 100, digest, sourceTimes), 'duplicate');
  assert.equal(restartedGuard.inspect('test-relay', 101, digest, { EURUSD: 1_000 }), 'new');
});

test('health is local and quote endpoint fails closed when credentials are absent', async (t) => {
  let fetchCalls = 0;
  const { server, configured } = createRelayServer({ env: {}, fetchImpl: async () => { fetchCalls += 1; throw new Error('must not connect'); } });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  t.after(() => new Promise((resolve) => server.close(resolve)));
  assert.equal(configured, false);
  const base = `http://127.0.0.1:${server.address().port}`;
  const health = await fetch(`${base}/health`);
  assert.equal(health.status, 200);
  assert.deepEqual(await health.json(), { status: 'ok', configured: false });
  const refused = await fetch(`${base}/quotes`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
  assert.equal(refused.status, 503);
  assert.deepEqual(await refused.json(), { error: 'RELAY_UNCONFIGURED' });
  assert.equal(fetchCalls, 0);
});

test('authenticated quote route enforces auth, JSON content type and request-body bounds without forwarding malformed input', async (t) => {
  const directory = await mkdtemp(join(tmpdir(), 'forexcockpit-relay-http-test-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  let fetchCalls = 0;
  const env = {
    RELAY_LOCAL_TOKEN: placeholderToken,
    RELAY_UPSTREAM_TOKEN: 'separate-test-only-placeholder-token',
    RELAY_UPSTREAM_URL: 'https://collector.example.invalid/api/v1/ingest/mt5/quotes',
    RELAY_UPSTREAM_ALLOWED_HOSTS: 'collector.example.invalid',
  };
  const { server } = createRelayServer({ env, stateFile: join(directory, 'state.json'), fetchImpl: async () => { fetchCalls += 1; throw new Error('must not connect'); } });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const endpoint = `http://127.0.0.1:${server.address().port}/quotes`;

  const unauthorized = await fetch(endpoint, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
  assert.equal(unauthorized.status, 401);
  const headers = { authorization: `Bearer ${placeholderToken}` };
  const wrongType = await fetch(endpoint, { method: 'POST', headers: { ...headers, 'content-type': 'text/plain' }, body: '{}' });
  assert.equal(wrongType.status, 415);
  const tooLarge = await fetch(endpoint, {
    method: 'POST',
    headers: { ...headers, 'content-type': 'application/json' },
    body: 'x'.repeat(MAX_BODY_BYTES + 1),
  });
  assert.equal(tooLarge.status, 413);
  assert.equal(fetchCalls, 0);
});
