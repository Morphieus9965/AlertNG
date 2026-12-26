import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { BellRing, RefreshCw, Siren, X } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useLayer } from '../lib/layers';
import { playSiren } from '../lib/siren';
import { useSettings } from '../lib/settings';
import { flushQueue } from '../lib/offline';

interface NewAlert {
  id: number;
  child_name: string;
  age: number;
  state: string;
  case_code: string;
}

/** Watches the grid for newly-issued alerts while the app is open; fires siren + toast per settings. */
export default function LiveAlertWatcher() {
  const { settings } = useSettings();
  const layer = useLayer('live-watcher', 70);
  const [alert, setAlert] = useState<NewAlert | null>(null);
  const [syncMsg, setSyncMsg] = useState('');
  const baseline = useRef<number | null>(null);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  useEffect(() => {
    let alive = true;
    const check = async (isFirst: boolean) => {
      try {
        const data = await apiFetch<NewAlert[]>('/api/alerts?status=active');
        if (!alive || !Array.isArray(data)) return;
        const count = data.length;
        if (baseline.current === null || isFirst) {
          baseline.current = count;
          return;
        }
        if (count > baseline.current) {
          baseline.current = count;
          const newest = data[0];
          if (settingsRef.current.liveAlerts) setAlert(newest);
          if (settingsRef.current.sirenEnabled) playSiren(settingsRef.current.siren, 3.2);
          // OS-level push so citizens are reached even with the tab in the background
          if (settingsRef.current.liveAlerts && typeof Notification !== 'undefined' && Notification.permission === 'granted') {
            try {
              new Notification(`AMBER ALERT · ${newest.state}`, {
                body: `${newest.child_name}, ${newest.age} — ${newest.case_code}\nOpen the app for the full case file.`,
                tag: newest.case_code,
                icon: '/favicon.svg',
              });
            } catch { /* notification constructor blocked */ }
          }
        }
      } catch { /* grid unreachable — offline */ }
    };
    check(true);
    const t = setInterval(() => check(false), 60000);
    return () => { alive = false; clearInterval(t); };
  }, []);

  useEffect(() => {
    const onOnline = async () => {
      const { sent } = await flushQueue();
      if (sent > 0) {
        setSyncMsg(`${sent} queued report${sent === 1 ? '' : 's'} synced to the grid`);
        setTimeout(() => setSyncMsg(''), 7000);
      }
    };
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, []);

  return (
    <div
      style={{ zIndex: layer.zIndex }}
      onPointerDownCapture={layer.bump}
      className="pointer-events-none fixed bottom-5 right-5 flex w-[min(92vw,380px)] flex-col gap-2"
    >
      <AnimatePresence>
        {syncMsg && (
          <motion.div key="sync" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 16 }}
            className="pointer-events-auto flex items-center gap-3 rounded-2xl border border-mint/30 bg-panel2 p-4 shadow-2xl">
            <RefreshCw className="h-5 w-5 shrink-0 text-mint" />
            <div className="text-xs font-semibold text-white">{syncMsg}</div>
          </motion.div>
        )}
        {alert && (
          <motion.div key="alert" initial={{ opacity: 0, y: 20, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 20, scale: 0.96 }}
            className="pointer-events-auto overflow-hidden rounded-2xl border border-amber-500/40 bg-panel2 shadow-2xl glow-amber">
            <div className="flex items-center gap-2 border-b border-amber-500/20 bg-amber-500/10 px-4 py-2.5">
              <BellRing className="h-4 w-4 animate-pulse text-amber-300" />
              <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-amber-300">New Amber Alert · {alert.state}</span>
              <button onClick={() => setAlert(null)} className="ml-auto text-slate-400 hover:text-white"><X className="h-4 w-4" /></button>
            </div>
            <div className="p-4">
              <div className="flex items-center gap-2 font-display text-base font-bold text-white">
                <Siren className="h-4 w-4 text-amberx" /> {alert.child_name}, {alert.age}
              </div>
              <div className="mt-1 font-mono text-[11px] text-slate-500">{alert.case_code}</div>
              <Link to={`/alerts/${alert.id}`} onClick={() => setAlert(null)}
                className="mt-3 block rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 py-2.5 text-center text-xs font-bold text-[#1a1205] transition hover:brightness-110">
                OPEN CASE FILE — CAN YOU HELP?
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
