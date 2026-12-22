import { createHash, timingSafeEqual } from 'node:crypto';

export const SYMBOL_ALLOWLIST = Object.freeze([
  'EURUSD', 'USDJPY', 'EURJPY', 'US30', 'NAS100', 'SPX500',
  'XAUUSD', 'XAGUSD', 'WTI', 'BRENT', 'DXY', 'VIX',
]);

const UTC_TIMESTAMP = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})(?:\.(\d{1,3}))?Z$/;
const BROKER_SYMBOL = /^[A-Za-z0-9._-]{1,32}$/;
const RELAY_ID = /^[A-Za-z0-9._:-]{1,96}$/;
const MAX_AGE_MS = 15_000;
const MAX_FUTURE_MS = 5_000;
const MAX_SPREAD = 1_000_000;

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isUtcTimestamp(value) {
  if (typeof value !== 'string') return false;
  const match = UTC_TIMESTAMP.exec(value);
  if (!match) return false;
  const milliseconds = Date.parse(value);
  const fraction = (match[2] ?? '').padEnd(3, '0');
  return Number.isFinite(milliseconds) && new Date(milliseconds).toISOString() === `${match[1]}.${fraction}Z`;
}

export function validatePayload(payload, { now = Date.now(), allowedSymbols = SYMBOL_ALLOWLIST } = {}) {
  const errors = [];
  if (!isPlainObject(payload)) return { ok: false, errors: ['BODY_MUST_BE_OBJECT'] };

  if (typeof payload.relay_id !== 'string' || !RELAY_ID.test(payload.relay_id)) errors.push('INVALID_RELAY_ID');
  if (!Number.isSafeInteger(payload.sequence) || payload.sequence < 1) errors.push('INVALID_SEQUENCE');
  if (!Array.isArray(payload.quotes) || payload.quotes.length < 1 || payload.quotes.length > 12) {
    errors.push('INVALID_BATCH_SIZE');
    return { ok: false, errors };
  }

  const seen = new Set();
  for (const quote of payload.quotes) {
    if (!isPlainObject(quote)) {
      errors.push('INVALID_QUOTE');
      continue;
    }

    if (typeof quote.symbol !== 'string' || !allowedSymbols.includes(quote.symbol)) errors.push('SYMBOL_NOT_ALLOWED');
    else if (seen.has(quote.symbol)) errors.push('DUPLICATE_SYMBOL');
    else seen.add(quote.symbol);

    if (typeof quote.broker_symbol !== 'string' || !BROKER_SYMBOL.test(quote.broker_symbol)) errors.push('INVALID_BROKER_SYMBOL');
    if (!isUtcTimestamp(quote.timestamp)) errors.push('INVALID_SOURCE_TIMESTAMP');
    else {
      const sourceTime = Date.parse(quote.timestamp);
      if (sourceTime < now - MAX_AGE_MS || sourceTime > now + MAX_FUTURE_MS) errors.push('SOURCE_TIMESTAMP_OUT_OF_RANGE');
    }

    if (!Number.isFinite(quote.bid) || quote.bid <= 0) errors.push('INVALID_BID');
    if (!Number.isFinite(quote.ask) || quote.ask <= 0 || (Number.isFinite(quote.bid) && quote.ask < quote.bid)) errors.push('INVALID_ASK');
    if (!Number.isFinite(quote.last) || quote.last < 0) errors.push('INVALID_LAST');
    if (!Number.isFinite(quote.spread) || quote.spread < 0 || quote.spread > MAX_SPREAD) errors.push('INVALID_SPREAD');
  }

  return { ok: errors.length === 0, errors };
}

export function isValidBearerToken(candidate, expected) {
  if (typeof candidate !== 'string' || typeof expected !== 'string' || expected.length === 0) return false;
  const left = Buffer.from(candidate, 'utf8');
  const right = Buffer.from(expected, 'utf8');
  // Hash to fixed-size buffers first so timingSafeEqual is used even for unequal input lengths.
  const leftHash = createHash('sha256').update(left).digest();
  const rightHash = createHash('sha256').update(right).digest();
  return timingSafeEqual(leftHash, rightHash) && left.length === right.length;
}

export const quoteLimits = Object.freeze({ maxAgeMs: MAX_AGE_MS, maxFutureMs: MAX_FUTURE_MS, maxSpread: MAX_SPREAD });
