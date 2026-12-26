import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  BadgeCheck, BookOpenCheck, Camera, Car, Clock3, GraduationCap, HeartHandshake, Loader2,
  MapPin, Megaphone, MessageCircle, ShieldCheck, Siren, Users, Vote,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { avatarStyle, dateFmt, initials, purgeCountdown, victimPhoto } from '../lib/format';
import { cacheGet, cacheSet } from '../lib/offline';

const ICONS: Record<string, any> = {
  shield: ShieldCheck, clock: Clock3, camera: Camera, users: Users, megaphone: Megaphone,
  car: Car, graduation: GraduationCap, heart: HeartHandshake, vote: Vote, siren: Siren,
};

export default function Community() {
  const [found, setFound] = useState<any[]>([]);
  const [tips, setTips] = useState<any[]>([]);
  const [leaders, setLeaders] = useState<any[]>([]);
  const [casts, setCasts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [cached, setCached] = useState(false);

  useEffect(() => {
    apiFetch<any[]>('/api/leaders').then((d) => setLeaders(Array.isArray(d) ? d : [])).catch(() => {});
    apiFetch<any[]>('/api/broadcasts').then((d) => setCasts(Array.isArray(d) ? d : [])).catch(() => {});
    Promise.all([apiFetch<any[]>('/api/alerts?status=found'), apiFetch<any[]>('/api/safety-tips')])
      .then(([a, s]) => {
        setFound(Array.isArray(a) ? a : []);
        setTips(Array.isArray(s) ? s : []);
        cacheSet('found', a);
        cacheSet('safety-tips', s);
      })
      .catch(() => {
        const a = cacheGet<any[]>('found');
        const s = cacheGet<any[]>('safety-tips');
        if (a) setFound(a);
        if (s) setTips(s);
        setCached(true);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="mx-auto max-w-7xl px-4 pb-24 pt-32 sm:px-6">
      <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.25em] text-mint"><Users className="h-3.5 w-3.5" /> Community wire · news feed</div>
      <h1 className="mt-2 font-display text-3xl font-bold text-white sm:text-4xl">The neighbourhood that watches back</h1>
      <p className="mt-2 max-w-2xl text-sm text-slate-400">
        Every resolved case below was closed by citizens like you — a fruit seller in Sango, a checkpoint vigilante in Gwadabawa, a bus driver on the Uselu road. Learn the drills that make them fast.
      </p>
      {cached && <div className="mt-3 inline-block rounded-lg border border-sky-500/30 bg-sky-500/10 px-3 py-1.5 text-[11px] text-sky-200">Offline mode — showing last-synced data</div>}

      <Link to="/chat" className="group mt-6 flex flex-wrap items-center gap-4 rounded-2xl border border-emerald-500/25 bg-gradient-to-r from-emerald-500/10 via-panel to-panel p-5 transition hover:border-emerald-400/50">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-600 glow-mint">
          <MessageCircle className="h-6 w-6 text-[#03211a]" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-display text-base font-bold text-white">Watch Chat is live</span>
          <span className="mt-0.5 block text-xs text-slate-400">Verified handles, official rooms and neighbour-made groups — talk to watchers across the federation in real time.</span>
        </span>
        <span className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-500 px-5 py-2.5 text-xs font-bold text-[#03211a] transition group-hover:brightness-110">
          Enter a room <span className="transition-transform group-hover:translate-x-0.5">→</span>
        </span>
      </Link>

      {/* resolution broadcasts */}
      {casts.length > 0 && (
        <div className="mt-8 space-y-2.5">
          {casts.slice(0, 3).map((b) => (
            <div key={b.id} className="flex items-start gap-3 rounded-2xl border border-mint/25 bg-mint/5 px-5 py-4">
              <Megaphone className="mt-0.5 h-4 w-4 shrink-0 text-mint" />
              <div>
                <span className="rounded bg-mint/15 px-2 py-0.5 text-[9px] font-bold uppercase tracking-widest text-mint">Resolution broadcast</span>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">{b.message}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-24"><Loader2 className="h-8 w-8 animate-spin text-amberx" /></div>
      ) : (
        <>
          {/* resolved */}
          <div className="mt-10 flex items-center gap-3">
            <BadgeCheck className="h-5 w-5 text-mint" />
            <h2 className="font-display text-xl font-bold text-white">Recovered</h2>
            <span className="rounded-full border border-mint/30 bg-mint/10 px-3 py-0.5 text-[11px] font-bold text-mint">{found.length} happy endings</span>
          </div>

          <div className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {found.map((a, i) => {
              const purge = purgeCountdown(a.found_at);
              return (
                <motion.div key={a.id} initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.07 }}
                  className="group relative overflow-hidden rounded-2xl border border-mint/20 bg-panel p-5 transition hover:border-mint/50">
                  <div className="absolute -right-6 -top-6 h-20 w-20 rounded-full bg-mint/10 blur-2xl" />
                  <div className="flex items-center gap-3">
                    {victimPhoto(a) ? (
                      <img src={victimPhoto(a)!} alt={a.child_name} className="h-12 w-12 rounded-xl object-cover ring-1 ring-mint/30" loading="lazy" />
                    ) : (
                      <div className="flex h-12 w-12 items-center justify-center rounded-xl font-display text-sm font-bold text-[#ffffff]" style={avatarStyle(a.child_name)}>
                        {initials(a.child_name)}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 font-display text-sm font-bold text-white">
                        {a.child_name}, {a.age}
                        <span className="rounded border border-mint/40 bg-mint/10 px-1.5 py-0.5 text-[8px] font-bold tracking-widest text-mint">RECOVERED</span>
                      </div>
                      <div className="flex items-center gap-1 text-[11px] text-slate-500"><MapPin className="h-3 w-3" /> {a.state}</div>
                    </div>
                  </div>
                  <p className="mt-3 line-clamp-4 text-xs leading-relaxed text-slate-400">{a.description}</p>
                  <div className="mt-4 flex items-center justify-between border-t border-line/60 pt-3 text-[10px] text-slate-600">
                    <span>{a.found_at ? `Recovered ${dateFmt(a.found_at)}` : 'Recovered'}</span>
                    <span className={`flex items-center gap-1 font-semibold ${purge.done ? 'text-mint' : 'text-amber-300'}`}>
                      <ShieldCheck className="h-3 w-3" /> {purge.done ? 'Citizen data purged' : `Purge in ${purge.label}`}
                    </span>
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* green-badge leaders */}
          <div className="mt-14 flex items-center gap-3">
            <ShieldCheck className="h-5 w-5 text-mint" />
            <h2 className="font-display text-xl font-bold text-white">Green-Badge leaders</h2>
            <span className="text-[11px] text-slate-500">verified chiefs, Iyaloja, imams, pastors and union heads — the trust layer under the grid</span>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {leaders.map((l, i) => (
              <motion.div key={l.id} initial={{ opacity: 0, y: 14 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.05 }}
                className="rounded-2xl border border-mint/20 bg-panel p-4">
                <div className="flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-mint/15">
                    <BadgeCheck className="h-3.5 w-3.5 text-mint" />
                  </span>
                  <span className="rounded bg-mint/10 px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-widest text-mint">green badge</span>
                  <span className="ml-auto font-mono text-[10px] text-slate-500">{l.tips} tips</span>
                </div>
                <div className="mt-3 text-sm font-semibold text-white">{l.name}</div>
                <div className="text-[10px] text-slate-500">{l.title}</div>
                <div className="mt-1 flex items-center gap-1 text-[10px] text-slate-600"><MapPin className="h-3 w-3" />{l.lga}, {l.state}</div>
              </motion.div>
            ))}
          </div>

          {/* safety tips */}
          <div className="mt-14 flex items-center gap-3">
            <BookOpenCheck className="h-5 w-5 text-amberx" />
            <h2 className="font-display text-xl font-bold text-white">Safety drills</h2>
            <span className="text-[11px] text-slate-500">rehearse these with your household</span>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {tips.map((t, i) => {
              const Icon = ICONS[t.icon] || ShieldCheck;
              return (
                <motion.div key={t.id} initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.05 }}
                  className="rounded-2xl border border-line bg-panel p-5 transition hover:border-amber-500/30">
                  <div className="flex items-center justify-between">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-amber-500/25 bg-amber-500/10">
                      <Icon className="h-4 w-4 text-amber-300" />
                    </div>
                    <span className="rounded border border-line px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-widest text-slate-500">{t.category}</span>
                  </div>
                  <h3 className="mt-3 font-display text-sm font-bold text-white">{t.title}</h3>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500">{t.body}</p>
                </motion.div>
              );
            })}
          </div>

          <div className="mt-14 overflow-hidden rounded-3xl border border-amber-500/20 bg-gradient-to-r from-panel2 to-panel p-8 text-center">
            <h2 className="font-display text-2xl font-bold text-white">The network only works if you do</h2>
            <p className="mx-auto mt-2 max-w-xl text-sm text-slate-400">One credible tip moves a recovery clock from days to hours. Keep your notification radius wide and your eyes up.</p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <Link to="/report" className="rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 px-6 py-3 text-sm font-bold text-[#1a1205] transition hover:brightness-110">Report a sighting</Link>
              <Link to="/alerts" className="rounded-xl border border-line px-6 py-3 text-sm font-semibold text-white transition hover:border-amber-500/40">See active alerts</Link>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
