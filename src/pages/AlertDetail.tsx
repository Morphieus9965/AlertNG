import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  BadgeCheck, Bell, Camera, Car, ChevronDown, ChevronLeft, Clock3, Facebook, FileCode2, Hash, Languages,
  Link2, Loader2, Lock, MapPin, MessageCircle, MessageSquare, Radio, Send, Share2, ShieldAlert,
  ShieldCheck, Trash2, Twitter, User, Zap,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { avatarStyle, compact, dateFmt, initials, purgeCountdown, timeAgo, victimPhoto } from '../lib/format';
import { broadcastText } from '../lib/broadcast';
import { buildCap } from '../lib/cap';
import { LANGS, type Lang } from '../lib/i18n';
import { RISK_COLORS } from '../lib/data';
import AlertMap from '../components/AlertMap';
import AgencyChat from '../components/AgencyChat';
import AfterAction from '../components/AfterAction';

function ChannelBar({ icon: Icon, label, value, max, color }: any) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between text-xs">
        <span className="flex items-center gap-2 text-slate-400"><Icon className="h-3.5 w-3.5" /> {label}</span>
        <span className="font-mono font-semibold text-white">{compact(value)}</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-line/60">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${Math.max(3, Math.round((value / max) * 100))}%` }}
          transition={{ duration: 1.1, ease: 'easeOut' }}
          className={`h-full rounded-full ${color}`}
        />
      </div>
    </div>
  );
}

function ShareBar({ alert }: { alert: any }) {
  const [copied, setCopied] = useState(false);
  const url = typeof window !== 'undefined' ? window.location.href : '';
  const text = `AMBER ALERT ${alert.case_code}: ${alert.child_name}, ${alert.age}, missing in ${alert.last_seen_location}, ${alert.state}. Report sightings:`;
  const full = `${text} ${url}`;
  const chan = [
    { name: 'WhatsApp', icon: MessageCircle, href: `https://wa.me/?text=${encodeURIComponent(full)}`, cls: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300' },
    { name: 'Telegram', icon: Send, href: `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`, cls: 'border-cyan-500/30 bg-cyan-500/10 text-cyan-300' },
    { name: 'X', icon: Twitter, href: `https://twitter.com/intent/tweet?text=${encodeURIComponent(full)}`, cls: 'border-sky-500/30 bg-sky-500/10 text-sky-300' },
    { name: 'Facebook', icon: Facebook, href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`, cls: 'border-blue-500/30 bg-blue-500/10 text-blue-300' },
  ];

  const share = async () => {
    if (navigator.share) {
      try { await navigator.share({ title: `AMBER ALERT: ${alert.child_name}`, text, url }); return; } catch { /* user closed */ }
    }
    try { await navigator.clipboard.writeText(full); setCopied(true); setTimeout(() => setCopied(false), 2200); } catch { /* clipboard blocked */ }
  };

  return (
    <div className="mt-5 flex flex-wrap items-center gap-2 rounded-2xl border border-line bg-ink/40 px-4 py-3">
      <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500"><Share2 className="h-3.5 w-3.5 text-amberx" /> Amplify this alert</span>
      <div className="flex flex-wrap gap-2 sm:ml-auto">
        {chan.map((c) => (
          <a key={c.name} href={c.href} target="_blank" rel="noreferrer noopener"
            className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[11px] font-semibold transition hover:brightness-125 ${c.cls}`}>
            <c.icon className="h-3.5 w-3.5" /> {c.name}
          </a>
        ))}
        <button onClick={share} className="flex items-center gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-[11px] font-semibold text-amber-300 transition hover:bg-amber-500/20">
          <Link2 className="h-3.5 w-3.5" /> {copied ? 'Copied!' : 'Copy link'}
        </button>
      </div>
    </div>
  );
}

