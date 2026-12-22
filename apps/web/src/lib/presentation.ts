export const TARGET_ASSETS = [
  { symbol: 'EURUSD', group: 'فارکس' },
  { symbol: 'USDJPY', group: 'فارکس' },
  { symbol: 'EURJPY', group: 'فارکس' },
  { symbol: 'US30', group: 'شاخص' },
  { symbol: 'NAS100', group: 'شاخص' },
  { symbol: 'SPX500', group: 'شاخص' },
  { symbol: 'XAUUSD', group: 'فلز' },
  { symbol: 'XAGUSD', group: 'فلز' },
  { symbol: 'WTI', group: 'انرژی' },
  { symbol: 'Brent', group: 'انرژی' },
  { symbol: 'DXY', group: 'شاخص دلار' },
  { symbol: 'VIX', group: 'نوسان' },
] as const;

export function tehranDateTime(date: Date): { date: string; time: string } {
  const dateFormatter = new Intl.DateTimeFormat('fa-IR', {
    timeZone: 'Asia/Tehran',
    calendar: 'persian',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
  const timeFormatter = new Intl.DateTimeFormat('fa-IR', {
    timeZone: 'Asia/Tehran',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
  return { date: dateFormatter.format(date), time: timeFormatter.format(date) };
}

export function normalizePathname(pathname: string): string {
  if (pathname === '/') return '/';
  return pathname.replace(/\/+$/, '');
}
