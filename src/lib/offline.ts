/** Offline-first cache + sync queue. Alerts cache locally so the grid works with zero bars. */

export interface QueuedItem {
  endpoint: string;
  payload: any;
  queuedAt: number;
  label: string;
}

const QKEY = 'alertng-queue';
const CACHE_PREFIX = 'alertng-cache:';

export const isOnline = () => (typeof navigator === 'undefined' ? true : navigator.onLine);

export function getQueue(): QueuedItem[] {
  try {
    return JSON.parse(localStorage.getItem(QKEY) || '[]');
  } catch {
    return [];
  }
}

export function getQueueCount(): number {
  return getQueue().length;
}

export function enqueue(item: Omit<QueuedItem, 'queuedAt'>): QueuedItem[] {
  const q = getQueue();
  q.push({ ...item, queuedAt: Date.now() });
  localStorage.setItem(QKEY, JSON.stringify(q));
  window.dispatchEvent(new CustomEvent('alertng-queue-change'));
  return q;
}

export function removeQueued(index: number) {
  const q = getQueue();
  q.splice(index, 1);
  localStorage.setItem(QKEY, JSON.stringify(q));
  window.dispatchEvent(new CustomEvent('alertng-queue-change'));
}

export async function flushQueue(): Promise<{ sent: number; failed: number }> {
  const q = getQueue();
  if (!q.length) return { sent: 0, failed: 0 };
  const remaining: QueuedItem[] = [];
  let sent = 0;
  for (const item of q) {
    try {
      const res = await fetch(item.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(item.payload),
      });
      if (!res.ok) throw new Error(String(res.status));
      sent++;
    } catch {
      remaining.push(item);
    }
  }
  localStorage.setItem(QKEY, JSON.stringify(remaining));
  window.dispatchEvent(new CustomEvent('alertng-queue-change'));
  return { sent, failed: remaining.length };
}

export function cacheSet(key: string, value: any) {
  try {
    localStorage.setItem(CACHE_PREFIX + key, JSON.stringify({ value, ts: Date.now() }));
  } catch { /* storage full */ }
}

export function cacheGet<T>(key: string, maxAgeMs = 6 * 3600 * 1000): T | null {
  try {
    const raw = localStorage.getItem(CACHE_PREFIX + key);
    if (!raw) return null;
    const { value, ts } = JSON.parse(raw);
    if (Date.now() - ts > maxAgeMs) return null;
    return value as T;
  } catch {
    return null;
  }
}

export function clearOfflineData() {
  Object.keys(localStorage)
    .filter((k) => k.startsWith(CACHE_PREFIX) || k === QKEY)
    .forEach((k) => localStorage.removeItem(k));
  window.dispatchEvent(new CustomEvent('alertng-queue-change'));
}
