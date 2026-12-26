import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Loader2, OctagonX, ShieldAlert, X } from 'lucide-react';
import { apiFetch } from '../lib/api';

export const KILL_AUTHORITIES = [
  'Controller of Alerts',
  'National Grid Duty Officer',
  'Inspector-General Delegate',
];

/** Kill Switch Protocol — restricted cancel authority + instant public retraction. */
export default function KillSwitch({ alert, token, onDone }: { alert: any; token: string; onDone: (msg: string, isErr?: boolean) => void }) {
  const [open, setOpen] = useState(false);
  const [armed, setArmed] = useState(false);
  const [rank, setRank] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const fire = async () => {
    setBusy(true);
    setError('');
    try {
      const res = await apiFetch('/api/alerts', {
        method: 'PUT',
        body: JSON.stringify({ id: alert.id, action: 'cancel', rank, reason: reason.trim() }),
      }, token);
      setOpen(false);
      onDone(`Kill Switch executed — ${res.alert.case_code} cancelled and public retraction broadcast on all channels. Citizen data purged immediately.`);
    } catch (e: any) {
      setError(e.message || 'Kill Switch failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button
        onClick={() => { setOpen(true); setArmed(false); setError(''); setRank(''); setReason(''); }}
        title="Kill Switch — cancel a false alert"
        className="rounded-lg border border-red-500/30 bg-red-500/10 p-2 text-red-400 transition hover:bg-red-500/20"
      >
        <OctagonX className="h-4 w-4" />
      </button>

      <AnimatePresence>
        {open && (
          <div className="fixed inset-0 z-[80] flex items-center justify-center bg-ink/85 p-4 backdrop-blur-sm">
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-lg rounded-3xl border border-red-500/30 bg-panel2 p-7 shadow-2xl">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-500/15"><OctagonX className="h-6 w-6 text-red-400" /></div>
                  <div>
                    <div className="font-display text-lg font-bold text-white">Kill Switch Protocol</div>
                    <div className="font-mono text-xs text-red-300">{alert.case_code} · {alert.child_name}</div>
                  </div>
                </div>
                <button onClick={() => setOpen(false)} className="text-slate-500 hover:text-white"><X className="h-5 w-5" /></button>
              </div>

              <div className="mt-5 rounded-xl border border-red-500/20 bg-red-500/5 p-4 text-[11px] leading-relaxed text-slate-400">
                <span className="font-semibold text-red-300">This is irreversible.</span> Cancelling immediately fires a CAP Cancel payload across SMS, USSD, radio/TV and push, banners the case page with a public retraction, and destroys all citizen-submitted data for this case at once. Use only when the alert is confirmed false.
              </div>

              <div className="mt-5 space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-300">Your Kill Switch authority *</label>
                  <select value={rank} onChange={(e) => setRank(e.target.value)}
                    className="w-full appearance-none rounded-xl border border-line bg-ink/60 px-4 py-3 text-sm text-white focus:border-red-500/50 focus:outline-none">
                    <option value="">Select authorized rank…</option>
                    {KILL_AUTHORITIES.map((r) => <option key={r} value={r}>{r}</option>)}
                  </select>
                  <div className="mt-1.5 text-[10px] text-slate-600">Any other rank is rejected by the grid — attempted misuse is audit-logged.</div>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-300">Public retraction reason * (min 12 chars)</label>
                  <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={3}
                    placeholder="e.g. Investigation confirmed a custody misunderstanding — child is safe, no abduction occurred."
                    className="w-full rounded-xl border border-line bg-ink/60 px-4 py-3 text-sm text-white placeholder:text-slate-600 focus:border-red-500/50 focus:outline-none" />
                </div>
                {error && <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs text-red-300">{error}</div>}
              </div>

              <div className="mt-6 flex items-center justify-between gap-3">
                <button onClick={() => setOpen(false)} className="text-sm font-semibold text-slate-400 hover:text-white">Abort</button>
                <button
                  onClick={() => { if (!armed) { setArmed(true); return; } fire(); }}
                  disabled={busy || !rank || reason.trim().length < 12}
                  className={`flex items-center gap-2 rounded-xl px-6 py-3.5 text-sm font-bold transition disabled:cursor-not-allowed disabled:opacity-40 ${armed ? 'bg-gradient-to-r from-red-600 to-red-500 text-[#ffffff] shadow-[0_0_30px_rgba(239,68,68,0.35)]' : 'border border-red-500/40 bg-red-500/10 text-red-300'}`}
                >
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <OctagonX className="h-4 w-4" />}
                  {armed ? 'CONFIRM — CANCEL ALERT NOW' : 'Arm Kill Switch'}
                </button>
              </div>
              <div className="mt-3 flex items-center gap-1.5 text-center text-[10px] text-slate-600">
                <ShieldAlert className="h-3 w-3" /> Trust is harder to rebuild than code — every cancellation is public, reasoned and permanent.
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
