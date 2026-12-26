import { Link } from 'react-router-dom';
import { AlertTriangle, FileText, Gavel, Radio, Scale, ShieldCheck, Siren, UserCheck } from 'lucide-react';

const CLAUSES = [
  {
    icon: UserCheck, title: '1. Eligibility & accounts',
    body: 'Any member of the public may use citizen features (viewing alerts, filing sightings and cases) without an account. Authority features — issuing alerts, case management, tip moderation, feed forwarding — are restricted to credentialed personnel of NAPTIP, the Nigeria Police Force, NSCDC, DSS and partner agencies, verified at sign-in and logged per session.',
  },
  {
    icon: Siren, title: '2. Acceptable use of the alert channel',
    body: 'Alerts are issued only when the international gates pass: the subject is a minor (17 or younger, AMBER class) or an adult formally designated at-risk (endangered 18+, e.g. trafficking or vulnerability, broadcast under the at-risk class), abduction or endangerment is confirmed, there is imminent danger of serious harm, and sufficient descriptive data exists. The system rejects submissions that fail these gates. Officials who attest falsely are subject to agency discipline; automated audit trails are furnished to oversight bodies on demand.',
  },
  {
    icon: AlertTriangle, title: '3. False reports are a civil and criminal matter',
    body: 'Knowingly filing a hoax sighting, a fabricated missing-person case, or tampering with alert content is an offence under Nigerian cybercrime and public-order statutes. Our fake-news filter blocks hoaxes network-wide; repeat offenders’ device fingerprints are denied service and referred to authorities. You use the grid on the understanding that every submission is scored and logged.',
  },
  {
    icon: Radio, title: '4. Distribution partners',
    body: 'SMS, USSD, radio and TV carriage is provided under CSR sponsorship by MTN, Glo and partner broadcasters. Delivery targets are best-effort: telecom outages, handset state and terrain affect reach. AlertNG does not guarantee that any specific device receives any specific alert, and no liability arises from carrier failure where reasonable redundancy was in place.',
  },
  {
    icon: Scale, title: '5. No substitute for emergency services',
    body: 'The grid supplements — never replaces — emergency response. In immediate danger call 112 first and file with AlertNG second. Information on this platform is provided as-is for public-safety purposes; reliance for any other purpose is at your own risk.',
  },
  {
    icon: FileText, title: '6. Content, evidence & takedown',
    body: 'By submitting a photo or voice note you grant AlertNG a limited licence to process it for case resolution, knowing it auto-destructs 72h after recovery. We may remove content violating this policy, dignity standards or child-protection law without notice. Cases closed in error may be reinstated by the issuing agency.',
  },
  {
    icon: Gavel, title: '7. Liability cap & disputes',
    body: 'To the extent permitted by law, AlertNG’s aggregate liability is capped at ₦1,000,000 per incident, excluding liability that cannot be limited by law. Disputes are governed by Nigerian law with venue in Lagos courts, following 30 days of good-faith negotiation.',
  },
];

export default function Terms() {
  return (
    <div className="mx-auto max-w-4xl px-4 pb-24 pt-32 sm:px-6">
      <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.25em] text-amberx"><Scale className="h-3.5 w-3.5" /> Legal · Effective July 2026</div>
      <h1 className="mt-2 font-display text-3xl font-bold text-white sm:text-4xl">Terms of Service</h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400">
        These terms govern use of the AlertNG national grid by citizens, officials and partner systems. By using the platform you accept them. Where these terms conflict with agency MOUs, the MOUs prevail for officials.
      </p>

      <div className="mt-10 space-y-6">
        {CLAUSES.map((c) => (
          <section key={c.title} className="flex gap-4 rounded-2xl border border-line bg-panel p-6">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-500/25 bg-amber-500/10">
              <c.icon className="h-5 w-5 text-amber-300" />
            </div>
            <div>
              <h2 className="font-display text-[15px] font-bold text-white">{c.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">{c.body}</p>
            </div>
          </section>
        ))}
      </div>

      <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-panel p-6">
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <ShieldCheck className="h-4 w-4 text-mint" /> Protocol: OASIS Common Alerting Protocol v1.2 · reviewed annually
        </div>
        <div className="flex gap-4 text-xs font-semibold">
          <Link to="/privacy" className="text-amber-300 hover:underline">Privacy Policy</Link>
          <Link to="/contact" className="text-amber-300 hover:underline">Legal contact</Link>
        </div>
      </div>
    </div>
  );
}
