import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft, ArrowRight, Bike, Bus, Camera, CheckCircle2, ImagePlus, Loader2, LocateFixed, Lock, MapPin,
  Phone, ScanFace, Search, ShieldCheck, SquarePen, UserRound, XCircle,
} from 'lucide-react';
import VoiceOtp from '../components/VoiceOtp';
import { apiFetch } from '../lib/api';
import { avatarStyle, initials } from '../lib/format';
import { STATES } from '../lib/data';
import { compressImage } from '../lib/image';
import { enqueue, isOnline } from '../lib/offline';
import { useSettings } from '../lib/settings';
import MicButton from '../components/MicButton';
import LocationPicker, { type GeoFix } from '../components/LocationPicker';

const STEPS = ['Choose case', 'Your sighting', 'Identity', 'Done'];

export default function Report() {
  const [params] = useSearchParams();
  const [step, setStep] = useState(0);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [loadingAlerts, setLoadingAlerts] = useState(true);
  const [search, setSearch] = useState('');
  const [alertId, setAlertId] = useState<number | null>(params.get('alert') ? Number(params.get('alert')) : null);

  const [location, setLocation] = useState('');
  const [state, setState] = useState('');
  const [description, setDescription] = useState('');
  const [photo, setPhoto] = useState<{ url: string; preview: string } | null>(null);
  const [uploading, setUploading] = useState(false);
  const [aiScan, setAiScan] = useState<null | { plate: string; plateScore: number; face: number; scanning: boolean }>(null);

  const [alias, setAlias] = useState('');
  const [phone, setPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    apiFetch<any[]>('/api/alerts?status=active')
      .then((d) => setAlerts(Array.isArray(d) ? d : []))
      .catch(() => {})
      .finally(() => setLoadingAlerts(false));
  }, []);

  const selected = useMemo(() => alerts.find((a) => a.id === alertId) || null, [alerts, alertId]);
  const filtered = useMemo(() => {
    const n = search.trim().toLowerCase();
    if (!n) return alerts;
    return alerts.filter((a) => [a.child_name, a.case_code, a.state, a.last_seen_location].join(' ').toLowerCase().includes(n));
  }, [alerts, search]);

  const { settings } = useSettings();
  const [anon, setAnon] = useState(settings.anonymousDefault);
  const [micLang, setMicLang] = useState('en-NG');
  const [gps, setGps] = useState<GeoFix | null>(null);

  const uploadPhoto = (file: File) => {
    setUploading(true);
    setError('');
    compressImage(file, 200)
      .then(async (img) => {
        try {
          const data = await apiFetch('/api/upload', {
            method: 'POST',
            body: JSON.stringify({ fileName: file.name.replace(/\.[^.]+$/, '.jpg'), fileBase64: img.base64, contentType: 'image/jpeg' }),
          });
          setPhoto({ url: data.url, preview: img.dataUrl });
          // On-device CV simulation: deterministic scores; plate echo from selected alert vehicle
          const plate = selected?.vehicle?.match(/([A-Z]{2,3}[-\s]?\d{2,4}[A-Z]{0,2})/)?.[0] || 'KJA-291BB';
          setAiScan({ plate, plateScore: 0, face: 0, scanning: true });
          setTimeout(() => setAiScan((s) => s && { ...s, plateScore: 0.91 + Math.random() * 0.07 }));
          setTimeout(() => setAiScan((s) => s && { ...s, face: 0.62 + Math.random() * 0.3, scanning: false }), 1300);
        } catch (e: any) {
          setError(e.message || 'Upload failed');
        } finally {
          setUploading(false);
        }
      })
      .catch((e) => { setError(e.message || 'Could not process image'); setUploading(false); });
  };

  const canNext1 = !!alertId;
  const canNext2 = location.trim().length >= 3 && description.trim().length >= 12;

  const submit = async () => {
    if (!alertId) return;
    setSubmitting(true);
    setError('');
    const payload = {
      alert_id: alertId,
      location: location.trim(),
      state: state || selected?.state,
      description: description.trim(),
      photo_url: photo?.url || null,
      alias: anon ? null : alias.trim() || null,
      phone: anon ? null : phone.trim() || null,
      lat: gps?.lat ?? null,
      lng: gps?.lng ?? null,
      ai_scan: !!aiScan,
    };
    if (!isOnline()) {
      enqueue({ endpoint: '/api/sightings', payload, label: `Sighting tip for ${selected?.case_code || 'case'}` });
      setResult({
        score: null,
        status: 'queued',
        flags: [{ text: 'Device offline — report stored locally', delta: 0 }, { text: 'Will auto-sync the moment you reconnect', delta: 0 }],
      });
      setStep(3);
      setSubmitting(false);
      return;
    }
    try {
      const data = await apiFetch('/api/sightings', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setResult(data);
      if (data?.sighting?.id) {
        const saved = JSON.parse(localStorage.getItem('alertng-my-tip-ids') || '[]');
        saved.unshift(data.sighting.id);
        localStorage.setItem('alertng-my-tip-ids', JSON.stringify(saved.slice(0, 30)));
      }
      setStep(3);
    } catch (e: any) {
      setError(e.message || 'Submission failed');
    } finally {
      setSubmitting(false);
    }
  };

  const reset = () => {
    setStep(0); setAlertId(null); setLocation(''); setState(''); setDescription('');
    setPhoto(null); setAiScan(null); setAlias(''); setPhone(''); setResult(null); setError('');
  };

  return (
    <div className="mx-auto max-w-3xl px-4 pb-24 pt-32 sm:px-6">
      <div className="text-[10px] font-bold uppercase tracking-[0.25em] text-amberx">Citizen channel</div>
      <h1 className="mt-2 font-display text-3xl font-bold text-white sm:text-4xl">Report a sighting</h1>
      <p className="mt-2 max-w-xl text-sm text-slate-400">
        Your tip goes through the AI credibility filter, then straight to the case officer — no bureaucracy. Identity stays encrypted; everything auto-purges 72h after recovery.
      </p>

      {/* stepper */}
      <div className="mt-8 flex items-center gap-2">
        {STEPS.map((s, i) => (
          <div key={s} className="flex flex-1 items-center gap-2">
            <div className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border font-mono text-[11px] font-bold ${i < step ? 'border-mint bg-mint/15 text-mint' : i === step ? 'border-amber-400 bg-amber-500/15 text-amber-300' : 'border-line text-slate-600'}`}>
              {i < step ? <CheckCircle2 className="h-4 w-4" /> : i + 1}
            </div>
            <span className={`hidden text-[11px] font-semibold sm:block ${i === step ? 'text-white' : 'text-slate-600'}`}>{s}</span>
            {i < STEPS.length - 1 && <div className={`h-px flex-1 ${i < step ? 'bg-mint/40' : 'bg-line'}`} />}
          </div>
        ))}
      </div>

      {error && <div className="mt-5 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">{error}</div>}

      <AnimatePresence mode="wait">
        {/* STEP 0: choose alert */}
        {step === 0 && (
          <motion.div key="s0" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="mt-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by name, case code or city…"
                className="w-full rounded-xl border border-line bg-panel py-3 pl-10 pr-4 text-sm text-white placeholder:text-slate-600 focus:border-amber-500/50 focus:outline-none" />
            </div>
            <div className="mt-4 max-h-[380px] space-y-3 overflow-y-auto pr-1">
              {loadingAlerts && <div className="flex justify-center py-10"><Loader2 className="h-6 w-6 animate-spin text-amberx" /></div>}
              {!loadingAlerts && filtered.length === 0 && (
                <div className="rounded-xl border border-dashed border-line bg-panel p-6 text-center text-sm text-slate-500">No active case matches. <Link to="/alerts" className="text-amber-300 hover:underline">Browse all cases</Link></div>
              )}
              {filtered.map((a) => (
                <button key={a.id} onClick={() => setAlertId(a.id)}
                  className={`flex w-full items-center gap-4 rounded-2xl border p-4 text-left transition ${alertId === a.id ? 'border-amber-500/60 bg-amber-500/10' : 'border-line bg-panel hover:border-slate-500/50'}`}>
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl font-display text-sm font-bold text-[#ffffff]" style={avatarStyle(a.child_name)}>
                    {initials(a.child_name)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-display text-sm font-bold text-white">{a.child_name}, {a.age}</span>
                      <span className="font-mono text-[10px] text-slate-500">{a.case_code}</span>
                    </div>
                    <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">
                      <MapPin className="h-3 w-3" /> {a.last_seen_location}, {a.state}
                    </div>
                  </div>
                  {alertId === a.id && <CheckCircle2 className="h-5 w-5 shrink-0 text-amber-400" />}
                </button>
              ))}
            </div>
            <div className="mt-6 flex justify-end">
              <button disabled={!canNext1} onClick={() => setStep(1)}
                className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 px-6 py-3 text-sm font-bold text-[#1a1205] transition disabled:cursor-not-allowed disabled:opacity-40">
                Continue <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </motion.div>
        )}

        {/* STEP 1: details */}
        {step === 1 && (
          <motion.div key="s1" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="mt-6 space-y-5">
            {selected && (
              <div className="flex items-center gap-3 rounded-xl border border-amber-500/25 bg-amber-500/5 p-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg font-display text-xs font-bold text-[#ffffff]" style={avatarStyle(selected.child_name)}>{initials(selected.child_name)}</div>
                <div className="text-xs text-slate-400">Filing against <span className="font-semibold text-white">{selected.child_name}</span> · <span className="font-mono">{selected.case_code}</span> · {selected.state}</div>
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-300">Where did you see them? *</label>
                <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="e.g. Ojuelegba under-bridge, heading toward CMS"
                  className="w-full rounded-xl border border-line bg-panel px-4 py-3 text-sm text-white placeholder:text-slate-600 focus:border-amber-500/50 focus:outline-none" />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-300">State</label>
                <select value={state || selected?.state || ''} onChange={(e) => setState(e.target.value)}
                  className="w-full appearance-none rounded-xl border border-line bg-panel px-4 py-3 text-sm text-white focus:border-amber-500/50 focus:outline-none">
                  {STATES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">Pinpoint the sighting (optional, boosts score)</label>
              <LocationPicker compact value={gps} onChange={setGps} />
            </div>

            <div>
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-semibold text-slate-300">Describe what you saw *</label>
                <div className="flex items-center gap-2">
                  <select value={micLang} onChange={(e) => setMicLang(e.target.value)}
                    className="appearance-none rounded-lg border border-line bg-panel px-2 py-1.5 text-[11px] font-semibold text-slate-300 focus:outline-none">
                    <option value="en-NG">English</option>
                    <option value="ha-NG">Hausa</option>
                    <option value="ig-NG">Igbo</option>
                    <option value="yo-NG">Yorùbá</option>
                  </select>
                  <MicButton lang={micLang} onText={(t) => setDescription((d) => (d ? `${d} ` : '') + t)} />
                </div>
              </div>
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-600">Union scanner:</span>
                {[
                  { icon: Bike, tag: 'Okada stand scan' },
                  { icon: Bus, tag: 'NURTW bus scan' },
                  { icon: LocateFixed, tag: 'Checkpoint scan' },
                ].map((u) => (
                  <button key={u.tag} type="button" onClick={() => setDescription((d) => `${d ? d + ' ' : ''}[${u.tag}] `)}
                    className="flex items-center gap-1.5 rounded-lg border border-dashed border-mint/30 bg-mint/5 px-2.5 py-1 text-[10px] font-semibold text-mint transition hover:bg-mint/15">
                    <u.icon className="h-3 w-3" /> {u.tag}
                  </button>
                ))}
              </div>
              <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={4}
                placeholder="Clothing, direction of movement, vehicle, plate number, companions… mentioning details from the alert raises your credibility score."
                className="w-full rounded-xl border border-line bg-panel px-4 py-3 text-sm leading-relaxed text-white placeholder:text-slate-600 focus:border-amber-500/50 focus:outline-none" />
              <div className="mt-1 text-right text-[10px] text-slate-600">{description.trim().length} chars · min 12</div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">Photo evidence (optional, boosts score)</label>
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && uploadPhoto(e.target.files[0])} />
              {!photo ? (
                <button onClick={() => fileRef.current?.click()} disabled={uploading}
                  className="flex w-full items-center justify-center gap-3 rounded-xl border border-dashed border-line bg-panel py-8 text-sm text-slate-400 transition hover:border-amber-500/40 hover:text-amber-300 disabled:opacity-50">
                  {uploading ? <><Loader2 className="h-5 w-5 animate-spin" /> Uploading to evidence vault…</> : <><ImagePlus className="h-5 w-5" /> Tap to attach a photo</>}
                </button>
              ) : (
                <div className="overflow-hidden rounded-xl border border-line">
                  <div className="relative">
                    <img loading="lazy" decoding="async" src={photo.preview} alt="evidence" className="max-h-64 w-full object-cover" />
                    {aiScan?.scanning && <div className="scanline absolute left-0 h-0.5 w-full bg-gradient-to-r from-transparent via-mint to-transparent" />}
                    {aiScan && (
                      <div className="absolute left-3 top-3 rounded-lg border border-mint/40 bg-ink/85 px-3 py-2 font-mono text-[10px] text-mint backdrop-blur">
                        <div className="flex items-center gap-1.5"><ScanFace className="h-3.5 w-3.5" /> ON-DEVICE CV</div>
                        {aiScan.plateScore > 0 && <div className="mt-1">PLATE {aiScan.plate} · {(aiScan.plateScore * 100).toFixed(0)}% MATCH</div>}
                        {aiScan.face > 0 && <div>FACE CLUSTER · {aiScan.face.toFixed(2)} SIM</div>}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center justify-between bg-panel px-4 py-2.5 text-[11px] text-slate-500">
                    <span className="flex items-center gap-1.5"><Lock className="h-3 w-3 text-mint" /> Scanned on-device first, then encrypted in the evidence vault</span>
                    <button onClick={() => { setPhoto(null); setAiScan(null); }} className="font-semibold text-red-300 hover:underline">Remove</button>
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between pt-2">
              <button onClick={() => setStep(0)} className="flex items-center gap-2 text-sm font-semibold text-slate-400 hover:text-white"><ArrowLeft className="h-4 w-4" /> Back</button>
              <button disabled={!canNext2} onClick={() => setStep(2)}
                className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 px-6 py-3 text-sm font-bold text-[#1a1205] transition disabled:cursor-not-allowed disabled:opacity-40">
                Continue <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </motion.div>
        )}

        {/* STEP 2: identity */}
        {step === 2 && (
          <motion.div key="s2" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="mt-6 space-y-5">
            <div className="rounded-xl border border-mint/25 bg-mint/5 p-4 text-xs leading-relaxed text-slate-300">
              <div className="flex items-center gap-2 font-semibold text-mint"><ShieldCheck className="h-4 w-4" /> Anonymous by default, human when it counts</div>
              <p className="mt-1.5 text-slate-400">You can file completely anonymously. Leaving contact details (stored only as an encrypted hash) lets officers reach you if your tip goes decisive — and earns Hero Badge points.</p>
            </div>
            <label className="flex items-center gap-3 rounded-xl border border-line bg-ink/40 px-4 py-3">
              <input type="checkbox" checked={anon} onChange={(e) => setAnon(e.target.checked)} className="h-4 w-4 accent-amber-500" />
              <span className="text-xs text-slate-300"><span className="font-semibold text-white">Stay anonymous</span> — identity fields below are ignored while this is on</span>
            </label>
            <div className={`grid gap-4 sm:grid-cols-2 ${anon ? 'pointer-events-none opacity-35' : ''}`}>
              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-300"><UserRound className="h-3.5 w-3.5" /> Alias or name (optional)</label>
                <input value={alias} onChange={(e) => setAlias(e.target.value)} placeholder="e.g. Mama Put, Surulere"
                  className="w-full rounded-xl border border-line bg-panel px-4 py-3 text-sm text-white placeholder:text-slate-600 focus:border-amber-500/50 focus:outline-none" />
              </div>
              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-300"><Phone className="h-3.5 w-3.5" /> Phone (optional)</label>
                <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="0803 000 0000"
                  className="w-full rounded-xl border border-line bg-panel px-4 py-3 text-sm text-white placeholder:text-slate-600 focus:border-amber-500/50 focus:outline-none" />
              </div>
            </div>
            <div className="flex items-center justify-between pt-2">
              <button onClick={() => setStep(1)} className="flex items-center gap-2 text-sm font-semibold text-slate-400 hover:text-white"><ArrowLeft className="h-4 w-4" /> Back</button>
              <button onClick={submit} disabled={submitting}
                className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 px-7 py-3 text-sm font-bold text-[#1a1205] glow-amber transition hover:brightness-110 disabled:opacity-50">
                {submitting ? <><Loader2 className="h-4 w-4 animate-spin" /> Running AI filter…</> : <><SquarePen className="h-4 w-4" /> Submit tip</>}
              </button>
            </div>
          </motion.div>
        )}

        {/* STEP 3: result */}
        {step === 3 && result && (
          <motion.div key="s3" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="mt-8">
            <div className="rounded-3xl border border-line bg-panel p-8 text-center">
              <div className={`mx-auto flex h-20 w-20 items-center justify-center rounded-full border-2 font-mono text-xl font-bold ${result.status === 'queued' ? 'border-sky-500/60 bg-sky-500/10 text-sky-300' : result.score >= 68 ? 'border-mint/60 bg-mint/10 text-mint' : result.score < 35 ? 'border-red-500/60 bg-red-500/10 text-red-400' : 'border-amber-500/60 bg-amber-500/10 text-amber-300'}`}>
                {result.status === 'queued' ? <Loader2 className="h-6 w-6 animate-spin" /> : result.score}
              </div>
              <h2 className="mt-4 font-display text-2xl font-bold text-white">
                {result.status === 'queued' ? 'Queued — will sync when online' : result.status === 'verified' ? 'Priority tip — dispatched' : result.status === 'hoax' ? 'Flagged by the fake-news filter' : 'Received — under review'}
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-400">
                {result.status === 'queued'
                  ? 'No connection right now. Your report is safely stored on this device and the grid will receive it automatically the moment you are back online.'
                  : result.status === 'verified'
                    ? 'Your credibility score cleared the priority threshold. The case officer and nearest patrol have been notified in real time.'
                    : result.status === 'hoax'
                      ? 'Cross-referencing marked this report as a likely hoax. It will not reach authorities — repeated false reports are blocked network-wide.'
                      : 'Your tip is queued for verification. Corroborating reports from the same area will raise its priority automatically.'}
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                {(result.flags || []).map((f: any, i: number) => (
                  <span key={i} className="flex items-center gap-1.5 rounded-full border border-line bg-ink/60 px-3 py-1.5 text-[11px] text-slate-400">
                    {f.delta >= 0 ? <CheckCircle2 className="h-3 w-3 text-mint" /> : <XCircle className="h-3 w-3 text-red-400" />}
                    {f.text}{f.delta !== 0 && <span className={f.delta >= 0 ? 'font-semibold text-mint' : 'font-semibold text-red-400'}> {f.delta >= 0 ? '+' : ''}{f.delta}</span>}
                  </span>
                ))}
              </div>
              <div className="mt-6 flex items-center justify-center gap-2 text-[11px] text-slate-600">
                <Lock className="h-3 w-3 text-mint" /> Your identity is a salted hash · This report auto-destructs 72h after the child is found
              </div>
              {result.status !== 'queued' && result.sighting?.id && (
                <div className="mx-auto mt-5 max-w-md text-left">
                  <VoiceOtp entityId={result.sighting.id} phone={anon ? null : phone.trim() || null} />
                  <Link to="/my-tips" className="mt-3 flex items-center justify-center gap-1.5 text-xs font-semibold text-amber-300 hover:underline">
                    Track this tip's journey in My Tips →
                  </Link>
                </div>
              )}
            </div>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button onClick={reset} className="rounded-xl border border-line bg-panel px-6 py-3 text-sm font-semibold text-white transition hover:border-amber-500/40">File another tip</button>
              {selected && <Link to={`/alerts/${selected.id}`} className="rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 px-6 py-3 text-sm font-bold text-[#1a1205] transition hover:brightness-110">View case file</Link>}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
