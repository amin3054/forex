import {
  AlertTriangle,
  Bell,
  CalendarDays,
  Database,
  FileText,
  LockKeyhole,
  Radio,
  Settings2,
  ShieldAlert,
  SlidersHorizontal,
  Waves,
} from 'lucide-react';
import type { AppSettings, AlertSummary, CursorPage, EconomicEventSummary, MarketAssetSummary, StorySummary } from '@fic/contracts';
import { EmptyState } from '../components/EmptyState';
import { PageHeader } from '../components/PageHeader';
import { TARGET_ASSETS } from '../lib/presentation';
import { postApiData } from '../lib/api';
import { useApiResource, type ApiResource } from '../lib/useApiResource';

interface PageAccessProps { authenticated: boolean; loginEnabled: boolean; onLogin: () => void }
interface SourceStatus {
  source_id: string; display_name: string; source_kind: 'official' | 'news' | 'calendar';
  access_mode: string; enabled: boolean; status: string; last_checked_at: number | null; last_success_at: number | null;
}

function ResourceNotice<T>({ resource, authenticated, loginEnabled, onLogin }: { resource: ApiResource<T>; authenticated: boolean; loginEnabled: boolean; onLogin: () => void }) {
  if (!authenticated) return <section className="panel large-empty-panel"><EmptyState icon={LockKeyhole} title="دادهٔ محافظت‌شده" description="برای مشاهدهٔ داده‌ها، API و نشست مدیر باید در دسترس باشند؛ این انتشار هنوز API زنده ندارد." /><button className="button button--outline" type="button" onClick={onLogin} disabled={!loginEnabled}>ورود مدیر</button></section>;
  if (resource.loading) return <section className="panel large-empty-panel"><EmptyState icon={Database} title="در حال دریافت از API" description="پاسخ محلی در حال بررسی است؛ تا دریافت آن هیچ داده‌ای حدس زده نمی‌شود." /></section>;
  if (resource.error) return <section className="panel large-empty-panel" role="alert"><EmptyState icon={ShieldAlert} title="داده دریافت نشد" description={resource.error} /><button className="button button--outline" type="button" onClick={resource.refresh}>تلاش دوباره</button></section>;
  return null;
}

function formatTehran(seconds: number | null): string {
  if (seconds === null || !Number.isFinite(seconds)) return '—';
  return new Intl.DateTimeFormat('fa-IR', { timeZone: 'Asia/Tehran', dateStyle: 'short', timeStyle: 'short' }).format(new Date(seconds * 1000));
}
function formatPrice(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return '—';
  return new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 6 }).format(value);
}
function freshnessLabel(value: MarketAssetSummary['freshness'] | undefined): string {
  if (value === 'fresh') return 'تازه';
  if (value === 'stale') return 'کهنه؛ تحلیل متوقف';
  return 'quote موجود نیست';
}

export function StoriesPage(props: PageAccessProps) {
  const resource = useApiResource<CursorPage<StorySummary>>('/api/v1/stories?limit=50', props.authenticated);
  const notice = !props.authenticated || resource.loading || resource.error ? <ResourceNotice resource={resource} {...props} /> : null;
  const items = resource.data?.items ?? [];
  return <>
    <PageHeader eyebrow="رویدادمحور / ۰۲" title="داستان‌ها و شواهد" description="خبرهای مرتبط یک رویداد را کنار هم می‌بینید؛ تحلیل تفصیلی تنها با درخواست مدیر محاسبه می‌شود و در تاریخچه آرشیو نخواهد شد." />
    <div className="section-status-grid"><div className="info-card"><FileText size={17} /><span>ذخیرهٔ هدف خبر</span><b>۹۰ روز</b></div><div className="info-card"><Database size={17} /><span>وضعیت ingest</span><b>خاموش</b></div><div className="info-card"><ShieldAlert size={17} /><span>منبع داده</span><b>API محافظت‌شده</b></div></div>
    {notice ?? (items.length === 0 ? <section className="panel large-empty-panel"><EmptyState icon={Waves} title="هنوز داستانی شکل نگرفته" description="پاسخ API خالی است؛ ingest تا تأیید feed/API و مجوز نگهداری چکیده خاموش می‌ماند." /></section> : <div className="story-list">{items.map((story) => <article className="panel data-card" key={story.story_id}><div className="panel-heading"><div className="panel-heading__title"><span className="panel-icon panel-icon--mint"><FileText size={16} /></span><div><h2>{story.title_fa}</h2><p>{story.article_count} مقالهٔ پیوندخورده · به‌روزرسانی {formatTehran(story.last_updated_at)}</p></div></div><span className="quiet-tag">{story.state === 'active' ? 'فعال' : story.state === 'quiet' ? 'آرام' : 'بسته'}</span></div><div className="asset-tags">{story.assets.map((asset) => <span className="quiet-tag" key={`${asset.symbol}:${asset.horizon}`}><b dir="ltr">{asset.symbol}</b> · {asset.impact}</span>)}</div></article>)}</div>)}
  </>;
}

