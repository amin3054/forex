import { useEffect, useState } from 'react';
import {
  Activity,
  Bell,
  CalendarDays,
  ChevronLeft,
  CircleHelp,
  Clock3,
  FileText,
  Gauge,
  LayoutDashboard,
  LockKeyhole,
  Menu,
  Radio,
  Settings2,
  ShieldAlert,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { NavLink, useLocation } from 'react-router-dom';
import { normalizePathname, tehranDateTime } from '../lib/presentation';

export type ApiHealth = 'checking' | 'online' | 'offline';

const navigation: Array<{ to: string; title: string; icon: LucideIcon; tag?: string }> = [
  { to: '/', title: 'نمای کلی', icon: LayoutDashboard },
  { to: '/stories', title: 'داستان‌ها', icon: FileText },
  { to: '/calendar', title: 'تقویم اقتصادی', icon: CalendarDays },
  { to: '/markets', title: 'بازارها', icon: Activity },
  { to: '/alerts', title: 'هشدارها', icon: Bell },
  { to: '/sources', title: 'منابع', icon: Radio },
  { to: '/settings', title: 'تنظیمات', icon: Settings2 },
];

const routeNames = new Map(navigation.map((item) => [item.to, item.title]));

interface AppShellProps {
  children: React.ReactNode;
  apiHealth: ApiHealth;
  loginEnabled: boolean;
  previewMode: boolean;
  onRefresh: () => void;
  onLogin: () => void;
  onLogout?: () => void;
  authenticated?: boolean;
}

export function AppShell({ children, apiHealth, loginEnabled, previewMode, onRefresh, onLogin, onLogout, authenticated = false }: AppShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [clock, setClock] = useState(() => tehranDateTime(new Date()));
  const location = useLocation();
  const path = normalizePathname(location.pathname);

  useEffect(() => {
    const timer = window.setInterval(() => setClock(tehranDateTime(new Date())), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => setMobileOpen(false), [location.pathname]);

  return (
    <div className="app-frame" dir="rtl">
      <aside className={`sidebar${mobileOpen ? ' sidebar--open' : ''}`} aria-label="ناوبری اصلی">
        <div className="brand-lockup">
          <span className="brand-mark" aria-hidden="true"><i /><i /><i /></span>
          <div className="brand-copy">
            <span className="brand-name">دیدبان</span>
            <span className="brand-subtitle">اطلاعات بازار</span>
          </div>
          <button className="icon-button sidebar-close" type="button" onClick={() => setMobileOpen(false)} aria-label="بستن ناوبری"><X size={18} /></button>
        </div>

        <div className="workspace-label"><span className="workspace-dot" /> میز پایش شخصی</div>
        <nav className="primary-nav">
          <span className="nav-section-label">دیده‌بانی</span>
          {navigation.map(({ to, title, icon: Icon, tag }) => (
            <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => `nav-link${isActive ? ' nav-link--active' : ''}`}>
              <Icon size={17} strokeWidth={1.7} aria-hidden="true" />
              <span>{title}</span>
              {tag ? <small>{tag}</small> : null}
              {path === to ? <ChevronLeft className="nav-chevron" size={14} aria-hidden="true" /> : null}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-spacer" />
        <div className="sidebar-note">
          <div className="sidebar-note__icon"><ShieldAlert size={16} /></div>
          <div>
            <strong>بدون اقدام معاملاتی</strong>
            <span>این ابزار فقط برای پایش و تحلیل اطلاعات است.</span>
          </div>
        </div>
        <div className="sidebar-footer">
          <span className="version-mark">FIC <i>·</i> 0.2</span>
          <span>{previewMode ? 'نسخهٔ محلی' : 'نسخهٔ وب'}</span>
        </div>
      </aside>

      {mobileOpen ? <button className="mobile-backdrop" type="button" onClick={() => setMobileOpen(false)} aria-label="بستن ناوبری" /> : null}

      <div className="main-frame">
        <header className="topbar">
          <div className="topbar-leading">
            <button className="icon-button mobile-menu" type="button" onClick={() => setMobileOpen(true)} aria-label="بازکردن ناوبری"><Menu size={19} /></button>
            <div className="breadcrumb"><span>دیدبان</span><i>/</i><strong>{routeNames.get(path) ?? 'صفحه'}</strong></div>
          </div>
          <div className="topbar-trailing">
            <div className="clock-box" aria-label={`زمان تهران ${clock.time}`}>
              <Clock3 size={15} aria-hidden="true" />
              <span className="clock-date">{clock.date}</span>
              <b>{clock.time}</b>
              <small>تهران</small>
            </div>
            <span className={`connection-pill connection-pill--${apiHealth}`} title={apiHealth === 'online' ? 'پاسخ سلامت از API دریافت شد' : apiHealth === 'offline' ? 'API پاسخ نمی‌دهد' : 'در حال بررسی API'}>
              <span className="status-dot" />
              {apiHealth === 'online' ? 'API پاسخ‌گو' : apiHealth === 'offline' ? 'API در دسترس نیست' : 'اتصال…'}
            </span>
            <button className="button button--quiet topbar-action" type="button" onClick={onRefresh} title="بررسی دوبارهٔ وضعیت API">
              <Gauge size={15} /> <span>وضعیت</span>
            </button>
            {authenticated ? (
              <button className="button button--quiet topbar-action" type="button" onClick={onLogout} title="خروج از نشست مدیر">
                <LockKeyhole size={15} /> <span>خروج</span>
              </button>
            ) : (
              <button className="button button--login" type="button" onClick={onLogin} disabled={!loginEnabled} title={loginEnabled ? 'ورود مدیر' : 'ورود تا اتصال API و پیکربندی احراز هویت در دسترس نیست'}>
                <LockKeyhole size={15} /> <span>{loginEnabled ? 'ورود مدیر' : 'ورود غیرفعال'}</span>
              </button>
            )}
          </div>
        </header>

        <div className="environment-strip">
          <span className="environment-strip__mark"><CircleHelp size={14} /></span>
          <span>{previewMode ? 'پیش‌نمایش محلیِ فقط‌خواندنی' : apiHealth === 'offline' ? 'نسخهٔ وب ایستا؛ API در دسترس نیست' : apiHealth === 'checking' ? 'در حال بررسی API' : 'API متصل'}</span>
          <span className="environment-strip__divider" />
          <span>خبر، تقویم و quote ساختگی نمایش داده نمی‌شود.</span>
          <span className="environment-strip__right"><span className="status-dot status-dot--muted" /> منابع و Relay خاموش</span>
        </div>

        <main className="page-content">{children}</main>

        <footer className="app-footer">
          <span>دیدبان <i>·</i> ترمینال اطلاعات مالی فارسی</span>
          <span>منطقهٔ زمانی <b>Asia/Tehran</b> <i>·</i> نمایش وضعیت واقعی</span>
        </footer>
      </div>
    </div>
  );
}
