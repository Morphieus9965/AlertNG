import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown } from 'lucide-react';

const FAQS = [
  {
    q: 'Who can trigger an alert?',
    a: 'Only credentialed officials from NAPTIP, the Nigeria Police Force, NSCDC or DSS — signing in through the secure console — and only when the international gates pass: a minor ≤17 (AMBER class) or an endangered adult 18+ designated at-risk (trafficking, vulnerability, imminent harm), confirmed abduction or endangerment, imminent danger, and enough descriptive data. Custody disputes and runaways are blocked by design to prevent alert fatigue.',
  },
  {
    q: 'Is my data safe when I report?',
    a: 'Yes. Your identity is stored as a salted hash — even the grid cannot reverse it. Everything you submit (photos, voice notes, GPS) is end-to-end encrypted in transit and automatically destroyed 72 hours after the child is found. We are fully NDPR compliant and all data lives on sovereign infrastructure.',
  },
  {
    q: 'I don’t have a smartphone — can I still help?',
    a: 'Absolutely. Dial *347# from any phone with zero internet to read the latest alert near you, report a sighting by voice or SMS, or check a case reference. SMS intelligence also goes to shortcode 34447. None of it costs you a kobo — telecom partners sponsor the airtime.',
  },
  {
    q: 'Does it work without internet?',
    a: 'Yes. The app caches active alerts on your device and queues any report you file offline — it auto-syncs the moment you catch a signal. Critical alerts arrive by SMS and USSD, which work on the weakest 2G bars.',
  },
  {
    q: 'How is AlertNG funded?',
    a: 'Citizens never pay. Operations are sustained by B2G analytics contracts (crime heatmaps for state governments), telecom CSR sponsorships (MTN, Glo and Airtel underwrite SMS carriage), and corporate API partners. Citizen alert data is never sold — that is a founding rule.',
  },
];

export default function Faq() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className="divide-y divide-line/60">
      {FAQS.map((f, i) => (
        <div key={i}>
          <button onClick={() => setOpen(open === i ? null : i)}
            className="flex w-full items-center gap-3 py-4 text-left">
            <span className={`font-mono text-[11px] font-bold ${open === i ? 'text-amber-300' : 'text-slate-600'}`}>{String(i + 1).padStart(2, '0')}</span>
            <span className={`flex-1 text-sm font-semibold ${open === i ? 'text-white' : 'text-slate-300'}`}>{f.q}</span>
            <ChevronDown className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${open === i ? 'rotate-180 text-amber-300' : ''}`} />
          </button>
          <AnimatePresence initial={false}>
            {open === i && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25 }} className="overflow-hidden">
                <p className="pb-5 pl-9 pr-4 text-xs leading-relaxed text-slate-400">{f.a}</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      ))}
    </div>
  );
}
