import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { FileCode2, Loader2, Radio, Rss, Satellite, Signal, TowerControl, Tv, Zap } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { cacheGet, cacheSet } from '../lib/offline';
import { initials, timeAgo } from '../lib/format';

interface Station {
  id: number;
  name: string;
  type: 'radio' | 'tv';
  detail: string;
  region: string;
  cap_live: boolean;
  last_blast: string | null;
}

function StationCard({ s, i }: { s: Station; i: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ delay: Math.min(i * 0.04, 0.4) }}
      className="group rounded-2xl border border-line bg-panel p-5 transition hover:border-sky-500/40"
    >
      <div className="flex items-start gap-3">
        <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl font-display text-xs font-bold text-[#ffffff] ${s.type === 'tv' ? 'bg-gradient-to-br from-violet-500 to-purple-700' : 'bg-gradient-to-br from-sky-500 to-cyan-700'}`}>
          {initials(s.name)}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <h3 className="truncate font-display text-sm font-bold text-white">{s.name}</h3>
            {s.type === 'tv' ? <Tv className="h-3.5 w-3.5 shrink-0 text-violet-300" /> : <Radio className="h-3.5 w-3.5 shrink-0 text-sky-300" />}
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500">{s.detail}</div>
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between border-t border-line/60 pt-3 text-[10px]">
        <span className="text-slate-500">{s.region}</span>
        {s.cap_live ? (
          <span className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-mint">
            <span className="relative flex h-1.5 w-1.5"><span className="absolute h-full w-full animate-ping rounded-full bg-mint" /><span className="relative h-1.5 w-1.5 rounded-full bg-mint" /></span>
            CAP live
          </span>
        ) : (
          <span className="font-bold uppercase tracking-wider text-slate-600">standby</span>
        )}
      </div>
      <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-600">
        <span>Last blast</span>
        <span className="font-mono text-slate-400">{s.last_blast ? timeAgo(s.last_blast) : '—'}</span>
      </div>
    </motion.div>
  );
}

export default function Broadcast() {
  const [stations, setStations] = useState<Station[]>([]);
  const [loading, setLoading] = useState(true);
  const [cached, setCached] = useState(false);

  useEffect(() => {
    apiFetch<Station[]>('/api/stations')
      .then((d) => { const arr = Array.isArray(d) ? d : []; setStations(arr); cacheSet('stations', arr); })
      .catch(() => {
        const c = cacheGet<Station[]>('stations');
        if (c) { setStations(c); setCached(true); }
      })
      .finally(() => setLoading(false));
  }, []);

  const radio = useMemo(() => stations.filter((s) => s.type === 'radio'), [stations]);
  const tv = useMemo(() => stations.filter((s) => s.type === 'tv'), [stations]);
  const live = stations.filter((s) => s.cap_live).length;

  return (
    <div className="mx-auto max-w-7xl px-4 pb-24 pt-32 sm:px-6">
      <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.25em] text-sky-300"><Satellite className="h-3.5 w-3.5" /> Media integration layer</div>
      <h1 className="mt-2 font-display text-3xl font-bold text-white sm:text-4xl">The Broadcast Grid</h1>
      <p className="mt-2 max-w-2xl text-sm text-slate-400">
        {stations.length} of Nigeria's biggest radio and TV news stations wired directly into the alerting layer. One CAP 1.2 payload drops straight into playout automation — presenters read it out within seconds, in English, Hausa, Igbo, Yorùbá and Pidgin.
      </p>
      {cached && <div className="mt-3 inline-block rounded-lg border border-sky-500/30 bg-sky-500/10 px-3 py-1.5 text-[11px] text-sky-200">Offline mode — showing last-synced data</div>}

      <div className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-line bg-panel p-5">
          <div className="flex items-center justify-between">
            <span className="font-display text-2xl font-bold text-white">{stations.length}</span>
            <TowerControl className="h-5 w-5 text-sky-300" />
          </div>
          <div className="mt-1 text-[11px] font-medium uppercase tracking-widest text-slate-500">Partner stations</div>
        </div>
        <div className="rounded-2xl border border-mint/25 bg-mint/5 p-5">
          <div className="flex items-center justify-between">
            <span className="font-display text-2xl font-bold text-white">{live}</span>
            <Signal className="h-5 w-5 text-mint" />
          </div>
          <div className="mt-1 text-[11px] font-medium uppercase tracking-widest text-mint/80">CAP endpoints live</div>
        </div>
        <div className="rounded-2xl border border-line bg-panel p-5">
          <div className="flex items-center justify-between">
            <span className="font-display text-2xl font-bold text-white">{radio.length}</span>
            <Radio className="h-5 w-5 text-sky-300" />
          </div>
          <div className="mt-1 text-[11px] font-medium uppercase tracking-widest text-slate-500">Radio networks</div>
        </div>
        <div className="rounded-2xl border border-line bg-panel p-5">
          <div className="flex items-center justify-between">
            <span className="font-display text-2xl font-bold text-white">{tv.length}</span>
            <Tv className="h-5 w-5 text-violet-300" />
          </div>
          <div className="mt-1 text-[11px] font-medium uppercase tracking-widest text-slate-500">TV networks</div>
        </div>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        {[
          { icon: FileCode2, t: 'CAP straight to playout', d: 'Stations receive a signed CAP 1.2 XML over HTTPS — no retyping, no phone calls, no delay.' },
          { icon: Zap, t: 'Seconds to air', d: 'Automation decks interrupt programming with a ticker within ~3 seconds of authorization.' },
          { icon: Rss, t: 'Five-language read-out', d: 'Localized scripts accompany every payload so presenters read accurate text in every major language.' },
        ].map((f) => (
          <div key={f.t} className="flex items-start gap-3 rounded-2xl border border-line bg-panel p-5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-sky-500/25 bg-sky-500/10"><f.icon className="h-4 w-4 text-sky-300" /></div>
            <div>
              <div className="text-sm font-bold text-white">{f.t}</div>
              <div className="mt-1 text-[11px] leading-relaxed text-slate-500">{f.d}</div>
            </div>
          </div>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-sky-300" /></div>
      ) : (
        <>
          <div className="mt-12 flex items-center gap-3">
            <Radio className="h-5 w-5 text-sky-300" />
            <h2 className="font-display text-xl font-bold text-white">Radio</h2>
            <span className="text-[11px] text-slate-500">Nigeria's most trusted medium — 70% reach</span>
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {radio.map((s, i) => <StationCard key={s.id} s={s} i={i} />)}
          </div>

          <div className="mt-12 flex items-center gap-3">
            <Tv className="h-5 w-5 text-violet-300" />
            <h2 className="font-display text-xl font-bold text-white">Television</h2>
            <span className="text-[11px] text-slate-500">full-screen child profile + photo within seconds</span>
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {tv.map((s, i) => <StationCard key={s.id} s={s} i={i} />)}
          </div>
        </>
      )}
    </div>
  );
}
