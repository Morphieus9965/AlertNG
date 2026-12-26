import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, CheckCircle2, Globe2, MapPin, PhoneCall, ShieldCheck, Siren, Volume2, WifiOff } from 'lucide-react';
import { LANGS, useLanguage, type Lang } from '../lib/i18n';
import { SIRENS, playSiren } from '../lib/siren';
import { useSettings } from '../lib/settings';

const SLIDES = 4;

export default function Onboarding() {
  const navigate = useNavigate();
  const { lang, setLang, t } = useLanguage();
  const { settings, patch } = useSettings();
  const [step, setStep] = useState(0);

  const finish = () => {
    localStorage.setItem('alertng-onboarded', '1');
    navigate('/', { replace: true });
  };

  return (
    <div className="relative flex min-h-screen flex-col bg-ink">
      <div className="absolute inset-0 bg-grid bg-fade" />
      <div className="absolute left-1/2 top-1/4 h-72 w-72 -translate-x-1/2 rounded-full bg-amber-500/10 blur-[110px]" />

      <div className="relative z-10 flex items-center justify-between px-6 pt-8">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-orange-600">
            <Siren className="h-4 w-4 text-[#1a1205]" />
          </div>
          <span className="font-display text-lg font-bold text-white">Alert<span className="text-amberx">NG</span></span>
        </div>
        <button onClick={finish} className="text-xs font-semibold text-slate-500 transition hover:text-white">Skip setup →</button>
      </div>

      <div className="relative z-10 mx-auto flex w-full max-w-xl flex-1 flex-col justify-center px-6 py-10">
        <AnimatePresence mode="wait">
          {/* 0: language, pidgin first */}
          {step === 0 && (
            <motion.div key="l" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -14 }}>
              <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.25em] text-amberx"><Globe2 className="h-3.5 w-3.5" /> Step 1 of {SLIDES}</div>
              <h1 className="mt-3 font-display text-3xl font-bold text-white">Which language dey work for you?</h1>
              <p className="mt-2 text-sm text-slate-400">Pick the language for alerts, menus and voice read-outs. You fit change am anytime.</p>
              <div className="mt-7 grid gap-2">
                {[...LANGS].sort((a, b) => (a.code === 'pcm' ? -1 : b.code === 'pcm' ? 1 : 0)).map((l, i) => (
                  <button key={l.code} onClick={() => setLang(l.code as Lang)}
                    className={`flex items-center gap-3 rounded-2xl border p-4 text-left transition ${lang === l.code ? 'border-amber-500/50 bg-amber-500/10' : 'border-line bg-panel hover:border-slate-500/60'}`}>
                    <span className={`flex h-8 w-8 items-center justify-center rounded-lg font-mono text-[10px] font-bold ${lang === l.code ? 'bg-amber-500/20 text-amber-300' : 'bg-line text-slate-400'}`}>{String(i + 1).padStart(2, '0')}</span>
                    <span className="text-sm font-semibold text-white">{l.name}</span>
                    {l.code === 'pcm' && <span className="rounded bg-mint/15 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-mint">recommended</span>}
                    {lang === l.code && <CheckCircle2 className="ml-auto h-5 w-5 text-amberx" />}
                  </button>
                ))}
              </div>
            </motion.div>
          )}

          {/* 1: how it works */}
          {step === 1 && (
            <motion.div key="w" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -14 }}>
              <div className="text-[10px] font-bold uppercase tracking-[0.25em] text-amberx">Step 2 of {SLIDES}</div>
              <h1 className="mt-3 font-display text-3xl font-bold text-white">{t('hero.t1')} {t('hero.t2')} <span className="text-grad-amber">{t('hero.t3')}</span></h1>
              <div className="mt-6 space-y-3">
                {[
                  { icon: Siren, title: 'Alerts hit every channel', desc: 'When a verified official fires an alert within your radius, this device sires — plus SMS, USSD *347#, radio and push.' },
                  { icon: ShieldCheck, title: 'You are the search party', desc: 'One tap reports a sighting. AI filters hoaxes, officers get only credible tips, and your identity stays encrypted.' },
                  { icon: WifiOff, title: 'Zero bars? No problem', desc: 'Alerts cache offline, reports queue on-device and auto-sync when signal returns.' },
                ].map((f) => (
                  <div key={f.title} className="flex gap-4 rounded-2xl border border-line bg-panel p-5">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-500/25 bg-amber-500/10">
                      <f.icon className="h-5 w-5 text-amber-300" />
                    </div>
                    <div>
                      <div className="font-display text-sm font-bold text-white">{f.title}</div>
                      <div className="mt-1 text-xs leading-relaxed text-slate-500">{f.desc}</div>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {/* 2: siren */}
          {step === 2 && (
            <motion.div key="s" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -14 }}>
              <div className="text-[10px] font-bold uppercase tracking-[0.25em] text-amberx">Step 3 of {SLIDES}</div>
              <h1 className="mt-3 font-display text-3xl font-bold text-white">Choose your siren</h1>
              <p className="mt-2 text-sm text-slate-400">Tap to hear it. This sound means a child needs you — you will know it anywhere.</p>
              <div className="mt-7 grid grid-cols-2 gap-3">
                {SIRENS.map((s) => (
                  <button key={s.type} onClick={() => { patch({ siren: s.type }); playSiren(s.type, 2.2); }}
                    className={`rounded-2xl border p-5 text-left transition ${settings.siren === s.type ? 'border-amber-500/50 bg-amber-500/10' : 'border-line bg-panel hover:border-slate-500/60'}`}>
                    <div className="flex items-center justify-between">
                      <Volume2 className={`h-5 w-5 ${settings.siren === s.type ? 'text-amber-300' : 'text-slate-500'}`} />
                      {settings.siren === s.type && <CheckCircle2 className="h-4 w-4 text-amberx" />}
                    </div>
                    <div className="mt-3 font-display text-base font-bold text-white">{s.name}</div>
                    <div className="mt-1 text-[11px] leading-snug text-slate-500">{s.desc}</div>
                  </button>
                ))}
              </div>
            </motion.div>
          )}

          {/* 3: radius + emergency contacts */}
          {step === 3 && (
            <motion.div key="r" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -14 }}>
              <div className="text-[10px] font-bold uppercase tracking-[0.25em] text-amberx">Step 4 of {SLIDES}</div>
              <h1 className="mt-3 font-display text-3xl font-bold text-white">Set your watch radius</h1>
              <p className="mt-2 text-sm text-slate-400">How far from you should alerts reach this device? Most citizens keep 50km.</p>
              <div className="mt-7 rounded-2xl border border-line bg-panel p-6">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-sm font-semibold text-white"><MapPin className="h-4 w-4 text-amberx" /> Radius</span>
                  <span className="rounded-md border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 font-mono text-sm font-bold text-amber-300">{settings.radiusKm} km</span>
                </div>
                <input type="range" min={10} max={200} step={5} value={settings.radiusKm} onChange={(e) => patch({ radiusKm: Number(e.target.value) })}
                  className="mt-5 w-full accent-amber-500" />
                <div className="mt-1 flex justify-between text-[10px] text-slate-600"><span>10km neighbourhood</span><span>200km state-wide</span></div>
              </div>
              <div className="mt-4 flex items-center gap-3 rounded-2xl border border-line bg-panel p-4 text-xs text-slate-400">
                <PhoneCall className="h-4 w-4 shrink-0 text-mint" />
                National emergency 112 is pinned as your first contact. Add family contacts later in Settings.
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="mt-10 flex items-center justify-between">
          <div className="flex gap-1.5">
            {Array.from({ length: SLIDES }).map((_, i) => (
              <span key={i} className={`h-1.5 rounded-full transition-all ${i === step ? 'w-6 bg-amber-400' : i < step ? 'w-3 bg-mint' : 'w-3 bg-line'}`} />
            ))}
          </div>
          {step < SLIDES - 1 ? (
            <button onClick={() => setStep((s) => s + 1)} className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 px-6 py-3 text-sm font-bold text-[#1a1205] transition hover:brightness-110">
              Continue <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button onClick={finish} className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 px-6 py-3 text-sm font-bold text-[#1a1205] glow-amber transition hover:brightness-110">
              Join the grid <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
