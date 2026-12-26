import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FileCode2, Globe2, Handshake, Landmark, Loader2, Radio, Satellite, ShieldCheck, Siren, Users } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { compact } from '../lib/format';

const STEPS = [
  { icon: ShieldCheck, t: 'Verified trigger', d: 'A credentialed NAPTIP or Police officer confirms the four international gates and authorizes the blast. No credential, no alert.' },
  { icon: Satellite, t: '50km geo-blast', d: 'Cell-broadcast SMS, USSD *347#, radio/TV automation and push fire simultaneously inside a 50km radius of the last confirmed location.' },
  { icon: Users, t: 'Million-eye search', d: 'Citizens report via app, voice note, USSD or SMS. The AI credibility filter cross-matches each tip against case attributes and neighbours out hoaxes.' },
  { icon: Globe2, t: 'World feed routing', d: 'Inbound IPAWS/EU-ALERT/AMBER feeds normalize to CAP 1.2; outbound cases route to Ghana and the UK when corridor risk is flagged.' },
];

const PARTNERS = [
  { name: 'NAPTIP', role: 'Anti-trafficking mandate agency — co-signs alerts and corridor intelligence' },
  { name: 'Nigeria Police Force', role: 'Issuing authority and field response command' },
  { name: 'NCC', role: 'Telecom regulation — enabled the cell-broadcast and USSD carve-outs' },
  { name: 'MTN / Glo / Airtel', role: 'CSR sponsors carrying SMS and USSD at zero cost to the state' },
  { name: 'Wazobia / RayPower / NTA / AIT', role: 'Broadcast partners streaming CAP payloads into radio and TV automation' },
  { name: 'IPAWS / EU-ALERT / AMBER Intl', role: 'International feed peers on the Adapter Layer' },
];

const CHANGELOG = [
  { date: 'Jul 2026', text: 'Citizen intake portal + status tracker live; anonymity shield becomes default for all reports.' },
  { date: 'Jun 2026', text: 'Adapter Layer v2.1 — German amtliche Warnmeldung dialect support; handoff latency under 4s.' },
  { date: 'May 2026', text: 'Fake-news filter v3: corridor corroboration scoring doubles verified-tip precision.' },
  { date: 'Apr 2026', text: 'Pilot expands from Lagos/Abuja to 10 states on steel-man MOUs with state commands.' },
];

export default function About() {
  const [stats, setStats] = useState<any>(null);
  useEffect(() => { apiFetch('/api/stats').then(setStats).catch(() => {}); }, []);

  return (
    <div className="mx-auto max-w-5xl px-4 pb-24 pt-32 sm:px-6">
      <div className="text-[10px] font-bold uppercase tracking-[0.25em] text-amberx">About the platform</div>
      <h1 className="mt-2 font-display text-3xl font-bold text-white sm:text-4xl">A sovereign grid for the <span className="text-grad-amber">first 3 hours</span></h1>
      <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-400">
        AlertNG is Nigeria's national missing-persons infrastructure: the moment a verified abduction is confirmed, every phone, radio and television inside the danger radius becomes a searchlight. It exists because in child recovery, the first three hours decide everything — and bureaucracy used to eat two of them.
      </p>

      {/* impact strip */}
      <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: 'Messages delivered', value: stats ? compact(stats.kpis.totalMessages) : null },
          { label: 'Recovery rate', value: stats ? `${stats.kpis.foundRate}%` : null },
          { label: 'Avg first tip', value: stats ? `${Math.round(stats.kpis.avgFirstTipHours * 60)} min` : null },
          { label: 'Hoaxes blocked', value: stats ? compact(stats.kpis.hoaxBlocked) : null },
        ].map((s) => (
          <div key={s.label} className="rounded-2xl border border-line bg-panel p-5 text-center">
            <div className="font-display text-2xl font-bold text-amber-300">{s.value ?? <Loader2 className="mx-auto h-5 w-5 animate-spin text-slate-600" />}</div>
            <div className="mt-1 text-[10px] uppercase tracking-widest text-slate-500">{s.label}</div>
          </div>
        ))}
      </div>

      {/* how it works */}
      <h2 className="mt-12 font-display text-xl font-bold text-white">How the grid works</h2>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        {STEPS.map((s, i) => (
          <motion.div key={s.t} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.07 }}
            className="rounded-2xl border border-line bg-panel p-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-500/25 bg-amber-500/10">
                <s.icon className="h-5 w-5 text-amber-300" />
              </div>
              <span className="font-mono text-xs text-slate-600">STEP {i + 1}</span>
            </div>
            <h3 className="mt-3 font-display text-[15px] font-bold text-white">{s.t}</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-500">{s.d}</p>
          </motion.div>
        ))}
      </div>

      {/* CAP compliance */}
      <div className="mt-12 rounded-2xl border border-amber-500/25 bg-amber-500/5 p-6">
        <h2 className="flex items-center gap-2 font-display text-base font-bold text-white"><FileCode2 className="h-4 w-4 text-amberx" /> Protocol compliance statement</h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-400">
          Every alert issued on this grid is serialised as a valid <span className="font-semibold text-white">OASIS Common Alerting Protocol (CAP) 1.2</span> document, with identifier, sender, info blocks, urgency/severity/certainty and polygon/circle areas. Inbound partner payloads (US IPAWS CAP profiles, EU-ALERT XML dialects, national schemes) are normalized to the same profile by the Adapter Layer before correlation — every transformation is logged and inspectable on the <Link to="/global" className="text-amber-300 hover:underline">Global Feed</Link> page.
        </p>
      </div>

      {/* partners */}
      <h2 className="mt-12 flex items-center gap-2 font-display text-xl font-bold text-white"><Handshake className="h-5 w-5 text-mint" /> Partners & credits</h2>
      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {PARTNERS.map((p) => (
          <div key={p.name} className="rounded-2xl border border-line bg-panel p-5">
            <div className="font-display text-sm font-bold text-white">{p.name}</div>
            <div className="mt-1 text-[11px] leading-relaxed text-slate-500">{p.role}</div>
          </div>
        ))}
      </div>

      {/* funding */}
      <div className="mt-12 grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-line bg-panel p-6">
          <div className="flex items-center gap-2 font-display text-sm font-bold text-white"><Landmark className="h-4 w-4 text-amberx" /> Public-Private Partnership</div>
          <p className="mt-2 text-xs leading-relaxed text-slate-500">Government agencies use the grid free of charge in exchange for exclusivity on data rights within their mandate. AlertNG remains vendor-neutral and infrastructure-focused: agencies own their cases; we operate the rails.</p>
        </div>
        <div className="rounded-2xl border border-line bg-panel p-6">
          <div className="flex items-center gap-2 font-display text-sm font-bold text-white"><Radio className="h-4 w-4 text-amberx" /> Sustainability</div>
          <p className="mt-2 text-xs leading-relaxed text-slate-500">Funded by B2G analytics dashboards (aggregated, privacy-safe corridor intelligence), telecom CSR SMS sponsorship, and a corporate safety API — never by selling citizen data, and never by charging families.</p>
        </div>
      </div>

      {/* changelog */}
      <h2 className="mt-12 flex items-center gap-2 font-display text-xl font-bold text-white"><Siren className="h-5 w-5 text-amberx" /> Grid updates</h2>
      <div className="mt-5 space-y-3">
        {CHANGELOG.map((c) => (
          <div key={c.date} className="flex gap-4 rounded-xl border border-line bg-panel px-5 py-4">
            <span className="shrink-0 font-mono text-[11px] font-bold text-amber-300">{c.date}</span>
            <span className="text-xs leading-relaxed text-slate-400">{c.text}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
