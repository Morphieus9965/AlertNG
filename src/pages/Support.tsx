import { BookOpen, Building, HeartHandshake, Landmark, PhoneCall, Scale, ShieldCheck, Stethoscope, Users, Waypoints } from 'lucide-react';
import { Link } from 'react-router-dom';

const UNITS = [
  {
    icon: HeartHandshake, name: 'Family Liaison Unit', org: 'NAPTIP Counter-Trafficking',
    desc: 'A named officer assigned to every family within 24h of a filed case. Counsels on handling ransom calls, media pressure and community speculation. Free, confidential, available in the big-four languages.',
    contact: '627 (toll-free)', accent: 'text-violet-300 bg-violet-500/10 border-violet-500/25',
  },
  {
    icon: Stethoscope, name: 'Trauma Counselling Network', org: 'Partnered NGOs & state hospitals',
    desc: 'Child psychologists specialised in abduction trauma, for the recovered child and the family. Session blocks of 6–12, in-person at state hospitals or by phone in remote LGAs.',
    contact: 'Referral via liaison officer', accent: 'text-mint bg-mint/10 border-mint/25',
  },
  {
    icon: Scale, name: 'Legal Aid Council of Nigeria', org: 'Federal legal assistance',
    desc: 'Free counsel for prosecution follow-through: evidence preservation, witness protection, compensation claims under the Trafficking in Persons Act. No family should face court alone.',
    contact: 'www.legalaidcouncil.gov.ng', accent: 'text-sky-300 bg-sky-500/10 border-sky-500/25',
  },
  {
    icon: Building, name: 'Shelter & Reintegration', org: 'NAPTIP shelters nationwide',
    desc: 'Secure short-stay shelter for children recovered from trafficking, with school re-enrolment support, birth-registration fixes and family-tracing for long-missing cases.',
    contact: 'State NAPTIP offices', accent: 'text-amber-300 bg-amber-500/10 border-amber-500/25',
  },
  {
    icon: Users, name: 'Survivor Circles', org: 'Community peer support',
    desc: 'Monthly moderated circles for families whose cases resolved — the ones who came through it guide the ones still inside it. Held at community halls, coordinated by Green-Badge leaders.',
    contact: 'Ask at community watch meetings', accent: 'text-emerald-300 bg-emerald-500/10 border-emerald-500/25',
  },
  {
    icon: BookOpen, name: 'School Return Programme', org: 'State education boards',
    desc: 'Fast-track re-enrolment after recovery: no school may deny readmission to a recovered child, uniforms and materials covered by the reintegration fund.',
    contact: 'via Family Liaison Unit', accent: 'text-red-300 bg-red-500/10 border-red-500/25',
  },
];

const FIRST72 = [
  { t: 'Hour 0–2', d: 'Filemediately on the grid (no 24h myth). Give current photo and today’s outfit. Do NOT negotiate publicly or post bounty offers — it invites hoax predators.' },
  { t: 'Hour 2–24', d: 'Your liaison officer is assigned. Route ALL media requests through them — one spokesperson protects the investigation and your child’s privacy.' },
  { t: 'Day 2–3', d: 'Counselling session one booked. Keep routines for siblings — children read fear. Grid updates arrive automatically via your chosen channels.' },
];

export default function Support() {
  return (
    <div className="mx-auto max-w-7xl px-4 pb-24 pt-32 sm:px-6">
      <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.25em] text-mint"><HeartHandshake className="h-3.5 w-3.5" /> Family support hub</div>
      <h1 className="mt-2 font-display text-3xl font-bold text-white sm:text-4xl">You are not alone in the search</h1>
      <p className="mt-2 max-w-2xl text-sm text-slate-400">
        When a child goes missing the family becomes a second victim. Every service below is free, confidential and connected to your case file — counselling, legal aid, shelter, school re-entry.
      </p>

      {/* first-72 compass */}
      <div className="mt-10">
        <h2 className="flex items-center gap-2 font-display text-lg font-bold text-white"><Waypoints className="h-4 w-4 text-amberx" /> The first 72 hours — family compass</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {FIRST72.map((s) => (
            <div key={s.t} className="rounded-2xl border border-amber-500/20 bg-amber-500/5 p-5">
              <div className="font-mono text-xs font-bold text-amber-300">{s.t}</div>
              <p className="mt-2 text-xs leading-relaxed text-slate-400">{s.d}</p>
            </div>
          ))}
        </div>
      </div>

      {/* units grid */}
      <div className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {UNITS.map((u) => (
          <div key={u.name} className="flex flex-col rounded-2xl border border-line bg-panel p-6">
            <div className={`flex h-10 w-10 items-center justify-center rounded-xl border ${u.accent}`}>
              <u.icon className="h-5 w-5" />
            </div>
            <h3 className="mt-4 font-display text-[15px] font-bold text-white">{u.name}</h3>
            <div className="text-[10px] font-semibold uppercase tracking-widest text-slate-500">{u.org}</div>
            <p className="mt-2 flex-1 text-xs leading-relaxed text-slate-500">{u.desc}</p>
            <div className="mt-4 flex items-center gap-2 border-t border-line/60 pt-3 text-[11px] font-semibold text-slate-300">
              <PhoneCall className="h-3.5 w-3.5 text-mint" /> {u.contact}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-10 grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-mint/20 bg-mint/5 p-6">
          <h3 className="flex items-center gap-2 font-display text-base font-bold text-white"><ShieldCheck className="h-4 w-4 text-mint" /> Privileged by design</h3>
          <p className="mt-2 text-xs leading-relaxed text-slate-400">
            Conversations with counsellors and legal aid are not stored on the grid. The platform holds only operational case data — and even that auto-purges 72h after recovery. Your family’s privacy survives the crisis.
          </p>
        </div>
        <div className="flex flex-col justify-between rounded-2xl border border-line bg-panel p-6">
          <div>
            <h3 className="flex items-center gap-2 font-display text-base font-bold text-white"><Landmark className="h-4 w-4 text-amberx" /> Need to file first?</h3>
            <p className="mt-2 text-xs leading-relaxed text-slate-400">Support services activate the moment your case exists on the grid. Filing takes two minutes and works even on a feature phone via *347#.</p>
          </div>
          <Link to="/submit" className="mt-4 inline-flex w-max items-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 px-5 py-3 text-sm font-bold text-[#1a1205]">
            File a missing-person case
          </Link>
        </div>
      </div>
    </div>
  );
}
