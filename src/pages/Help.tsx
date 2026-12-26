import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, Hash, HelpCircle, LifeBuoy, Phone, Radio, Search, ShieldCheck, Siren } from 'lucide-react';

const FAQS = [
  { q: 'Do I have to wait 24 hours before reporting a missing child?', a: 'Absolutely not — that rule is a myth and a deadly one. File immediately at /submit, via *347#, or by calling 112. Recoveries inside the first 3 hours are roughly six times likelier.' },
  { q: 'I have no smartphone and no data. Can I still get and send alerts?', a: 'Yes. Dial *347# from any phone on any Nigerian network to hear the latest alert in your area, report a sighting by keypad or voice, or check a case reference code. USSD sessions are free.' },
  { q: 'What happens when I report a sighting?', a: 'Your tip is scored by the fake-news filter (photo evidence, keyword cross-match against the alert, corroboration from nearby reports). Prioritised tips reach the case officer in real time; hoaxes never do. Your identity stays a salted hash and everything you submitted is purged 72 hours after the child is found.' },
  { q: 'Who is allowed to issue an Amber alert?', a: 'Only credentialed officials of partner agencies (NAPTIP, Police, NSCDC, DSS). Every issuance is logged against the officer’s session, must pass the four international gates, and appears on the public grid for transparency.' },
  { q: 'Why did the app buzz me about a case far from where I live?', a: 'Alert radius is yours to control in Settings · Alert reception — from hyper-local 5km to state-wide 200km. You can also silence the siren while keeping silent toasts.' },
  { q: 'How do I track a case I filed?', a: 'Keep the MP-XXXX-XXXX reference code shown after filing. Enter it in the tracker on the Submit Case page (or dial *347# → option 3 on a feature phone) to see the live status: submitted, under review, escalated, or resolved.' },
  { q: 'What is a Hero Badge?', a: 'A gamified thank-you for useful eyes. Verified tips earn points; a decisive tip (one that materially moves a recovery) mints Gold or Platinum. Badges use anonymized codenames — leaderboard glory, zero exposure.' },
  { q: 'Can the alert be in my language?', a: 'Broadcasts are generated simultaneously in English, Hausa, Igbo, Yorùbá and Pidgin for SMS, USSD, radio read-out and push. The app interface also switches languages from the globe menu in the top bar.' },
  { q: 'The grid is unreachable in my area. Is my report lost?', a: 'No. The app caches the latest alerts on-device and queues any report you file offline; it auto-syncs the moment any signal returns — you will see a confirmation toast. Critical tips can also ride plain SMS to 34447.' },
  { q: 'How do officials and partner systems integrate?', a: 'Read the API documentation at /developers for public endpoints and token-guarded official ones, then request partner credentials through the contact desk. All payloads are OASIS CAP 1.2.' },
];

const CARDS = [
  { icon: Phone, title: 'Emergency: 112', desc: 'Life-threatening danger right now? Call first, file second.', href: undefined },
  { icon: Hash, title: 'USSD *347#', desc: 'Any phone, any network, zero data. Alerts, reports, tracking.', href: undefined },
  { icon: Siren, title: 'File a case', desc: 'Missing person? Two-minute intake with a tracking code.', href: '/submit' },
  { icon: ShieldCheck, title: 'NAPTIP: 627', desc: 'Toll-free anti-trafficking hotline, 24/7.', href: undefined },
];

export default function Help() {
  const [open, setOpen] = useState<number | null>(0);
  const [query, setQuery] = useState('');
  const list = FAQS.filter((f) => !query || (f.q + f.a).toLowerCase().includes(query.toLowerCase()));

  return (
    <div className="mx-auto max-w-4xl px-4 pb-24 pt-32 sm:px-6">
      <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.25em] text-amberx"><LifeBuoy className="h-3.5 w-3.5" /> Help center</div>
      <h1 className="mt-2 font-display text-3xl font-bold text-white sm:text-4xl">Guides & answers</h1>
      <p className="mt-2 max-w-xl text-sm text-slate-400">Everything a citizen, guardian or official needs to use the grid with confidence.</p>

      <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {CARDS.map((c) => {
          const inner = (
            <>
              <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-amber-500/25 bg-amber-500/10"><c.icon className="h-4 w-4 text-amber-300" /></div>
              <div className="mt-3 font-display text-sm font-bold text-white">{c.title}</div>
              <div className="mt-1 text-[11px] leading-relaxed text-slate-500">{c.desc}</div>
            </>
          );
          return c.href ? (
            <Link key={c.title} to={c.href} className="rounded-2xl border border-line bg-panel p-5 transition hover:border-amber-500/40">{inner}</Link>
          ) : (
            <div key={c.title} className="rounded-2xl border border-line bg-panel p-5">{inner}</div>
          );
        })}
      </div>

      <div className="relative mt-10">
        <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search the answers…"
          className="w-full rounded-xl border border-line bg-panel py-3.5 pl-11 pr-4 text-sm text-white placeholder:text-slate-600 focus:border-amber-500/50 focus:outline-none" />
      </div>

      <div className="mt-6 space-y-3">
        {list.length === 0 && <div className="rounded-2xl border border-dashed border-line bg-panel p-8 text-center text-sm text-slate-500">No answer matches — try different words or reach the <Link to="/contact" className="text-amber-300 hover:underline">contact desk</Link>.</div>}
        {list.map((f, i) => {
          const isOpen = open === i;
          return (
            <div key={f.q} className={`overflow-hidden rounded-2xl border transition-colors ${isOpen ? 'border-amber-500/30 bg-panel2' : 'border-line bg-panel'}`}>
              <button onClick={() => setOpen(isOpen ? null : i)} className="flex w-full items-center gap-3 p-5 text-left">
                <HelpCircle className={`h-5 w-5 shrink-0 ${isOpen ? 'text-amberx' : 'text-slate-600'}`} />
                <span className={`text-sm font-semibold ${isOpen ? 'text-white' : 'text-slate-300'}`}>{f.q}</span>
                <ChevronDown className={`ml-auto h-4 w-4 shrink-0 text-slate-500 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
              </button>
              <AnimatePresence>
                {isOpen && (
                  <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="overflow-hidden">
                    <p className="border-t border-line/60 px-5 py-4 text-sm leading-relaxed text-slate-400">{f.a}</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>

      <div className="mt-10 flex items-center gap-3 rounded-2xl border border-line bg-panel p-5 text-xs text-slate-500">
        <Radio className="h-4 w-4 shrink-0 text-amberx" />
        Still stuck? The contact desk answers within one working day — and emergencies never wait for email: <Link to="/contact" className="font-semibold text-amber-300 hover:underline">contact us</Link>.
      </div>
    </div>
  );
}
