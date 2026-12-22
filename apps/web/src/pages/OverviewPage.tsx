import {
  Activity,
  AlertTriangle,
  ArrowUpLeft,
  CalendarDays,
  CircleHelp,
  Clock3,
  FileText,
  Radio,
  RefreshCw,
  ShieldCheck,
  SignalZero,
} from 'lucide-react';
import type { ApiHealth } from '../components/AppShell';
import { EmptyState } from '../components/EmptyState';
import { PageHeader } from '../components/PageHeader';
import type { LocalPreviewStatus } from '@fic/contracts';
import { TARGET_ASSETS } from '../lib/presentation';
import { Link } from 'react-router-dom';

interface OverviewPageProps {
  apiHealth: ApiHealth;
  previewStatus: LocalPreviewStatus | null;
  onRefresh: () => void;
}

export function OverviewPage({ apiHealth, previewStatus, onRefresh }: OverviewPageProps) {
  const apiLabel = apiHealth === 'online' ? 'پاسخ‌گو' : apiHealth === 'offline' ? 'قطع' : 'در حال بررسی';
  const sourceCount = previewStatus ? new Intl.NumberFormat('fa-IR').format(previewStatus.configured_sources) : '—';
  const relayCount = previewStatus ? new Intl.NumberFormat('fa-IR').format(previewStatus.connected_market_relays) : '—';

  return (
    <>
      <PageHeader
        eyebrow="اتاق وضعیت / ۰۱"
        title="رصد بازار، بر پایهٔ شواهد"
        description="نمای متمرکز رویدادهای اقتصادی و واکنش بازار؛ هر برداشت باید به دادهٔ تازه و منبع قابل‌ردیابی متصل باشد."
        action={<button className="button button--quiet" type="button" onClick={onRefresh}><RefreshCw size={15} /> بررسی دوبارهٔ اتصال</button>}
      />

      <section className="signal-banner" aria-label="وضعیت دادهٔ زنده">
        <div className="signal-banner__icon"><SignalZero size={19} /></div>
        <div className="signal-banner__copy">
          <strong>هنوز دادهٔ زنده دریافت نشده است</strong>
          <span>منابع خبری و تقویم خاموش‌اند؛ MT5 Relay و AI نیز تا تأیید حساب، مجوز و سهمیه فعال نمی‌شوند.</span>
        </div>
        <span className="signal-banner__tag">بدون دادهٔ نمونه</span>
      </section>

      <section className="metric-row" aria-label="وضعیت سامانه">
        <article className="metric-card metric-card--accent">
          <div className="metric-card__top"><span>اتصال API</span><Activity size={16} /></div>
          <strong>{apiLabel}</strong>
          <span className={`metric-foot${apiHealth === 'online' ? ' metric-foot--positive' : ''}`}><i className="status-dot" /> سلامت سرویس</span>
        </article>
        <article className="metric-card">
          <div className="metric-card__top"><span>منبع آمادهٔ دریافت</span><Radio size={16} /></div>
          <strong>{previewStatus ? sourceCount : 'نامشخص'}</strong>
          <span className="metric-foot">منبع مجاز و فعال</span>
        </article>
        <article className="metric-card">
          <div className="metric-card__top"><span>Relay متصل</span><Activity size={16} /></div>
          <strong>{previewStatus ? relayCount : 'نامشخص'}</strong>
          <span className="metric-foot">تازگی quote ≤ ۱۵ ثانیه</span>
        </article>
        <article className="metric-card metric-card--muted">
          <div className="metric-card__top"><span>تحلیل AI</span><ShieldCheck size={16} /></div>
          <strong>خاموش</strong>
          <span className="metric-foot">تا اتصال سهمیهٔ رایگان</span>
        </article>
      </section>

      <section className="watchlist-section">
        <div className="section-heading section-heading--inline">
          <div>
            <p className="eyebrow">پایش قیمت / بدون quote</p>
            <h2>دارایی‌های هدف</h2>
          </div>
          <span className="quiet-tag"><span className="status-dot status-dot--muted" /> منتظر MT5</span>
        </div>
        <div className="watchlist-grid">
          {TARGET_ASSETS.map(({ symbol, group }) => (
            <article className="asset-chip" key={symbol}>
              <div className="asset-chip__top"><strong dir="ltr">{symbol}</strong><span>{group}</span></div>
              <div className="asset-chip__bottom"><b>—</b><span>quote موجود نیست</span></div>
            </article>
          ))}
        </div>
      </section>

      <div className="overview-columns">
        <section className="panel story-panel">
          <div className="panel-heading">
            <div className="panel-heading__title"><span className="panel-icon panel-icon--mint"><FileText size={16} /></span><div><h2>جریان داستان‌ها</h2><p>رویدادمحور؛ نه مقاله‌محور</p></div></div>
            <span className="quiet-tag">بدون feed</span>
          </div>
          <EmptyState icon={CircleHelp} title="داستانی برای نمایش وجود ندارد" description="با دریافت مجاز خبر، موارد مرتبط به‌صورت یک داستان قابل‌ردیابی کنار هم قرار می‌گیرند." />
          <Link className="text-link" to="/stories">رفتن به داستان‌ها <ArrowUpLeft size={14} /></Link>
        </section>

        <section className="panel side-panel">
          <div className="panel-heading">
            <div className="panel-heading__title"><span className="panel-icon panel-icon--amber"><CalendarDays size={16} /></span><div><h2>تقویم اقتصادی</h2><p>رویدادهای نزدیک</p></div></div>
            <span className="quiet-tag">خاموش</span>
          </div>
          <EmptyState compact icon={Clock3} title="رویدادی دریافت نشده" description="منبع تقویم هنوز تأیید یا فعال نشده است." />
          <Link className="text-link" to="/calendar">مشاهدهٔ تقویم <ArrowUpLeft size={14} /></Link>
        </section>

        <section className="panel side-panel">
          <div className="panel-heading">
            <div className="panel-heading__title"><span className="panel-icon panel-icon--coral"><AlertTriangle size={16} /></span><div><h2>هشدارها</h2><p>۳۰ روز اخیر</p></div></div>
            <span className="quiet-tag">بدون رخداد</span>
          </div>
          <EmptyState compact icon={ShieldCheck} title="هشداری ثبت نشده" description="سامانه هیچ سیگنال ساختگی تولید نمی‌کند." />
          <Link className="text-link" to="/alerts">رفتن به هشدارها <ArrowUpLeft size={14} /></Link>
        </section>
      </div>

      <section className="source-note">
        <div className="source-note__icon"><Radio size={17} /></div>
        <div><strong>مرز اتصال داده</strong><span>دسترسی به هر یک از ۱۷ منبع هدف، endpoint عمومی/مجاز و cadence تأییدشده می‌خواهد. هیچ paywall یا محدودیت ناشر دور زده نمی‌شود.</span></div>
        <Link className="button button--outline" to="/sources">بررسی فهرست منابع <ArrowUpLeft size={14} /></Link>
      </section>
    </>
  );
}
