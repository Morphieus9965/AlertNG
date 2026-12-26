import { useState } from 'react';
import { BookOpen, CheckCircle2, Copy, FileCode2, Globe2, KeyRound, Radio, ShieldCheck } from 'lucide-react';

const ENDPOINTS = [
  { method: 'GET', path: '/api/alerts', auth: 'Public', desc: 'All alerts, newest first. Filter with ?status=active|found&state=Lagos&limit=20. Single case: ?id=7.' },
  { method: 'POST', path: '/api/alerts', auth: 'Official token', desc: 'Issue a CAP-standard alert. Server enforces the four international gates; returns the alert, gate results and distribution logs.' },
  { method: 'PUT', path: '/api/alerts', auth: 'Official token', desc: '{ id, action: "found" } — closes a case and arms the 72-hour citizen-data purge.' },
  { method: 'GET', path: '/api/sightings', auth: 'Public', desc: 'Citizen tips. ?alert_id=7 for one case, ?recent=12 for the live ticker stream (privacy-stripped projections).' },
  { method: 'POST', path: '/api/sightings', auth: 'Public', desc: 'Submit a tip: { alert_id, location, description, photo_url?, state?, lat?, lng?, alias?, phone? }. Returns AI credibility score, status and scored flags.' },
  { method: 'POST', path: '/api/reports', auth: 'Public', desc: 'Citizen missing-person intake. Returns ref_code for the public status tracker.' },
  { method: 'GET', path: '/api/reports', auth: 'Mixed', desc: '?ref=MP-2026-0142 (public, privacy-stripped) · ?all=1 (official token: full moderation queue).' },
  { method: 'PUT', path: '/api/reports', auth: 'Official token', desc: 'Moderate: action under_review | escalate | resolved | rejected. Escalate requires attestation + geo-tag and fires the national blast.' },
  { method: 'GET', path: '/api/global-feeds', auth: 'Public', desc: 'Adapter Layer transactions: inbound partner payloads, normalized CAP, outbound handoffs.' },
  { method: 'POST', path: '/api/global-feeds', auth: 'Official token', desc: '{ action: "simulate" } pulls the next partner payload; { action: "forward", alert, partner } routes a CAP handoff.' },
  { method: 'GET', path: '/api/stats', auth: 'Public', desc: 'Grid analytics: KPIs, cases by state, 14-day pulse, channel throughput, hoax funnel, Hero Badges.' },
  { method: 'POST', path: '/api/upload', auth: 'Public', desc: 'Evidence vault: { fileName, fileBase64, contentType } → public URL. Max ~4MB; compress client-side first.' },
];

const SAMPLE = `curl -X POST https://<your-grid-host>/api/sightings \\
  -H 'Content-Type: application/json' \\
  -d '{
    "alert_id": 1,
    "location": "Ogui Road, Enugu",
    "description": "Red Toyota Corolla, ENU plate, parked behind the stadium...",
    "lat": 6.4521, "lng": 7.5103
  }'

→ 201
{
  "score": 82,
  "status": "verified",
  "flags": [
    { "text": "Cross-matched 2 alert attribute(s): corolla, uniform", "delta": 12 },
    { "text": "Corroborated by 2 nearby report(s) in 6h window", "delta": 10 }
  ],
  "sighting": { "id": 21, "case_code": "NG-AMB-2026-0147", ... }
}`;

