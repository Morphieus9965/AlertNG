import { useEffect, useState } from 'react';
import {
  Accessibility, BellRing, Check, Globe2, Languages, Lock, MapPin, PhoneCall, Plus, RefreshCw, ShieldCheck,
  Trash2, UserRound, Volume2, WifiOff, XCircle,
} from 'lucide-react';
import { useSettings } from '../lib/settings';
import { SIRENS, playSiren } from '../lib/siren';
import { LANGS, useLanguage, type Lang } from '../lib/i18n';
import { clearOfflineData, flushQueue, getQueue, removeQueued, type QueuedItem } from '../lib/offline';

function Toggle({ on, onChange, label, desc }: { on: boolean; onChange: (v: boolean) => void; label: string; desc?: string }) {
  return (
    <button onClick={() => onChange(!on)} className="flex w-full items-center gap-4 rounded-xl border border-line bg-ink/40 px-4 py-3.5 text-left transition hover:border-slate-500/50">
      <span className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${on ? 'bg-amber-500' : 'bg-line'}`}>
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${on ? 'left-[22px]' : 'left-0.5'}`} />
      </span>
      <span className="flex-1">
        <span className="block text-xs font-semibold text-white">{label}</span>
        {desc && <span className="mt-0.5 block text-[11px] text-slate-500">{desc}</span>}
      </span>
    </button>
  );
}

function Section({ icon: Icon, title, desc, children }: any) {
  return (
    <section className="rounded-3xl border border-line bg-panel p-6 sm:p-7">
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-amber-500/25 bg-amber-500/10">
          <Icon className="h-4 w-4 text-amber-300" />
        </div>
        <div>
          <h2 className="font-display text-base font-bold text-white">{title}</h2>
          {desc && <p className="text-[11px] text-slate-500">{desc}</p>}
        </div>
      </div>
      <div className="mt-5 space-y-3">{children}</div>
    </section>
  );
}

