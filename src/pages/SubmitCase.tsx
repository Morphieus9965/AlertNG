import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  BellRing, CheckCircle2, ClipboardCopy, FilePlus2, ImagePlus, Loader2, Lock,
  Phone, Search, Send, ShieldCheck, SquarePen, UserRound, WifiOff,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { STATES } from '../lib/data';
import { dateFmt } from '../lib/format';
import { compressImage } from '../lib/image';
import { enqueue, isOnline } from '../lib/offline';
import { useSettings } from '../lib/settings';
import MicButton from '../components/MicButton';
import GetAlerted from '../components/GetAlerted';
import LocationPicker, { type GeoFix } from '../components/LocationPicker';

function keyFor(ref: string): string {
  try {
    return (JSON.parse(localStorage.getItem('alertng-editkeys') || '{}'))[ref] || '';
  } catch {
    return '';
  }
}

const inputCls = 'w-full rounded-xl border border-line bg-ink/60 px-4 py-3 text-sm text-white placeholder:text-slate-600 focus:border-amber-500/50 focus:outline-none';
const labelCls = 'mb-1.5 block text-xs font-semibold text-slate-300';

const STAGES = ['submitted', 'under_review', 'escalated', 'resolved'];
const STAGE_LABELS: Record<string, string> = {
  submitted: 'Submitted',
  under_review: 'Under review',
  escalated: 'Escalated to national alert',
  resolved: 'Resolved',
  rejected: 'Closed (did not qualify)',
  flagged: 'Held — automated checks failed',
  promoting: 'Auto-verifying',
};

function StatusTimeline({ report }: { report: any }) {
  const rejected = report.status === 'rejected' || report.status === 'flagged';
  const idx = rejected ? 0 : STAGES.indexOf(report.status);
  return (
    <div>
      <div className="space-y-0">
        {STAGES.map((s, i) => {
          const done = !rejected && i <= idx;
          const current = !rejected && i === idx;
          return (
            <div key={s} className="flex gap-3">
              <div className="flex flex-col items-center">
                <div className={`flex h-6 w-6 items-center justify-center rounded-full border-2 ${done ? (s === 'escalated' || s === 'resolved' ? 'border-mint bg-mint/15 text-mint' : 'border-amber-400 bg-amber-500/15 text-amber-300') : 'border-line text-slate-700'}`}>
                  {done ? <CheckCircle2 className="h-3.5 w-3.5" /> : <span className="h-1.5 w-1.5 rounded-full bg-current" />}
                </div>
                {i < STAGES.length - 1 && <div className={`h-7 w-0.5 ${i < idx ? 'bg-mint/50' : 'bg-line'}`} />}
              </div>
              <div className={`pb-4 text-xs ${current ? 'font-semibold text-white' : done ? 'text-slate-400' : 'text-slate-600'}`}>
                {STAGE_LABELS[s]}
                {current && report.status !== 'submitted' && <span className="ml-2 rounded bg-amber-500/15 px-1.5 py-0.5 text-[9px] font-bold text-amber-300">CURRENT</span>}
              </div>
            </div>
          );
        })}
      </div>
      {rejected && <div className="mt-1 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">{STAGE_LABELS[report.status] || STAGE_LABELS.rejected}</div>}
      {report.officer_note && (
        <div className="mt-3 rounded-lg border border-line bg-ink/50 p-3 text-xs leading-relaxed text-slate-400">
          <span className="font-semibold text-slate-300">Officer note:</span> {report.officer_note}
        </div>
      )}
      {report.linked_alert_id && (
        <Link to={`/alerts/${report.linked_alert_id}`} className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-amber-300 hover:underline">
          View the live national alert →
        </Link>
      )}
    </div>
  );
}

