import { Link } from 'react-router-dom';
import { Clock3, Database, Fingerprint, Globe2, Landmark, Lock, ShieldCheck, Trash2, UserX } from 'lucide-react';

const SECTIONS = [
  {
    icon: UserX, title: 'Identity by default is anonymous',
    body: 'You can file a sighting or a missing-person case without a name or phone number. When you do volunteer contact details, they are never stored in the clear: we keep a salted SHA-256 hash that nobody — including AlertNG staff — can reverse into your identity. Officers see what you saw, never who you are, unless you explicitly choose otherwise.',
  },
  {
    icon: Clock3, title: '72-hour auto-purge, no exceptions',
    body: 'When a child is recovered, every citizen-submitted artefact for that case — photos, voice notes, location pings, descriptions, contact hashes — is destroyed automatically 72 hours after closure. The purge runs at the database layer, not by manual request. These artefacts are never backed up, exported, or used for analytics.',
  },
  {
    icon: Database, title: 'What we keep, and why',
    body: 'The grid retains: alert case files (child name, description, clothing, last-seen location) while a case is active; aggregated, non-personal delivery statistics for accountability dashboards; and anonymized Hero Badge pseudonyms. Alert case files for recovered children are retained for public transparency, stripped of all citizen-submitted material.',
  },
  {
    icon: Lock, title: 'Encryption in transit, sovereignty in law',
    body: 'All traffic is TLS 1.3 encrypted. Official sessions use token-based authentication with audit logging. Data is processed under the Nigeria Data Protection Regulation (NDPR): it stays within the jurisdiction, is never sold, and is never shared with advertisers or data brokers. Government partners access case data — not citizen identities.',
  },
  {
    icon: Fingerprint, title: 'Consent manager',
    body: 'Notification channels (SMS, push, USSD), live-alert toasts, the audible siren and anonymous-by-default reporting are all opt-in and reversible from Settings. Consent state is stored on your device; revoking it takes effect immediately and does not require an account.',
  },
  {
    icon: Landmark, title: 'Breach protocol',
    body: 'If a security incident risks data you hold in the grid, we will disclose it publicly on this domain within 72 hours with scope, cause and remediation — the same window in which we purge your submissions. Security researchers may reach the team via the contact page.',
  },
];

export default function Privacy() {
  return (
    <div className="mx-auto max-w-4xl px-4 pb-24 pt-32 sm:px-6">
      <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.25em] text-mint"><Lock className="h-3.5 w-3.5" /> Legal · NDPR compliant</div>
      <h1 className="mt-2 font-display text-3xl font-bold text-white sm:text-4xl">Privacy Policy</h1>
      <p className="mt-2 max-w-2xl text-sm text-slate-400">
        Last updated July 2026. This policy governs the AlertNG national missing-persons grid, operated as a Public-Private Partnership with NAPTIP, the Nigeria Police Force and the NCC.
      </p>

      <div className="mt-8 flex items-center gap-3 rounded-2xl border border-mint/25 bg-mint/5 p-5">
        <ShieldCheck className="h-8 w-8 shrink-0 text-mint" />
        <p className="text-sm leading-relaxed text-slate-300">
          <span className="font-bold text-white">The one-sentence version:</span> your identity is a hash we cannot reverse, your submissions self-destruct 72 hours after recovery, and nothing personal is ever sold — that is architecture, not a promise.
        </p>
      </div>

      <div className="mt-10 space-y-8">
        {SECTIONS.map((s, i) => (
          <section key={s.title} className="flex gap-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-mint/25 bg-mint/10">
              <s.icon className="h-5 w-5 text-mint" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-white"><span className="mr-2 font-mono text-xs text-slate-600">{String(i + 1).padStart(2, '0')}</span>{s.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">{s.body}</p>
            </div>
          </section>
        ))}
      </div>

      <div className="mt-12 rounded-2xl border border-line bg-panel p-6">
        <h2 className="flex items-center gap-2 font-display text-base font-bold text-white"><Globe2 className="h-4 w-4 text-amberx" /> Data Controller & contact</h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-400">
          Data Controller: AlertNG Technologies Ltd. (RC 1847291), jointly with participating agencies for their respective processing. Data Protection Officer reachable via the <Link to="/contact" className="text-amber-300 hover:underline">contact desk</Link>. Complaints may also be lodged with the Nigeria Data Protection Commission (NDPC).
        </p>
        <p className="mt-3 flex items-center gap-2 text-xs text-slate-500"><Trash2 className="h-3.5 w-3.5" /> Requests for access, rectification or erasure are honoured within 7 days — most data is purged long before that by design.</p>
      </div>
    </div>
  );
}
