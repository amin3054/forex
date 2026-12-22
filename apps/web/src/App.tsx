import { useCallback, useEffect, useState } from 'react';
import { Route, Routes, useNavigate } from 'react-router-dom';
import type { AuthSession, HealthResponse, LocalPreviewStatus } from '@fic/contracts';
import { AppShell, type ApiHealth } from './components/AppShell';
import { LoginDialog } from './components/LoginDialog';
import {
  AlertsPage,
  CalendarPage,
  MarketsPage,
  SettingsPage,
  SourcesPage,
  StoriesPage,
} from './pages/DataPages';
import { OverviewPage } from './pages/OverviewPage';
import { getAuthSession, getHealth, getLocalPreviewStatus, logout } from './lib/api';

export default function App() {
  const [apiHealth, setApiHealth] = useState<ApiHealth>('checking');
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [previewStatus, setPreviewStatus] = useState<LocalPreviewStatus | null>(null);
  const [authenticated, setAuthenticated] = useState(false);
  const [sessionChecked, setSessionChecked] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [lastChecked, setLastChecked] = useState<number | null>(null);
  const navigate = useNavigate();
  const loginEnabled = apiHealth === 'online' && previewStatus?.mode !== 'read-only';

  const refreshStatus = useCallback(async () => {
    setApiHealth('checking');
    const healthResult = await getHealth().then((result) => ({ ok: true as const, result })).catch(() => ({ ok: false as const }));
    if (healthResult.ok) {
      setHealth(healthResult.result);
      setApiHealth('online');
    } else {
      setHealth(null);
      setApiHealth('offline');
    }

    const previewResult = await getLocalPreviewStatus().then((result) => ({ ok: true as const, result })).catch(() => ({ ok: false as const }));
    if (previewResult.ok) {
      setPreviewStatus(previewResult.result);
      setAuthenticated(false);
      setSessionChecked(true);
    } else {
      setPreviewStatus(null);
      const session: AuthSession | null = healthResult.ok
        ? await getAuthSession().catch(() => null)
        : null;
      setAuthenticated(session?.authenticated === true);
      setSessionChecked(true);
    }
    setLastChecked(Date.now());
  }, []);

  useEffect(() => {
    void refreshStatus();
  }, [refreshStatus]);

  async function handleLogout() {
    try {
      await logout();
    } finally {
      setAuthenticated(false);
      setSessionChecked(true);
      navigate('/');
    }
  }

  return (
    <AppShell
      apiHealth={apiHealth}
      loginEnabled={loginEnabled}
      previewMode={previewStatus?.mode === 'read-only'}
      onRefresh={() => void refreshStatus()}
      onLogin={() => setLoginOpen(true)}
      onLogout={() => void handleLogout()}
      authenticated={authenticated}
    >
      <Routes>
        <Route path="/" element={<OverviewPage apiHealth={apiHealth} previewStatus={previewStatus} onRefresh={() => void refreshStatus()} />} />
        <Route path="/stories" element={<StoriesPage authenticated={authenticated} loginEnabled={loginEnabled} onLogin={() => setLoginOpen(true)} />} />
        <Route path="/calendar" element={<CalendarPage authenticated={authenticated} loginEnabled={loginEnabled} onLogin={() => setLoginOpen(true)} />} />
        <Route path="/markets" element={<MarketsPage authenticated={authenticated} loginEnabled={loginEnabled} onLogin={() => setLoginOpen(true)} />} />
        <Route path="/alerts" element={<AlertsPage authenticated={authenticated} loginEnabled={loginEnabled} onLogin={() => setLoginOpen(true)} />} />
        <Route path="/sources" element={<SourcesPage authenticated={authenticated} loginEnabled={loginEnabled} onLogin={() => setLoginOpen(true)} />} />
        <Route path="/settings" element={<SettingsPage authenticated={authenticated} loginEnabled={loginEnabled} onLogin={() => setLoginOpen(true)} />} />
        <Route path="*" element={<OverviewPage apiHealth={apiHealth} previewStatus={previewStatus} onRefresh={() => void refreshStatus()} />} />
      </Routes>
      <div className="sr-only" aria-live="polite">{health ? `نسخهٔ API ${health.version}` : ''}{lastChecked ? ` آخرین بررسی ${new Intl.DateTimeFormat('fa-IR', { timeZone: 'Asia/Tehran', hour: '2-digit', minute: '2-digit' }).format(lastChecked)}` : ''}{sessionChecked ? '' : ' نشست در حال بررسی است'}</div>
      {loginOpen ? <LoginDialog previewMode={previewStatus?.mode === 'read-only'} onClose={() => setLoginOpen(false)} onAuthenticated={() => { setAuthenticated(true); setSessionChecked(true); setLoginOpen(false); }} /> : null}
    </AppShell>
  );
}
