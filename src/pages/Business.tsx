import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { BadgeCheck, Building2, Check, CircleDollarSign, Code2, HandCoins, HeartHandshake, Loader2, Send, Sparkles } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { full } from '../lib/format';

const TIERS = [
  {
    name: 'Community', price: '₦0', period: 'forever', tone: 'border-line',
    tagline: 'Every citizen, every phone',
    features: ['Live AMBER alerts (SMS/USSD/radio/push)', 'Report sightings + voice notes', 'Case filing & tracking', 'Offline mode + mesh fallback'],
    cta: 'Free for all Nigerians', disabled: true,
  },
  {
    name: 'State Command', price: '₦2.5m', period: 'per year', tone: 'border-amber-500/40', hot: true,
    tagline: 'For state commands & LGAs',
    features: ['Corridor heatmaps & predictive patrols', 'Fatigue + hoax analytics', 'After-action reviews export', 'Green-Badge leader console', 'Priority engineering support'],
    cta: 'Request procurement pack', disabled: false,
  },
  {
    name: 'National / Enterprise', price: '₦8m+', period: 'per year', tone: 'border-mint/30',
    tagline: 'FG agencies, NGOs, telcos',
    features: ['Everything in State, nationwide', 'Cross-border relay dashboard', 'Raw CAP feed access (read-only)', 'Custom SLA + on-prem option', 'Joint research corridor access'],
    cta: 'Talk to partnerships', disabled: false,
  },
];

const QUICK_AMOUNTS = [1000, 5000, 25000, 100000];