export default function Settings() {
  const { settings, patch, addContact, removeContact, reset } = useSettings();
  const { lang, setLang } = useLanguage();
  const [stopFn, setStopFn] = useState<(() => void) | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [cleared, setCleared] = useState(false);
  const [queue, setQueue] = useState<QueuedItem[]>([]);
  const [syncing, setSyncing] = useState(false);
  const [syncMsg, setSyncMsg] = useState('');

  useEffect(() => {
    const load = () => setQueue(getQueue());
    load();
    window.addEventListener('alertng-queue-change', load);
    return () => window.removeEventListener('alertng-queue-change', load);
  }, []);

  const syncNow = async () => {
    setSyncing(true); setSyncMsg('');
    const { sent, failed } = await flushQueue();
    setSyncMsg(sent > 0 ? `${sent} report(s) delivered to the grid.` : failed > 0 ? 'Still offline — will retry automatically on reconnect.' : 'Queue is clear.');
    setSyncing(false);
  };

  const preview = (type: any) => {
    stopFn?.();
    patch({ siren: type });
    setStopFn(() => playSiren(type, 2.2));
    setTimeout(() => setStopFn(null), 2400);
  };

  return (
    <div className="mx-auto max-w-4xl px-4 pb-24 pt-32 sm:px-6">
      <div className="text-[10px] font-bold uppercase tracking-[0.25em] text-amberx">Profile & settings</div>
      <h1 className="mt-2 font-display text-3xl font-bold text-white">Tune your grid</h1>
      <p className="mt-2 max-w-xl text-sm text-slate-400">Everything here lives on your device — nothing personal leaves it unless you opt in. Settings apply instantly, offline included.</p>

      <div className="mt-10 grid gap-6">
        {/* accessibility / elder mode */}
        <Section icon={Accessibility} title="Accessibility & elder-friendly mode" desc="Built for every Nigerian, including our parents and grandparents">
          <Toggle on={settings.simpleMode} onChange={(v) => patch({ simpleMode: v })} label="Simple mode — bigger text, fewer options"
            desc="Everything becomes ~20% larger, navigation collapses to Alerts, Report, Chat and a big red 112 button, and distracting decorations disappear" />
          <Toggle on={settings.hc ?? false} onChange={(v) => patch({ hc: v })} label="High-contrast mode"
            desc="Brighter text, stronger borders and amber focus rings for low-vision users and sun-glare screens" />
          <Toggle on={settings.rm ?? false} onChange={(v) => patch({ rm: v })} label="Reduce motion"
            desc="Calms animations, pulses and marquee effects — kinder for vertigo and low-end handsets" />
          <div className="rounded-xl border border-line bg-ink/40 p-4 text-[11px] leading-relaxed text-slate-500">
            <span className="font-semibold text-slate-300">For older users:</span> turn simple mode on once — it stays on forever on this device, works offline, and every emergency action stays one tap away. The *347# USSD path needs no smartphone at all.
          </div>
        </Section>

        {/* language */}
        <Section icon={Languages} title="Preferred language" desc="Interface, broadcast text and voice prompts">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            {LANGS.map((l) => (
              <button key={l.code} onClick={() => setLang(l.code as Lang)}
                className={`rounded-xl border px-3 py-3 text-xs font-semibold transition ${lang === l.code ? 'border-amber-500/50 bg-amber-500/15 text-amber-300' : 'border-line text-slate-400 hover:border-slate-500 hover:text-white'}`}>
                {l.name}
              </button>
            ))}
          </div>
        </Section>

        {/* notifications */}
        <Section icon={BellRing} title="Alert reception" desc="How urgently the grid is allowed to reach you">
          <div className="rounded-xl border border-line bg-ink/40 p-4">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-xs font-semibold text-white"><MapPin className="h-3.5 w-3.5 text-amberx" /> Notification radius</span>
              <span className="rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 font-mono text-xs font-bold text-amber-300">{settings.radiusKm} km</span>
            </div>
            <input type="range" min={5} max={200} step={5} value={settings.radiusKm} onChange={(e) => patch({ radiusKm: Number(e.target.value) })}
              className="mt-4 w-full accent-amber-500" />
            <div className="mt-1 flex justify-between text-[10px] text-slate-600"><span>Hyper-local 5km</span><span>State-wide 200km</span></div>
          </div>
          <Toggle on={settings.liveAlerts} onChange={(v) => patch({ liveAlerts: v })} label="Live alert toasts" desc="In-app banner the moment a new alert fires on the grid" />
          <Toggle on={settings.sirenEnabled} onChange={(v) => patch({ sirenEnabled: v })} label="Audible siren on new alerts" desc="Plays your chosen siren — even if the phone is on silent web mode" />
          <div className="grid gap-2 sm:grid-cols-3">
            <Toggle on={settings.chSms} onChange={(v) => patch({ chSms: v })} label="SMS relay" />
            <Toggle on={settings.chPush} onChange={(v) => patch({ chPush: v })} label="Push geo-fence" />
            <Toggle on={settings.chUssd} onChange={(v) => patch({ chUssd: v })} label="USSD digest" />
          </div>
        </Section>

        {/* siren */}
        <Section icon={Volume2} title="Alert siren" desc="Pick your sound — tap to preview">
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {SIRENS.map((s) => (
              <button key={s.type} onClick={() => preview(s.type)}
                className={`rounded-xl border p-4 text-left transition ${settings.siren === s.type ? 'border-amber-500/50 bg-amber-500/10' : 'border-line bg-ink/40 hover:border-slate-500/50'}`}>
                <div className="flex items-center justify-between">
                  <span className={`font-display text-sm font-bold ${settings.siren === s.type ? 'text-amber-300' : 'text-white'}`}>{s.name}</span>
                  {settings.siren === s.type ? <Check className="h-4 w-4 text-amber-300" /> : <Volume2 className="h-3.5 w-3.5 text-slate-600" />}
                </div>
                <div className="mt-1.5 text-[10px] leading-relaxed text-slate-500">{s.desc}</div>
              </button>
            ))}
          </div>
        </Section>

        {/* contacts */}
        <Section icon={PhoneCall} title="Emergency contacts" desc="Pinged alongside 112 when you file a case or tip">
          {settings.contacts.map((c, i) => (
            <div key={i} className="flex items-center gap-3 rounded-xl border border-line bg-ink/40 px-4 py-3">
              <UserRound className="h-4 w-4 text-slate-500" />
              <span className="text-xs font-semibold text-white">{c.name}</span>
              <span className="font-mono text-xs text-slate-400">{c.phone}</span>
              {c.phone !== '112' && (
                <button onClick={() => removeContact(i)} className="ml-auto text-slate-600 transition hover:text-red-300"><Trash2 className="h-3.5 w-3.5" /></button>
              )}
            </div>
          ))}
          <div className="flex gap-2">
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Mama Ngozi"
              className="w-full rounded-xl border border-line bg-ink/60 px-4 py-2.5 text-xs text-white placeholder:text-slate-600 focus:border-amber-500/50 focus:outline-none" />
            <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="0803…"
              className="w-full rounded-xl border border-line bg-ink/60 px-4 py-2.5 text-xs text-white placeholder:text-slate-600 focus:border-amber-500/50 focus:outline-none" />
            <button onClick={() => { if (name.trim() && phone.trim()) { addContact({ name: name.trim(), phone: phone.trim() }); setName(''); setPhone(''); } }}
              disabled={!name.trim() || !phone.trim()}
              className="flex shrink-0 items-center gap-1.5 rounded-xl bg-amber-500/15 px-4 text-xs font-bold text-amber-300 transition hover:bg-amber-500/25 disabled:opacity-40">
              <Plus className="h-3.5 w-3.5" /> Add
            </button>
          </div>
        </Section>

        {/* reporting + privacy */}
        <Section icon={ShieldCheck} title="Reporting & privacy" desc="Anonymity shield, consent and data sovereignty">
          <Toggle on={settings.anonymousDefault} onChange={(v) => patch({ anonymousDefault: v })} label="Anonymous by default" desc="Sighting and case forms start in anonymous mode — reveal contact only when you choose" />
          <div className="grid gap-2 text-[11px] leading-relaxed text-slate-500 sm:grid-cols-2">
            <div className="flex items-start gap-2 rounded-xl border border-line bg-ink/40 p-3.5"><Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-mint" /> Reporter identity is a salted SHA hash. Even the grid cannot reverse it.</div>
            <div className="flex items-start gap-2 rounded-xl border border-line bg-ink/40 p-3.5"><ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-mint" /> Every byte you submit is purged 72h after the child is found. NDPR & data-sovereignty compliant.</div>
          </div>
        </Section>

        {/* offline */}
        <Section icon={WifiOff} title="Offline data" desc="Cached alerts and your sync queue">
          {queue.length > 0 ? (
            <div className="space-y-2">
              {queue.map((q, i) => (
                <div key={i} className="flex items-center gap-3 rounded-xl border border-amber-500/25 bg-amber-500/5 px-4 py-3">
                  <span className="relative flex h-2 w-2 shrink-0"><span className="absolute h-full w-full animate-ping rounded-full bg-amber-400" /><span className="relative h-2 w-2 rounded-full bg-amber-400" /></span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-semibold text-white">{q.label}</div>
                    <div className="text-[10px] text-slate-500">queued {new Date(q.queuedAt).toLocaleTimeString('en-NG', { hour: '2-digit', minute: '2-digit' })} · pending sync</div>
                  </div>
                  <button onClick={() => removeQueued(i)} title="Discard" className="text-slate-600 transition hover:text-red-300"><XCircle className="h-4 w-4" /></button>
                </div>
              ))}
              <div className="flex items-center gap-3 pt-1">
                <button onClick={syncNow} disabled={syncing}
                  className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 px-4 py-2 text-xs font-bold text-[#1a1205] transition hover:brightness-110 disabled:opacity-50">
                  <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} /> Sync now
                </button>
                <button onClick={() => { clearOfflineData(); setCleared(true); setTimeout(() => setCleared(false), 3000); }}
                  className="ml-auto rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2 text-xs font-semibold text-red-300 transition hover:bg-red-500/20">
                  {cleared ? 'Cleared ✓' : 'Clear cache & queue'}
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2 rounded-xl border border-mint/25 bg-mint/5 px-4 py-3 text-xs text-mint">
              <Check className="h-4 w-4" /> Nothing queued — all reports are live on the grid.
            </div>
          )}
          {syncMsg && <div className="text-[11px] text-sky-300">{syncMsg}</div>}
        </Section>

        <div className="flex items-center justify-between rounded-2xl border border-line bg-panel px-6 py-4">
          <span className="flex items-center gap-2 text-[11px] text-slate-500"><Globe2 className="h-3.5 w-3.5" /> AlertNG citizen profile v1</span>
          <button onClick={reset} className="text-xs font-semibold text-slate-500 transition hover:text-amber-300">Reset all settings</button>
        </div>
      </div>
    </div>
  );
}
