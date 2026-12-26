import { useEffect, useRef, useState } from 'react';
import { Landmark, Loader2, Send, Users2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { apiFetch } from '../lib/api';
import { AGENCIES } from '../lib/data';
import { timeAgo } from '../lib/format';

const AGENCY_COLORS: Record<string, string> = {
  'NAPTIP': 'text-violet-300 border-violet-500/30 bg-violet-500/10',
  'Nigeria Police Force': 'text-sky-300 border-sky-500/30 bg-sky-500/10',
  'NSCDC': 'text-emerald-300 border-emerald-500/30 bg-emerald-500/10',
  'DSS': 'text-red-300 border-red-500/30 bg-red-500/10',
  'State Emergency Management': 'text-amber-300 border-amber-500/30 bg-amber-500/10',
};

/** Multi-agency per-case coordination: Police, NAPTIP, NSCDC, DSS in one secure channel. */
export default function AgencyChat({ alertId }: { alertId: number }) {
  const { session } = useAuth();
  const token = session?.access_token || '';
  const [messages, setMessages] = useState<any[]>([]);
  const [agency, setAgency] = useState(AGENCIES[0]);
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);

  const load = () => {
    if (!token) return;
    apiFetch<any[]>(`/api/chat?alert_id=${alertId}`, {}, token)
      .then((d) => setMessages(Array.isArray(d) ? d : []))
      .catch(() => {});
  };

  useEffect(() => {
    load();
    const t = setInterval(load, 12000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [alertId, token]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: 'nearest' });
  }, [messages.length]);

  const send = async () => {
    if (!body.trim()) return;
    setBusy(true); setError('');
    try {
      await apiFetch('/api/chat', { method: 'POST', body: JSON.stringify({ alert_id: alertId, agency, body }) }, token);
      setBody('');
      load();
    } catch (e: any) {
      setError(e.message || 'Send failed');
    } finally {
      setBusy(false);
    }
  };

  if (!session) return null;

  return (
    <div className="rounded-2xl border border-line bg-panel">
      <div className="flex items-center gap-2 border-b border-line/60 px-5 py-3.5">
        <Users2 className="h-4 w-4 text-amberx" />
        <h2 className="font-display text-base font-bold text-white">Inter-agency channel</h2>
        <span className="ml-auto flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-widest text-mint">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-mint" /> live sync
        </span>
      </div>

      <div className="max-h-72 space-y-3 overflow-y-auto p-5">
        {messages.length === 0 && (
          <div className="py-6 text-center text-xs text-slate-600">No coordination notes yet — open the channel with a sitrep.</div>
        )}
        {messages.map((m) => (
          <div key={m.id} className="flex gap-3">
            <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${AGENCY_COLORS[m.agency] || 'border-line text-slate-400'}`}>
              <Landmark className="h-3.5 w-3.5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2 text-[10px]">
                <span className={`rounded border px-1.5 py-0.5 font-bold uppercase tracking-wider ${AGENCY_COLORS[m.agency] || 'border-line text-slate-400'}`}>{m.agency}</span>
                <span className="text-slate-500">{m.label}</span>
                <span className="text-slate-600">{timeAgo(m.created_at)}</span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-300">{m.body}</p>
            </div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      <div className="border-t border-line/60 p-4">
        {error && <div className="mb-2 text-[11px] text-red-300">{error}</div>}
        <div className="flex gap-2">
          <select value={agency} onChange={(e) => setAgency(e.target.value)}
            className="w-40 shrink-0 appearance-none rounded-xl border border-line bg-ink/60 px-3 py-2.5 text-[11px] text-white focus:border-amber-500/50 focus:outline-none">
            {AGENCIES.map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
          <input value={body} onChange={(e) => setBody(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && send()}
            placeholder="Post a coordination note…"
            className="w-full rounded-xl border border-line bg-ink/60 px-4 py-2.5 text-xs text-white placeholder:text-slate-600 focus:border-amber-500/50 focus:outline-none" />
          <button onClick={send} disabled={busy || !body.trim()}
            className="flex shrink-0 items-center gap-1.5 rounded-xl bg-amber-500/15 px-4 text-xs font-bold text-amber-300 transition hover:bg-amber-500/25 disabled:opacity-40">
            {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>
    </div>
  );
}
