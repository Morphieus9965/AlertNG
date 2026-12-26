import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BadgeCheck, Bell, Car, CheckCircle2, ChevronRight, CircleAlert, ExternalLink, Hash, ImagePlus,
  Loader2, MapPin, MessageSquare, Radio, ScrollText, Send, ShieldCheck, Siren, Trophy, User, UserCheck, Users, XCircle, Zap,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { apiFetch } from '../lib/api';
import { useLayer } from '../lib/layers';
import { AGENCIES, STATES } from '../lib/data';
import { avatarStyle, compact, initials, timeAgo } from '../lib/format';
import KillSwitch from '../components/KillSwitch';
import { compressImage } from '../lib/image';

/* ---------------- distribution blast modal ---------------- */

const PARTNERS = ['Ghana Immigration Service', 'UK National Crime Agency', 'Benin Police Républicaine'];

function ChannelCounter({ icon: Icon, name, delivered, target, latency }: any) {
  const [val, setVal] = useState(0);
  const done = val >= delivered;
  useEffect(() => {
    const dur = 2600;
    const start = performance.now();
    let raf: number;
    const tick = (now: number) => {
      const p = Math.min((now - start) / dur, 1);
      setVal(Math.round(delivered * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [delivered]);

  return (
    <div className="rounded-xl border border-line bg-ink/50 p-4">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-2 text-xs font-semibold text-slate-300"><Icon className="h-4 w-4 text-amberx" /> {name}</span>
        <span className={`rounded border px-1.5 py-0.5 font-mono text-[9px] font-bold ${done ? 'border-mint/40 bg-mint/10 text-mint' : 'border-amber-500/40 bg-amber-500/10 text-amber-300'}`}>
          {done ? `DONE · ${latency}ms` : 'FIRING'}
        </span>
      </div>
      <div className="mt-2 font-display text-2xl font-bold text-white">{compact(val)}<span className="ml-1 text-xs font-normal text-slate-500">/ {compact(target)}</span></div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-line/70">
        <div className="h-full rounded-full bg-gradient-to-r from-amber-500 to-orange-400 transition-[width]" style={{ width: `${Math.min(100, (val / Math.max(target, 1)) * 100)}%` }} />
      </div>
    </div>
  );
}

interface BlastResult { alert: any; distribution: any[]; subscribers_notified?: number }

function BlastModal({ result, token, onClose }: { result: BlastResult; token: string; onClose: () => void }) {
  const icons: Record<string, any> = { sms: MessageSquare, ussd: Hash, radio: Radio, push: Bell };
  const names: Record<string, string> = { sms: 'SMS cell-broadcast', ussd: 'USSD *347#', radio: 'Radio/TV API', push: 'Push geo-fence' };
  const layer = useLayer('blast-modal', 60);
  const [partner, setPartner] = useState('');
  const [forwarding, setForwarding] = useState(false);
  const [forwarded, setForwarded] = useState('');

  const forward = async () => {
    if (!partner) return;
    setForwarding(true);
    try {
      await apiFetch('/api/global-feeds', {
        method: 'POST',
        body: JSON.stringify({ action: 'forward', partner, alert: { case_code: result.alert.case_code, child_name: result.alert.child_name, age: result.alert.age } }),
      }, token);
      setForwarded(partner);
    } catch { /* surfaced via disabled state */ } finally {
      setForwarding(false);
    }
  };

  return (
    <div style={{ zIndex: layer.zIndex }} onPointerDownCapture={layer.bump} className="fixed inset-0 flex items-center justify-center bg-ink/80 p-4 backdrop-blur-sm">
      <motion.div initial={{ opacity: 0, scale: 0.94, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-amber-500/30 bg-panel2 p-7 shadow-2xl">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-orange-600"><Siren className="h-5 w-5 text-[#1a1205]" /></div>
          <div>
            <div className="font-display text-lg font-bold text-white">Alert authorized — national blast in progress</div>
            <div className="font-mono text-xs text-amber-300">{result.alert.case_code}</div>
          </div>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {result.distribution.map((d) => (
            <ChannelCounter key={d.channel} icon={icons[d.channel] || Radio} name={names[d.channel] || d.channel} delivered={d.delivered} target={d.target} latency={d.latency_ms} />
          ))}
        </div>
        <div className="mt-4 flex items-center gap-2.5 rounded-xl border border-mint/25 bg-mint/5 px-4 py-3 text-xs text-mint">
          <Users className="h-4 w-4 shrink-0" />
          <span><span className="font-bold">Priority relay:</span> {(result.subscribers_notified ?? result.alert?.criteria?.subscribers_notified ?? 0)} subscribed watchers in {result.alert.state} were pinged the instant this fired — a filed case always reaches people.</span>
        </div>

        <div className="mt-5 rounded-xl border border-line bg-ink/50 p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-300"><Zap className="h-4 w-4 text-amberx" /> Cross-border routing</div>
          <div className="mt-3 flex flex-wrap gap-2">
            <select value={partner} onChange={(e) => setPartner(e.target.value)}
              className="flex-1 appearance-none rounded-lg border border-line bg-panel px-3 py-2.5 text-xs text-white focus:border-amber-500/50 focus:outline-none">
              <option value="">Select partner nation endpoint…</option>
              {PARTNERS.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
            <button onClick={forward} disabled={!partner || forwarding || !!forwarded}
              className="flex items-center gap-2 rounded-lg bg-gradient-to-r from-sky-500 to-cyan-500 px-4 py-2.5 text-xs font-bold text-[#ffffff] transition hover:brightness-110 disabled:opacity-40">
              {forwarding ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
              {forwarded ? `Routed · ${forwarded}` : 'Forward CAP'}
            </button>
          </div>
          {forwarded && <div className="mt-2 text-[11px] text-mint">CAP payload delivered to {forwarded} via Adapter Layer. Logged in Global Feed.</div>}
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link to={`/alerts/${result.alert.id}`} className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 px-5 py-3 text-sm font-bold text-[#1a1205]">
            Open case file <ChevronRight className="h-4 w-4" />
          </Link>
          <button onClick={onClose} className="rounded-xl border border-line px-5 py-3 text-sm font-semibold text-slate-300 transition hover:text-white">Back to console</button>
        </div>
      </motion.div>
    </div>
  );
}

/* ---------------- issue wizard ---------------- */

const inputCls = 'w-full rounded-xl border border-line bg-ink/60 px-4 py-3 text-sm text-white placeholder:text-slate-600 focus:border-amber-500/50 focus:outline-none';
const labelCls = 'mb-1.5 block text-xs font-semibold text-slate-300';

function IssueWizard({ token, email, onIssued }: { token: string; email: string; onIssued: (r: BlastResult) => void }) {
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    child_name: '', age: '', gender: 'F', clothing: '', last_seen_location: '', lga: '', state: 'Lagos',
    lat: '', lng: '', description: '', abductor: '', vehicle: '', risk_level: 'high', agency: AGENCIES[0],
    radius_km: '50', expiry_hours: '24',
    abductionConfirmed: false, imminentDanger: false, cross_border_risk: false, adultAtRisk: false,
  });
  const [gateFail, setGateFail] = useState<any[]>([]);
  const [error, setError] = useState('');
  const [photo, setPhoto] = useState<{ url: string; preview: string; sizeKB: number } | null>(null);
  const set = (k: string, v: any) => setForm((f) => ({ ...f, [k]: v }));
  const [uploading, setUploading] = useState(false);
  const photoInput = useRef<HTMLInputElement>(null);

  const pickPhoto = (file: File) => {
    setUploading(true);
    compressImage(file, 200)
      .then(async (img) => {
        try {
          const data = await apiFetch('/api/upload', {
            method: 'POST',
            body: JSON.stringify({ fileName: file.name.replace(/\.[^.]+$/, '.jpg'), fileBase64: img.base64, contentType: 'image/jpeg' }),
          });
          setPhoto({ url: data.url, preview: img.dataUrl, sizeKB: img.sizeKB });
        } finally {
          setUploading(false);
        }
      })
      .catch(() => setUploading(false));
  };


  const gates = useMemo(() => {
    const ageN = Number(form.age);
    const isMinor = ageN > 0 && ageN <= 17;
    const isAdult = ageN >= 18 && ageN <= 120;
    const list: any[] = [
      {
        key: 'age',
        label: isAdult ? 'Adult designated at-risk (18+) \u2014 broadcasts as at-risk adult class' : 'Minor is 17 or younger (AMBER class)',
        pass: isMinor || (isAdult && form.adultAtRisk),
        detail: form.age ? `${form.age} yrs${isAdult ? (form.adultAtRisk ? ' \u00b7 at-risk attested' : ' \u00b7 needs at-risk attestation') : ' \u00b7 AMBER class'}` : 'age required (any age accepted)',
      },
      { key: 'abduction', label: 'Abduction confirmed', pass: form.abductionConfirmed, detail: form.abductionConfirmed ? 'attested' : 'requires attestation' },
      { key: 'danger', label: 'Imminent danger of harm', pass: form.imminentDanger, detail: form.imminentDanger ? 'attested' : 'requires attestation' },
      {
        key: 'data', label: 'Sufficient descriptive data',
        pass: !!form.child_name && !!form.last_seen_location && form.description.trim().length >= 40 && form.clothing.trim().length >= 5 && !!form.lat && !!form.lng,
        detail: `${form.description.trim().length}/40+ chars, coords ${form.lat && form.lng ? '✓' : 'missing'}`,
      },
    ];
    if (isAdult) {
      list.splice(1, 0, { key: 'adultRisk', label: 'Adult faces imminent threat (trafficking / vulnerability / harm)', pass: form.adultAtRisk, detail: form.adultAtRisk ? 'attested' : 'requires attestation' });
    }
    return list;
  }, [form]);
  const allPass = gates.every((g) => g.pass);

  const submit = async () => {
    setBusy(true); setError(''); setGateFail([]);
    try {
      const res = await apiFetch<BlastResult>('/api/alerts', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          age: Number(form.age),
          lat: Number(form.lat),
          lng: Number(form.lng),
          issued_by_name: email,
          photo_url: photo?.url || null,
          criteria: { abductionConfirmed: form.abductionConfirmed, imminentDanger: form.imminentDanger, sufficientData: true, radius_km: Number(form.radius_km), expires_hours: Number(form.expiry_hours), ...(Number(form.age) > 17 ? { adultAtRisk: form.adultAtRisk, alert_class: 'at_risk_adult' } : {}) },
        }),
      }, token);
      onIssued(res);
    } catch (e: any) {
      setError(e.message);
      if (e.data?.gates) setGateFail(e.data.gates);
    } finally {
      setBusy(false);
    }
  };

  const steps = ['Child profile', 'Incident intel', 'Criteria & authorize'];

  return (
    <div className="rounded-3xl border border-line bg-panel p-6 sm:p-8">
      <div className="flex items-center gap-2">
        {steps.map((s, i) => (
          <div key={s} className="flex flex-1 items-center gap-2">
            <div className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-[10px] font-bold ${i <= step ? 'bg-amber-500/20 text-amber-300' : 'bg-line text-slate-600'}`}>{i + 1}</div>
            <span className={`hidden text-[11px] sm:block ${i === step ? 'font-semibold text-white' : 'text-slate-600'}`}>{s}</span>
            {i < 2 && <div className={`h-px flex-1 ${i < step ? 'bg-amber-500/50' : 'bg-line'}`} />}
          </div>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {step === 0 && (
          <motion.div key="w0" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} className="mt-7 grid gap-4 sm:grid-cols-2">
            <div>
              <label className={labelCls}>Child full name *</label>
              <input className={inputCls} value={form.child_name} onChange={(e) => set('child_name', e.target.value)} placeholder="e.g. Adaeze Okonkwo" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>Age * (any age — 18+ uses at-risk class)</label>
                <input className={inputCls} type="number" min={1} max={120} value={form.age} onChange={(e) => set('age', e.target.value)} placeholder="9" />
              </div>
              <div>
                <label className={labelCls}>Gender</label>
                <select className={inputCls} value={form.gender} onChange={(e) => set('gender', e.target.value)}>
                  <option value="F">Female</option><option value="M">Male</option>
                </select>
              </div>
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>Last seen wearing *</label>
              <input className={inputCls} value={form.clothing} onChange={(e) => set('clothing', e.target.value)} placeholder="e.g. Blue gingham school uniform, white socks, red sandals" />
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>Circumstances * (min 40 chars — feeds the AI cross-matcher)</label>
              <textarea className={inputCls} rows={3} value={form.description} onChange={(e) => set('description', e.target.value)}
                placeholder="When, where, who last saw the child, direction of movement, witnesses, why abduction is suspected…" />
              <div className="mt-1 text-right text-[10px] text-slate-600">{form.description.trim().length} chars</div>
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>Victim photo — shown on every screen watching this case (recommended)</label>
              <input ref={photoInput} type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && pickPhoto(e.target.files[0])} />
              {photo ? (
                <div className="flex items-center gap-4 rounded-xl border border-mint/30 bg-mint/5 p-3">
                  <img loading="lazy" decoding="async" src={photo.preview} alt="victim" className="h-20 w-20 rounded-xl object-cover ring-1 ring-mint/40" />
                  <div className="flex-1">
                    <div className="text-xs font-semibold text-mint">Photo attached to case file</div>
                    <div className="mt-0.5 text-[10px] text-slate-500">Broadcast to every phone in the geofence · compressed to {photo.sizeKB}KB</div>
                  </div>
                  <button onClick={() => setPhoto(null)} className="text-xs font-semibold text-red-300 hover:underline">Remove</button>
                </div>
              ) : (
                <button type="button" onClick={() => photoInput.current?.click()} disabled={uploading}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-line bg-ink/40 py-6 text-xs text-slate-400 transition hover:border-amber-500/40 hover:text-amber-300 disabled:opacity-50">
                  {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
                  {uploading ? 'Compressing & uploading…' : 'Attach victim photo (auto-compressed ≤ 200KB)'}
                </button>
              )}
            </div>
          </motion.div>
        )}

        {step === 1 && (
          <motion.div key="w1" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} className="mt-7 grid gap-4 sm:grid-cols-2">
            <div>
              <label className={labelCls}>Last confirmed location *</label>
              <input className={inputCls} value={form.last_seen_location} onChange={(e) => set('last_seen_location', e.target.value)} placeholder="e.g. Balogun Market entrance" />
            </div>
            <div>
              <label className={labelCls}>LGA / Area</label>
              <input className={inputCls} value={form.lga} onChange={(e) => set('lga', e.target.value)} placeholder="e.g. Lagos Island" />
            </div>
            <div>
              <label className={labelCls}>State *</label>
              <select className={inputCls} value={form.state} onChange={(e) => set('state', e.target.value)}>
                {STATES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>Latitude *</label>
                <input className={inputCls} type="number" step="0.0001" value={form.lat} onChange={(e) => set('lat', e.target.value)} placeholder="6.4541" />
              </div>
              <div>
                <label className={labelCls}>Longitude *</label>
                <input className={inputCls} type="number" step="0.0001" value={form.lng} onChange={(e) => set('lng', e.target.value)} placeholder="3.3947" />
              </div>
            </div>
            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-300"><Car className="h-3.5 w-3.5" /> Suspect vehicle</label>
              <input className={inputCls} value={form.vehicle} onChange={(e) => set('vehicle', e.target.value)} placeholder="e.g. White unmarked Toyota Sienna, LSR-442AL" />
            </div>
            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-300"><User className="h-3.5 w-3.5" /> Suspect description</label>
              <input className={inputCls} value={form.abductor} onChange={(e) => set('abductor', e.target.value)} placeholder="e.g. Two males, one with facial scar, Hausa accent" />
            </div>
            <div>
              <label className={labelCls}>Risk level</label>
              <select className={inputCls} value={form.risk_level} onChange={(e) => set('risk_level', e.target.value)}>
                <option value="critical">Critical</option><option value="high">High</option><option value="moderate">Moderate</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Issuing agency</label>
              <select className={inputCls} value={form.agency} onChange={(e) => set('agency', e.target.value)}>
                {AGENCIES.map((a) => <option key={a} value={a}>{a}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Blast radius (geo-fence)</label>
              <select className={inputCls} value={form.radius_km} onChange={(e) => set('radius_km', e.target.value)}>
                <option value="25">25 km · surgical</option>
                <option value="50">50 km · standard</option>
                <option value="75">75 km · wide</option>
                <option value="100">100 km · corridor</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Expiry schedule</label>
              <select className={inputCls} value={form.expiry_hours} onChange={(e) => set('expiry_hours', e.target.value)}>
                <option value="6">6 hours</option>
                <option value="12">12 hours</option>
                <option value="24">24 hours · standard</option>
                <option value="48">48 hours</option>
                <option value="72">72 hours · maximum</option>
              </select>
            </div>
            <label className="flex items-center gap-3 rounded-xl border border-line bg-ink/40 px-4 py-3 sm:col-span-2">
              <input type="checkbox" checked={form.cross_border_risk} onChange={(e) => set('cross_border_risk', e.target.checked)} className="h-4 w-4 accent-amber-500" />
              <span className="text-xs text-slate-300"><span className="font-semibold text-white">Cross-border trafficking risk</span> — arms the routing engine for partner-nation handoff (Ghana / UK / Benin)</span>
            </label>
          </motion.div>
        )}

        {step === 2 && (
          <motion.div key="w2" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} className="mt-7">
            <div className="space-y-3">
              {gates.map((g) => {
                const failed = gateFail.find((x: any) => x.key === g.key);
                return (
                  <div key={g.key} className={`flex items-center gap-4 rounded-xl border p-4 ${g.pass ? 'border-mint/30 bg-mint/5' : failed ? 'border-red-500/40 bg-red-500/5' : 'border-line bg-ink/40'}`}>
                    {g.pass ? <CheckCircle2 className="h-5 w-5 shrink-0 text-mint" /> : <XCircle className={`h-5 w-5 shrink-0 ${failed ? 'text-red-400' : 'text-slate-600'}`} />}
                    <div className="flex-1">
                      <div className={`text-sm font-semibold ${g.pass ? 'text-white' : 'text-slate-400'}`}>{g.label}</div>
                      <div className="text-[11px] text-slate-500">{g.detail}</div>
                    </div>
                    {g.key === 'abduction' && (
                      <label className="flex items-center gap-2 text-[11px] font-semibold text-slate-300">
                        <input type="checkbox" checked={form.abductionConfirmed} onChange={(e) => set('abductionConfirmed', e.target.checked)} className="h-4 w-4 accent-amber-500" /> Attest
                      </label>
                    )}
                    {g.key === 'danger' && (
                      <label className="flex items-center gap-2 text-[11px] font-semibold text-slate-300">
                        <input type="checkbox" checked={form.imminentDanger} onChange={(e) => set('imminentDanger', e.target.checked)} className="h-4 w-4 accent-amber-500" /> Attest
                      </label>
                    )}
                    {g.key === 'adultRisk' && (
                      <label className="flex items-center gap-2 text-[11px] font-semibold text-slate-300">
                        <input type="checkbox" checked={form.adultAtRisk} onChange={(e) => set('adultAtRisk', e.target.checked)} className="h-4 w-4 accent-amber-500" /> Attest
                      </label>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="mt-5 rounded-xl border border-amber-500/25 bg-amber-500/5 p-4 text-[11px] leading-relaxed text-slate-400">
              <span className="font-semibold text-amber-300">Officer attestation:</span> firing this alert triggers a 50km cell-broadcast. Under the fatigue protocol, frivolous or criteria-failing broadcasts are blocked server-side and logged to your agency audit trail.
            </div>
            {error && <div className="mt-3 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs text-red-300">{error}</div>}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="mt-7 flex items-center justify-between">
        <button onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0} className="text-sm font-semibold text-slate-400 transition hover:text-white disabled:opacity-30">
          ← Back
        </button>
        {step < 2 ? (
          <button onClick={() => setStep((s) => s + 1)} className="rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 px-6 py-3 text-sm font-bold text-[#1a1205] transition hover:brightness-110">
            Continue →
          </button>
        ) : (
          <button onClick={submit} disabled={busy}
            className={`flex items-center gap-2 rounded-xl px-7 py-3.5 text-sm font-bold transition ${allPass ? 'bg-gradient-to-r from-red-500 to-orange-500 text-[#ffffff] glow-amber hover:brightness-110' : 'cursor-not-allowed border border-line bg-panel text-slate-500'}`}
            title={allPass ? 'Authorize national broadcast' : 'All four gates must pass first'}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Siren className="h-4 w-4" />}
            AUTHORIZE NATIONAL BLAST
          </button>
        )}
      </div>
    </div>
  );
}

/* ---------------- main dashboard ---------------- */

export default function Dashboard() {
  const { session, user } = useAuth();
  const token = session?.access_token || '';
  const [tab, setTab] = useState<'issue' | 'active' | 'tips' | 'cases' | 'audit'>('issue');
  const [alerts, setAlerts] = useState<any[]>([]);
  const [tips, setTips] = useState<any[]>([]);
  const [reports, setReports] = useState<any[]>([]);
  const [audit, setAudit] = useState<any[]>([]);
  const [auditLoading, setAuditLoading] = useState(false);
  const [noteFor, setNoteFor] = useState<number | null>(null);
  const [noteText, setNoteText] = useState('');
  const [noteBusy, setNoteBusy] = useState(false);
  const [assignFor, setAssignFor] = useState<number | null>(null);
  const [assignName, setAssignName] = useState('');
  const [confirmEsc, setConfirmEsc] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [blast, setBlast] = useState<BlastResult | null>(null);
  const [notice, setNotice] = useState('');

  const refresh = () => {
    Promise.all([
      apiFetch<any[]>('/api/alerts'),
      apiFetch<any[]>('/api/sightings?recent=50'),
      apiFetch<any[]>('/api/reports?all=1', {}, token).catch(() => []),
    ]).then(([a, s, r]) => {
      setAlerts(Array.isArray(a) ? a : []);
      setTips(Array.isArray(s) ? s : []);
      setReports(Array.isArray(r) ? r : []);
    })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => { refresh(); }, []);

  useEffect(() => {
    if (tab === 'audit' && token) {
      setAuditLoading(true);
      apiFetch<any[]>('/api/audit', {}, token)
        .then((d) => setAudit(Array.isArray(d) ? d : []))
        .catch(() => setAudit([]))
        .finally(() => setAuditLoading(false));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, token]);

  const markFound = async (id: number) => {
    await apiFetch(`/api/alerts`, { method: 'PUT', body: JSON.stringify({ id, action: 'found' }) }, token).catch((e) => setNotice(e.message));
    setNotice('Case closed — recovery confirmed. 72h citizen-data purge armed.');
    refresh();
  };

  const tipAction = async (id: number, action: string) => {
    await apiFetch('/api/sightings', { method: 'PUT', body: JSON.stringify({ id, action }) }, token).catch(() => {});
    refresh();
  };

  const sendNote = async (id: number) => {
    setNoteBusy(true);
    await apiFetch('/api/sightings', { method: 'PUT', body: JSON.stringify({ id, action: 'note', note: noteText }) }, token).catch((e) => setNotice(e.message));
    setNoteBusy(false);
    setNoteText('');
    setNoteFor(null);
    setNotice('Message attached — the reporter sees it in My Tips.');
    refresh();
  };

  const assignOfficer = async (id: number) => {
    if (!assignName.trim()) return;
    await apiFetch('/api/alerts', { method: 'PUT', body: JSON.stringify({ id, action: 'assign', officer: assignName }) }, token).catch((e) => setNotice(e.message));
    setAssignFor(null);
    setAssignName('');
    setNotice('Case officer assigned — logged to the audit trail.');
    refresh();
  };

  const reportAction = async (id: number, action: string) => {
    await apiFetch('/api/reports', { method: 'PUT', body: JSON.stringify({ id, action }) }, token).catch((e) => setNotice(e.message));
    refresh();
  };

  const escalate = async (id: number) => {
    try {
      const res = await apiFetch<any>('/api/reports', {
        method: 'PUT',
        body: JSON.stringify({ id, action: 'escalate', criteria: { abductionConfirmed: true, imminentDanger: true, adultAtRisk: (reports.find((x) => x.id === id)?.age ?? 0) > 17 } }),
      }, token);
      setNotice(`Escalated — national alert ${res.alert.case_code} is now live on every channel.`);
      refresh();
    } catch (e: any) {
      setNotice(e.message);
    }
  };

  const activeAlerts = alerts.filter((a) => a.status === 'active');
  const openReports = reports.filter((r) => !['resolved', 'rejected', 'escalated'].includes(r.status));

  return (
    <div className="mx-auto max-w-7xl px-4 pb-24 pt-32 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.25em] text-amberx"><ShieldCheck className="h-3.5 w-3.5" /> Verified official · {user?.email}</div>
          <h1 className="mt-2 font-display text-3xl font-bold text-white">Command Console</h1>
        </div>
        <div className="flex w-full max-w-full gap-2 overflow-x-auto rounded-xl border border-line bg-panel p-1.5 sm:w-auto">
          {([['issue', 'Issue alert'], ['active', `Active (${activeAlerts.length})`], ['tips', `Tip triage (${tips.length})`], ['cases', `Citizen cases (${openReports.length})`], ['audit', 'Audit log']] as const).map(([k, label]) => (
            <button key={k} onClick={() => setTab(k as any)}
              className={`whitespace-nowrap rounded-lg px-4 py-2 text-xs font-semibold transition ${tab === k ? 'bg-amber-500/15 text-amber-300' : 'text-slate-500 hover:text-white'}`}>
              {label}
            </button>
          ))}
        </div>
      </div>

      {notice && (
        <div className="mt-5 flex items-center justify-between rounded-xl border border-mint/30 bg-mint/10 px-4 py-3 text-xs text-mint">
          {notice}
          <button onClick={() => setNotice('')} className="text-slate-400 hover:text-white">✕</button>
        </div>
      )}

      <div className="mt-7">
        {tab === 'issue' && <IssueWizard token={token} email={user?.email || 'Verified official'} onIssued={(r) => { setBlast(r); refresh(); }} />}

        {tab === 'active' && (
          <div className="overflow-hidden rounded-3xl border border-line bg-panel">
            <div className="grid grid-cols-[minmax(0,2.2fr)_minmax(0,1.2fr)_minmax(0,1fr)_auto] gap-3 border-b border-line bg-ink/40 px-6 py-3 text-[10px] font-bold uppercase tracking-widest text-slate-500 max-sm:hidden">
              <span>Case</span><span>Location</span><span>Blast reach</span><span className="text-right">Actions</span>
            </div>
            {loading ? (
              <div className="flex justify-center py-16"><Loader2 className="h-7 w-7 animate-spin text-amberx" /></div>
            ) : alerts.length === 0 ? (
              <div className="py-16 text-center text-sm text-slate-500">No cases on file</div>
            ) : (
              alerts.map((a) => (
                <div key={a.id} className="grid grid-cols-1 gap-3 border-b border-line/60 px-6 py-4 transition hover:bg-white/[0.02] sm:grid-cols-[minmax(0,2.2fr)_minmax(0,1.2fr)_minmax(0,1fr)_auto] sm:items-center">
                  <div className="flex items-center gap-3">
                    <div className="relative shrink-0">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl font-display text-xs font-bold text-[#ffffff]" style={avatarStyle(a.child_name)}>{initials(a.child_name)}</div>
                      <span className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-panel ${a.status === 'found' ? 'bg-mint' : 'bg-amber-400'}`} />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-white">{a.child_name}, {a.age}
                        <span className={`rounded border px-1.5 py-0.5 text-[8px] font-bold tracking-widest ${a.status === 'found' ? 'border-mint/40 bg-mint/10 text-mint' : a.status === 'cancelled' ? 'border-red-500/40 bg-red-500/10 text-red-400' : 'border-amber-500/40 bg-amber-500/10 text-amber-300'}`}>{a.status.toUpperCase()}</span>
                      </div>
                      <div className="font-mono text-[10px] text-slate-500">{a.case_code} · {timeAgo(a.created_at)}</div>
                      {a.criteria?.assigned_officer && <div className="mt-1 w-max rounded border border-sky-500/30 bg-sky-500/10 px-1.5 py-0.5 text-[9px] font-bold text-sky-300">⚔ {a.criteria.assigned_officer}</div>}
                    </div>
                  </div>
                  <div className="flex min-w-0 items-center gap-1.5 text-xs text-slate-400"><MapPin className="h-3.5 w-3.5 shrink-0 text-slate-600" /> <span className="truncate">{a.last_seen_location}, {a.state}</span></div>
                  <div className="font-mono text-xs text-slate-400">{compact((a.sms_delivered || 0) + (a.push_delivered || 0) + (a.ussd_sessions || 0))} msgs</div>
                  <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                    <Link to={`/alerts/${a.id}`} className="rounded-lg border border-line px-3 py-2 text-[11px] font-semibold text-slate-300 transition hover:text-white"><ExternalLink className="h-3.5 w-3.5" /></Link>
                    {a.status === 'active' && (
                      <>
                        <button onClick={() => { setAssignFor(assignFor === a.id ? null : a.id); setAssignName(''); }} title="Assign case officer"
                          className={`rounded-lg border p-2 transition ${assignFor === a.id ? 'border-sky-500/40 bg-sky-500/15 text-sky-300' : 'border-sky-500/30 bg-sky-500/10 text-sky-300 hover:bg-sky-500/20'}`}>
                          <UserCheck className="h-4 w-4" />
                        </button>
                        <button onClick={() => markFound(a.id)} className="flex items-center gap-1.5 rounded-lg bg-mint/15 px-3.5 py-2 text-[11px] font-bold text-mint transition hover:bg-mint/25">
                          <BadgeCheck className="h-3.5 w-3.5" /> Mark found
                        </button>
                        <KillSwitch alert={a} token={token} onDone={(msg, isErr) => { setNotice(msg); if (!isErr) refresh(); }} />
                      </>
                    )}
                  </div>
                  {assignFor === a.id && (
                    <div className="col-span-full flex gap-2 sm:col-span-1">
                      <input value={assignName} onChange={(e) => setAssignName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && assignOfficer(a.id)}
                        placeholder="e.g. Insp. A. Suleiman — NPF Zone 7"
                        className="w-full rounded-xl border border-line bg-ink/60 px-3 py-2 text-xs text-white placeholder:text-slate-600 focus:border-sky-500/50 focus:outline-none" />
                      <button onClick={() => assignOfficer(a.id)} disabled={!assignName.trim()}
                        className="shrink-0 rounded-lg bg-sky-500/15 px-4 text-xs font-bold text-sky-300 transition hover:bg-sky-500/25 disabled:opacity-40">Assign</button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'tips' && (
          <div className="space-y-3">
            <div className="flex items-center gap-2 rounded-xl border border-line bg-panel px-4 py-3 text-[11px] text-slate-400">
              <CircleAlert className="h-4 w-4 text-amberx" /> Tips arrive pre-scored by the fake-news filter. Verify the solid ones, kill the hoaxes, crown the decisive tip — it mints the reporter’s Hero Badge.
            </div>
            {loading ? (
              <div className="flex justify-center py-16"><Loader2 className="h-7 w-7 animate-spin text-amberx" /></div>
            ) : tips.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-line bg-panel py-16 text-center text-sm text-slate-500">No tips in the queue</div>
            ) : (
              tips.map((s) => (
                <div key={s.id} className="rounded-2xl border border-line bg-panel p-5">
                  <div className="flex flex-wrap items-start gap-4">
                    <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 font-mono text-xs font-bold ${s.credibility_score >= 68 ? 'border-mint/60 text-mint' : s.credibility_score < 35 ? 'border-red-500/60 text-red-400' : 'border-amber-500/60 text-amber-300'}`}>
                      {s.credibility_score}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-mono text-amber-300">{s.case_code}</span>
                        <Link to={`/alerts/${s.alert_id}`} className="text-slate-500 hover:text-white">#{s.alert_id}</Link>
                        <span className="text-slate-600">·</span>
                        <span className="text-slate-300">{s.location}</span>
                        <span className="text-slate-500">{timeAgo(s.created_at)}</span>
                        <span className={`ml-auto rounded border px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider ${s.status === 'hoax' ? 'border-red-500/30 bg-red-500/10 text-red-400' : s.status === 'decisive' ? 'border-mint/40 bg-mint/15 text-mint' : s.status === 'verified' ? 'border-mint/30 bg-mint/10 text-mint' : 'border-amber-500/30 bg-amber-500/10 text-amber-300'}`}>{s.status}</span>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{s.description}</p>
                    </div>
                    <div className="flex shrink-0 flex-wrap gap-2">
                      <button onClick={() => tipAction(s.id, 'verify')} title="Mark verified" className="rounded-lg border border-mint/30 bg-mint/10 p-2 text-mint transition hover:bg-mint/20"><CheckCircle2 className="h-4 w-4" /></button>
                      <button onClick={() => tipAction(s.id, 'decisive')} title="Decisive tip — award Hero Badge" className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-2 text-amber-300 transition hover:bg-amber-500/20"><Trophy className="h-4 w-4" /></button>
                      <button onClick={() => tipAction(s.id, 'hoax')} title="Mark as hoax" className="rounded-lg border border-red-500/30 bg-red-500/10 p-2 text-red-400 transition hover:bg-red-500/20"><XCircle className="h-4 w-4" /></button>
                      <button onClick={() => { setNoteFor(noteFor === s.id ? null : s.id); setNoteText(''); }} title="Message the reporter via the grid"
                        className={`rounded-lg border p-2 transition ${noteFor === s.id ? 'border-sky-500/40 bg-sky-500/15 text-sky-300' : 'border-sky-500/30 bg-sky-500/10 text-sky-300 hover:bg-sky-500/20'}`}>
                        <MessageSquare className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  {noteFor === s.id && (
                    <div className="mt-3 flex gap-2 border-t border-line/60 pt-3">
                      <input value={noteText} onChange={(e) => setNoteText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && sendNote(s.id)}
                        placeholder="Message to reporter — e.g. 'Was the vehicle moving or parked?'"
                        className="w-full rounded-xl border border-line bg-ink/60 px-3 py-2.5 text-xs text-white placeholder:text-slate-600 focus:border-sky-500/50 focus:outline-none" />
                      <button onClick={() => sendNote(s.id)} disabled={noteBusy || !noteText.trim()}
                        className="flex shrink-0 items-center gap-1.5 rounded-xl bg-sky-500/15 px-4 text-xs font-bold text-sky-300 transition hover:bg-sky-500/25 disabled:opacity-40">
                        {noteBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />} Send
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}
        {tab === 'cases' && (
          <div className="space-y-3">
            <div className="flex items-center gap-2 rounded-xl border border-line bg-panel px-4 py-3 text-[11px] text-slate-400">
              <CircleAlert className="h-4 w-4 text-amberx" /> Citizen-filed missing-person intakes. ✓ ACCEPT attests the gates and instantly blasts every user on the grid · ✗ REJECT closes the case after review.
            </div>
            {loading ? (
              <div className="flex justify-center py-16"><Loader2 className="h-7 w-7 animate-spin text-amberx" /></div>
            ) : reports.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-line bg-panel py-16 text-center text-sm text-slate-500">No citizen cases in the intake queue</div>
            ) : (
              reports.map((r) => (
                <div key={r.id} className="rounded-2xl border border-line bg-panel p-5">
                  <div className="flex flex-wrap items-start gap-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display text-sm font-bold text-white">{r.child_name}, {r.age}</span>
                        <span className="font-mono text-[10px] text-amber-300">{r.ref_code}</span>
                        <span className={`rounded border px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider ${
                          r.status === 'escalated' ? 'border-amber-500/40 bg-amber-500/10 text-amber-300'
                          : r.status === 'resolved' ? 'border-mint/40 bg-mint/10 text-mint'
                          : r.status === 'rejected' ? 'border-red-500/40 bg-red-500/10 text-red-400'
                          : r.status === 'under_review' ? 'border-sky-500/40 bg-sky-500/10 text-sky-300'
                          : 'border-line bg-line/40 text-slate-400'
                        }`}>{(r.status || '').replace('_', ' ')}</span>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-slate-500">
                        <span className="flex items-center gap-1"><MapPin className="h-3 w-3" /> {r.last_seen}, {r.state}</span>
                        <span className={r.lat ? 'text-mint' : 'text-red-400'}>{r.lat ? `geo ${r.lat}, ${r.lng}` : 'no geo-tag'}</span>
                        <span>{timeAgo(r.created_at)}</span>
                        <span>{r.anonymous ? 'reporter: anonymous (shielded)' : 'reporter: contact on file'}</span>
                      </div>
                      {r.description && <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{r.description}</p>}
                      <div className="mt-1.5 text-[10px] text-slate-600">Wearing: {r.clothing || '—'}{r.officer_note ? ` · Note: ${r.officer_note}` : ''}</div>
                    </div>
                    {r.photo_url && <img loading="lazy" decoding="async" src={r.photo_url} alt="intake" className="h-16 w-16 shrink-0 rounded-lg border border-line object-cover" />}
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      {r.status === 'submitted' && (
                        <button onClick={() => reportAction(r.id, 'under_review')} className="rounded-lg border border-sky-500/30 bg-sky-500/10 px-3 py-2 text-[11px] font-bold text-sky-300 transition hover:bg-sky-500/20">Take review</button>
                      )}
                      {!['escalated', 'resolved', 'rejected'].includes(r.status) && (
                        <>
                          <button
                            onClick={() => { if (confirmEsc === r.id) { setConfirmEsc(null); escalate(r.id); } else { setConfirmEsc(r.id); setTimeout(() => setConfirmEsc((c) => (c === r.id ? null : c)), 4000); } }}
                            title={confirmEsc === r.id ? 'Second tap: attest gates and notify every user on the grid' : 'Accept intake and escalate to national alert'}
                            className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-[11px] font-bold transition ${confirmEsc === r.id ? 'bg-gradient-to-r from-emerald-500 to-green-600 text-white shadow-[0_0_20px_rgba(16,185,129,0.45)]' : 'bg-mint/15 text-mint hover:bg-mint/25'}`}
                          >
                            <CheckCircle2 className="h-4 w-4" /> {confirmEsc === r.id ? (r.age > 17 ? '✓ ACCEPT — BLAST NATIONWIDE (AT-RISK ADULT CLASS)' : '✓ ACCEPT — BLAST NATIONWIDE') : '✓ ACCEPT'}
                          </button>
                          <button onClick={() => reportAction(r.id, 'rejected')} title="Reject intake after review" className="flex items-center gap-1.5 rounded-lg bg-red-500/10 px-3 py-2 text-[11px] font-bold text-red-400 transition hover:bg-red-500/20"><XCircle className="h-4 w-4" /> ✗ REJECT</button>
                          <button onClick={() => reportAction(r.id, 'resolved')} title="Close quietly without a national broadcast" className="rounded-lg border border-line px-3 py-2 text-[11px] font-semibold text-slate-400 transition hover:text-white">Resolve quietly</button>
                        </>
                      )}
                      {r.linked_alert_id && (
                        <Link to={`/alerts/${r.linked_alert_id}`} className="rounded-lg border border-line px-3 py-2 text-[11px] font-semibold text-slate-300 transition hover:text-white"><ExternalLink className="h-3.5 w-3.5" /></Link>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      <AnimatePresence>
        {blast && <BlastModal result={blast} token={token} onClose={() => setBlast(null)} />}
      </AnimatePresence>

      {tab === 'audit' && (
        <div className="mt-7 overflow-hidden rounded-3xl border border-line bg-panel">
          <div className="flex items-center gap-2 border-b border-line bg-ink/40 px-6 py-3.5">
            <ScrollText className="h-4 w-4 text-amberx" />
            <h3 className="font-display text-sm font-bold text-white">Audit trail</h3>
            <span className="ml-auto text-[10px] uppercase tracking-widest text-slate-600">immutable · no PII · 7-year retention</span>
          </div>
          {auditLoading ? (
            <div className="flex justify-center py-16"><Loader2 className="h-7 w-7 animate-spin text-amberx" /></div>
          ) : audit.length === 0 ? (
            <div className="py-16 text-center text-sm text-slate-500">No entries yet</div>
          ) : (
            <div className="divide-y divide-line/60">
              {audit.map((row) => (
                <div key={row.id} className="flex flex-wrap items-center gap-3 px-6 py-3">
                  <span className="font-mono text-[10px] text-slate-600">#{String(row.id).padStart(4, '0')}</span>
                  <span className="rounded border border-line bg-ink/60 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-300">{row.action}</span>
                  <span className="font-mono text-[11px] text-sky-300">{row.entity}</span>
                  <span className="flex-1 text-[11px] text-slate-500">{row.detail}</span>
                  <span className="text-[10px] text-slate-600">{row.actor} · {timeAgo(row.created_at)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
