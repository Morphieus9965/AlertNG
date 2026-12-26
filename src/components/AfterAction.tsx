import { BadgeCheck, Clock3, FileText, MoonStar, Star, Trash2 } from 'lucide-react';
import { dateFmt } from '../lib/format';

/** Auto-generated after-action review for recovered cases — built from live grid data. */
export default function AfterAction({ alert, sightings }: { alert: any; sightings: any[] }) {
  const issued = new Date(alert.created_at).getTime();
  const foundAt = alert.found_at ? new Date(alert.found_at).getTime() : null;
  const verified = sightings.filter((s) => ['verified', 'decisive'].includes(s.status));
  const firstTip = verified.length ? Math.min(...verified.map((s) => new Date(s.created_at).getTime())) : null;
  const decisive = sightings.find((s) => s.is_decisive || s.status === 'decisive');

  const hrs = (ms: number) => `${Math.round(ms / 360000) / 10}h`;

  const events = [
    { icon: FileText, label: 'Alert issued', time: alert.created_at, note: `${alert.agency} · 4 gates passed`, dur: null as string | null },
    firstTip
      ? { icon: Clock3, label: 'First actionable tip', time: new Date(firstTip).toISOString(), note: `AI credibility ${verified[0]?.credibility_score ?? '—'}/100`, dur: `T+${hrs(firstTip - issued)}` }
      : null,
    decisive
      ? { icon: Star, label: 'Decisive tip — lock-on', time: decisive.created_at, note: 'Hero Badge minted', dur: `T+${hrs(new Date(decisive.created_at).getTime() - issued)}` }
      : null,
    foundAt
      ? { icon: BadgeCheck, label: 'Recovered — case closed', time: alert.found_at, note: 'Resolution broadcast fired to all recipients', dur: `T+${hrs(foundAt - issued)}` }
      : null,
    foundAt
      ? { icon: Trash2, label: 'Citizen data purge (72h)', time: new Date(foundAt + 72 * 3600000).toISOString(), note: 'Photos, locations and identities destroyed', dur: `T+${hrs(foundAt + 72 * 3600000 - issued)}` }
      : null,
  ].filter(Boolean) as any[];

  return (
    <div className="rounded-2xl border border-line bg-panel p-5">
      <div className="flex items-center gap-2">
        <MoonStar className="h-4 w-4 text-mint" />
        <h2 className="font-display text-base font-bold text-white">After-action review</h2>
        <span className="ml-auto rounded bg-mint/10 px-2 py-0.5 font-mono text-[10px] font-bold text-mint">auto-generated</span>
      </div>
      <div className="mt-4 space-y-0">
        {events.map((e, i) => (
          <div key={i} className="flex gap-3">
            <div className="flex flex-col items-center">
              <div className="flex h-7 w-7 items-center justify-center rounded-full border border-mint/40 bg-mint/10">
                <e.icon className="h-3.5 w-3.5 text-mint" />
              </div>
              {i < events.length - 1 && <div className="h-6 w-0.5 bg-mint/20" />}
            </div>
            <div className="pb-4">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-semibold text-white">{e.label}</span>
                {e.dur && <span className="rounded bg-amber-500/10 px-1.5 py-0.5 font-mono text-[9px] font-bold text-amber-300">{e.dur}</span>}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500">{dateFmt(e.time)} · {e.note}</div>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-2 rounded-lg border border-line bg-ink/50 px-3 py-2 text-[10px] text-slate-600">
        Exported to command review board · used to train the corridor prediction model
      </div>
    </div>
  );
}