export function CalendarPage(props: PageAccessProps) {
  const resource = useApiResource<{ items: EconomicEventSummary[] }>('/api/v1/calendar/events?limit=100', props.authenticated);
  const notice = !props.authenticated || resource.loading || resource.error ? <ResourceNotice resource={resource} {...props} /> : null;
  const items = resource.data?.items ?? [];
  return <>
    <PageHeader eyebrow="رویدادهای زمان‌دار / ۰۳" title="تقویم اقتصادی" description="زمان رویدادها در پایگاه داده UTC می‌ماند و در رابط با منطقهٔ زمانی Asia/Tehran نمایش داده می‌شود." />
    <div className="calendar-toolbar"><div className="calendar-range"><CalendarDays size={16} /><span>بازهٔ نگهداری: ۳۰ روز</span></div><span className="quiet-tag"><span className="status-dot status-dot--muted" /> provider غیرفعال</span></div>
    {notice ?? (items.length === 0 ? <section className="panel large-empty-panel"><EmptyState icon={CalendarDays} title="رویدادی در دسترس نیست" description="API رویدادی برنگرداند؛ تقویم تا تأیید منبع و مجوز دریافت خاموش می‌ماند." /></section> : <section className="panel data-list">{items.map((event) => <article className="data-row" key={event.event_id}><div><strong>{event.event_name_original}</strong><span>{event.currency_code ?? 'ارز نامشخص'} · {event.source_id} · اهمیت {event.importance}</span></div><div className="data-row__values"><time>{formatTehran(event.scheduled_at)}</time><span>Actual: {event.actual_value ?? '—'} · Forecast: {event.forecast_value ?? '—'} · Previous: {event.previous_value ?? '—'}</span></div></article>)}</section>)}
    <section className="policy-card"><span className="panel-icon panel-icon--amber"><AlertTriangle size={16} /></span><div><strong>ارقام تقویم باید از منبع قابل‌ردیابی باشند</strong><p>Actual، Forecast و Previous به همان واحد و منبع ارائه‌دهنده نگهداری می‌شوند؛ هیچ مقدار جایگزین یا برآورد ساختگی وارد نمی‌شود.</p></div></section>
  </>;
}

