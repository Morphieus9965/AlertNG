import { useState } from 'react';
import { Baby, Bell, FileCheck2, Globe2, Landmark, Lock, MapPinHouse, ShieldAlert, ShieldCheck, Trash2, UserRoundCheck } from 'lucide-react';
import { useSettings } from '../lib/settings';

function ConsentRow({ title, desc, on, onChange, locked = false }: any) {
  return (
    <div className="flex items-center gap-4 rounded-xl border border-line bg-ink/40 px-4 py-3.5">
      <button onClick={() => !locked && onChange(!on)} disabled={locked}
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${on ? 'bg-mint' : 'bg-line'} ${locked ? 'cursor-not-allowed opacity-80' : 'cursor-pointer'}`}>
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${on ? 'left-[22px]' : 'left-0.5'}`} />
      </button>
      <div className="flex-1">
        <div className="flex items-center gap-2 text-xs font-semibold text-white">{title}{locked && <Lock className="h-3 w-3 text-amber-300" />}</div>
        <div className="mt-0.5 text-[11px] leading-relaxed text-slate-500">{desc}</div>
      </div>
    </div>
  );
}

export default function PrivacyHub() {
  const { settings, patch } = useSettings();
  const [consents, setConsents] = useState({ analytics: true, coarseLocation: true, mediaPartner: false, researchOptIn: false });
  const set = (k: string, v: boolean) => setConsents((c) => ({ ...c, [k]: v }));

  return (
    <div className="mx-auto max-w-4xl px-4 pb-24 pt-32 sm:px-6">
      <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.25em] text-mint"><ShieldCheck className="h-3.5 w-3.5" /> Privacy & legal centre</div>
      <h1 className="mt-2 font-display text-3xl font-bold text-white">Consent, in plain language</h1>
      <p className="mt-2 max-w-2xl text-sm text-slate-400">No 40-page policy. What the grid collects, what it never touches, and the levers — all yours, right here.</p>

      <div className="mt-10 space-y-8">
        {/* consent manager */}
        <section>
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-white"><UserRoundCheck className="h-4 w-4 text-amberx" /> Consent manager</h2>
          <div className="mt-4 space-y-3">
            <ConsentRow title="Emergency alerts (required)" desc="Alerts within your radius. Cannot be off — this is the point of the grid." on={true} locked />
            <ConsentRow title="Anonymous usage analytics" desc="Crash-free counts (no identity, no content) that help tune blast latency." on={consents.analytics} onChange={(v: boolean) => set('analytics', v)} />
            <ConsentRow title="Coarse location for geo-fencing" desc="Cell-level position only, never GPS trails, never stored." on={consents.coarseLocation} onChange={(v: boolean) => set('coarseLocation', v)} />
            <ConsentRow title="Media partner sharing" desc="Let radio/TV partners quote your anonymous tip text on air. Off by default." on={consents.mediaPartner} onChange={(v: boolean) => set('mediaPartner', v)} />
            <ConsentRow title="Research opt-in" desc="Let anonymised, purged-before-publication datasets train better trafficking models." on={consents.researchOptIn} onChange={(v: boolean) => set('researchOptIn', v)} />
            <ConsentRow title="Anonymity shield on reports" desc="Mirrors your Settings default for new reports and cases." on={settings.anonymousDefault} onChange={(v: boolean) => patch({ anonymousDefault: v })} />
          </div>
          <div className="mt-3 flex items-center gap-2 rounded-xl border border-amber-500/20 bg-amber-500/5 px-4 py-3 text-[11px] text-slate-400">
            <Baby className="h-4 w-4 shrink-0 text-amber-300" /> Minors: under-13 accounts cannot exist. Children appear only as subjects in verified cases — never as users, never as reporters.
          </div>
        </section>

        {/* sovereignty */}
        <section className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-line bg-panel p-6">
            <h3 className="flex items-center gap-2 font-display text-base font-bold text-white"><MapPinHouse className="h-4 w-4 text-mint" /> Data sovereignty</h3>
            <ul className="mt-3 space-y-2 text-[11px] leading-relaxed text-slate-400">
              <li className="flex gap-2"><Landmark className="mt-0.5 h-3.5 w-3.5 shrink-0 text-mint" /> Primary hosting in-country (Lagos region) under NDPR; cross-border copies are partner-ready CAP payloads only.</li>
              <li className="flex gap-2"><Globe2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-mint" /> International feeds arrive normalized; nothing about Nigerian citizens is sent upstream without legal instrument.</li>
              <li className="flex gap-2"><Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-mint" /> Reporter identity: salted hashes only — even a full database leak reveals nothing linkable.</li>
            </ul>
          </div>
          <div className="rounded-2xl border border-line bg-panel p-6">
            <h3 className="flex items-center gap-2 font-display text-base font-bold text-white"><Trash2 className="h-4 w-4 text-amber-300" /> Retention clock</h3>
            <div className="mt-3 space-y-2 text-[11px] leading-relaxed text-slate-400">
              <div className="flex justify-between rounded-lg border border-line bg-ink/50 px-3 py-2"><span>Citizen tips + photos (after recovery)</span><span className="font-mono font-bold text-amber-300">72h then destroyed</span></div>
              <div className="flex justify-between rounded-lg border border-line bg-ink/50 px-3 py-2"><span>Case files (anonymized)</span><span className="font-mono font-bold text-slate-300">indefinite (no PII)</span></div>
              <div className="flex justify-between rounded-lg border border-line bg-ink/50 px-3 py-2"><span>Audit trail (no PII)</span><span className="font-mono font-bold text-slate-300">7 years (legal)</span></div>
            </div>
          </div>
        </section>

        {/* breach + 2fa */}
        <section className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-red-500/20 bg-red-500/5 p-6">
            <h3 className="flex items-center gap-2 font-display text-base font-bold text-white"><ShieldAlert className="h-4 w-4 text-red-300" /> Breach alert system</h3>
            <p className="mt-2 text-[11px] leading-relaxed text-slate-400">
              Canaries in every dataset row, 24/7 integrity watchdog, and a standing rule: any suspected breach triggers SMS + robocall disclosure to affected users within 24 hours — NDPR's 72h regulator window beaten by design, not by PR.
            </p>
            <div className="mt-3 rounded-lg border border-red-500/25 bg-ink/40 px-3 py-2 font-mono text-[10px] text-red-200/80">LAST INTEGRITY SWEEP: 14 min ago · 0 anomalies</div>
          </div>
          <div className="rounded-2xl border border-line bg-panel p-6">
            <h3 className="flex items-center gap-2 font-display text-base font-bold text-white"><FileCheck2 className="h-4 w-4 text-sky-300" /> Officials: 2FA</h3>
            <p className="mt-2 text-[11px] leading-relaxed text-slate-400">
              Console access is email or Google sign-in plus a second factor enrolled per agency policy (TOTP app or biometric on agency devices). Sessions expire after 8h, sensitive actions (blasts, overrides) re-prompt, and every authenticated write lands in the audit trail.
            </p>
            <div className="mt-3 flex items-center gap-2 text-[10px] text-slate-600"><Bell className="h-3.5 w-3.5" /> Lost device? Your agency admin revokes in one click from User Management.</div>
          </div>
        </section>
      </div>
    </div>
  );
}
