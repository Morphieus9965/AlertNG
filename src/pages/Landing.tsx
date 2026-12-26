import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight, BadgeCheck, Bell, Building2, Camera, ChevronRight, CircleDollarSign, Eye, FilePlus2, Fingerprint,
  Globe2, Handshake, Hash, Languages, Loader2, Lock, MapPin, MessageCircle, MessageSquare, Mic, Phone,
  Radio, ScanFace, Satellite, ShieldCheck, Siren, Smartphone, Trophy, Users, WifiOff, Zap,
} from 'lucide-react';
import { useLanguage } from '../lib/i18n';
import { apiFetch } from '../lib/api';
import { timeAgo } from '../lib/format';
import MapReveal from '../components/MapReveal';
import Stat from '../components/Stat';
import GetAlerted from '../components/GetAlerted';
import PhoneMockup from '../components/PhoneMockup';
import StoreBadges from '../components/StoreBadges';
import Faq from '../components/Faq';

/* ---------------- USSD simulator ---------------- */
type UssdNode = { text: string; options?: { label: string; next: string }[]; end?: boolean };

function buildUssdFlow(active: any[]): Record<string, UssdNode> {
  const a = active[0];
  const latestText = a
    ? `AMBER ALERT (${a.state}):\n${a.child_name}, ${a.age}${a.gender || ''}. ${a.clothing}. Vehicle: ${a.vehicle || 'unknown'}.\nCall 112 or reply with a location if seen.`
    : 'No active alerts in your area.\nThe grid is quiet right now — dial any time for the newest case.';
  return {
    start: {
      text: 'AlertNG *347#\n1. Latest alert in my area\n2. Report a sighting\n3. My Hero Badge\n0. Exit',
      options: [
        { label: '1', next: 'latest' },
        { label: '2', next: 'report' },
        { label: '3', next: 'badge' },
      ],
    },
    latest: {
      text: latestText,
      options: [{ label: 'Back', next: 'start' }],
    },
    report: {
      text: 'Describe the sighting by voice or SMS (max 160 chars).\nYour identity stays encrypted.',
      options: [{ label: 'Send', next: 'sent' }],
    },
    sent: {
      text: 'Received and scored by the AI credibility filter.\nForwarded to the nearest command desk.\nYour tracking reference arrives by SMS.',
      options: [{ label: 'Done', next: 'start' }],
      end: true,
    },
    badge: {
      text: 'No Hero Badge on this number yet.\nVerified tips that help recover a child earn points.',
      options: [{ label: 'Back', next: 'start' }],
    },
  };
}