export default function AlertDetail() {
  const { id } = useParams();
  const [alert, setAlert] = useState<any>(null);
  const [sightings, setSightings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [capOpen, setCapOpen] = useState(false);
  const [bLang, setBLang] = useState<Lang>('en');
  const [, tick] = useState(0);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    Promise.all([
      apiFetch(`/api/alerts?id=${id}`),
      apiFetch<any[]>(`/api/sightings?alert_id=${id}`).catch(() => []),
    ])
      .then(([a, s]) => { if (!alive) return; setAlert(a); setSightings(Array.isArray(s) ? s : []); setError(''); })
      .catch((e) => setError(e.message || 'Case file unavailable'))
      .finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, [id]);

  useEffect(() => {
    const t = setInterval(() => tick((v) => v + 1), 30000);
    return () => clearInterval(t);
  }, []);

  const found = alert?.status === 'found';
  const cancelled = alert?.status === 'cancelled';
  const purge = useMemo(() => (found ? purgeCountdown(alert?.found_at) : null), [found, alert?.found_at]);
  const expiresIn = useMemo(() => {
    const exp = alert?.criteria?.expires_at;
    if (!exp || found) return null;
    const left = new Date(exp).getTime() - Date.now();
    if (left <= 0) return 'EXPIRED · renewal review';
    return `Expires in ${Math.floor(left / 3600000)}h ${Math.floor((left % 3600000) / 60000)}m`;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [alert?.criteria?.expires_at, found]);
  // eslint-disable-line react-hooks/exhaustive-deps
  const dist = alert ? [
    { icon: MessageSquare, label: 'SMS cell-broadcast', value: alert.sms_delivered, color: 'bg-gradient-to-r from-amber-500 to-orange-400' },
    { icon: Hash, label: 'USSD sessions', value: alert.ussd_sessions, color: 'bg-gradient-to-r from-emerald-500 to-teal-400' },
    { icon: Bell, label: 'Push notifications', value: alert.push_delivered, color: 'bg-gradient-to-r from-violet-500 to-purple-400' },
    { icon: Radio, label: 'Radio/TV stations', value: alert.radio_stations, color: 'bg-gradient-to-r from-sky-500 to-cyan-400' },
  ] : [];
  const distMax = alert ? Math.max(alert.sms_delivered, alert.push_delivered, 1) : 1;

  if (loading) {
    return <div className="flex min-h-[70vh] items-center justify-center pt-24"><Loader2 className="h-8 w-8 animate-spin text-amberx" /></div>;
  }

  if (error || !alert) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center gap-3 px-4 pt-32 text-center">
        <ShieldAlert className="h-8 w-8 text-red-400" />
        <div className="text-sm text-slate-400">{error || 'Case not found'}</div>
        <Link to="/alerts" className="text-xs font-semibold text-amber-300 hover:underline">← Back to alerts</Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 pb-24 pt-32 sm:px-6">
      <Link to="/alerts" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-amber-300">
        <ChevronLeft className="h-3.5 w-3.5" /> All alerts
      </Link>

      {/* header */}
      <div className={`mt-4 overflow-hidden rounded-3xl border ${found ? 'border-mint/25' : cancelled ? 'border-red-500/25' : 'border-amber-500/25'} bg-gradient-to-br from-panel2/80 to-panel p-6 sm:p-8`}>
        <div className="flex flex-wrap items-start gap-6">
          <div className="relative">
            {victimPhoto(alert) ? (
              <img loading="lazy" decoding="async" src={victimPhoto(alert)!} alt={`Photo of ${alert.child_name}`} className="h-24 w-24 rounded-3xl object-cover ring-2 ring-amber-500/40" />
            ) : (
              <div className="flex h-24 w-24 items-center justify-center rounded-3xl font-display text-3xl font-bold text-[#ffffff]" style={avatarStyle(alert.child_name)}>
                {initials(alert.child_name)}
              </div>
            )}
            <span className={`absolute -bottom-1.5 -right-1.5 h-6 w-6 rounded-full border-4 border-panel ${found ? 'bg-mint' : cancelled ? 'bg-red-500' : 'bg-amberx blink'}`} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="font-display text-3xl font-bold text-white">{alert.child_name}</h1>
              <span className="text-sm text-slate-400">{alert.age} years · {alert.gender === 'F' ? 'Female' : 'Male'}</span>
              <span className={`rounded-md border px-2.5 py-1 text-[10px] font-bold tracking-widest ${found ? 'border-mint/30 bg-mint/10 text-mint' : cancelled ? 'border-red-500/40 bg-red-500/10 text-red-400' : 'border-amber-500/30 bg-amber-500/10 text-amber-300'}`}>
                {(alert.status || '').toUpperCase()}
              </span>
              <span className={`rounded-md border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${RISK_COLORS[alert.risk_level] || RISK_COLORS.high}`}>{alert.risk_level} risk</span>
              {alert.age > 17 && (
                <span className="rounded-md border border-violet-500/40 bg-violet-500/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-violet-300" title="Endangered adult broadcast class \u2014 CAP event: Endangered Missing Adult">
                  At-risk adult class
                </span>
              )}
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-400">
              <span className="flex items-center gap-1.5"><MapPin className="h-4 w-4 text-slate-500" /> {alert.last_seen_location}, {alert.state}</span>
              <span className="flex items-center gap-1.5"><Clock3 className="h-4 w-4 text-slate-500" /> Issued {dateFmt(alert.created_at)}</span>
              <span className="flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-slate-500" /> {alert.agency}</span>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-500">
              <span className="font-mono rounded border border-line bg-ink/60 px-2 py-1">{alert.case_code}</span>
              <span>Authorizing officer: <span className="text-slate-300">{alert.issued_by_name}</span></span>
              {alert.criteria?.assigned_officer && (
                <span className="rounded border border-sky-500/30 bg-sky-500/10 px-2 py-1 text-sky-300">Assigned: {alert.criteria.assigned_officer}</span>
              )}
              {alert.criteria?.radius_km && (
                <span className="rounded border border-line bg-ink/60 px-2 py-1">Geofence: {alert.criteria.radius_km}km</span>
              )}
              {expiresIn && (
                <span className={`rounded border px-2 py-1 font-mono ${expiresIn.includes('EXPIRED') ? 'border-red-500/30 bg-red-500/10 text-red-300' : 'border-amber-500/30 bg-amber-500/10 text-amber-300'}`}>
                  {expiresIn}
                </span>
              )}
            </div>
          </div>
          {!cancelled && (
            <Link to={`/report?alert=${alert.id}`} className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 px-5 py-3 text-sm font-bold text-[#1a1205] glow-amber transition hover:brightness-110">
              <Camera className="h-4 w-4" /> Report a sighting
            </Link>
          )}
        </div>

        <p className="mt-6 max-w-4xl text-sm leading-relaxed text-slate-300">{alert.description}</p>

        <ShareBar alert={alert} />

        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-line bg-ink/50 p-4">
            <div className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Last seen wearing</div>
            <div className="mt-1.5 text-xs leading-relaxed text-slate-300">{alert.clothing}</div>
          </div>
          <div className="rounded-xl border border-line bg-ink/50 p-4">
            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-500"><Car className="h-3 w-3" /> Suspect vehicle</div>
            <div className="mt-1.5 text-xs leading-relaxed text-slate-300">{alert.vehicle || 'Unknown'}</div>
          </div>
          <div className="rounded-xl border border-line bg-ink/50 p-4">
            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-500"><User className="h-3 w-3" /> Suspect description</div>
            <div className="mt-1.5 text-xs leading-relaxed text-slate-300">{alert.abductor || 'Unknown'}</div>
          </div>
          <div className={`rounded-xl border p-4 ${alert.cross_border_risk ? 'border-red-500/30 bg-red-500/5' : 'border-line bg-ink/50'}`}>
            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-500"><Zap className="h-3 w-3" /> Cross-border risk</div>
            <div className="mt-1.5 text-xs leading-relaxed text-slate-300">
              {alert.cross_border_risk ? 'Flagged — routing engine armed for partner-nation handoff' : 'Low — no corridor indicators'}
            </div>
          </div>
        </div>
      </div>

      {cancelled && (
        <div className="mt-5 rounded-2xl border border-red-500/30 bg-red-500/5 p-5">
          <div className="flex items-start gap-4">
            <ShieldAlert className="mt-0.5 h-6 w-6 shrink-0 text-red-400" />
            <div className="flex-1">
              <div className="font-display text-base font-bold text-red-300">This alert was CANCELLED — disregard and stop circulation</div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-300">{alert.cancellation?.reason || 'Withdrawn by authorized command.'}</p>
              <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                <span>Authority: <span className="text-slate-300">{alert.cancellation?.rank || '—'}</span></span>
                <span>Officer: <span className="text-slate-300">{alert.cancellation?.authority || '—'}</span></span>
                <span>Fired: <span className="text-slate-300">{alert.cancellation ? dateFmt(alert.cancellation.cancelled_at) : '—'}</span></span>
              </div>
              <div className="mt-3 rounded-lg border border-line bg-ink/50 p-3 text-[11px] leading-relaxed text-slate-500">
                <span className="font-semibold text-slate-300">Kill Switch Protocol:</span> a CAP Cancel payload was broadcast simultaneously on SMS, USSD, radio/TV and push, and every byte of citizen data for this case was destroyed immediately — not at +72h. If you shared this alert, please delete or correct your post.
              </div>
            </div>
          </div>
        </div>
      )}

      {found && (
        <div className="mt-5 rounded-2xl border border-mint/25 bg-mint/5 p-5">
          <div className="flex flex-wrap items-center gap-4">
            <BadgeCheck className="h-6 w-6 text-mint" />
            <div className="flex-1">
              <div className="font-display text-base font-bold text-white">Recovered safely {alert.found_at ? `· ${dateFmt(alert.found_at)}` : ''}</div>
              <div className="text-xs text-slate-400">Privacy protocol armed: all citizen photos, locations and identities for this case are being destroyed automatically.</div>
            </div>
            {purge && (
              <div className={`flex items-center gap-2 rounded-xl border px-4 py-2 font-mono text-xs font-bold ${purge.done ? 'border-mint/30 bg-mint/10 text-mint' : 'border-amber-500/30 bg-amber-500/10 text-amber-300'}`}>
                {purge.done ? <><Trash2 className="h-3.5 w-3.5" /> CITIZEN DATA PURGED</> : <><Lock className="h-3.5 w-3.5" /> AUTO-PURGE IN {purge.label}</>}
              </div>
            )}
          </div>
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        {/* left column */}
        <div className="space-y-6">
          <div>
            <h2 className="mb-3 font-display text-lg font-bold text-white">Last confirmed location</h2>
            <AlertMap alerts={[{ id: alert.id, child_name: alert.child_name, age: alert.age, lat: alert.lat, lng: alert.lng, status: alert.status, case_code: alert.case_code }]} height={360} focusId={alert.id} radiusKm={alert.criteria?.radius_km || 50} />
          </div>

          {/* sightings */}
          <div>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-white">Citizen tips <span className="ml-1 font-mono text-sm text-slate-500">({sightings.length})</span></h2>
              <span className="text-[10px] uppercase tracking-widest text-slate-600">AI-filtered · identities hashed</span>
            </div>
            <div className="space-y-3">
              {sightings.length === 0 && (
                <div className="rounded-2xl border border-dashed border-line bg-panel p-6 text-center text-sm text-slate-500">
                  {found ? 'All citizen submissions for this case have been purged per the 72-hour privacy protocol.' : 'No verified tips on this case yet — be the first.'}
                </div>
              )}
              {sightings.map((s) => (
                <div key={s.id} className="rounded-2xl border border-line bg-panel p-4">
                  <div className="flex items-start gap-3">
                    <div className={`relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 font-mono text-[11px] font-bold ${s.credibility_score >= 68 ? 'border-mint/60 text-mint' : s.credibility_score < 35 ? 'border-red-500/60 text-red-400' : 'border-amber-500/60 text-amber-300'}`}>
                      {s.credibility_score}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="text-slate-300">{s.location}</span>
                        <span className="text-slate-600">·</span>
                        <span className="text-slate-500">{timeAgo(s.created_at)}</span>
                        <span className={`ml-auto rounded border px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider ${s.status === 'hoax' ? 'border-red-500/30 bg-red-500/10 text-red-400' : s.status === 'decisive' ? 'border-mint/40 bg-mint/15 text-mint' : s.status === 'verified' ? 'border-mint/30 bg-mint/10 text-mint' : 'border-amber-500/30 bg-amber-500/10 text-amber-300'}`}>{s.status}</span>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{s.description}</p>
                      {s.photo_url && <img loading="lazy" decoding="async" src={s.photo_url} alt="tip evidence" className="mt-2 max-h-40 rounded-lg border border-line object-cover" />}
                      {Array.isArray(s.ai_flags) && s.ai_flags.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {s.ai_flags.map((f: any, i: number) => (
                            <span key={i} className="rounded border border-line bg-ink/60 px-1.5 py-0.5 text-[9px] text-slate-500">
                              {f.text} <span className={f.delta >= 0 ? 'text-mint' : 'text-red-400'}>{f.delta >= 0 ? '+' : ''}{f.delta}</span>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* right column */}
        <div className="space-y-6">
          {victimPhoto(alert) && (
            <div className="overflow-hidden rounded-2xl border border-line bg-panel">
              <div className="relative">
                <img loading="lazy" decoding="async" src={victimPhoto(alert)!} alt={`Victim photo — ${alert.child_name}`} className="max-h-80 w-full object-cover" />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/95 via-ink/40 to-transparent p-4 pt-10">
                  <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-amber-300">Victim photo</div>
                  <div className="text-sm font-semibold text-white">{alert.child_name} — if you see this child, call 112 or *347#</div>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 p-4">
                <span className="rounded border border-line bg-ink/60 px-2 py-1 text-[10px] text-slate-400">{alert.age} yrs · {alert.gender === 'F' ? 'Female' : 'Male'}</span>
                <span className="rounded border border-line bg-ink/60 px-2 py-1 text-[10px] text-slate-400">Wearing: {alert.clothing}</span>
              </div>
            </div>
          )}
          {found && <AfterAction alert={alert} sightings={sightings} />}
          {/* distribution */}
          <div className="rounded-2xl border border-line bg-panel p-5">
            <h2 className="font-display text-base font-bold text-white">Distribution blast</h2>
            <p className="mt-1 text-[11px] text-slate-500">Delivered across 4 channels within seconds of authorization</p>
            <div className="mt-4 space-y-4">
              {dist.map((d) => <ChannelBar key={d.label} {...d} max={distMax} />)}
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-line/60 pt-3 text-xs">
              <span className="flex items-center gap-1.5 text-red-400"><ShieldAlert className="h-3.5 w-3.5" /> Hoaxes blocked</span>
              <span className="font-mono font-bold text-white">{alert.hoax_blocked || 0}</span>
            </div>
          </div>

          {/* multilingual broadcast */}
          <div className="rounded-2xl border border-line bg-panel p-5">
            <div className="flex items-center gap-2">
              <Languages className="h-4 w-4 text-amberx" />
              <h2 className="font-display text-base font-bold text-white">Broadcast text</h2>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {LANGS.map((l) => (
                <button
                  key={l.code}
                  onClick={() => setBLang(l.code)}
                  className={`rounded-lg border px-2.5 py-1 text-[10px] font-semibold transition ${bLang === l.code ? 'border-amber-500/40 bg-amber-500/15 text-amber-300' : 'border-line text-slate-500 hover:text-white'}`}
                >
                  {l.name}
                </button>
              ))}
            </div>
            <div className="mt-3 rounded-xl border border-line bg-[#04101f] p-4 font-mono text-[11px] leading-relaxed text-emerald-300/90">
              {broadcastText(alert, bLang)}
            </div>
            <div className="mt-2 text-[10px] text-slate-600">Simultaneously localized for SMS, USSD, radio read-out and push.</div>
          </div>

          {/* CAP viewer */}
          <div className="rounded-2xl border border-line bg-panel">
            <button onClick={() => setCapOpen((v) => !v)} className="flex w-full items-center justify-between p-5">
              <span className="flex items-center gap-2 font-display text-base font-bold text-white"><FileCode2 className="h-4 w-4 text-amberx" /> CAP 1.2 payload</span>
              <ChevronDown className={`h-4 w-4 text-slate-500 transition-transform ${capOpen ? 'rotate-180' : ''}`} />
            </button>
            {capOpen && (
              <pre className="cap-pre max-h-80 overflow-auto border-t border-line bg-[#04101f] p-5 text-slate-400">{alert.cap_xml || buildCap(alert)}</pre>
            )}
          </div>

          {/* multi-agency coordination (officials only) */}
          <AgencyChat alertId={alert.id} />
        </div>
      </div>
    </div>
  );
}
