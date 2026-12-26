import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight, BadgeCheck, CheckCircle2, Gavel, Loader2, MessageSquareQuote, Radar, ShieldAlert,
  Star, Trophy, XCircle,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { timeAgo } from '../lib/format';

const STATUS_META: Record<string, { label: string; cls: string; icon: any; blurb: string }> = {
  pending: { label: 'Under AI review', cls: 'border-amber-500/40 bg-amber-500/10 text-amber-300', icon: Radar, blurb: 'The filter is cross-referencing your report against new tips. Corroboration raises it to actionable automatically.' },
  verified: { label: 'Actionable', cls: 'border-mint/40 bg-mint/10 text-mint', icon: CheckCircle2, blurb: 'Cleared the credibility threshold — the case officer has it on their desk right now.' },
  decisive: { label: 'Decisive', cls: 'border-mint/40 bg-mint/15 text-mint', icon: Star, blurb: 'This tip cracked the case. Your Hero Badge is being minted — check the leaderboard.' },
  hoax: { label: 'Flagged as hoax', cls: 'border-red-500/40 bg-red-500/10 text-red-300', icon: XCircle, blurb: 'The fake-news filter blocked this from reaching officers. Think it got it wrong? Dispute below for a human re-review.' },
  duplicate: { label: 'Duplicate', cls: 'border-sky-500/40 bg-sky-500/10 text-sky-300', icon: MessageSquareQuote, blurb: 'Merged with an identical report — still counts toward corroboration.' },
};

export default function MyTips() {
  const [tips, setTips] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [ids, setIds] = useState<number[]>([]);
  const [disputing, setDisputing] = useState<number | null>(null);
  const [note, setNote] = useState('');

  const load = (idList: number[]) => {
    if (!idList.length) { setLoading(false); return; }
    apiFetch<any[]>(`/api/sightings?ids=${idList.join(',')}`)
      .then((d) => setTips(Array.isArray(d) ? d : []))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const saved: number[] = JSON.parse(localStorage.getItem('alertng-my-tip-ids') || '[]');
    setIds(saved);
    load(saved);
    const t = setInterval(() => load(JSON.parse(localStorage.getItem('alertng-my-tip-ids') || '[]')), 30000);
    return () => clearInterval(t);
  }, []);

  const dispute = async (id: number) => {
    setDisputing(id); setNote('');
    try {
      await apiFetch('/api/sightings', { method: 'PUT', body: JSON.stringify({ id, action: 'dispute' }) });
      setNote('Re-review requested — an officer (not the model) will look at this tip again.');
      load(ids);
    } catch (e: any) {
      setNote(e.message || 'Dispute failed');
    } finally {
      setDisputing(null);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 pb-24 pt-32 sm:px-6">
      <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.25em] text-amberx"><Trophy className="h-3.5 w-3.5" /> Feedback loop</div>
      <h1 className="mt-2 font-display text-3xl font-bold text-white">My tips</h1>
      <p className="mt-2 text-sm text-slate-400">
        Every tip you file leaves a receipt on this device. Watch it move through the filter — actionable, hoax, disputed, decisive — and read officer notes in real time.
      </p>

      {note && <div className="mt-5 rounded-xl border border-mint/30 bg-mint/10 px-4 py-3 text-xs text-mint">{note}</div>}

      <div className="mt-8 space-y-4">
        {loading ? (
          <div className="flex justify-center py-16"><Loader2 className="h-7 w-7 animate-spin text-amberx" /></div>
        ) : tips.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-line bg-panel py-16 text-center">
            <BadgeCheck className="mx-auto h-8 w-8 text-slate-600" />
            <div className="mt-3 text-sm text-slate-400">No tips filed from this device yet</div>
            <Link to="/report" className="mt-4 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 px-5 py-3 text-sm font-bold text-[#1a1205]">
              File your first tip <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          tips.map((s) => {
            const meta = STATUS_META[s.status] || STATUS_META.pending;
            const officerNotes = (Array.isArray(s.ai_flags) ? s.ai_flags : []).filter((f: any) => f.officer);
            return (
              <motion.div key={s.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
                className="rounded-2xl border border-line bg-panel p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs text-amber-300">{s.case_code}</span>
                  <span className="text-xs text-slate-500">{s.location}</span>
                  <span className="text-[11px] text-slate-600">{timeAgo(s.created_at)}</span>
                  <span className={`ml-auto flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold ${meta.cls}`}>
                    <meta.icon className="h-3 w-3" /> {meta.label}
                  </span>
                </div>
                <p className="mt-2.5 text-xs leading-relaxed text-slate-400">{s.description}</p>
                <p className="mt-2 text-[11px] italic leading-relaxed text-slate-600">{meta.blurb}</p>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <span className={`rounded-lg border px-2 py-1 font-mono text-[10px] font-bold ${s.credibility_score >= 68 ? 'border-mint/30 bg-mint/10 text-mint' : s.credibility_score < 35 ? 'border-red-500/30 bg-red-500/10 text-red-400' : 'border-amber-500/30 bg-amber-500/10 text-amber-300'}`}>
                    AI score {s.credibility_score}/100
                  </span>
                  <Link to={`/alerts/${s.alert_id}`} className="text-[11px] font-semibold text-sky-300 hover:underline">Open case file</Link>
                  {s.status === 'hoax' && (
                    <button onClick={() => dispute(s.id)} disabled={disputing === s.id}
                      className="ml-auto flex items-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-500/10 px-3 py-1.5 text-[11px] font-bold text-sky-300 transition hover:bg-sky-500/20 disabled:opacity-50">
                      {disputing === s.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <Gavel className="h-3 w-3" />} Dispute this flag
                    </button>
                  )}
                </div>

                {officerNotes.length > 0 && (
                  <div className="mt-3 space-y-1.5 border-t border-line/60 pt-3">
                    {officerNotes.map((f: any, i: number) => (
                      <div key={i} className="flex items-start gap-2 rounded-lg border border-sky-500/20 bg-sky-500/5 px-3 py-2 text-[11px] text-sky-200">
                        <ShieldAlert className="mt-0.5 h-3 w-3 shrink-0" /> {f.text}
                      </div>
                    ))}
                  </div>
                )}
              </motion.div>
            );
          })
        )}
      </div>

      <div className="mt-8 rounded-2xl border border-line bg-panel p-5 text-center text-xs text-slate-500">
        Tracking a missing-person case instead? <Link to="/submit#tracker" className="font-semibold text-amber-300 hover:underline">Open the case tracker</Link>
      </div>
    </div>
  );
}