export default function Business() {
  const [impact, setImpact] = useState<{ raised: number; count: number; goal: number; recent: any[] } | null>(null);
  const [amount, setAmount] = useState(5000);
  const [donor, setDonor] = useState('');
  const [donating, setDonating] = useState(false);
  const [donateMsg, setDonateMsg] = useState('');

  const [org, setOrg] = useState('');
  const [contact, setContact] = useState('');
  const [useCase, setUseCase] = useState('');
  const [tier, setTier] = useState('starter');
  const [apiBusy, setApiBusy] = useState(false);
  const [apiMsg, setApiMsg] = useState('');

  const loadImpact = () => apiFetch('/api/donations').then(setImpact).catch(() => {});
  useEffect(() => { loadImpact(); }, []);

  const donate = async () => {
    setDonating(true); setDonateMsg('');
    try {
      await apiFetch('/api/donations', { method: 'POST', body: JSON.stringify({ donor, amount, note: 'Impact-meter contribution' }) });
      setDonateMsg(`₦${full(amount)} received — thank you. It covers roughly ${full(Math.round((amount / 0.35)))} SMS-level reach.`);
      setDonor('');
      loadImpact();
    } catch (e: any) {
      setDonateMsg(e.message || 'Donation failed');
    } finally {
      setDonating(false);
    }
  };

  const requestApi = async () => {
    setApiBusy(true); setApiMsg('');
    try {
      await apiFetch('/api/api-requests', { method: 'POST', body: JSON.stringify({ org, contact, tier, use_case: useCase }) });
      setApiMsg('Request logged — partnerships replies within 2 working days with a sandbox key.');
      setOrg(''); setContact(''); setUseCase('');
    } catch (e: any) {
      setApiMsg(e.message || 'Request failed');
    } finally {
      setApiBusy(false);
    }
  };

  const pct = impact ? Math.min(100, Math.round((impact.raised / impact.goal) * 100)) : 0;
  const smsCovered = impact ? Math.round(impact.raised / 0.35) : 0;

  return (
    <div className="mx-auto max-w-7xl px-4 pb-24 pt-32 sm:px-6">
      <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.25em] text-amberx"><CircleDollarSign className="h-3.5 w-3.5" /> Business model</div>
      <h1 className="mt-2 font-display text-3xl font-bold text-white sm:text-4xl">Free for citizens. Sustainable forever.</h1>
      <p className="mt-2 max-w-2xl text-sm text-slate-400">
        Government analytics contracts and telecom CSR keep the lights on; micro-donations keep them honest. Citizen alert data is never sold — the product is intelligence about the machine, not the people inside it.
      </p>

      {/* tiers */}
      <div className="mt-10 grid gap-4 lg:grid-cols-3">
        {TIERS.map((t, i) => (
          <motion.div key={t.name} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}
            className={`relative flex flex-col rounded-3xl border bg-panel p-6 ${t.tone}`}>
            {t.hot && <span className="absolute -top-2.5 left-5 rounded-full bg-gradient-to-r from-amber-400 to-orange-500 px-3 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#1a1205]">most deployed</span>}
            <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">{t.tagline}</div>
            <h3 className="mt-1.5 font-display text-xl font-bold text-white">{t.name}</h3>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="font-display text-3xl font-bold text-grad-amber">{t.price}</span>
              <span className="text-xs text-slate-500">{t.period}</span>
            </div>
            <ul className="mt-5 flex-1 space-y-2.5">
              {t.features.map((f) => (
                <li key={f} className="flex items-start gap-2 text-xs text-slate-400"><Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-mint" />{f}</li>
              ))}
            </ul>
            <button disabled={t.disabled} onClick={() => document.getElementById('corp-api')?.scrollIntoView({ behavior: 'smooth' })}
              className={`mt-6 w-full rounded-xl py-3 text-sm font-bold transition ${t.disabled ? 'border border-line text-slate-500' : 'bg-gradient-to-r from-amber-400 to-orange-500 text-[#1a1205] hover:brightness-110'}`}>
              {t.cta}
            </button>
          </motion.div>
        ))}
      </div>

      <div className="mt-10 grid gap-6 lg:grid-cols-2">
        {/* donations */}
        <div className="rounded-3xl border border-mint/25 bg-mint/5 p-7">
          <div className="flex items-center gap-2">
            <HandCoins className="h-5 w-5 text-mint" />
            <h2 className="font-display text-lg font-bold text-white">Impact Meter</h2>
            <span className="ml-auto rounded bg-mint/15 px-2 py-0.5 text-[10px] font-bold text-mint">{impact ? `${impact.count} donors` : '—'}</span>
          </div>
          <p className="mt-1.5 text-xs text-slate-400">Goal: ₦{full(impact?.goal || 0)} covers every SMS blast nationwide for a full quarter.</p>

          <div className="mt-5">
            <div className="flex items-baseline justify-between text-sm">
              <span className="font-display text-2xl font-bold text-mint">₦{full(impact?.raised || 0)}</span>
              <span className="text-xs text-slate-500">{pct}% funded</span>
            </div>
            <div className="mt-2 h-3 overflow-hidden rounded-full bg-line/70">
              <motion.div initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 1.4, ease: 'easeOut' }}
                className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-300" />
            </div>
            <div className="mt-2 flex items-center gap-2 text-[11px] text-slate-500">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" /> = roughly {full(smsCovered)} SMS-level reach sponsored so far
            </div>
          </div>

          <div className="mt-5 rounded-xl border border-line bg-ink/50 p-4">
            <div className="mb-2.5 text-[10px] font-bold uppercase tracking-widest text-slate-500">Chip in — public, anonymous</div>
            <div className="flex flex-wrap gap-2">
              {QUICK_AMOUNTS.map((a) => (
                <button key={a} onClick={() => setAmount(a)}
                  className={`rounded-lg border px-3 py-1.5 font-mono text-xs font-bold transition ${amount === a ? 'border-mint/50 bg-mint/15 text-mint' : 'border-line text-slate-400 hover:text-white'}`}>
                  ₦{full(a)}
                </button>
              ))}
            </div>
            <div className="mt-3 flex gap-2">
              <input value={donor} onChange={(e) => setDonor(e.target.value)} placeholder="Name (or leave blank)"
                className="w-full rounded-xl border border-line bg-ink/60 px-3 py-2.5 text-xs text-white placeholder:text-slate-600 focus:border-mint/50 focus:outline-none" />
              <button onClick={donate} disabled={donating}
                className="flex shrink-0 items-center gap-1.5 rounded-xl bg-mint px-4 py-2.5 text-xs font-bold text-[#052b21] transition hover:brightness-110 disabled:opacity-50">
                {donating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <HeartHandshake className="h-3.5 w-3.5" />} Donate
              </button>
            </div>
            {donateMsg && <div className="mt-2 text-[11px] text-mint">{donateMsg}</div>}
          </div>

          {impact?.recent?.length ? (
            <div className="mt-4 space-y-1.5">
              {impact.recent.slice(0, 4).map((d, i) => (
                <div key={i} className="flex items-center justify-between rounded-lg border border-line/60 bg-ink/40 px-3 py-2 text-[11px]">
                  <span className="text-slate-300">{d.anonymous ? 'Anonymous hero' : d.donor}</span>
                  <span className="font-mono font-bold text-mint">₦{full(d.amount)}</span>
                </div>
              ))}
            </div>
          ) : null}
        </div>

        {/* corporate API */}
        <div id="corp-api" className="rounded-3xl border border-line bg-panel p-7">
          <div className="flex items-center gap-2">
            <Building2 className="h-5 w-5 text-amberx" />
            <h2 className="font-display text-lg font-bold text-white">Corporate emergency API</h2>
          </div>
          <p className="mt-1.5 text-xs text-slate-400">
            Schools, hotels, malls and transport unions subscribe to corridor alerts and broadcast duty-of-care warnings to their people in one call. Webhooks + CAP, sandbox in 48h.
          </p>

          <div className="mt-5 space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <input value={org} onChange={(e) => setOrg(e.target.value)} placeholder="Organisation (e.g. Greenspring Schools)"
                className="rounded-xl border border-line bg-ink/60 px-4 py-3 text-xs text-white placeholder:text-slate-600 focus:border-amber-500/50 focus:outline-none" />
              <input value={contact} onChange={(e) => setContact(e.target.value)} placeholder="Contact email / phone"
                className="rounded-xl border border-line bg-ink/60 px-4 py-3 text-xs text-white placeholder:text-slate-600 focus:border-amber-500/50 focus:outline-none" />
            </div>
            <select value={tier} onChange={(e) => setTier(e.target.value)}
              className="w-full appearance-none rounded-xl border border-line bg-ink/60 px-4 py-3 text-xs text-white focus:border-amber-500/50 focus:outline-none">
              <option value="starter">Starter — 10k calls/mo · ₦150k/yr</option>
              <option value="campus">Campus — 250k calls/mo · ₦600k/yr</option>
              <option value="national">National chain — custom</option>
            </select>
            <textarea value={useCase} onChange={(e) => setUseCase(e.target.value)} rows={3}
              placeholder="Use case (e.g. geofence alerts for 6 school campuses in Lagos)"
              className="w-full rounded-xl border border-line bg-ink/60 px-4 py-3 text-xs text-white placeholder:text-slate-600 focus:border-amber-500/50 focus:outline-none" />
            <button onClick={requestApi} disabled={apiBusy || !org.trim() || !contact.trim()}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 py-3 text-sm font-bold text-[#1a1205] transition hover:brightness-110 disabled:opacity-40">
              {apiBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Code2 className="h-4 w-4" />} Request sandbox key
            </button>
            {apiMsg && <div className="text-[11px] text-mint">{apiMsg}</div>}
          </div>

          <div className="mt-5 flex items-center gap-2 rounded-xl border border-line bg-ink/40 px-4 py-3 text-[11px] text-slate-500">
            <Send className="h-3.5 w-3.5 shrink-0 text-mint" />
            Already integrating? The full endpoint reference lives on the <a href="/developers" className="font-semibold text-amber-300 hover:underline">Developers page</a>.
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2 text-center">
            {[
              { v: '38', l: 'corporate keys live', icon: <Code2 className="mx-auto h-4 w-4 text-amberx" /> },
              { v: '99.98%', l: 'blast API uptime', icon: <BadgeCheck className="mx-auto h-4 w-4 text-mint" /> },
            ].map((m) => (
              <div key={m.l} className="rounded-xl border border-line bg-ink/40 px-3 py-3">
                {m.icon}
                <div className="mt-1 font-display text-lg font-bold text-white">{m.v}</div>
                <div className="text-[10px] uppercase tracking-widest text-slate-600">{m.l}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