export function MarketsPage(props: PageAccessProps) {
  const resource = useApiResource<{ items: MarketAssetSummary[] }>('/api/v1/markets/assets', props.authenticated);
  const notice = !props.authenticated || resource.loading || resource.error ? <ResourceNotice resource={resource} {...props} /> : null;
  const bySymbol = new Map((resource.data?.items ?? []).map((item) => [item.symbol, item]));
  const quotes = resource.data?.items ?? [];
  const freshCount = quotes.filter((item) => item.freshness === 'fresh').length;
  return <>
    <PageHeader eyebrow="دادهٔ بازار / ۰۴" title="بازار و تازگی قیمت" description="Quote پنج‌ثانیه‌ای فقط از اتصال خواندنی MT5 می‌آید؛ D1 تنها کندل یک‌دقیقه‌ای را نگه می‌دارد." />
    <section className="market-warning"><ShieldAlert size={18} /><div><strong>{freshCount ? `${freshCount} نماد با quote تازه` : 'MT5 Relay متصل نیست'}</strong><span>در نبود quote، تحلیل وابسته به قیمت اجرا نمی‌شود؛ مقدار صفر یا سری قیمت نمونه تولید نخواهد شد.</span></div><span className="market-warning__limit">آستانهٔ تازگی: ۱۵ ثانیه</span></section>
    {notice ? notice : <div className="market-assets-grid">{TARGET_ASSETS.map(({ symbol, group }) => {
      const asset = bySymbol.get(symbol);
      const currentFreshness = asset?.freshness;
      return <article className="market-asset-card" key={symbol}><div className="market-asset-card__top"><div><strong dir="ltr">{symbol}</strong><span>{group}</span></div><span className="asset-state"><i className={`status-dot${currentFreshness === 'fresh' ? '' : ' status-dot--muted'}`} />{freshnessLabel(currentFreshness)}</span></div><div className="market-asset-card__price"><b>{formatPrice(asset?.last_price ?? null)}</b><span>{asset?.freshness === 'fresh' ? 'قیمت آخرین quote' : 'قیمت معتبر دریافت نشده'}</span></div><div className="market-asset-card__foot"><span>آخرین quote (تهران)</span><b>{formatTehran(asset?.latest_quote_at === null || asset?.latest_quote_at === undefined ? null : asset.latest_quote_at / 1000)}</b></div></article>;
    })}</div>}
    <section className="panel notice-panel"><div className="panel-heading__title"><span className="panel-icon panel-icon--coral"><ShieldAlert size={16} /></span><div><h2>منطق staleness</h2><p>وضعیت داده باید قبل از هر تحلیل قیمت بررسی شود.</p></div></div><p className="body-copy">با عبور زمان از ۱۵ ثانیه، هر quote stale تلقی می‌شود. جریان WebSocket در این نسخه غیرفعال است و آرشیو تیک پنج‌ثانیه‌ای در D1 مجاز نیست.</p></section>
  </>;
}

export function AlertsPage(props: PageAccessProps) {
  const resource = useApiResource<CursorPage<AlertSummary>>('/api/v1/alerts?limit=100', props.authenticated);
  const items = resource.data?.items ?? [];
  async function acknowledge(alertId: string) {
    try { await postApiData(`/api/v1/alerts/${encodeURIComponent(alertId)}/ack`, {}); resource.refresh(); }
    catch { resource.refresh(); }
  }
  const count = (level: AlertSummary['level']) => items.filter((item) => item.level === level).length;
  return <>
    <PageHeader eyebrow="اعلان مدیر / ۰۵" title="هشدارها" description="سه سطح اطلاع، هشدار و بحرانی؛ تاریخچهٔ هشدار تا ۳۰ روز نگهداری می‌شود." />
    <div className="alert-levels"><div className="alert-level alert-level--info"><span className="severity-mark">i</span><div><strong>اطلاع</strong><span>{count('info')} مورد</span></div></div><div className="alert-level alert-level--warning"><span className="severity-mark">!</span><div><strong>هشدار</strong><span>{count('warning')} مورد</span></div></div><div className="alert-level alert-level--critical"><span className="severity-mark">!!</span><div><strong>بحرانی</strong><span>{count('critical')} مورد</span></div></div></div>
    <ResourceNotice resource={resource} {...props} />
    {props.authenticated && !resource.loading && !resource.error ? (items.length === 0 ? <section className="panel large-empty-panel"><EmptyState icon={Bell} title="هشدار تازه‌ای ثبت نشده" description="API هیچ هشدار فعالی برنگرداند؛ سیگنال ساختگی تولید نمی‌شود." /></section> : <section className="panel data-list">{items.map((alert) => <article className="data-row" key={alert.alert_id}><div><strong>{alert.title_fa}</strong><span>{alert.body_fa}</span></div><div className="data-row__values"><time>{formatTehran(alert.created_at)}</time>{alert.acknowledged_at ? <span>دیده‌شده</span> : <button className="button button--outline" type="button" onClick={() => void acknowledge(alert.alert_id)}>تأیید مشاهده</button>}</div></article>)}</section>) : null}
    <section className="policy-card"><span className="panel-icon panel-icon--coral"><ShieldAlert size={16} /></span><div><strong>ساعات سکوت به وقت تهران</strong><p>پیش‌فرض ۲۳:۰۰ تا ۱۱:۳۰ است. عبور هشدار بحرانی از ساعات سکوت فقط مطابق تنظیم ذخیره‌شدهٔ مدیر انجام می‌شود.</p></div></section>
  </>;
}