export default function Developers() {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard?.writeText(SAMPLE);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="mx-auto max-w-5xl px-4 pb-24 pt-32 sm:px-6">
      <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.25em] text-amberx"><BookOpen className="h-3.5 w-3.5" /> Partner integration</div>
      <h1 className="mt-2 font-display text-3xl font-bold text-white sm:text-4xl">Grid API <span className="text-slate-600">v1</span></h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400">
        REST over HTTPS, JSON in and out. Citizen endpoints are open by design — newsrooms, NGOs and state agencies are encouraged to build on the public feed. Official endpoints require a session token from agency credentials.
      </p>

      <div className="mt-8 grid gap-3 sm:grid-cols-3">
        {[
          { icon: KeyRound, t: 'Auth', d: 'Bearer token from /login session. Official routes return 401 without it; all access is audit-logged.' },
          { icon: FileCode2, t: 'Protocol', d: 'Alerts serialize as OASIS CAP 1.2 — inspectable on any case file or via /api/alerts?id=.' },
          { icon: Radio, t: 'Fair use', d: 'Public routes: 60 req/min per IP. Scrape kindly — /api/stats covers most dashboard needs in one call.' },
        ].map((c) => (
          <div key={c.t} className="rounded-2xl border border-line bg-panel p-5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-amber-500/25 bg-amber-500/10"><c.icon className="h-4 w-4 text-amber-300" /></div>
            <div className="mt-3 font-display text-sm font-bold text-white">{c.t}</div>
            <div className="mt-1 text-[11px] leading-relaxed text-slate-500">{c.d}</div>
          </div>
        ))}
      </div>

      <div className="mt-10 overflow-hidden rounded-2xl border border-line">
        <div className="grid grid-cols-[64px_minmax(0,1.4fr)_minmax(0,2.6fr)] gap-3 border-b border-line bg-ink/50 px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-500 max-sm:hidden">
          <span>Method</span><span>Endpoint · auth</span><span>Contract</span>
        </div>
        <div className="divide-y divide-line/60 bg-panel">
          {ENDPOINTS.map((e) => (
            <div key={e.method + e.path + e.desc.slice(0, 10)} className="grid gap-2 px-5 py-4 sm:grid-cols-[64px_minmax(0,1.4fr)_minmax(0,2.6fr)] sm:gap-3">
              <span className={`h-fit w-fit rounded-md border px-2 py-1 font-mono text-[10px] font-bold ${e.method === 'GET' ? 'border-sky-500/30 bg-sky-500/10 text-sky-300' : e.method === 'POST' ? 'border-amber-500/30 bg-amber-500/10 text-amber-300' : 'border-violet-500/30 bg-violet-500/10 text-violet-300'}`}>{e.method}</span>
              <div>
                <div className="font-mono text-[12px] font-semibold text-white">{e.path}</div>
                <div className={`mt-1 w-fit rounded px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider ${e.auth === 'Public' ? 'bg-mint/10 text-mint' : e.auth === 'Mixed' ? 'bg-sky-500/10 text-sky-300' : 'bg-amber-500/10 text-amber-300'}`}>{e.auth}</div>
              </div>
              <div className="text-xs leading-relaxed text-slate-400">{e.desc}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-8 overflow-hidden rounded-2xl border border-line">
        <div className="flex items-center justify-between border-b border-line bg-ink/50 px-5 py-3">
          <span className="flex items-center gap-2 text-xs font-bold text-white"><FileCode2 className="h-4 w-4 text-amberx" /> Example: filing a citizen tip</span>
          <button onClick={copy} className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-400 transition hover:text-amber-300">
            {copied ? <CheckCircle2 className="h-3.5 w-3.5 text-mint" /> : <Copy className="h-3.5 w-3.5" />} {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
        <pre className="cap-pre max-h-96 overflow-auto bg-[#04101f] p-5 text-slate-300">{SAMPLE}</pre>
      </div>

      <div className="mt-8 flex items-start gap-3 rounded-2xl border border-amber-500/25 bg-amber-500/5 p-5 text-xs leading-relaxed text-slate-400">
        <Globe2 className="mt-0.5 h-4 w-4 shrink-0 text-amberx" />
        International relay partners (IPAWS, EU-ALERT nodes, NGO desks): exchange is CAP-over-REST with mutual TLS. Request onboarding via the contact desk — include your scheme identifier and we will map your dialect onto the Adapter Layer within one working week.
      </div>

      <div className="mt-4 flex items-center gap-2 text-[11px] text-slate-600">
        <ShieldCheck className="h-3.5 w-3.5 text-mint" /> Abuse of public endpoints (credential stuffing, hoax flooding) is rate-limited and referred under the Terms of Service.
      </div>
    </div>
  );
}
