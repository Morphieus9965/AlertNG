import { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';
import { getQueueCount } from '../lib/offline';

/** Persistent strip shown when the device drops offline — reassures the user the grid still works. */
export default function OfflineBanner() {
  const [online, setOnline] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine));
  const [queued, setQueued] = useState(0);

  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    const syncQ = () => setQueued(getQueueCount());
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    window.addEventListener('alertng-queue-change', syncQ);
    syncQ();
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
      window.removeEventListener('alertng-queue-change', syncQ);
    };
  }, []);

  if (online) return null;
  return (
    <div className="fixed inset-x-0 top-[92px] z-40 flex justify-center px-4">
      <div className="flex items-center gap-2 rounded-full border border-sky-500/30 bg-sky-950/80 px-4 py-1.5 text-[11px] font-semibold text-sky-200 backdrop-blur">
        <WifiOff className="h-3.5 w-3.5" />
        Offline mode — cached alerts available
        {queued > 0 && <span className="text-amber-300">· {queued} report{queued === 1 ? '' : 's'} queued for sync</span>}
      </div>
    </div>
  );
}
