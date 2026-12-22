import { describe, expect, it } from 'vitest';
import app, { isQuoteFresh, isQuietHours, validateQuoteBatch } from '../src/index.ts';
import type { QuoteBatch } from '@fic/contracts';

const localEnv = { APP_ENV: 'local', LOCAL_READ_ONLY_PREVIEW: 'true', COOKIE_MODE: 'local' };

describe('Hono API routes', () => {
  it('serves the minimal API health response', async () => {
    const response = await app.request('/api/v1/health');
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: 'ok', version: '0.2.0' });
  });

  it('returns exactly the empty preview contract only in explicit local read-only mode', async () => {
    const response = await app.request('/api/v1/local-preview/status', {}, localEnv);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      mode: 'read-only',
      data_state: 'unconfigured',
      message_fa: 'دادهٔ زنده در این پیش‌نمایش محلی پیکربندی نشده است.',
      configured_sources: 0,
      connected_market_relays: 0,
    });
  });

  it('does not expose local preview state if the explicit flags are absent', async () => {
    const response = await app.request('/api/v1/local-preview/status');
    expect(response.status).toBe(403);
    const body = await response.json() as { error: { code: string } };
    expect(body.error.code).toBe('FORBIDDEN');
  });

  it('returns a non-enumerating OTP challenge in the unconfigured local environment', async () => {
    const response = await app.request('/api/v1/auth/email-otp/start', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'owner@example.test' }),
    }, localEnv);
    expect(response.status).toBe(202);
    const body = await response.json() as { accepted: boolean; challenge_id: string; fallback_available: boolean; message_fa: string };
    expect(body.accepted).toBe(true);
    expect(body.challenge_id).toMatch(/^[0-9a-f-]{36}$/u);
    expect(body.fallback_available).toBe(true);
    expect(body.message_fa).toContain('اگر حساب واجد شرایط باشد');
  });

  it('returns structured Persian 404 errors and request IDs', async () => {
    const response = await app.request('/not-a-route');
    expect(response.status).toBe(404);
    const body = await response.json() as { error: { code: string; message_fa: string; request_id: string } };
    expect(body.error.code).toBe('NOT_FOUND');
    expect(body.error.message_fa).toContain('پیدا');
    expect(body.error.request_id).toMatch(/[0-9a-f-]{36}/u);
  });

  it('gates all admin data on an established admin session', async () => {
    for (const path of ['/api/v1/status', '/api/v1/sources', '/api/v1/news', '/api/v1/stories', '/api/v1/calendar/events', '/api/v1/markets/assets', '/api/v1/alerts', '/api/v1/settings']) {
      const response = await app.request(path);
      expect(response.status, path).toBe(401);
      const body = await response.json() as { error: { code: string } };
      expect(body.error.code).toBe('UNAUTHENTICATED');
    }
  });

  it('keeps relay ingestion disabled without its explicit local secret configuration', async () => {
    const response = await app.request('/api/v1/ingest/mt5/quotes', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
    expect(response.status).toBe(403);
  });

  it('rejects oversized request bodies before parsing', async () => {
    const response = await app.request('/api/v1/auth/email-otp/start', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'content-length': '17000' },
      body: '{}',
    });
    expect(response.status).toBe(413);
  });
});

describe('domain guards', () => {
  it('marks quotes stale after 15 seconds and rejects future timestamps', () => {
    const now = 1_800_000_000_000;
    expect(isQuoteFresh(now - 15_000, now)).toBe(true);
    expect(isQuoteFresh(now - 15_001, now)).toBe(false);
    expect(isQuoteFresh(now + 1, now)).toBe(false);
  });

  it('applies the Tehran quiet-hours interval, including midnight wrap', () => {
    expect(isQuietHours(23, 0)).toBe(true);
    expect(isQuietHours(1, 15)).toBe(true);
    expect(isQuietHours(11, 29)).toBe(true);
    expect(isQuietHours(11, 30)).toBe(false);
    expect(isQuietHours(22, 59)).toBe(false);
  });

  it('validates quote batch count, symbol, price ordering and freshness window', () => {
    const now = 1_800_000_000_000;
    const batch: QuoteBatch = {
      relay_id: 'local-relay',
      sequence: 1,
      quotes: [{ symbol: 'EURUSD', broker_symbol: 'EURUSD', source_ts_ms: now, bid: 1.1, ask: 1.2, last: 1.15 }],
    };
    expect(validateQuoteBatch(batch, now)).toBeNull();
    expect(validateQuoteBatch({ ...batch, quotes: Array(13).fill(batch.quotes[0]) }, now)).toBe('invalid_quote_count');
    expect(validateQuoteBatch({ ...batch, quotes: [{ ...batch.quotes[0]!, symbol: 'FAKE' }] }, now)).toBe('invalid_symbol');
    expect(validateQuoteBatch({ ...batch, quotes: [{ ...batch.quotes[0]!, bid: 1.3, ask: 1.2 }] }, now)).toBe('invalid_price');
    expect(validateQuoteBatch({ ...batch, quotes: [{ ...batch.quotes[0]!, source_ts_ms: now - 60_001 }] }, now)).toBe('invalid_timestamp');
  });
});