export function SourcesPage(props: PageAccessProps) {
  const resource = useApiResource<{ items: SourceStatus[] }>('/api/v1/sources', props.authenticated);
  const kinds: Record<SourceStatus['source_kind'], string> = { official: 'منبع رسمی', news: 'رسانه', calendar: 'تقویم' };
  const fallback = [
    ['fed', 'FED', 'official'], ['ecb', 'ECB', 'official'], ['boj', 'BOJ', 'official'], ['bls', 'BLS', 'official'], ['bea', 'BEA', 'official'], ['eia', 'EIA', 'official'], ['fred', 'FRED', 'official'], ['bis', 'BIS', 'official'], ['opec', 'OPEC', 'official'], ['reuters', 'Reuters', 'news'], ['bloomberg', 'Bloomberg', 'news'], ['cnbc', 'CNBC', 'news'], ['ap', 'AP', 'news'], ['financial-times', 'Financial Times', 'news'], ['forex-factory', 'Forex Factory', 'calendar'], ['trading-economics', 'Trading Economics', 'calendar'], ['quants-wire', 'Quants Wire', 'news'],
  ] as const;
  const sources = resource.data?.items;
  const count = sources?.filter((source) => source.enabled && source.access_mode !== 'unverified').length ?? 0;
  return <>
    <PageHeader eyebrow="ثبت منبع / ۰۶" title="فهرست منابع" description="نام‌بردن یک منبع به معنی دسترسی، مجوز یا cadence تضمین‌شده نیست. همهٔ اتصال‌ها تا بررسی موردی خاموش‌اند." />
    <section className="source-policy-banner"><Radio size={17} /><div><strong>{count} از {sources?.length ?? 17} اتصال تأییدشده</strong><span>در پیکربندی فعلی، هیچ endpoint خارجی فراخوانی نمی‌شود.</span></div><span className="quiet-tag">{props.authenticated && sources ? 'وضعیت API' : 'unverified'}</span></section>
    <ResourceNotice resource={resource} {...props} />
    {props.authenticated && (resource.loading || resource.error) ? null : <div className="sources-grid">{(sources ?? fallback.map(([source_id, display_name, source_kind]) => ({ source_id, display_name, source_kind, enabled: false, access_mode: 'unverified', status: 'unconfigured', last_checked_at: null, last_success_at: null }))).map((source) => <article className="source-card" key={source.source_id}><div className="source-card__top"><div className="source-monogram">{source.display_name.slice(0, 2).toUpperCase()}</div><div className="source-card__identity"><strong>{source.display_name}</strong><span>{kinds[source.source_kind as SourceStatus['source_kind']] ?? 'منبع'}</span></div><span className="source-offline" title={source.enabled ? 'اتصال فعال' : 'اتصال غیرفعال'}><i className={`status-dot${source.enabled ? '' : ' status-dot--muted'}`} /></span></div><div className="source-card__status"><span>دسترسی / endpoint</span><b>{source.access_mode === 'unverified' ? 'بررسی‌نشده' : source.access_mode}</b></div><div className="source-card__status"><span>وضعیت دریافت</span><b>{source.status === 'unconfigured' ? 'پیکربندی نشده' : source.status}</b></div>{source.last_success_at ? <div className="source-card__status"><span>آخرین موفقیت</span><b>{formatTehran(source.last_success_at)}</b></div> : null}</article>)}</div>}
    <section className="policy-card"><span className="panel-icon panel-icon--amber"><LockKeyhole size={16} /></span><div><strong>فقط feed/API عمومی یا دارای مجوز</strong><p>هیچ paywall، API restriction یا حق نشر دور زده نمی‌شود. متن کامل خبر ذخیره نمی‌شود مگر مجوز صریح آن موجود باشد؛ شبکه‌های اجتماعی در دامنه نیستند.</p></div></section>
  </>;
}