function UssdSimulator() {
  const [node, setNode] = useState<string | null>(null);
  const [dialed, setDialed] = useState('');
  const [liveAlerts, setLiveAlerts] = useState<any[]>([]);
  useEffect(() => {
    apiFetch<any[]>('/api/alerts?status=active').then((d) => setLiveAlerts(Array.isArray(d) ? d : [])).catch(() => {});
  }, []);
  const FLOW = buildUssdFlow(liveAlerts);
  const current = node ? FLOW[node] : null;

  const dial = () => {
    setDialed('');
    setNode('start');
    const code = '*347#';
    code.split('').forEach((c, i) => setTimeout(() => setDialed((d) => d + c), 120 * (i + 1)));
  };

  return (
    <div className="relative mx-auto w-full max-w-[300px]">
      <div className="rounded-[2rem] border border-line bg-[#070d1c] p-3 shadow-[0_20px_80px_rgba(0,0,0,0.6)]">
        <div className="rounded-[1.6rem] border border-line/70 bg-gradient-to-b from-[#0a1326] to-[#060b18] p-4">
          <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-line" />
          <div className="min-h-[260px] rounded-xl bg-[#04101f] p-4 font-mono text-[11px] leading-relaxed">
            {!node ? (
              <div className="flex h-[240px] flex-col items-center justify-center gap-3 text-center">
                <Hash className="h-7 w-7 text-slate-600" />
                <div className="text-slate-500">Works on any phone.\nNo internet. No smartphone. No app.</div>
              </div>
            ) : (
              <div className="whitespace-pre-wrap text-emerald-300/90">
                <span className="text-slate-500">{dialed !== '*347#' ? dialed : 'CONNECTED · MTN NG\n'}</span>
                {current?.text}
              </div>
            )}
          </div>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            {!node ? (
              <button onClick={dial} className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 py-2.5 text-xs font-bold text-[#1a1205]">
                <Phone className="h-3.5 w-3.5" /> DIAL *347#
              </button>
            ) : (
              <>
                {current?.options?.map((o) => (
                  <button
                    key={o.label}
                    onClick={() => setNode(o.next)}
                    className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-2 font-mono text-xs font-bold text-amber-300 transition hover:bg-amber-500/20"
                  >
                    {o.label}
                  </button>
                ))}
                <button onClick={() => setNode(null)} className="rounded-lg border border-line px-4 py-2 font-mono text-xs text-slate-500 transition hover:text-white">END</button>
              </>
            )}
          </div>
        </div>
      </div>
      <div className="absolute -right-6 top-10 hidden rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[10px] font-semibold text-amber-300 md:block">
        9ja's 120M feature phones = covered
      </div>
      <div className="absolute -left-8 bottom-16 hidden rounded-xl border border-mint/30 bg-mint/10 px-3 py-2 text-[10px] font-semibold text-mint md:block">
        Zero data required
      </div>
    </div>
  );
}

/* ---------------- page ---------------- */

const GATES = [
  { icon: Users, title: 'Minor ≤ 17 or at-risk adult', desc: 'AMBER class for children; endangered adults (18+) broadcast under the at-risk class with officer attestation.' },
  { icon: ShieldCheck, title: 'Confirmed abduction', desc: 'Law enforcement confirms a genuine abduction — never custody disputes.' },
  { icon: Zap, title: 'Imminent danger', desc: 'Credible risk of serious harm or death must be established.' },
  { icon: Eye, title: 'Sufficient data', desc: 'Enough descriptive detail for the public to actually help.' },
];

const CHANNEL_CARDS = [
  { icon: MessageSquare, name: 'SMS Cell-Broadcast', stat: '50km geo-blast', desc: 'Base-station triangulation hits every handset in the incident radius in <2s — no app needed.', accent: 'text-amber-300 bg-amber-500/10 border-amber-500/25' },
  { icon: Hash, name: 'USSD *347#', stat: 'any phone, zero data', desc: 'Session-based menus for 120M feature phones: latest alert, report a sighting, hero badge.', accent: 'text-mint bg-mint/10 border-mint/25' },
  { icon: Radio, name: 'Radio / TV API', stat: '38 stations live', desc: 'CAP payloads stream straight into Wazobia, RayPower, NTA and AIT automation decks.', accent: 'text-sky-300 bg-sky-500/10 border-sky-500/25' },
  { icon: Bell, name: 'Push Geo-fence', stat: 'app + LTE-B', desc: 'Smartphone push inside the fence, with offline cache sync when connectivity returns.', accent: 'text-violet-300 bg-violet-500/10 border-violet-500/25' },
];

const ROADMAP = [
  { phase: 'Months 1–3', title: 'Foundation', items: ['CTO with security clearance', 'MOUs: NAPTIP + NCC', 'SMS API access granted'] },
  { phase: 'Months 4–9', title: 'Pilot', items: ['Lagos + Abuja MVP', 'Flawless SMS delivery', 'Offline reporting sync'] },
  { phase: 'Months 10–15', title: 'Scaling', items: ['On-device facial recognition', 'Global CAP adapter layer', 'State governors onboard'] },
  { phase: 'Month 16+', title: 'AI Evolution', items: ['Predictive trafficking routes', 'Pattern intelligence', 'Pan-African federation'] },
];

export default function Landing() {
  const { t, lang, setLang } = useLanguage();
  const navigate = useNavigate();
  const [stats, setStats] = useState<any>(null);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [ticker, setTicker] = useState<any[]>([]);
  const [feeds, setFeeds] = useState<any[]>([]);
  const [wire, setWire] = useState<any[]>([]);
  const [drill, setDrill] = useState<any>(null);
  const [subCount, setSubCount] = useState<number | null>(null);

  useEffect(() => {
    apiFetch('/api/stats').then(setStats).catch(() => {});
    apiFetch('/api/subscribe').then((d) => setSubCount(d.count ?? 0)).catch(() => {});
    apiFetch('/api/alerts?status=active').then((d) => setAlerts(Array.isArray(d) ? d : [])).catch(() => {});
    Promise.all([
      apiFetch<any[]>('/api/sightings?recent=12').catch(() => []),
      apiFetch<any[]>('/api/broadcasts').catch(() => []),
    ]).then(([tips, casts]) => {
      const castItems = (Array.isArray(casts) ? casts : []).slice(0, 4).map((b) => ({ ...b, _kind: 'found' as const }));
      const tipItems = (Array.isArray(tips) ? tips : []).map((t) => ({ ...t, _kind: 'tip' as const }));
      setTicker([...castItems, ...tipItems]);
    });
    apiFetch('/api/global-feeds').then((d) => setFeeds(Array.isArray(d) ? d.slice(0, 3) : [])).catch(() => {});
    apiFetch<any[]>('/api/alerts?status=found').then((d) => setWire((Array.isArray(d) ? d : []).slice(0, 2))).catch(() => {});
    apiFetch<any[]>('/api/safety-tips').then((d) => {
      const tips = Array.isArray(d) ? d : [];
      setDrill(tips.length ? tips[Math.floor(Math.random() * tips.length)] : null);
    }).catch(() => {});
  }, []);

  const mapAlerts = useMemo(() => alerts.map((a) => ({ id: a.id, child_name: a.child_name, age: a.age, lat: a.lat, lng: a.lng, status: a.status, case_code: a.case_code })), [alerts]);

  return (
    <div className="overflow-hidden">
      {/* ============ HERO ============ */}
      <section className="relative pt-36 pb-16">
        <div className="absolute inset-0 bg-grid bg-fade" />
        <div className="absolute -top-40 left-1/2 h-[500px] w-[800px] -translate-x-1/2 rounded-full bg-amber-500/10 blur-[140px]" />
        <div className="relative mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}>
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-4 py-1.5 text-[10px] font-bold tracking-[0.2em] text-amber-300">
              <span className="relative flex h-1.5 w-1.5"><span className="absolute h-full w-full animate-ping rounded-full bg-amber-400" /><span className="relative h-1.5 w-1.5 rounded-full bg-amber-400" /></span>
              {t('hero.badge')}
            </div>
            <h1 className="mt-6 font-display text-[44px] font-bold leading-[0.98] tracking-tight sm:text-6xl lg:text-[68px]">
              <span className="text-grad-white">{t('hero.t1')}</span><br />
              <span className="text-grad-white">{t('hero.t2')}</span><br />
              <span className="text-grad-amber">{t('hero.t3')}</span>
            </h1>
            <p className="mt-4 max-w-xl text-[15px] font-semibold leading-relaxed text-white sm:text-base">
              Nigeria's first unified emergency alert system. <span className="text-grad-amber">Find missing children in minutes.</span>
            </p>
            <p className="mt-2 max-w-xl text-[13px] leading-relaxed text-slate-400">{t('hero.sub')}</p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link to="/submit" className="group flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 px-6 py-3.5 text-sm font-bold text-[#1a1205] glow-amber transition hover:brightness-110">
                <FilePlus2 className="h-4 w-4" /> {t('hero.cta3')}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
              <Link to="/report" className="flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-6 py-3.5 text-sm font-bold text-amber-300 transition hover:bg-amber-500/20">
                <Camera className="h-4 w-4" /> {t('hero.cta1')}
              </Link>
              <Link to="/alerts" className="group flex items-center gap-2 px-2 py-3.5 text-sm font-semibold text-slate-400 transition hover:text-white">
                <Siren className="h-4 w-4 text-amberx" /> {t('hero.cta2')}
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
              </Link>
            </div>

            <div className="mt-7 max-w-md">
              <GetAlerted />
            </div>

            <Link to="/submit" className="group mt-5 inline-flex items-center gap-2 text-xs font-semibold text-sky-300 transition hover:text-sky-200">
              Missing someone right now — any age? File a case directly into the grid
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
            </Link>

            <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Stat value={stats?.kpis.active ?? 0} label={t('stats.active')} accent="amber" icon={<Siren className="h-4 w-4" />} compactFmt={false} />
              <Stat value={stats?.kpis.found ?? 0} label={t('stats.found')} accent="mint" icon={<BadgeCheck className="h-4 w-4" />} compactFmt={false} />
              <Stat value={stats?.kpis.tips ?? 0} label={t('stats.tips')} accent="sky" icon={<Eye className="h-4 w-4" />} compactFmt={false} />
              <Stat value={stats?.kpis.statesCovered ?? 0} label={t('stats.states')} accent="red" icon={<MapPin className="h-4 w-4" />} compactFmt={false} />
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.7, delay: 0.15 }} className="relative">
            <div className="absolute -inset-4 rounded-3xl bg-gradient-to-br from-amber-500/15 via-transparent to-mint/10 blur-2xl" />
            <div className="relative">
              <MapReveal alerts={mapAlerts} height={460} onSelect={(id) => navigate(`/alerts/${id}`)} />
              <PhoneMockup alert={alerts[0]} />
              <div className="glass-bright absolute left-4 top-4 rounded-xl px-3.5 py-2.5">
                <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-amber-300"><Satellite className="h-3.5 w-3.5" /> Live geofence grid</div>
                <div className="mt-0.5 text-[11px] text-slate-400">50km cell-broadcast radius per case</div>
              </div>
            </div>
          </motion.div>
        </div>

        {/* ticker */}
        <div className="no-simple relative mt-14 border-y border-line/60 bg-panel/60 py-3">
          <div className="mx-auto flex max-w-7xl items-center gap-4 overflow-hidden px-4 sm:px-6">
            <span className="flex shrink-0 items-center gap-2 rounded-md bg-red-500/15 px-2.5 py-1 text-[10px] font-bold tracking-widest text-red-300"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-red-400" /> LIVE TIPS</span>
            <div className="relative flex-1 overflow-hidden">
              <div className="marquee-track flex w-max gap-10">
                {[...ticker, ...ticker].map((s, i) => (
                  <span key={i} className="flex items-center gap-2 whitespace-nowrap text-xs text-slate-400">
                    <span className={`h-1.5 w-1.5 rounded-full ${s._kind === 'found' ? 'bg-mint' : s.status === 'hoax' ? 'bg-red-400' : s.credibility_score >= 68 ? 'bg-mint' : 'bg-amber-400'}`} />
                    {s._kind === 'found' ? (
                      <>
                        <span className="rounded bg-mint/15 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-mint">FOUND SAFE</span>
                        <span className="line-clamp-1 max-w-[380px] truncate text-slate-300">{s.message}</span>
                      </>
                    ) : (
                      <>
                        <span className="font-mono text-slate-600">{s.case_code}</span>
                        {s.location} · <span className="text-slate-500 line-clamp-1 max-w-[280px] truncate">“{s.description}”</span>
                      </>
                    )}
                    <span className="text-slate-600">{timeAgo(s.created_at)}</span>
                  </span>
                ))}
                {ticker.length === 0 && <span className="text-xs text-slate-600">Syncing tip stream…</span>}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============ HOW IT WORKS ============ */}
      <section className="relative border-b border-line/60 bg-[#040812] py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-[0.25em] text-amberx">How it works</div>
              <h2 className="mt-2 font-display text-3xl font-bold text-white">Trigger. Broadcast. Rescue.</h2>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
              <Languages className="h-3.5 w-3.5 text-amberx" /> Read this page in:
              {(['en', 'ha', 'ig', 'yo', 'pcm'] as const).map((l) => (
                <button key={l} onClick={() => setLang(l)} className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider transition ${lang === l ? 'bg-amber-500/15 text-amber-300' : 'text-slate-500 hover:text-white'}`}>{l === 'pcm' ? 'Pidgin' : l}</button>
              ))}
            </div>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {[
              { icon: Siren, step: 'Step 1', title: 'Alert triggered', desc: 'A verified NAPTIP or Police official approves the case on the dashboard — four international gates must pass first.', c: 'text-red-300 bg-red-500/10 border-red-500/25' },
              { icon: Radio, step: 'Step 2', title: 'Broadcast in seconds', desc: 'SMS cell-broadcast, USSD, radio/TV and push hit every device inside the 50km geo-fence — simultaneously.', c: 'text-amber-300 bg-amber-500/10 border-amber-500/25' },
              { icon: Camera, step: 'Step 3', title: 'Citizens report', desc: 'A million eyes snap photos, dial *347# or speak a voice note. The AI scores every tip; hoaxes die instantly.', c: 'text-mint bg-mint/10 border-mint/25' },
            ].map((s, i) => (
              <motion.div key={s.title} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.08 }} className="relative overflow-hidden rounded-2xl border border-line bg-panel p-6">
                <div className="absolute right-4 top-4 font-display text-5xl font-bold text-white/5">{i + 1}</div>
                <div className={`flex h-11 w-11 items-center justify-center rounded-xl border ${s.c}`}><s.icon className="h-5 w-5" /></div>
                <div className="mt-4 font-mono text-[10px] uppercase tracking-widest text-slate-500">{s.step}</div>
                <h3 className="mt-1 font-display text-lg font-bold text-white">{s.title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-500">{s.desc}</p>
              </motion.div>
            ))}
          </div>
          <div className="mt-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: MapPin, t: 'Geo-fencing', d: 'alerts within 50km only' },
              { icon: WifiOff, t: 'Feature phones', d: 'SMS + USSD, zero data' },
              { icon: ScanFace, t: 'On-device AI', d: 'faces & plates, offline' },
              { icon: Lock, t: '72h auto-delete', d: 'privacy by default' },
            ].map((f) => (
              <div key={f.t} className="flex items-center gap-3 rounded-xl border border-line bg-panel/70 px-4 py-3">
                <f.icon className="h-4 w-4 shrink-0 text-amberx" />
                <span className="text-xs font-bold text-white">{f.t}</span>
                <span className="ml-auto text-[10px] text-slate-500">{f.d}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ============ TRUST / GATES ============ */}
      <section className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-[0.25em] text-amberx">01 · Trigger & authorization</div>
            <h2 className="mt-2 font-display text-3xl font-bold text-white sm:text-4xl">Trust is king. <span className="text-slate-500">Fatigue kills.</span></h2>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-400">
              Only credentialed NAPTIP and Police officials can fire an alert, and only when all four international gates pass. Max one geo-blast per region per week — so when it buzzes, people look.
            </p>
          </div>
          <Link to="/login" className="group flex items-center gap-2 text-xs font-semibold text-amber-300">Officials console <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" /></Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {GATES.map((g, i) => (
            <motion.div key={g.title} initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.08 }}
              className="group relative overflow-hidden rounded-2xl border border-line bg-panel p-6 transition hover:border-amber-500/30">
              <div className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-amber-500/5 blur-2xl transition group-hover:bg-amber-500/15" />
              <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-amber-500/25 bg-amber-500/10">
                <g.icon className="h-5 w-5 text-amber-300" />
              </div>
              <h3 className="mt-4 font-display text-[15px] font-bold text-white">{g.title}</h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-500">{g.desc}</p>
              <div className="mt-4 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-mint"><ShieldCheck className="h-3 w-3" /> Enforced server-side</div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ============ DISTRIBUTION ============ */}
      <section className="relative border-y border-line/60 bg-panel2 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-10">
            <div className="text-[10px] font-bold uppercase tracking-[0.25em] text-amberx">02 · Hyper-local distribution</div>
            <h2 className="mt-2 font-display text-3xl font-bold text-white sm:text-4xl">Beyond the internet</h2>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-400">
              Nigeria's reality: patchy data, feature phones, radio as king. One trigger fires four channels simultaneously — with SMS fallback and offline-first caching built into every layer.
            </p>
          </div>
          <div className="grid gap-10 lg:grid-cols-[1fr_360px] lg:items-center">
            <div className="grid gap-4 sm:grid-cols-2">
              {CHANNEL_CARDS.map((c, i) => (
                <motion.div key={c.name} initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.07 }}
                  className="rounded-2xl border border-line bg-panel p-6 transition hover:border-slate-500/50">
                  <div className="flex items-center justify-between">
                    <div className={`flex h-10 w-10 items-center justify-center rounded-xl border ${c.accent}`}><c.icon className="h-5 w-5" /></div>
                    <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500">{c.stat}</span>
                  </div>
                  <h3 className="mt-4 font-display text-[15px] font-bold text-white">{c.name}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-500">{c.desc}</p>
                </motion.div>
              ))}
              <div className="flex items-center gap-3 rounded-2xl border border-dashed border-mint/30 bg-mint/5 p-5 sm:col-span-2">
                <WifiOff className="h-5 w-5 shrink-0 text-mint" />
                <p className="text-xs leading-relaxed text-slate-400">
                  <span className="font-semibold text-white">Offline-first:</span> reports queue locally on-device and auto-sync the moment any signal returns — a tip filed in a no-service village still reaches the grid.
                </p>
              </div>
            </div>
            <UssdSimulator />
          </div>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link to="/broadcast" className="group flex items-center gap-2 rounded-xl border border-sky-500/30 bg-sky-500/10 px-5 py-3 text-xs font-bold text-sky-300 transition hover:bg-sky-500/20">
              <Radio className="h-4 w-4" /> 24 nationwide news stations on the broadcast grid <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
            </Link>
            <Link to="/chat" className="group flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-5 py-3 text-xs font-bold text-emerald-300 transition hover:bg-emerald-500/20">
              <MessageCircle className="h-4 w-4" /> Join the Community Watch chat <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
        </div>
      </section>

      {/* ============ CROWD AI ============ */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <motion.div initial={{ opacity: 0, x: -24 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ duration: 0.6 }} className="relative overflow-hidden rounded-3xl border border-line">
            <img loading="lazy" decoding="async" src="/images/crowd-ai.webp" width="1200" height="896" alt="Citizen AI visual search" className="h-full w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-ink via-transparent to-transparent" />
            <div className="absolute left-5 top-5 rounded-lg border border-amber-500/40 bg-ink/80 px-3 py-2 font-mono text-[10px] text-amber-300 backdrop-blur">
              <div className="flex items-center gap-2"><ScanFace className="h-3.5 w-3.5" /> TF-LITE · ON-DEVICE</div>
              <div className="mt-1 text-emerald-300">PLATE RECOGNISED · SCORE 0.96</div>
            </div>
            <div className="scanline absolute left-0 h-px w-full bg-gradient-to-r from-transparent via-amber-400/70 to-transparent" />
            <div className="absolute bottom-5 left-5 right-5 flex items-center justify-between rounded-xl border border-line bg-ink/85 px-4 py-3 backdrop-blur">
              <div className="text-[11px] text-slate-300"><span className="font-bold text-white">Visual search</span> runs offline — nothing leaves the phone until a match is scored.</div>
              <Fingerprint className="ml-3 h-5 w-5 shrink-0 text-mint" />
            </div>
          </motion.div>

          <div>
            <div className="text-[10px] font-bold uppercase tracking-[0.25em] text-amberx">03 · Citizen participation</div>
            <h2 className="mt-2 font-display text-3xl font-bold text-white sm:text-4xl">A million eyes,<br />filtered by machines</h2>
            <div className="mt-8 space-y-5">
              {[
                { icon: Camera, title: 'AI visual search', desc: 'Snap a suspect vehicle or person — on-device facial recognition and license-plate matching score it against the live alert database instantly.' },
                { icon: ShieldCheck, title: 'Fake-news filter', desc: 'Every inbound tip is cross-referenced, correlated with neighbouring reports and scored. Hoaxes die before they ever reach an officer’s desk.' },
                { icon: Mic, title: 'Voice-first reporting', desc: 'Illiterate users simply speak. Speech-to-text in English, Hausa, Igbo, Yorùbá and Pidgin turns testimony into structured tips.' },
                { icon: Trophy, title: 'Hero Badges', desc: 'The citizen behind a decisive tip earns a badge and points — gamified civic duty that keeps the network warm between alerts.' },
              ].map((f, i) => (
                <motion.div key={f.title} initial={{ opacity: 0, y: 14 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.08 }} className="flex gap-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-500/25 bg-amber-500/10">
                    <f.icon className="h-5 w-5 text-amber-300" />
                  </div>
                  <div>
                    <h3 className="font-display text-[15px] font-bold text-white">{f.title}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-500">{f.desc}</p>
                  </div>
                </motion.div>
              ))}
            </div>
            <Link to="/report" className="group mt-8 inline-flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-5 py-3 text-sm font-semibold text-amber-200 transition hover:bg-amber-500/20">
              Try the reporting flow <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
        </div>
      </section>

      {/* ============ GLOBAL ADAPTER ============ */}
      <section className="relative border-y border-line/60 bg-panel2 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="grid items-center gap-10 lg:grid-cols-[0.9fr_1.1fr]">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-[0.25em] text-amberx">04 · The world feed</div>
              <h2 className="mt-2 font-display text-3xl font-bold text-white sm:text-4xl">One protocol.<br />Every nation's alerts.</h2>
              <p className="mt-4 max-w-lg text-sm leading-relaxed text-slate-400">
                The Adapter Layer continuously ingests US IPAWS, EU-ALERT and AMBER International — normalizing every dialect of XML and JSON into strict CAP 1.2, then correlating each inbound case against active Nigerian alerts.
              </p>
              <p className="mt-3 max-w-lg text-sm leading-relaxed text-slate-400">
                Suspect a child was moved through Seme border toward Accra or Heathrow? The routing engine forwards that exact alert to the partner nation's API — automatically.
              </p>
              <Link to="/global" className="group mt-6 inline-flex items-center gap-2 text-xs font-semibold text-amber-300">
                Open the adapter console <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
              </Link>
            </div>
            <div className="space-y-3">
              {feeds.map((f, i) => (
                <motion.div key={f.id} initial={{ opacity: 0, x: 24 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.1 }}
                  className="flex items-center gap-4 rounded-2xl border border-line bg-panel p-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-sky-500/25 bg-sky-500/10">
                    <Globe2 className="h-5 w-5 text-sky-300" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm font-semibold text-white">{f.child_name}, {f.age}</span>
                      <span className="text-[10px] text-slate-500">{f.country}</span>
                    </div>
                    <div className="mt-0.5 flex items-center gap-2 text-[10px] font-mono text-slate-500">
                      <span>{f.source}</span><ChevronRight className="h-3 w-3" />
                      <span className="text-amber-300">CAP 1.2</span>
                      {f.forwarded_to && <><ChevronRight className="h-3 w-3" /><span className="text-mint">{f.forwarded_to}</span></>}
                    </div>
                  </div>
                  <span className={`shrink-0 rounded-md border px-2 py-1 text-[9px] font-bold uppercase tracking-wider ${f.status === 'routed' ? 'border-mint/30 bg-mint/10 text-mint' : 'border-amber-500/30 bg-amber-500/10 text-amber-300'}`}>{f.status}</span>
                </motion.div>
              ))}
              {feeds.length === 0 && (
                <div className="flex items-center gap-3 rounded-2xl border border-line bg-panel p-5 text-sm text-slate-500"><Loader2 className="h-4 w-4 animate-spin" /> Syncing partner feeds…</div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ============ COMMUNITY WIRE ============ */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="rounded-3xl border border-mint/20 bg-gradient-to-br from-mint/5 via-transparent to-transparent p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-[0.25em] text-mint">Community wire · news feed</div>
              <h2 className="mt-2 font-display text-2xl font-bold text-white sm:text-3xl">Good news, in real time</h2>
            </div>
            <Link to="/community" className="group flex items-center gap-2 rounded-xl border border-mint/30 bg-mint/10 px-4 py-2.5 text-xs font-bold text-mint transition hover:bg-mint/15">
              Open the news feed <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
          <div className="mt-6 grid gap-4 lg:grid-cols-3">
            {wire.map((a) => (
              <Link key={a.id} to={`/alerts/${a.id}`} className="group rounded-2xl border border-line bg-panel p-5 transition hover:border-mint/40">
                <div className="flex items-center gap-2">
                  <BadgeCheck className="h-4 w-4 shrink-0 text-mint" />
                  <span className="font-display text-sm font-bold text-white">{a.child_name}, {a.age}</span>
                  <span className="rounded border border-mint/30 bg-mint/10 px-1.5 py-0.5 text-[8px] font-bold tracking-widest text-mint">RECOVERED</span>
                </div>
                <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-slate-500">{a.description}</p>
                <div className="mt-3 text-[10px] text-slate-600">{a.state} · recovered {timeAgo(a.found_at)}</div>
              </Link>
            ))}
            <div className="rounded-2xl border border-amber-500/25 bg-amber-500/5 p-5">
              <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-amberx"><Mic className="h-3 w-3" /> Safety drill of the week</div>
              {drill && (
                <>
                  <h3 className="mt-2 font-display text-sm font-bold text-white">{drill.title}</h3>
                  <p className="mt-2 line-clamp-4 text-xs leading-relaxed text-slate-500">{drill.body}</p>
                </>
              )}
              <Link to="/community" className="mt-3 inline-block text-[11px] font-semibold text-amber-300 hover:underline">More drills in the feed →</Link>
            </div>
          </div>
        </div>
      </section>

      {/* ============ PARTNERS & PILOT ============ */}
      <section className="mx-auto max-w-7xl px-4 pb-2 pt-4 sm:px-6" id="partners">
        <div className="rounded-3xl border border-line bg-panel p-7 sm:p-9">
          <div className="text-[10px] font-bold uppercase tracking-[0.25em] text-slate-500">Trusted by the institutions that run the country</div>
          <div className="mt-5 grid grid-cols-3 gap-3 sm:grid-cols-6">
            {[
              { n: 'NAPTIP', s: 'Anti-trafficking' }, { n: 'NPF', s: 'Police Force' }, { n: 'NCC', s: 'Regulator' },
              { n: 'MTN', s: 'SMS sponsor' }, { n: 'Glo', s: 'SMS sponsor' }, { n: 'Airtel', s: 'SMS sponsor' },
            ].map((p) => (
              <div key={p.n} className="rounded-xl border border-line bg-ink/50 px-3 py-4 text-center">
                <div className="font-display text-sm font-black tracking-wide text-white">{p.n}</div>
                <div className="mt-0.5 text-[9px] uppercase tracking-widest text-slate-600">{p.s}</div>
              </div>
            ))}
          </div>
          <div className="mt-6 grid gap-3 md:grid-cols-[1.2fr_0.8fr]">
            {(stats?.kpis.tips ?? 0) > 0 && (
              <div className="flex items-center gap-4 rounded-2xl border border-mint/25 bg-mint/5 p-5">
                <BadgeCheck className="h-8 w-8 shrink-0 text-mint" />
                <div>
                  <div className="font-display text-base font-bold text-white">
                    {stats?.kpis.found ?? 0} recoveries on the grid — first credible tip averages {stats?.kpis.avgFirstTipHours ?? 0}h
                  </div>
                  <div className="mt-1 text-xs text-slate-400">Measured live from real cases filed by citizens and officials.</div>
                </div>
              </div>
            )}
            <div className="flex items-center gap-3 rounded-2xl border border-line bg-ink/50 p-5 text-xs leading-relaxed text-slate-400">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-green-700 font-display text-sm font-black text-white">NG</span>
              <span><span className="font-semibold text-white">Built by Nigerians, for Nigerians.</span> A civic-tech Public-Private Partnership — open to audit, accountable to the people.</span>
            </div>
          </div>
        </div>
      </section>

      {/* ============ ROADMAP + FUNDING ============ */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <div className="mb-10">
          <div className="text-[10px] font-bold uppercase tracking-[0.25em] text-amberx">05 · Execution</div>
          <h2 className="mt-2 font-display text-3xl font-bold text-white sm:text-4xl">18-month national rollout</h2>
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {ROADMAP.map((r, i) => (
            <motion.div key={r.phase} initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.08 }}
              className="relative rounded-2xl border border-line bg-panel p-6">
              <div className="absolute left-6 top-0 h-px w-10 bg-gradient-to-r from-amber-400 to-transparent" />
              <div className="font-mono text-[10px] uppercase tracking-widest text-amberx">{r.phase}</div>
              <h3 className="mt-2 font-display text-lg font-bold text-white">{r.title}</h3>
              <ul className="mt-3 space-y-2">
                {r.items.map((it) => (
                  <li key={it} className="flex items-start gap-2 text-xs text-slate-500"><BadgeCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-mint" />{it}</li>
                ))}
              </ul>
            </motion.div>
          ))}
        </div>

        <div className="mt-12 grid gap-4 md:grid-cols-3">
          {[
            { icon: Handshake, title: 'PPP model', desc: 'Government gets the platform free in exchange for exclusive data access — plus a 1-click Emergency Override for verified officials. No red tape at 2 a.m.' },
            { icon: CircleDollarSign, title: 'B2G analytics', desc: 'Crime heatmaps and trafficking-corridor intelligence dashboards sustain operations — citizen alert data never sold, ever.' },
            { icon: Building2, title: 'Telecom CSR', desc: 'MTN, Glo and Airtel sponsor SMS carriage as flagship CSR — their brands ride on every life saved, the grid pays ₦0 per broadcast.' },
          ].map((f, i) => (
            <motion.div key={f.title} initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.08 }}
              className="rounded-2xl border border-line bg-panel p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-mint/25 bg-mint/10">
                <f.icon className="h-5 w-5 text-mint" />
              </div>
              <h3 className="mt-4 font-display text-[15px] font-bold text-white">{f.title}</h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-500">{f.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ============ GET THE APP / WAITLIST / 112 / FAQ ============ */}
      <section className="mx-auto max-w-7xl px-4 pb-2 pt-16 sm:px-6" id="get-app">
        <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="rounded-3xl border border-line bg-panel p-7 sm:p-8" id="download">
            <div className="text-[10px] font-bold uppercase tracking-[0.25em] text-amberx">Get the app</div>
            <h2 className="mt-2 font-display text-2xl font-bold text-white">Carry the grid in your pocket</h2>
            <p className="mt-2 max-w-md text-xs leading-relaxed text-slate-400">
              Offline-first, under 15MB, with the alert siren, camera scanner and *347# built in. Store releases are in review — join the waitlist and we SMS you the moment your platform ships. Field units can side-load the 14MB beta APK today.
            </p>
            <div className="mt-5"><StoreBadges /></div>
          </div>
          <div id="waitlist" className="flex flex-col gap-4">
            <div className="rounded-3xl border border-amber-500/25 bg-gradient-to-br from-panel2 to-panel p-7">
              <div className="text-[10px] font-bold uppercase tracking-[0.25em] text-amberx">Launch waitlist & state alerts</div>
              <h3 className="mt-2 font-display text-xl font-bold text-white">Get alerted the moment your area fires a case</h3>
              <div className="mt-4"><GetAlerted /></div>
              <div className="mt-3 text-[10px] text-slate-600">{subCount ?? 0} citizen{(subCount ?? 0) === 1 ? '' : 's'} on the list · we never share your number</div>
            </div>
            <div className="flex items-center gap-4 rounded-3xl border border-red-500/30 bg-red-500/10 p-6">
              <Phone className="h-9 w-9 shrink-0 text-red-300" />
              <div>
                <div className="font-display text-3xl font-black tracking-tight text-white">112</div>
                <div className="text-xs leading-relaxed text-slate-300">Immediate danger? Call the national emergency line — free, 24/7, no credit needed. NAPTIP child hotline: 627 (toll-free).</div>
              </div>
            </div>
          </div>
        </div>
        <div className="mt-4 rounded-3xl border border-line bg-panel p-6 sm:p-7">
          <h3 className="font-display text-lg font-bold text-white">Questions, answered</h3>
          <Faq />
        </div>
      </section>

      {/* ============ LANGUAGES / PRIVACY CTA ============ */}
      <section className="mx-auto max-w-7xl px-4 pb-24 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl border border-amber-500/20 bg-gradient-to-br from-panel2 via-panel to-ink p-8 sm:p-12">
          <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-amber-500/10 blur-[80px]" />
          <div className="relative grid items-center gap-8 lg:grid-cols-[1fr_auto]">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Languages className="h-4 w-4 text-amberx" />
                {['English', 'Hausa', 'Igbo', 'Yorùbá', 'Naijá (Pidgin)'].map((l) => (
                  <span key={l} className="rounded-full border border-line bg-ink/60 px-3 py-1 text-[11px] font-medium text-slate-300">{l}</span>
                ))}
              </div>
              <h2 className="mt-5 font-display text-3xl font-bold text-white">See something? <span className="text-grad-amber">Say something</span> — in any language.</h2>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-400">
                Your identity stays end-to-end encrypted, your report is scored by the hoax filter, and 72 hours after the child is found every byte you submitted is automatically destroyed. That's the design — not a promise.
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-4 text-[11px] font-semibold text-slate-500">
                <span className="flex items-center gap-1.5"><Lock className="h-3.5 w-3.5 text-mint" /> E2E encrypted identity</span>
                <span className="flex items-center gap-1.5"><ShieldCheck className="h-3.5 w-3.5 text-mint" /> 72h auto-purge</span>
                <span className="flex items-center gap-1.5"><Smartphone className="h-3.5 w-3.5 text-mint" /> Offline-first sync</span>
              </div>
            </div>
            <div className="flex flex-col gap-3">
              <Link to="/report" className="rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 px-8 py-4 text-center text-sm font-bold text-[#1a1205] glow-amber transition hover:brightness-110">
                REPORT A SIGHTING
              </Link>
              <Link to="/alerts" className="rounded-xl border border-line bg-ink/60 px-8 py-4 text-center text-sm font-semibold text-white transition hover:border-amber-500/40">
                Browse live alerts
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
