import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  BadgeCheck, Clock3, ExternalLink, FileCode2, Globe2, Loader2, Newspaper, Radio, RadioTower,
  Rss, Satellite, Siren, Tv, Zap,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { avatarStyle, initials, timeAgo } from '../lib/format';
import { cacheGet, cacheSet } from '../lib/offline';

const TYPE_META: Record<string, { label: string; icon: any; accent: string }> = {
  tv: { label: 'Television', icon: Tv, accent: 'text-sky-300 border-sky-500/25 bg-sky-500/10' },
  radio: { label: 'Radio', icon: Radio, accent: 'text-amber-300 border-amber-500/25 bg-amber-500/10' },
  print: { label: 'Print', icon: Newspaper, accent: 'text-violet-300 border-violet-500/25 bg-violet-500/10' },
  digital: { label: 'Digital native', icon: Globe2, accent: 'text-mint border-mint/25 bg-mint/10' },
};

export default function News() {
  const [wire, setWire] = useState<{ degraded: boolean; gridCasesCovered: number; items: any[] } | null>(null);
  const [stations, setStations] = useState<any[]>([]);
  const [active, setActive] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [cached, setCached] = useState(false);

  useEffect(() => {
    Promise.all([
      apiFetch('/api/news').catch(() => null),
      apiFetch<any[]>('/api/stations').catch(() => []),
      apiFetch<any[]>('/api/alerts?status=active').catch(() => []),
    ])
      .then(([n, s, a]) => {
        if (n) { setWire(n); cacheSet('news-wire', n); }
        const st = Array.isArray(s) ? s : [];
        setStations(st);
        cacheSet('stations', st);
        setActive(Array.isArray(a) ? a : []);
      })
      .catch(() => {})
      .finally(() => {
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    if (!loading) return;
    const w = cacheGet<any>('news-wire');
    const s = cacheGet<any[]>('stations');
    if (w || s) {
      if (w) setWire(w);
      if (s) setStations(s);
      setCached(true);
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const groups = useMemo(() => {
    const g: Record<string, any[]> = { tv: [], radio: [], print: [], digital: [] };
    for (const s of stations) (g[s.type] || (g[s.type] = [])).push(s);
    return g;
  }, [stations]);

  const seen = new Set<string>();
  const dedupStations = (arr: any[]) => arr.filter((s) => (seen.has(s.name) ? false : (seen.add(s.name), true)));

  return (
    <div className="mx-auto max-w-7xl px-4 pb-24 pt-32 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.25em] text-amberx"><Satellite className="h-3.5 w-3.5" /> Media Relay v2</div>
          <h1 className="mt-2 font-display text-3xl font-bold text-white sm:text-4xl">One trigger. Every newsroom in Nigeria.</h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-400">
            When an officer accepts a case, the CAP payload lands in the automation decks of TV tickers, radio read-outs and newsroom CMSs nationwide — Vanguard, Punch, Channels, NTA, BBC Hausa and more — in under four seconds.
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-mint/25 bg-mint/5 px-4 py-2.5 text-[11px] font-semibold text-mint">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-mint" /> {stations.length} partner endpoints live
        </div>
      </div>
      {cached && <div className="mt-3 inline-block rounded-lg border border-sky-500/30 bg-sky-500/10 px-3 py-1.5 text-[11px] text-sky-200">Offline mode — showing last-synced wire</div>}

      {/* live wire */}
      <div className="mt-10 flex flex-wrap items-center gap-3">
        <Rss className="h-5 w-5 text-amberx" />
        <h2 className="font-display text-xl font-bold text-white">Partner wire — ingested live</h2>
        {wire && (
          <span className={`rounded-full border px-3 py-0.5 text-[10px] font-bold ${wire.degraded ? 'border-sky-500/30 bg-sky-500/10 text-sky-300' : 'border-mint/30 bg-mint/10 text-mint'}`}>
            {wire.degraded ? 'GRID DIGEST (feeds unreachable)' : `${wire.gridCasesCovered} active case${wire.gridCasesCovered === 1 ? '' : 's'} in coverage`}
          </span>
        )}
      </div>

      <div className="mt-5 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {loading ? (
          <div className="col-span-full flex justify-center py-16"><Loader2 className="h-7 w-7 animate-spin text-amberx" /></div>
        ) : (
          (wire?.items || []).map((it, i) => (
            <motion.a
              key={i}
              href={it.link === '#' ? undefined : it.link}
              target="_blank"
              rel="noreferrer"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(i * 0.04, 0.35) }}
              className={`group rounded-2xl border p-4 transition hover:-translate-y-0.5 ${it.amber ? 'border-amber-500/30 bg-amber-500/[0.06] hover:border-amber-500/60' : 'border-line bg-panel hover:border-slate-500/50'}`}
            >
              <div className="flex items-center gap-2">
                <span className="rounded border border-line bg-ink/60 px-2 py-0.5 text-[10px] font-bold text-white">{it.source}</span>
                {it.amber && (
                  <span className="flex items-center gap-1 rounded border border-amber-500/40 bg-amber-500/15 px-1.5 py-0.5 text-[8px] font-bold tracking-widest text-amber-300">
                    <Siren className="h-2.5 w-2.5" /> AMBER-LINKED
                  </span>
                )}
                <span className="ml-auto flex items-center gap-1 text-[10px] text-slate-600"><Clock3 className="h-3 w-3" /> {timeAgo(it.published)}</span>
              </div>
              <p className="mt-2.5 line-clamp-3 text-[13px] font-medium leading-snug text-slate-200 group-hover:text-white">{it.title}</p>
              {it.link !== '#' && (
                <span className="mt-2.5 flex items-center gap-1 text-[10px] font-semibold text-slate-500 transition group-hover:text-amber-300">
                  Read at source <ExternalLink className="h-3 w-3" />
                </span>
              )}
            </motion.a>
          ))
        )}
      </div>

      {/* station directory */}
      {(['tv', 'radio', 'print', 'digital'] as const).map((type) => {
        const meta = TYPE_META[type];
        const list = dedupStations(groups[type] || []);
        if (!list.length) return null;
        return (
          <div key={type} className="mt-14">
            <div className="flex items-center gap-3">
              <div className={`flex h-9 w-9 items-center justify-center rounded-lg border ${meta.accent}`}>
                <meta.icon className="h-4 w-4" />
              </div>
              <h2 className="font-display text-xl font-bold text-white">{meta.label}</h2>
              <span className="text-[11px] text-slate-500">{list.length} partner{list.length === 1 ? '' : 's'} · CAP automation wired</span>
            </div>
            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {list.map((s, i) => (
                <motion.div key={`${s.name}-${i}`} initial={{ opacity: 0, y: 14 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: Math.min(i * 0.04, 0.3) }}
                  className="rounded-2xl border border-line bg-panel p-4 transition hover:border-slate-500/50">
                  <div className="flex items-center justify-between">
                    <span className="font-display text-sm font-bold text-white">{s.name}</span>
                    {s.cap_live ? (
                      <span className="flex items-center gap-1 text-[8px] font-bold tracking-widest text-mint"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-mint" /> LIVE</span>
                    ) : (
                      <span className="text-[8px] font-bold tracking-widest text-slate-600">STANDBY</span>
                    )}
                  </div>
                  <div className="mt-1 text-[11px] leading-relaxed text-slate-500">{s.detail}</div>
                  <div className="mt-3 flex items-center justify-between border-t border-line/60 pt-2.5 text-[9px] text-slate-600">
                    <span className="flex items-center gap-1"><Globe2 className="h-3 w-3" /> {s.region}</span>
                    {s.last_blast && <span>blast {timeAgo(s.last_blast)}</span>}
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        );
      })}

      {/* media kits */}
      <div className="mt-14 overflow-hidden rounded-3xl border border-line bg-panel">
        <div className="flex flex-wrap items-center gap-2 border-b border-line bg-ink/40 px-5 py-4">
          <FileCode2 className="h-4 w-4 text-amberx" />
          <h2 className="font-display text-base font-bold text-white">AMBER media kits on air now</h2>
          <span className="ml-auto text-[10px] uppercase tracking-widest text-slate-600">every accepted case ships one automatically</span>
        </div>
        <div className="divide-y divide-line/60">
          {active.length === 0 && <div className="py-10 text-center text-sm text-slate-500">No active blasts — the airwaves are quiet.</div>}
          {active.map((a) => (
            <div key={a.id} className="flex flex-wrap items-center gap-4 px-5 py-4">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl font-display text-xs font-bold text-white" style={avatarStyle(a.child_name)}>
                {initials(a.child_name)}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-white">
                  {a.child_name}, {a.age} <span className="font-mono text-[10px] font-normal text-amber-300">{a.case_code}</span>
                </div>
                <div className="mt-0.5 flex flex-wrap items-center gap-x-3 text-[11px] text-slate-500">
                  <span>{a.last_seen_location}, {a.state}</span>
                  <span className="flex items-center gap-1"><Zap className="h-3 w-3 text-amberx" /> CAP pushed {timeAgo(a.created_at)}</span>
                  <span>{a.radio_stations} broadcast partners carrying</span>
                </div>
              </div>
              <Link to={`/alerts/${a.id}`} className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-2 text-[11px] font-bold text-amber-300 transition hover:bg-amber-500/20">
                View kit
              </Link>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-10 grid gap-3 rounded-3xl border border-line bg-panel p-6 sm:grid-cols-4">
        {[
          { icon: Siren, t: 'Officer accepts', d: 'Check-mark acceptance attests the international gates' },
          { icon: FileCode2, t: 'CAP 1.2 compiled', d: 'Headline, description, geofence, instructions' },
          { icon: RadioTower, t: 'Newsroom decks hit', d: 'Tickers, read-outs, CMS drafts in <4 seconds' },
          { icon: BadgeCheck, t: 'Public airwaves', d: 'TV, radio, print & push carry the case instantly' },
        ].map((s, i) => (
          <div key={i} className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-amber-500/25 bg-amber-500/10"><s.icon className="h-4 w-4 text-amber-300" /></div>
            <div>
              <div className="text-xs font-bold text-white">{s.t}</div>
              <div className="mt-1 text-[10px] leading-relaxed text-slate-500">{s.d}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
