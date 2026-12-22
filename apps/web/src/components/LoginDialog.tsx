import { useState } from 'react';
import { ArrowLeft, KeyRound, LockKeyhole, Mail, X } from 'lucide-react';
import { ApiRequestError, startEmailOtp, verifyEmailOtp, verifyTotp } from '../lib/api';

interface LoginDialogProps {
  onClose: () => void;
  onAuthenticated: () => void;
  previewMode: boolean;
}

export function LoginDialog({ onClose, onAuthenticated, previewMode }: LoginDialogProps) {
  const [email, setEmail] = useState('');
  const [challengeId, setChallengeId] = useState('');
  const [otp, setOtp] = useState('');
  const [totp, setTotp] = useState('');
  const [stage, setStage] = useState<'email' | 'otp' | 'totp'>('email');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [fallbackAvailable, setFallbackAvailable] = useState(false);

  async function requestCode(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (previewMode) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const result = await startEmailOtp(email.trim());
      setChallengeId(result.challenge_id);
      setFallbackAvailable(result.fallback_available);
      setStage('otp');
      setNotice(result.message_fa);
    } catch (cause) {
      setError(cause instanceof ApiRequestError ? cause.message : 'ارسال کد در دسترس نیست؛ وضعیت Email Service را بررسی کنید.');
    } finally {
      setBusy(false);
    }
  }

  async function verifyCode(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!challengeId) return;
    setBusy(true);
    setError('');
    try {
      const session = await verifyEmailOtp(challengeId, otp.trim());
      if (!session.authenticated) throw new Error('نشست تأیید نشد.');
      onAuthenticated();
    } catch (cause) {
      setError(cause instanceof ApiRequestError ? cause.message : 'کد واردشده تأیید نشد.');
    } finally {
      setBusy(false);
    }
  }

  async function verifyBackup(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!challengeId) return;
    setBusy(true);
    setError('');
    try {
      const session = await verifyTotp(challengeId, totp.trim());
      if (!session.authenticated) throw new Error('نشست تأیید نشد.');
      onAuthenticated();
    } catch (cause) {
      setError(cause instanceof ApiRequestError ? cause.message : 'مسیر TOTP فعال نیست یا کد صحیح نیست.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="login-dialog" role="dialog" aria-modal="true" aria-labelledby="login-title" dir="rtl">
        <button className="icon-button dialog-close" type="button" onClick={onClose} aria-label="بستن پنجره"><X size={18} /></button>
        <div className="dialog-symbol"><LockKeyhole size={20} /></div>
        <p className="eyebrow">دسترسی مدیر</p>
        <h2 id="login-title">ورود امن به دیدبان</h2>
        <p className="dialog-intro">نشست مدیر فقط‌خواندنی نیست؛ دسترسی به داده‌ها و تنظیمات پس از تأیید هویت باز می‌شود.</p>

        {previewMode ? <p className="form-notice" role="status">ورود در Preview محلی خاموش است؛ حساب مدیر، Email Service و رازهای لازم به این محیط متصل نیستند.</p> : null}
        {stage === 'email' ? (
          <form onSubmit={requestCode} className="auth-form">
            <label htmlFor="admin-email">ایمیل مدیر</label>
            <div className="input-wrap"><Mail size={16} /><input id="admin-email" autoComplete="email" inputMode="email" type="email" required maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@example.com" disabled={previewMode} /></div>
            <button className="button button--primary auth-submit" type="submit" disabled={previewMode || busy || !email.trim()}>
              {busy ? 'در حال بررسی…' : 'درخواست کد یک‌بارمصرف'} <ArrowLeft size={15} />
            </button>
          </form>
        ) : null}

        {stage === 'otp' ? (
          <form onSubmit={verifyCode} className="auth-form">
            <label htmlFor="admin-otp">کد یک‌بارمصرف</label>
            <div className="input-wrap"><KeyRound size={16} /><input id="admin-otp" autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} required value={otp} onChange={(event) => setOtp(event.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="۶ رقم" dir="ltr" /></div>
            <button className="button button--primary auth-submit" type="submit" disabled={busy || otp.length !== 6 || !challengeId}>{busy ? 'در حال تأیید…' : 'تأیید کد'}</button>
            <button className="text-button" type="button" onClick={() => { setStage('email'); setOtp(''); setError(''); }}>تغییر نشانی ایمیل</button>
            {fallbackAvailable ? <button className="text-button" type="button" onClick={() => { setStage('totp'); setError(''); }}>استفاده از TOTP (فقط هنگام اختلال ایمیل)</button> : null}
          </form>
        ) : null}

        {stage === 'totp' ? (
          <form onSubmit={verifyBackup} className="auth-form">
            <label htmlFor="admin-totp">کد TOTP مدیر</label>
            <div className="input-wrap"><KeyRound size={16} /><input id="admin-totp" autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} required value={totp} onChange={(event) => setTotp(event.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="۶ رقم" dir="ltr" /></div>
            <p className="form-help">این مسیر فقط هنگامی پذیرفته می‌شود که Worker اختلال ارسال ایمیل را ثبت کرده و TOTP مدیر از قبل فعال باشد.</p>
            <button className="button button--primary auth-submit" type="submit" disabled={busy || totp.length !== 6 || !challengeId}>{busy ? 'در حال تأیید…' : 'تأیید TOTP'}</button>
            <button className="text-button" type="button" onClick={() => { setStage('email'); setError(''); }}>بازگشت به ایمیل</button>
          </form>
        ) : null}

        {notice ? <p className="form-notice" role="status">{notice}</p> : null}
        {error ? <p className="form-error" role="alert">{error}</p> : null}
        <div className="dialog-footer"><span className="status-dot status-dot--muted" />ورود فقط پس از اتصال API، Email Service و رازهای لازم فعال می‌شود.</div>
      </section>
    </div>
  );
}