export default function SubmitCase() {
  const { settings } = useSettings();
  const [form, setForm] = useState({ child_name: '', age: '', gender: 'F', last_seen: '', lga: '', state: 'Lagos', clothing: '', description: '', contact_name: '', contact_phone: '' });
  const [anonymous, setAnonymous] = useState(settings.anonymousDefault);
  const [geo, setGeo] = useState<GeoFix | null>(null);
  const [photo, setPhoto] = useState<{ url: string; preview: string; sizeKB: number } | null>(null);
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState<{ ref: string; watchers: number; key: string } | null>(null);
  const [keyInput, setKeyInput] = useState('');
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState<any>(null);
  const [editGeo, setEditGeo] = useState<GeoFix | null>(null);
  const [editGeoTouched, setEditGeoTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveErr, setSaveErr] = useState('');
  const [saveOk, setSaveOk] = useState('');
  const [queuedNotice, setQueuedNotice] = useState('');

  const [trackRef, setTrackRef] = useState('');
  const [tracking, setTracking] = useState(false);
  const [tracked, setTracked] = useState<any>(null);
  const [trackErr, setTrackErr] = useState('');
  const [myRefs, setMyRefs] = useState<string[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setMyRefs(JSON.parse(localStorage.getItem('alertng-my-refs') || '[]'));
  }, [done]);

  const set = (k: string, v: any) => setForm((f) => ({ ...f, [k]: v }));

  const pickPhoto = (file: File) => {
    setUploading(true); setError('');
    compressImage(file, 200)
      .then(async (img) => {
        const data = await apiFetch('/api/upload', {
          method: 'POST',
          body: JSON.stringify({ fileName: file.name.replace(/\.[^.]+$/, '.jpg'), fileBase64: img.base64, contentType: 'image/jpeg' }),
        });
        setPhoto({ url: data.url, preview: img.dataUrl, sizeKB: img.sizeKB });
      })
      .catch((e) => setError(e.message || 'Photo upload failed'))
      .finally(() => setUploading(false));
  };

  const valid = form.child_name.trim() && form.age && Number(form.age) > 0 && form.last_seen.trim() && form.clothing.trim();

  const submit = async () => {
    setBusy(true); setError(''); setQueuedNotice('');
    const payload = {
      ...form,
      age: Number(form.age),
      lat: geo?.lat ?? null,
      lng: geo?.lng ?? null,
      photo_url: photo?.url || null,
      anonymous,
    };
    if (!isOnline()) {
      enqueue({ endpoint: '/api/reports', payload, label: `Missing-person case: ${form.child_name}` });
      setQueuedNotice('You are offline — this case is queued and will auto-submit when you reconnect. Save your reference when it syncs.');
      setBusy(false);
      return;
    }
    try {
      const data = await apiFetch('/api/reports', { method: 'POST', body: JSON.stringify(payload) });
      setDone({ ref: data.ref_code, watchers: data.watchers ?? 0, key: data.edit_key || '' });
      if (data.edit_key) {
        const keys = JSON.parse(localStorage.getItem('alertng-editkeys') || '{}');
        keys[data.ref_code] = data.edit_key;
        localStorage.setItem('alertng-editkeys', JSON.stringify(keys));
      }
      setTrackRef(data.ref_code);
      const refs = JSON.parse(localStorage.getItem('alertng-my-refs') || '[]');
      refs.unshift(data.ref_code);
      localStorage.setItem('alertng-my-refs', JSON.stringify(refs.slice(0, 10)));
      track(data.ref_code);
    } catch (e: any) {
      setError(e.message || 'Submission failed');
    } finally {
      setBusy(false);
    }
  };

  const track = async (refArg?: string) => {
    const ref = (refArg || trackRef).trim();
    if (!ref) return;
    setTracking(true); setTrackErr(''); setTracked(null); setEditing(false); setSaveOk('');
    try {
      const data = await apiFetch(`/api/reports?ref=${encodeURIComponent(ref.toUpperCase())}`);
      setTracked(data);
      const known = keyFor(data.ref_code);
      if (known) setKeyInput(known);
    } catch (e: any) {
      setTrackErr(e.message || 'Could not find that case');
    } finally {
      setTracking(false);
    }
  };

  const startEdit = () => {
    if (!tracked) return;
    setEditForm({
      child_name: tracked.child_name,
      age: String(tracked.age),
      gender: tracked.gender,
      last_seen: tracked.last_seen,
      state: tracked.state,
      lga: tracked.lga || '',
      clothing: tracked.clothing || '',
      description: tracked.description || '',
    });
    setEditGeo(null);
    setEditGeoTouched(false);
    setSaveErr('');
    setSaveOk('');
    setEditing(true);
  };

  const saveEdit = async () => {
    const key = keyFor(tracked.ref_code) || keyInput.trim();
    if (!key) { setSaveErr('Enter your secret edit key (EK-…) to save changes'); return; }
    if (!editForm.child_name.trim() || !editForm.last_seen.trim()) { setSaveErr('Name and last-seen place cannot be empty'); return; }
    setSaving(true); setSaveErr(''); setSaveOk('');
    const updates: any = { ...editForm, age: Number(editForm.age) };
    if (editGeoTouched) {
      updates.lat = editGeo ? editGeo.lat : null;
      updates.lng = editGeo ? editGeo.lng : null;
    }
    try {
      await apiFetch('/api/reports', { method: 'PUT', body: JSON.stringify({ action: 'edit', ref: tracked.ref_code, edit_key: key, updates }) });
      const keys = JSON.parse(localStorage.getItem('alertng-editkeys') || '{}');
      keys[tracked.ref_code] = key;
      localStorage.setItem('alertng-editkeys', JSON.stringify(keys));
      setEditing(false);
      setSaveOk('Changes saved — the command desk sees the updated file instantly.');
      track(tracked.ref_code);
    } catch (e: any) {
      setSaveErr(e.message || 'Could not save changes');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 pb-24 pt-32 sm:px-6">
      <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.25em] text-amberx"><FilePlus2 className="h-3.5 w-3.5" /> Citizen intake</div>
      <h1 className="mt-2 font-display text-3xl font-bold text-white sm:text-4xl">Report a missing person</h1>
      <p className="mt-2 max-w-2xl text-sm text-slate-400">
        File directly into the national grid — no 24-hour waiting myth. Every intake gets a reference code, goes before a command-desk officer within minutes, and can be escalated into a full national alert.
      </p>

      <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        {/* ------- intake form ------- */}
        <div className="rounded-3xl border border-line bg-panel p-6 sm:p-8">
          {done ? (
            <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border-2 border-mint/50 bg-mint/10">
                <CheckCircle2 className="h-8 w-8 text-mint" />
              </div>
              <h2 className="mt-4 font-display text-xl font-bold text-white">Case filed — command desk notified</h2>
              <p className="mx-auto mt-2 max-w-sm text-sm text-slate-400">Save this reference code. It is the only key to tracking the case, and it works even from a feature phone via *347#.</p>
              <div className="mx-auto mt-5 flex max-w-xs items-center justify-between rounded-xl border border-amber-500/30 bg-amber-500/10 px-5 py-4">
                <span className="font-mono text-xl font-bold tracking-wider text-amber-300">{done.ref}</span>
                <button onClick={() => { navigator.clipboard?.writeText(done.ref); }} className="text-slate-400 transition hover:text-white" title="Copy reference">
                  <ClipboardCopy className="h-4 w-4" />
                </button>
              </div>
              {done.key && (
                <div className="mx-auto mt-3 max-w-xs rounded-xl border border-red-500/30 bg-red-500/5 p-4 text-left">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-red-300">Secret edit key — shown once</span>
                    <button onClick={() => { navigator.clipboard?.writeText(done.key); }} className="text-slate-400 transition hover:text-white" title="Copy edit key">
                      <ClipboardCopy className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="mt-1 font-mono text-lg font-bold tracking-wider text-white">{done.key}</div>
                  <p className="mt-1.5 text-[10px] leading-relaxed text-slate-400">
                    Required to edit this case later — fix details or move the location pin. Saved on this device automatically; only its hash exists on the grid, so if you lose it and clear your browser it cannot be recovered.
                  </p>
                </div>
              )}
              <div className="mt-5 flex flex-wrap justify-center gap-3">
                <button onClick={() => { setDone(null); setForm({ child_name: '', age: '', gender: 'F', last_seen: '', lga: '', state: 'Lagos', clothing: '', description: '', contact_name: '', contact_phone: '' }); setPhoto(null); setGeo(null); }}
                  className="rounded-xl border border-line px-5 py-3 text-sm font-semibold text-slate-300 transition hover:text-white">File another case</button>
                <a href="#tracker" className="rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 px-5 py-3 text-sm font-bold text-[#1a1205]">Track the case</a>
              </div>
              <Link to="/alerts?view=intakes" className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-sky-300 transition hover:text-sky-200">
                Your case is now live on the public intake board →
              </Link>
              <div className="mx-auto mt-5 max-w-sm rounded-xl border border-mint/25 bg-mint/5 p-4 text-left">
                <div className="flex items-center gap-2 text-xs font-bold text-mint"><BellRing className="h-4 w-4" /> Broadcast guarantee</div>
                <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">
                      {done.watchers} subscribed watcher{done.watchers === 1 ? '' : 's'} and the {form.state || 'state'} command desk were notified when you filed.
                  The moment an officer attests this case, <span className="font-semibold text-white">everyone within the alert radius gets the blast</span> — SMS, USSD *347#, radio and push simultaneously.
                </p>
                <div className="mt-3 border-t border-mint/20 pt-3">
                  <GetAlerted compact heading="Get alerted for your state" />
                </div>
              </div>
            </motion.div>
          ) : (
            <div className="space-y-4">
              {error && <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">{error}</div>}
              {queuedNotice && <div className="flex items-center gap-2 rounded-xl border border-sky-500/30 bg-sky-500/10 px-4 py-3 text-sm text-sky-200"><WifiOff className="h-4 w-4 shrink-0" /> {queuedNotice}</div>}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelCls}>Full name of the missing person *</label>
                  <input className={inputCls} value={form.child_name} onChange={(e) => set('child_name', e.target.value)} placeholder="e.g. Kabiru Adeleke" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className={labelCls}>Age * (any age — adults included)</label>
                    <input className={inputCls} type="number" min={0} max={120} value={form.age} onChange={(e) => set('age', e.target.value)} placeholder="12" />
                  </div>
                  <div>
                    <label className={labelCls}>Gender</label>
                    <select className={inputCls} value={form.gender} onChange={(e) => set('gender', e.target.value)}>
                      <option value="F">Female</option><option value="M">Male</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className={labelCls}>Last seen at *</label>
                  <input className={inputCls} value={form.last_seen} onChange={(e) => set('last_seen', e.target.value)} placeholder="e.g. CMS Bus Stop, Lagos Island" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className={labelCls}>State *</label>
                    <select className={inputCls} value={form.state} onChange={(e) => set('state', e.target.value)}>
                      {STATES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className={labelCls}>LGA</label>
                    <input className={inputCls} value={form.lga} onChange={(e) => set('lga', e.target.value)} placeholder="e.g. Eti-Osa" />
                  </div>
                </div>
              </div>

              <div>
                <label className={labelCls}>Last seen wearing *</label>
                <input className={inputCls} value={form.clothing} onChange={(e) => set('clothing', e.target.value)} placeholder="e.g. Red Ankara dress, white head-tie, sandals" />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-300">Circumstances</label>
                  <MicButton onText={(t) => set('description', form.description ? `${form.description} ${t}` : t)} />
                </div>
                <textarea className={inputCls} rows={3} value={form.description} onChange={(e) => set('description', e.target.value)}
                  placeholder="Who last saw them, any vehicle involved, where they were heading, anything unusual… or tap Voice note and just speak." />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelCls}>Recent photo</label>
                  <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && pickPhoto(e.target.files[0])} />
                  {photo ? (
                    <div className="relative overflow-hidden rounded-xl border border-line">
                      <img loading="lazy" decoding="async" src={photo.preview} alt="missing person" className="h-32 w-full object-cover" />
                      <div className="flex items-center justify-between bg-ink/60 px-3 py-2 text-[10px] text-slate-500">
                        <span className="text-mint">compressed → {photo.sizeKB}KB (2G-safe)</span>
                        <button onClick={() => setPhoto(null)} className="text-red-300 hover:underline">Remove</button>
                      </div>
                    </div>
                  ) : (
                    <button onClick={() => fileRef.current?.click()} disabled={uploading}
                      className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-line bg-ink/40 py-5 text-xs text-slate-400 transition hover:border-amber-500/40 hover:text-amber-300 disabled:opacity-50">
                      {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
                      {uploading ? 'Compressing & uploading…' : 'Attach photo (auto-compressed)'}
                    </button>
                  )}
                </div>
                <div>
                  <label className={labelCls}>Geo-tag the disappearance point *</label>
                  <LocationPicker compact value={geo} onChange={setGeo} />
                  <p className="mt-1.5 text-[10px] text-slate-600">GPS fix <span className="text-slate-500">or</span> map pin — a geo-tagged case can be accepted into a national blast in one tap. Without a tag, officers must send it back.</p>
                </div>
              </div>

              <div className="rounded-xl border border-line bg-ink/40 p-4">
                <label className="flex items-center gap-3">
                  <input type="checkbox" checked={anonymous} onChange={(e) => setAnonymous(e.target.checked)} className="h-4 w-4 accent-amber-500" />
                  <span className="text-xs text-slate-300"><span className="font-semibold text-white">Report anonymously</span> — recommended; your identity is protected by the Anonymity Shield either way</span>
                </label>
                {!anonymous && (
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <div className="relative">
                      <UserRound className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
                      <input className={`${inputCls} pl-9`} value={form.contact_name} onChange={(e) => set('contact_name', e.target.value)} placeholder="Your name" />
                    </div>
                    <div className="relative">
                      <Phone className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
                      <input className={`${inputCls} pl-9`} value={form.contact_phone} onChange={(e) => set('contact_phone', e.target.value)} placeholder="Phone number" />
                    </div>
                  </div>
                )}
                <div className="mt-3 flex items-center gap-1.5 text-[10px] text-slate-600">
                  <Lock className="h-3 w-3 text-mint" /> NDPR compliant · identity stored as salted hash · auto-purged 72h after resolution
                </div>
              </div>

              <button onClick={submit} disabled={!valid || busy}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 py-4 text-sm font-bold text-[#1a1205] glow-amber transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40">
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                FILE MISSING-PERSON CASE
              </button>
            </div>
          )}
        </div>

        {/* ------- tracker ------- */}
        <div id="tracker" className="space-y-6">
          <div className="rounded-3xl border border-line bg-panel p-6">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-white"><Search className="h-4 w-4 text-amberx" /> Case status tracker</h2>
            <p className="mt-1 text-xs text-slate-500">Enter a reference code to see exactly where the case sits in the pipeline.</p>
            <div className="mt-4 flex gap-2">
              <input value={trackRef} onChange={(e) => setTrackRef(e.target.value.toUpperCase())} onKeyDown={(e) => e.key === 'Enter' && track()}
                placeholder="MP-2026-0042"
                className={`${inputCls} font-mono tracking-wider`} />
              <button onClick={() => track()} disabled={tracking}
                className="shrink-0 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 px-5 text-sm font-bold text-[#1a1205] transition hover:brightness-110 disabled:opacity-50">
                {tracking ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Track'}
              </button>
            </div>
            {trackErr && <div className="mt-3 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">{trackErr}</div>}
            {tracked && (
              <div className="mt-5">
                <div className="mb-3 flex items-center gap-3">
                  <div>
                    <div className="font-display text-sm font-bold text-white">{tracked.child_name}, {tracked.age}</div>
                    <div className="text-[11px] text-slate-500">{tracked.last_seen}, {tracked.state} · filed {dateFmt(tracked.created_at)}</div>
                  </div>
                  <span className={`ml-auto rounded border px-2 py-0.5 font-mono text-[10px] font-bold ${tracked.status === 'resolved' ? 'border-mint/40 bg-mint/10 text-mint' : tracked.status === 'rejected' || tracked.status === 'flagged' ? 'border-red-500/40 bg-red-500/10 text-red-300' : tracked.status === 'escalated' ? 'border-amber-500/40 bg-amber-500/10 text-amber-300' : 'border-sky-500/40 bg-sky-500/10 text-sky-300'}`}>
                    {tracked.ref_code}
                  </span>
                </div>
                <StatusTimeline report={tracked} />

                {saveOk && (
                  <div className="mt-3 rounded-xl border border-mint/30 bg-mint/10 px-3 py-2.5 text-xs text-mint">{saveOk}</div>
                )}

                {/* owner edit — the filer can correct the case until it is locked */}
                {!editing && ['submitted', 'under_review'].includes(tracked.status) && (
                  <button onClick={startEdit}
                    className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs font-bold text-amber-300 transition hover:bg-amber-500/20">
                    <SquarePen className="h-4 w-4" /> Edit this case (fix details or move the pin)
                  </button>
                )}

                {editing && editForm && (
                  <div className="mt-4 space-y-3 rounded-2xl border border-amber-500/25 bg-amber-500/5 p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold tracking-wider text-amber-300">EDITING {tracked.ref_code}</span>
                      <button onClick={() => setEditing(false)} className="text-xs text-slate-500 transition hover:text-white">Cancel</button>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <input className={inputCls} value={editForm.child_name} onChange={(e) => setEditForm({ ...editForm, child_name: e.target.value })} placeholder="Full name" />
                      <div className="grid grid-cols-2 gap-3">
                        <input className={inputCls} type="number" min={0} max={120} value={editForm.age} onChange={(e) => setEditForm({ ...editForm, age: e.target.value })} placeholder="Age" />
                        <select className={inputCls} value={editForm.gender} onChange={(e) => setEditForm({ ...editForm, gender: e.target.value })}>
                          <option value="F">Female</option><option value="M">Male</option>
                        </select>
                      </div>
                      <input className={inputCls} value={editForm.last_seen} onChange={(e) => setEditForm({ ...editForm, last_seen: e.target.value })} placeholder="Last seen at" />
                      <select className={inputCls} value={editForm.state} onChange={(e) => setEditForm({ ...editForm, state: e.target.value })}>
                        {STATES.map((s) => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </div>
                    <input className={inputCls} value={editForm.clothing} onChange={(e) => setEditForm({ ...editForm, clothing: e.target.value })} placeholder="Last seen wearing" />
                    <textarea className={inputCls} rows={2} value={editForm.description} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} placeholder="Circumstances" />
                    <div>
                      <div className="mb-1.5 flex items-center justify-between">
                        <span className="text-[11px] font-semibold text-slate-300">Location fix</span>
                        {!editGeoTouched && <span className="text-[10px] text-slate-600">untouched — existing geo-tag kept</span>}
                      </div>
                      <LocationPicker compact value={editGeo} onChange={(g) => { setEditGeo(g); setEditGeoTouched(true); }} />
                    </div>
                    <input className={`${inputCls} font-mono tracking-wider`} value={keyInput} onChange={(e) => setKeyInput(e.target.value)} placeholder="Secret edit key (EK-…)" />
                    {saveErr && <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">{saveErr}</div>}
                    <button onClick={saveEdit} disabled={saving}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 py-3 text-sm font-bold text-[#1a1205] transition hover:brightness-110 disabled:opacity-50">
                      {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                      Save changes
                    </button>
                  </div>
                )}

                {!editing && !['submitted', 'under_review'].includes(tracked.status) && (
                  <div className="mt-4 flex items-center gap-2 rounded-xl border border-line bg-ink/40 px-4 py-3 text-[11px] text-slate-500">
                    <Lock className="h-3.5 w-3.5 text-slate-600" />
                    Edits locked — this case is already {tracked.status.replace('_', ' ')}.
                  </div>
                )}
              </div>
            )}
            {myRefs.length > 0 && !tracked && (
              <div className="mt-5 border-t border-line/60 pt-4">
                <div className="text-[10px] font-bold uppercase tracking-widest text-slate-600">Filed from this device</div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {myRefs.map((r) => (
                    <button key={r} onClick={() => { setTrackRef(r); track(r); }}
                      className="rounded-lg border border-line bg-ink/60 px-2.5 py-1.5 font-mono text-[11px] text-amber-300 transition hover:border-amber-500/40">
                      {r}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="rounded-3xl border border-mint/25 bg-mint/5 p-6">
            <h3 className="flex items-center gap-2 font-display text-sm font-bold text-white"><ShieldCheck className="h-4 w-4 text-mint" /> What happens after filing</h3>
            <ol className="mt-3 space-y-2.5 text-xs leading-relaxed text-slate-400">
              <li className="flex gap-2"><span className="font-mono font-bold text-amber-300">1</span> Your case is instantly public on the citizen intake board — full details, visible to everyone who can help.</li>
              <li className="flex gap-2"><span className="font-mono font-bold text-amber-300">2</span> Exactly 10 minutes after filing, automated checks run (identity, geo-tag, detail, duplicate scan). On pass, the national blast fires across SMS, USSD, radio and push — no human approval needed.</li>
              <li className="flex gap-2"><span className="font-mono font-bold text-amber-300">3</span> You track everything with your reference code — even on a feature phone via *347#.</li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}
