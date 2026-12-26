import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowDownToLine, ArrowUpFromLine, ChevronDown, FileCode2, Globe2, Loader2, RefreshCw,
  Route, ShieldCheck, TowerControl, Briefcase,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { timeAgo } from '../lib/format';
import { useAuth } from '../contexts/AuthContext';
import { Link } from 'react-router-dom';

const SOURCES = [
  { name: 'US IPAWS', desc: 'FEMA Integrated Public Alert & Warning System', status: 'linked' },
  { name: 'EU-ALERT', desc: 'European AMBER Alert cooperative', status: 'linked' },
  { name: 'AMBER Intl', desc: 'AMBER Alert International network', status: 'linked' },
  { name: 'UK NCA', desc: 'Child Rescue Alert scheme', status: 'linked' },
  { name: 'Ghana GIS', desc: 'Ghana Police missing-child desk', status: 'linked' },
];

export default function GlobalFeed() {
  const { session } = useAuth();
  const [feeds, setFeeds] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [openId, setOpenId] = useState<number | null>(null);
  const [view, setView] = useState<'cap' | 'raw'>('cap');
  const [error, setError] = useState('');

  const load = () => {
    apiFetch<any[]>('/api/global-feeds')
      .then((d) => setFeeds(Array.isArray(d) ? d : []))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, []);

  const sync = async () => {
    if (!session) { setError('Sign in as an official to pull partner feeds.'); return; }
    setSyncing(true); setError('');
    try {
      await apiFetch('/api/global-feeds', { method: 'POST', body: JSON.stringify({ action: 'simulate' }) }, session.access_token);
      load();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSyncing(false);
    }
  };

  const inbound = feeds.filter((f) => f.direction !== 'outbound');
  const outbound = feeds.filter((f) => f.direction === 'outbound');

  return (
    <div className="mx-auto max-w-7xl px-4 pb-24 pt-32 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.25em] text-amberx"><Globe2 className="h-3.5 w-3.5" /> Adapter Layer v2.1</div>
          <h1 className="mt-2 font-display text-3xl font-bold text-white sm:text-4xl">The World Feed</h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-400">
            Every partner dialect — FEMA JSON, EU XML, German amtliche Warnmeldung — normalized to strict OASIS CAP 1.2, correlated against Nigerian cases, and routed cross-border when a corridor is flagged.
          </p>
        </div>
        <button onClick={sync} disabled={syncing}
          className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 px-5 py-3 text-sm font-bold text-[#1a1205] transition hover:brightness-110 disabled:opacity-50">
          {syncing ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
          {syncing ? 'Pulling partner feeds…' : 'Sync feeds now'}
        </button>
      </div>

      {error && <div className="mt-5 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">{error}</div>}

      {/* source grid */}
      <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {SOURCES.map((s) => (
          <div key={s.name} className={`rounded-2xl border p-4 ${s.status === 'linked' ? 'border-line bg-panel' : 'border-dashed border-line bg-panel/40'}`}>
            <div className="flex items-center justify-between">
              <TowerControl className={`h-4 w-4 ${s.status === 'linked' ? 'text-mint' : 'text-slate-600'}`} />
              <span className={`flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-widest ${s.status === 'linked' ? 'text-mint' : 'text-slate-600'}`}>
                {s.status === 'linked' && <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-mint" />}{s.status}
              </span>
            </div>
            <div className="mt-3 font-display text-sm font-bold text-white">{s.name}</div>
            <div className="mt-1 text-[10px] leading-relaxed text-slate-500">{s.desc}</div>
          </div>
        ))}
      </div>

      {/* pipeline explainer */}
      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        {[
          { icon: ArrowDownToLine, t: '1 · Ingest', d: 'Webhooks + polling pull partner payloads the moment they publish.' },
          { icon: FileCode2, t: '2 · Normalize', d: 'Schema maps convert each dialect into OASIS CAP 1.2 with full audit trail.' },
          { icon: Route, t: '3 · Route', d: 'Corridor logic cross-matches active NG cases and forwards handoffs via partner APIs.' },
        ].map((p) => (
          <div key={p.t} className="flex items-start gap-3 rounded-2xl border border-line bg-panel p-5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-amber-500/25 bg-amber-500/10"><p.icon className="h-4 w-4 text-amber-300" /></div>
            <div>
              <div className="text-sm font-bold text-white">{p.t}</div>
              <div className="mt-1 text-[11px] leading-relaxed text-slate-500">{p.d}</div>
            </div>
          </div>
        ))}
      </div>

      {/* feed */}
      <div className="mt-10">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-white">Feed transactions <span className="ml-1 font-mono text-sm text-slate-500">({feeds.length})</span></h2>
          <div className="flex items-center gap-2 text-[10px] uppercase tracking-widest text-slate-500">
            <span className="flex items-center gap-1.5"><ArrowDownToLine className="h-3 w-3 text-sky-400" /> {inbound.length} inbound</span>
            <span>·</span>
            <span className="flex items-center gap-1.5"><ArrowUpFromLine className="h-3 w-3 text-mint" /> {outbound.length} outbound</span>
          </div>
        </div>

        <div className="mt-4 space-y-3">
          {loading ? (
            <div className="flex justify-center py-16"><Loader2 className="h-7 w-7 animate-spin text-amberx" /></div>
          ) : feeds.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-line bg-panel py-16 text-center text-sm text-slate-500">No feed transactions yet — hit sync to pull partner alerts.</div>
          ) : (
            feeds.map((f, i) => {
              const open = openId === f.id;
              const out = f.direction === 'outbound';
              return (
                <motion.div key={f.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i * 0.04, 0.3) }}
                  className="overflow-hidden rounded-2xl border border-line bg-panel">
                  <button onClick={() => { setOpenId(open ? null : f.id); }} className="flex w-full flex-wrap items-center gap-4 p-5 text-left">
                    <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${out ? 'border-mint/25 bg-mint/10' : 'border-sky-500/25 bg-sky-500/10'}`}>
                      {out ? <ArrowUpFromLine className="h-5 w-5 text-mint" /> : <ArrowDownToLine className="h-5 w-5 text-sky-300" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-white">{f.child_name}, {f.age}</span>
                        <span className="text-[11px] text-slate-500">{f.country}</span>
                        {out && <span className="flex items-center gap-1 rounded border border-mint/30 bg-mint/10 px-1.5 py-0.5 text-[9px] font-bold text-mint"><Briefcase className="h-2.5 w-2.5" /> HANDOFF</span>}
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 font-mono text-[10px] text-slate-500">
                        <span>{f.source}</span>
                        <span className="text-slate-700">·</span><span>{f.external_id}</span>
                        <span className="text-slate-700">·</span><span>{timeAgo(f.received_at)}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="hidden items-center gap-2 font-mono text-[10px] sm:flex">
                        <span className="rounded bg-sky-500/10 px-2 py-1 text-sky-300">RECEIVED</span>
                        <ChevronDown className="h-3 w-3 -rotate-90 text-slate-600" />
                        <span className="rounded bg-amber-500/10 px-2 py-1 text-amber-300">NORMALIZED</span>
                        <ChevronDown className="h-3 w-3 -rotate-90 text-slate-600" />
                        <span className={`rounded px-2 py-1 ${f.status === 'routed' ? 'bg-mint/10 text-mint' : 'bg-line/60 text-slate-500'}`}>{f.status === 'routed' ? `ROUTED → ${f.forwarded_to}` : 'HELD'}</span>
                      </div>
                      <ChevronDown className={`h-4 w-4 text-slate-500 transition-transform ${open ? 'rotate-180' : ''}`} />
                    </div>
                  </button>

                  <AnimatePresence>
                    {open && (
                      <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="overflow-hidden">
                        <div className="border-t border-line/60 p-5">
                          <div className="mb-3 flex items-center justify-between">
                            <span className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-slate-500"><ShieldCheck className="h-3.5 w-3.5 text-mint" /> {out ? 'Outbound CAP payload' : 'Dialect ↔ normalized comparison'}</span>
                            {!out && (
                              <div className="flex gap-1 rounded-lg border border-line p-0.5">
                                {(['raw', 'cap'] as const).map((v) => (
                                  <button key={v} onClick={() => setView(v)} className={`rounded-md px-3 py-1 text-[10px] font-bold uppercase tracking-wider transition ${view === v ? 'bg-amber-500/15 text-amber-300' : 'text-slate-500'}`}>
                                    {v === 'raw' ? 'Raw source' : 'CAP 1.2'}
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                          {out ? (
                            <pre className="cap-pre max-h-72 overflow-auto rounded-xl border border-mint/20 bg-[#04101f] p-4 text-slate-400">{f.cap_xml}</pre>
                          ) : view === 'raw' ? (
                            <pre className="cap-pre max-h-72 overflow-auto rounded-xl border border-sky-500/20 bg-[#04101f] p-4 text-sky-200/80">{f.raw_payload}</pre>
                          ) : (
                            <pre className="cap-pre max-h-72 overflow-auto rounded-xl border border-amber-500/20 bg-[#04101f] p-4 text-slate-400">{f.cap_xml}</pre>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              );
            })
          )}
        </div>
      </div>

      <p className="mt-8 text-center text-[11px] text-slate-600">
        Routing is fire-and-forget once authorized from the <Link to="/dashboard" className="text-amber-300 hover:underline">command console</Link> — every handoff is logged here with its full CAP payload.
      </p>
    </div>
  );
}
