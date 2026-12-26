export function timeAgo(ts?: string | null): string {
  if (!ts) return '—';
  const diff = Date.now() - new Date(ts).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d}d ago`;
  const mo = Math.floor(d / 30);
  if (mo < 12) return `${mo}mo ago`;
  return `${Math.floor(mo / 12)}y ago`;
}

export function compact(n?: number | null): string {
  if (n === null || n === undefined) return '0';
  return new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(n);
}

export function full(n?: number | null): string {
  if (n === null || n === undefined) return '0';
  return new Intl.NumberFormat('en-NG').format(n);
}

export function initials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');
}

const HUES = [22, 36, 160, 200, 265, 320, 8, 130];

export function avatarStyle(name: string): { background: string } {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  const hue = HUES[h % HUES.length];
  return { background: `linear-gradient(135deg, hsl(${hue} 75% 42%), hsl(${(hue + 40) % 360} 70% 26%))` };
}

export function purgeCountdown(foundAt?: string | null): { done: boolean; label: string } {
  if (!foundAt) return { done: false, label: '—' };
  const end = new Date(foundAt).getTime() + 72 * 3600 * 1000;
  const left = end - Date.now();
  if (left <= 0) return { done: true, label: 'Purged' };
  const h = Math.floor(left / 3600000);
  const m = Math.floor((left % 3600000) / 60000);
  return { done: false, label: `T-${h}h ${m}m` };
}

export function dateFmt(ts?: string | null): string {
  if (!ts) return '—';
  return new Date(ts).toLocaleString('en-NG', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

/** Victim photo lives in the criteria JSONB (no schema migration): criteria.victim_photo, or legacy photo_url. */
export function victimPhoto(a: any): string | null {
  return a?.criteria?.victim_photo || a?.photo_url || null;
}
