import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Ban, CheckCircle2, Eye, Gavel, KeyRound, Loader2, ShieldAlert, ShieldCheck, XCircle } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { timeAgo } from '../lib/format';

const REASON_LABELS: Record<string, { label: string; cls: string }> = {
  criteria: { label: 'Criteria gate failed', cls: 'border-amber-500/30 bg-amber-500/10 text-amber-300' },
  fatigue_cap: { label: 'Fatigue cap — override required', cls: 'border-red-500/30 bg-red-500/10 text-red-300' },
};

export default function Transparency() {
  const [rejections, setRejections] = useState<any[]>([]);
  const [funnel, setFunnel] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      apiFetch<any[]>('/api/rejection-log').catch(() => []),
      apiFetch('/api/stats').catch(() => null),
    ]).then(([r, s]) => {
      setRejections(Array.isArray(r) ? r : []);
      setFunnel(s?.funnel || []);
    }).finally(() => setLoading(false));
  }, []);

  const totalTips = funnel.reduce((n, f) => n + (f.name === 'Submitted' ? f.value : 0), 0);

  return (
    <div className="mx-auto max-w-7xl px-4 pb-24 pt-32 sm:px-6">
      <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.25em] text-amberx"><Eye className="h-3.5 w-3.5" /> Radical transparency</div>
      <h1 className="mt-2 font-display text-3xl font-bold text-white sm:text-4xl">The grid shows its work</h1>
      <p className="mt-2 max-w-2xl text-sm text-slate-400">
        Trust fails in the dark. Every blocked alert, every filtered hoax, every override rule — public, inspectable, permanent. No redactions, because no personal data is ever in these logs.
      </p>

      {loading ? (
        <div className="flex justify-center py-24"><Loader2 className="h-8 w-8 animate-spin text-amberx" /></div>
      ) : (
        <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
          {/* rejection log */}
          <div>
            <div className="flex items-center gap-2">
              <Ban className="h-4 w-4 text-red-400" />
              <h2 className="font-display text-lg font-bold text-white">Public rejection log</h2>
              <span className="rounded-full border border-line px-2.5 py-0.5 text-[10px] text-slate-500">{rejections.length} blocks</span>
            </div>
            <p className="mt-1 text-xs text-slate-500">Officials attempted these alerts; the grid refused. Criteria and fatigue failures — with the exact gates that failed.</p>

            <div className="mt-4 space-y-3">
              {rejections.map((r, i) => {
                const meta = REASON_LABELS[r.reason_code] || REASON_LABELS.criteria;
                return (
                  <motion.div key={r.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i * 0.05, 0.3) }}
                    className="rounded-2xl border border-line bg-panel p-4">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono text-[10px] text-slate-500">REJ-{String(r.id).padStart(4, '0')}</span>
                      <span className="text-slate-400">{r.agency}</span>
                      <span className="text-slate-600">·</span>
                      <span className="text-slate-500">{timeAgo(r.created_at)}</span>
                      <span className={`ml-auto rounded border px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider ${meta.cls}`}>{meta.label}</span>
                    </div>
                    <div className="mt-3 space-y-1.5">
                      {(r.gates || []).map((g: any, gi: number) => (
                        <div key={gi} className="flex items-center gap-2 text-[11px]">
                          {g.pass === false
                            ? <XCircle className="h-3.5 w-3.5 shrink-0 text-red-400" />
                            : <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-mint" />}
                          <span className={g.pass === false ? 'text-slate-300' : 'text-slate-600'}>{g.label || g.key}</span>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>

          {/* right column */}
          <div className="space-y-6">
            {/* hoax funnel */}
            <div className="rounded-2xl border border-line bg-panel p-5">
              <div className="flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-amberx" />
                <h2 className="font-display text-base font-bold text-white">Fake-news filter honesty board</h2>
              </div>
              <p className="mt-1 text-[11px] text-slate-500">What happens to the {totalTips} citizen reports currently in the filter:</p>
              <div className="mt-4 space-y-2.5">
                {funnel.map((f) => {
                  const max = Math.max(...funnel.map((x) => x.value), 1);
                  const colors: Record<string, string> = { Submitted: 'bg-slate-500', 'Pending review': 'bg-amber-400', Verified: 'bg-emerald-400', Decisive: 'bg-sky-400', 'Hoax blocked': 'bg-red-400' };
                  return (
                    <div key={f.name}>
                      <div className="mb-1 flex justify-between text-[11px]"><span className="text-slate-400">{f.name}</span><span className="font-mono font-bold text-white">{f.value}</span></div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-line/60">
                        <div className={`h-full rounded-full ${colors[f.name]}`} style={{ width: `${Math.max(4, (f.value / max) * 100)}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="mt-4 rounded-lg border border-line bg-ink/50 p-3 text-[10px] leading-relaxed text-slate-500">
                <span className="font-semibold text-slate-300">How hoaxes are handled:</span> score &lt; 35 is blocked from officer desks but never deleted from the audit trail — reporters dispute wrongful flags from My Tips, and disputes always reach a human.
              </div>
            </div>

            {/* override rules */}
            <div className="rounded-2xl border border-red-500/20 bg-red-500/5 p-5">
              <div className="flex items-center gap-2">
                <KeyRound className="h-4 w-4 text-red-300" />
                <h2 className="font-display text-base font-bold text-white">Emergency Override — abuse prevention</h2>
              </div>
              <ul className="mt-3 space-y-2.5 text-[11px] leading-relaxed text-slate-400">
                {[
                  'Hard cap: 3 blasts per state per rolling week. The 4th attempt is auto-rejected — see the log.',
                  'Override requires dual-key consent: two agency heads (e.g. NPF + NAPTIP) co-sign within 10 minutes.',
                  'Every override fires a post-hoc review within 24h; two failed audits suspend the credential.',
                  'Overrides are logged to the public audit trail — no silent use, ever.',
                ].map((r) => (
                  <li key={r} className="flex gap-2"><ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-300" />{r}</li>
                ))}
              </ul>
            </div>

            {/* dispute */}
            <div className="rounded-2xl border border-line bg-panel p-5">
              <div className="flex items-center gap-2">
                <Gavel className="h-4 w-4 text-sky-300" />
                <h2 className="font-display text-base font-bold text-white">Dispute resolution</h2>
              </div>
              <p className="mt-2 text-[11px] leading-relaxed text-slate-400">
                Model got it wrong? Citizens contest hoax flags from <a href="/my-tips" className="font-semibold text-sky-300 hover:underline">My Tips</a> with one tap. Disputed tips skip the model entirely and go to a human queue, with the dispute itself logged to the audit trail.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
