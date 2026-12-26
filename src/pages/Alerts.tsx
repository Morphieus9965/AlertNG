import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { FilePlus2, Loader2, OctagonX, Search, ShieldCheck, SlidersHorizontal, Siren } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { STATES } from '../lib/data';
import { useLanguage } from '../lib/i18n';
import { timeAgo } from '../lib/format';
import AlertCard, { type AlertRow } from '../components/AlertCard';
import MapReveal from '../components/MapReveal';
import { cacheGet, cacheSet } from '../lib/offline';

function IntakeCountdown({ createdAt }: { createdAt: string }) {
  const [, tick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => tick((v) => v + 1), 20000);
    return () => clearInterval(t);
  }, []);
  const leftMs = new Date(createdAt).getTime() + 10 * 60 * 1000 - Date.now();
  if (leftMs <= 0) {
    return <span className="flex shrink-0 items-center gap-1.5 font-semibold text-amber-300"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-400" /> auto-verification running</span>;
  }
  const m = Math.ceil(leftMs / 60000);
  return <span className="flex shrink-0 items-center gap-1.5"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-sky-400" /> auto-escalates in ~{m} min</span>;
}

export default function Alerts() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [alerts, setAlerts] = useState<AlertRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [state, setState] = useState('all');
  const [status, setStatus] = useState<'active' | 'found' | 'cancelled' | 'all'>('active');
  const [params] = useSearchParams();
  const [view, setView] = useState<'alerts' | 'intakes'>(params.get('view') === 'intakes' ? 'intakes' : 'alerts');
  const [intakes, setIntakes] = useState<any[]>([]);
  const [loadingIntakes, setLoadingIntakes] = useState(true);

  useEffect(() => {
    apiFetch<any[]>('/api/reports?board=1')
      .then((d) => { const arr = Array.isArray(d) ? d : []; setIntakes(arr); cacheSet('intakes', arr); })
      .catch(() => { const c = cacheGet<any[]>('intakes'); if (c) setIntakes(c); })
      .finally(() => setLoadingIntakes(false));
  }, []);

  useEffect(() => {
    setLoading(true);
    apiFetch<AlertRow[]>('/api/alerts')
      .then((d) => {
        const arr = Array.isArray(d) ? d : [];
        setAlerts(arr);
        cacheSet('alerts', arr);
        setError('');
      })
      .catch((e) => {
        const cached = cacheGet<AlertRow[]>('alerts');
        if (cached) setError('Offline mode — showing the last-synced grid from your device cache');
        else setError(e.message || 'Failed to load alerts');
        if (cached) setAlerts(cached);
      })
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    return alerts.filter((a) => {
      if (status !== 'all' && a.status !== status) return false;
      if (state !== 'all' && a.state !== state) return false;
      const needle = q.trim().toLowerCase();
      if (needle && ![a.child_name, a.case_code, a.state, a.last_seen_location, a.description].join(' ').toLowerCase().includes(needle)) return false;
      return true;
    });
  }, [alerts, q, state, status]);

  const filteredI = useMemo(() => {
    return intakes.filter((r) => {
      if (state !== 'all' && r.state !== state) return false;
      const needle = q.trim().toLowerCase();
      if (needle && ![r.child_name, r.ref_code, r.state, r.last_seen || '', r.clothing || '', r.description || ''].filter(Boolean).join(' ').toLowerCase().includes(needle)) return false;
      return true;
    });
  }, [intakes, q, state]);

  const mapAlerts = filtered.map((a: any) => ({ id: a.id, child_name: a.child_name, age: a.age, lat: a.lat, lng: a.lng, status: a.status, case_code: a.case_code }));

  return (
    <div className="mx-auto max-w-7xl px-4 pb-24 pt-32 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.25em] text-amberx"><Siren className="h-3.5 w-3.5" /> National grid</div>
          <h1 className="mt-2 font-display text-3xl font-bold text-white sm:text-4xl">{t('nav.alerts')}</h1>
          <p className="mt-2 max-w-xl text-sm text-slate-400">Every active AMBER case on the sovereign grid. Markers pulse at the last confirmed location; dashed circles are the 50km broadcast geofence.</p>
        </div>
        <div className={`flex items-center gap-2 rounded-xl border border-line bg-panel px-3 py-1.5 ${view === 'intakes' ? 'invisible' : ''}`}>
          {(['active', 'found', 'cancelled', 'all'] as const).map((s) => (
            <button
              key={s}
              onClick={() => setStatus(s)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition ${status === s ? (s === 'found' ? 'bg-mint/15 text-mint' : s === 'cancelled' ? 'bg-red-500/15 text-red-300' : 'bg-amber-500/15 text-amber-300') : 'text-slate-500 hover:text-white'}`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6 inline-flex rounded-xl border border-line bg-panel p-1">
        <button onClick={() => setView('alerts')}
          className={`rounded-lg px-4 py-2 text-xs font-bold tracking-wide transition ${view === 'alerts' ? 'bg-amber-500/15 text-amber-300' : 'text-slate-500 hover:text-white'}`}>
          NATIONAL ALERTS
        </button>
        <button onClick={() => setView('intakes')}
          className={`rounded-lg px-4 py-2 text-xs font-bold tracking-wide transition ${view === 'intakes' ? 'bg-sky-500/15 text-sky-300' : 'text-slate-500 hover:text-white'}`}>
          CITIZEN INTAKES{intakes.length > 0 ? ` (${intakes.length})` : ''}
        </button>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search name, case code, location…"
            className="w-full rounded-xl border border-line bg-panel py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-slate-600 focus:border-amber-500/50 focus:outline-none"
          />
        </div>
        <div className="relative">
          <SlidersHorizontal className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
          <select
            value={state}
            onChange={(e) => setState(e.target.value)}
            className="appearance-none rounded-xl border border-line bg-panel py-2.5 pl-9 pr-8 text-sm text-white focus:border-amber-500/50 focus:outline-none"
          >
            <option value="all">All states</option>
            {STATES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <span className="text-xs text-slate-500">
          {view === 'alerts'
            ? `${filtered.length} case${filtered.length === 1 ? '' : 's'} on grid`
            : `${filteredI.length} intake${filteredI.length === 1 ? '' : 's'} awaiting review`}
        </span>
      </div>

      {error && <div className="mt-6 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">{error}</div>}

      {view === 'intakes' ? (
        <div className="mt-6">
          <div className="mb-5 flex flex-wrap items-center gap-2 rounded-xl border border-sky-500/25 bg-sky-500/5 px-4 py-3 text-[11px] leading-relaxed text-sky-200">
            <ShieldCheck className="h-4 w-4 shrink-0" />
            Every citizen intake is public here the second it is filed — full details, visible to everyone. Exactly 10 minutes later the auto-verification engine checks it and, on pass, fires it onto the national alert grid with no manual authorization. Only duplicates and detail-deficient filings are held back. Reporter identities stay shielded.
          </div>
          {loadingIntakes ? (
            <div className="flex h-60 items-center justify-center rounded-2xl border border-line bg-panel"><Loader2 className="h-7 w-7 animate-spin text-amberx" /></div>
          ) : filteredI.length === 0 ? (
            <div className="flex h-60 flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-line bg-panel text-center">
              <FilePlus2 className="h-6 w-6 text-slate-600" />
              <div className="text-sm text-slate-400">No intakes match the current filters</div>
              <Link to="/submit" className="text-xs font-semibold text-amber-300 hover:underline">File a missing-person case</Link>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {filteredI.map((r) => (
                <div key={r.id} className="rounded-2xl border border-line bg-panel p-5 transition hover:border-sky-500/40">
                  <div className="flex items-center gap-3">
                    <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border font-display text-xs font-bold ${r.status === 'escalated' ? 'border-mint/40 bg-mint/10 text-mint' : 'border-sky-500/30 bg-sky-500/10 text-sky-300'}`}>
                      {(r.child_name || '?').split(' ').filter(Boolean).map((w: string) => w[0]).slice(0, 2).join('')}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display text-sm font-bold text-white">{r.child_name}, {r.age}</span>
                        <span className="text-[10px] text-slate-500">{r.gender === 'F' ? 'Female' : 'Male'}</span>
                        <span className={`ml-auto rounded border px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider ${r.status === 'escalated' ? 'border-mint/40 bg-mint/10 text-mint' : r.status === 'flagged' ? 'border-red-500/40 bg-red-500/10 text-red-300' : r.status === 'resolved' ? 'border-mint/30 bg-mint/5 text-mint/80' : r.status === 'rejected' ? 'border-slate-500/40 bg-slate-500/10 text-slate-500' : r.status === 'promoting' ? 'border-amber-500/40 bg-amber-500/10 text-amber-300' : 'border-sky-500/40 bg-sky-500/10 text-sky-300'}`}>
                          {r.status === 'escalated' ? 'ON NATIONAL ALERT' : r.status === 'flagged' ? 'checks failed' : r.status === 'promoting' ? 'verifying' : r.status.replace('_', ' ')}
                        </span>
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[11px] text-slate-500">
                        <span className="font-mono text-sky-300/80">{r.ref_code}</span><span>·</span>{r.last_seen}, {r.state}<span>·</span>{timeAgo(r.created_at)}
                      </div>
                    </div>
                  </div>
                  {r.photo_url && <img src={r.photo_url} alt={r.child_name} loading="lazy" className="mt-3 h-32 w-full rounded-xl border border-line object-cover" />}
                  {r.description && <p className="mt-3 text-xs leading-relaxed text-slate-400">{r.description}</p>}
                  {(r.lga || r.lat) && (
                    <div className="mt-2 text-[10px] text-slate-600">
                      {r.lga ? `LGA: ${r.lga}` : ''}{r.lga && r.lat ? ' · ' : ''}{r.lat ? `geo-tagged ${Number(r.lat).toFixed(3)}, ${Number(r.lng).toFixed(3)}` : ''}
                    </div>
                  )}
                  {r.officer_note && (
                    <p className="mt-2 rounded-lg border border-line bg-ink/50 px-3 py-2 text-[11px] leading-relaxed text-slate-500">
                      <span className="font-semibold text-slate-300">Grid note:</span> {r.officer_note}
                    </p>
                  )}
                  <div className="mt-3 flex items-center justify-between gap-3 border-t border-line/60 pt-3 text-[10px] text-slate-600">
                    <span className="truncate">Wearing: <span className="text-slate-400">{r.clothing || '—'}</span></span>
                    {r.linked_alert_id ? (
                      <Link to={`/alerts/${r.linked_alert_id}`} className="shrink-0 font-bold text-mint hover:underline">Live alert →</Link>
                    ) : r.status === 'flagged' || r.status === 'rejected' ? (
                      <span className="shrink-0 font-semibold text-red-300/80">held — see grid note</span>
                    ) : r.status === 'resolved' ? (
                      <span className="shrink-0 font-semibold text-mint">case closed</span>
                    ) : (
                      <IntakeCountdown createdAt={r.created_at} />
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <div className="order-1">
          <div className="lg:sticky lg:top-32">
            <MapReveal alerts={mapAlerts} height={560} onSelect={(id) => navigate(`/alerts/${id}`)} />
            <div className="mt-3 flex items-center justify-between text-[11px] text-slate-500">
              <span className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-amberx" /> Active geofence</span>
              <span className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-mint" /> Recovered</span>
              <span className="hidden sm:inline">Click a marker to open the case file</span>
            </div>

            {/* Kill Switch protocol — public definition */}
            <div className="mt-5 rounded-2xl border border-red-500/25 bg-red-500/5 p-5">
              <div className="flex items-center gap-2 font-display text-sm font-bold text-white"><OctagonX className="h-4 w-4 text-red-400" /> Kill Switch Protocol</div>
              <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500">
                False alerts erode the grid's credibility — and trust is harder to rebuild than code. Cancellation is deliberately rare and strictly governed:
              </p>
              <ol className="mt-3 space-y-2 text-[11px] leading-relaxed text-slate-400">
                <li className="flex gap-2"><span className="font-mono font-bold text-red-300">1</span> <span><span className="font-semibold text-white">Who may cancel:</span> only the issuing command's <span className="text-red-300">Controller of Alerts</span>, the <span className="text-red-300">National Grid Duty Officer</span>, or an <span className="text-red-300">Inspector-General Delegate</span>. Every other role is rejected by the grid and audit-logged.</span></li>
                <li className="flex gap-2"><span className="font-mono font-bold text-red-300">2</span> <span><span className="font-semibold text-white">What happens instantly:</span> a CAP <span className="font-mono">Cancel</span> payload fires on SMS, USSD, radio/TV and push (target: under 5 minutes), the case page gains a permanent retraction banner stating the reason and the authority, and all citizen data is destroyed at once.</span></li>
                <li className="flex gap-2"><span className="font-mono font-bold text-red-300">3</span> <span><span className="font-semibold text-white">Your role:</span> if you shared a cancelled alert, delete or correct your post. Uncorrected shares keep suspects and families in danger.</span></li>
              </ol>
              <div className="mt-3 flex items-center gap-1.5 text-[10px] text-slate-600"><ShieldCheck className="h-3 w-3 text-mint" /> Every cancellation is public, reasoned, attributed and permanent.</div>
            </div>
          </div>
        </div>

        <div className="order-2 space-y-4">
          {loading ? (
            <div className="flex h-60 items-center justify-center rounded-2xl border border-line bg-panel"><Loader2 className="h-7 w-7 animate-spin text-amberx" /></div>
          ) : filtered.length === 0 ? (
            <div className="flex h-60 flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-line bg-panel text-center">
              <Siren className="h-6 w-6 text-slate-600" />
              <div className="text-sm text-slate-400">No cases match the current filters</div>
              <button onClick={() => { setQ(''); setState('all'); setStatus('all'); }} className="text-xs font-semibold text-amber-300 hover:underline">Reset filters</button>
            </div>
          ) : (
            filtered.map((a, i) => <AlertCard key={a.id} alert={a} index={i} />)
          )}
        </div>
      </div>
      )}
    </div>
  );
}
