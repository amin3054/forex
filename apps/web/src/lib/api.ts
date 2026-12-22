import type { ApiError, AuthSession, HealthResponse, LocalPreviewStatus } from '@fic/contracts';

export class ApiRequestError extends Error {
  readonly code: string;
  readonly requestId: string | null;
  constructor(message: string, code: string, requestId: string | null = null) { super(message); this.name = 'ApiRequestError'; this.code = code; this.requestId = requestId; }
}

function csrfHeaders(): HeadersInit {
  if (typeof document === 'undefined') return {};
  const entry = document.cookie.split('; ').find((part) => part.startsWith('fic_csrf='));
  return entry ? { 'X-CSRF-Token': decodeURIComponent(entry.slice('fic_csrf='.length)) } : {};
}

async function requestJson<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(path, { ...init, credentials: 'same-origin', headers: { Accept: 'application/json', ...(init.body ? { 'Content-Type': 'application/json' } : {}), ...init.headers }, cache: 'no-store' });
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const payload = body as ApiError | null;
    throw new ApiRequestError(payload?.error?.message_fa ?? 'پاسخ سرویس قابل‌خواندن نیست.', payload?.error?.code ?? `HTTP_${response.status}`, payload?.error?.request_id ?? null);
  }
  return body as T;
}

export function getApiData<T>(path: string, signal?: AbortSignal): Promise<T> { return requestJson<T>(path, signal ? { signal } : {}); }
export function postApiData<T>(path: string, body: unknown, signal?: AbortSignal): Promise<T> {
  return requestJson<T>(path, { method: 'POST', body: JSON.stringify(body), headers: csrfHeaders(), ...(signal ? { signal } : {}) });
}
export async function getHealth(): Promise<HealthResponse> {
  const value = await requestJson<HealthResponse>('/api/v1/health');
  if (value.status !== 'ok' || typeof value.version !== 'string') throw new ApiRequestError('ساختار پاسخ سلامت API معتبر نیست.', 'INVALID_RESPONSE');
  return value;
}
export async function getLocalPreviewStatus(): Promise<LocalPreviewStatus> {
  const value = await requestJson<LocalPreviewStatus>('/api/v1/local-preview/status');
  if (value.mode !== 'read-only' || value.data_state !== 'unconfigured') throw new ApiRequestError('وضعیت پیش‌نمایش محلی معتبر نیست.', 'INVALID_RESPONSE');
  return value;
}
export async function getAuthSession(): Promise<AuthSession> { return requestJson<AuthSession>('/api/v1/auth/session'); }
async function postAuth<T>(path: string, body: unknown): Promise<T> {
  return requestJson<T>(path, { method: 'POST', body: JSON.stringify(body), headers: csrfHeaders() });
}
export interface OtpStartResponse { accepted: boolean; challenge_id: string; fallback_available: boolean; message_fa: string }
export async function startEmailOtp(email: string): Promise<OtpStartResponse> { return postAuth('/api/v1/auth/email-otp/start', { email }); }
export async function verifyEmailOtp(challengeId: string, code: string): Promise<AuthSession> { return postAuth('/api/v1/auth/email-otp/verify', { challenge_id: challengeId, code }); }
export async function verifyTotp(challengeId: string, code: string): Promise<AuthSession> { return postAuth('/api/v1/auth/totp/verify', { challenge_id: challengeId, code }); }
export async function logout(): Promise<void> { await postAuth('/api/v1/auth/logout', {}); }