export function SettingsPage(props: PageAccessProps) {
  const resource = useApiResource<AppSettings>('/api/v1/settings', props.authenticated);
  const settings = resource.data;
  return <>
    <PageHeader eyebrow="پیکربندی / ۰۷" title="تنظیمات سامانه" description="در Preview محلی همهٔ تنظیمات فقط‌خواندنی‌اند؛ هیچ تغییر دائمی یا منبع زنده‌ای از این صفحه فعال نمی‌شود." />
    <div className="settings-layout">
      <section className="panel settings-panel"><div className="panel-heading"><div className="panel-heading__title"><span className="panel-icon panel-icon--mint"><Settings2 size={16} /></span><div><h2>نمایش و اعلان</h2><p>تنظیمات از API محافظت‌شده خوانده می‌شوند.</p></div></div><span className="quiet-tag"><LockKeyhole size={12} /> فقط خواندنی</span></div>
        <div className="setting-row"><div><strong>منطقهٔ زمانی نمایش</strong><span>همهٔ timestampهای پایگاه داده UTC هستند.</span></div><b dir="ltr">{settings?.timezone ?? 'Asia/Tehran'}</b></div>
        <div className="setting-row"><div><strong>شروع ساعات سکوت</strong><span>زمان محلی تهران</span></div><b dir="ltr">{settings?.quiet_start_local ?? '۲۳:۰۰'}</b></div>
        <div className="setting-row"><div><strong>پایان ساعات سکوت</strong><span>زمان محلی تهران</span></div><b dir="ltr">{settings?.quiet_end_local ?? '۱۱:۳۰'}</b></div>
        <div className="setting-row"><div><strong>سطح اطلاع / هشدار / بحرانی</strong><span>اعلان مرورگر تنها با اجازهٔ صریح فعال می‌شود.</span></div><b>{settings ? [settings.alert_info_enabled, settings.alert_warning_enabled, settings.alert_critical_enabled].map((enabled) => enabled ? 'روشن' : 'خاموش').join(' / ') : 'پیش‌فرض محلی'}</b></div>
      </section>
      <section className="panel settings-panel"><div className="panel-heading"><div className="panel-heading__title"><span className="panel-icon panel-icon--amber"><SlidersHorizontal size={16} /></span><div><h2>مصرف و پایداری</h2><p>سیاست محافظه‌کارانهٔ Free tier</p></div></div></div>
        <div className="setting-row"><div><strong>Cloudflare AI</strong><span>مدل و سهمیه در حساب باید تأیید شوند.</span></div><b>خاموش</b></div><div className="setting-row"><div><strong>پشتیبان</strong><span>۷ نسخهٔ روزانه، رمز‌شده روی R2 خصوصی</span></div><b>آزموده نشده</b></div><div className="setting-row"><div><strong>بازیابی</strong><span>ماهانه فقط در Staging</span></div><b>پیکربندی نشده</b></div><div className="setting-row"><div><strong>زمان‌بندی ingest</strong><span>بدون feed تأییدشده فعال نمی‌شود.</span></div><b>خاموش</b></div>
      </section>
    </div>
    <ResourceNotice resource={resource} {...props} />
        <section className="source-note source-note--settings"><div className="source-note__icon"><LockKeyhole size={16} /></div><div><strong>تغییر تنظیمات نیازمند نشست مدیر</strong><span>این نما فقط‌خواندنی است؛ رازها و کلیدها در رابط یا bundle قرار نمی‌گیرند.</span></div><button className="button button--outline" type="button" onClick={props.onLogin} disabled={!props.loginEnabled}>ورود مدیر</button></section>
  </>;
}
