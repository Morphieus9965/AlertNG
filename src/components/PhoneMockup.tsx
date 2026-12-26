import { motion } from 'framer-motion';
import { BellRing, Camera, ChevronLeft, MapPin, Radio, ShieldCheck } from 'lucide-react';
import { avatarStyle, initials } from '../lib/format';

/** Floating device mockup showing a live AMBER alert — hero visual. */
export default function PhoneMockup({ alert }: { alert?: any }) {
  const name = alert?.child_name || '';
  const age = alert?.age ?? null;
  const place = alert?.last_seen_location || '';
  const code = alert?.case_code || 'GRID LIVE';

  return (
    <motion.div
      initial={{ opacity: 0, y: 30, rotate: -8 }}
      animate={{ opacity: 1, y: 0, rotate: -6 }}
      transition={{ delay: 0.5, duration: 0.8 }}
      className="absolute -bottom-10 -left-4 z-10 hidden w-[210px] md:block lg:-left-10"
    >
      <motion.div animate={{ y: [0, -8, 0] }} transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}>
        <div className="overflow-hidden rounded-[2rem] border border-line bg-[#0a1120] shadow-[0_30px_80px_rgba(0,0,0,0.6)]">
          {/* status bar */}
          <div className="flex items-center justify-between bg-[#070d1c] px-4 py-1.5 text-[8px] text-slate-500">
            <span>20:45</span>
            <span className="h-2.5 w-10 rounded-full bg-[#050a16]" />
            <span>5G · 100%</span>
          </div>
          {/* alert banner */}
          <div className={`px-3.5 py-2.5 ${alert ? 'bg-gradient-to-r from-red-600 to-red-500' : 'bg-gradient-to-r from-emerald-600 to-teal-600'}`}>
            <div className="flex items-center gap-2 text-[9px] font-black uppercase tracking-widest text-white">
              <BellRing className="h-3 w-3 animate-pulse" /> {alert ? `Amber Alert · ${alert.state}` : 'National grid · listening'}
            </div>
          </div>
          {/* case card */}
          <div className="space-y-2.5 p-3.5">
            {alert ? (
              <div className="flex items-center gap-2.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl font-display text-xs font-bold text-white" style={avatarStyle(name)}>
                  {initials(name)}
                </div>
                <div>
                  <div className="text-[12px] font-bold text-white">{name}, {age}</div>
                  <div className="flex items-center gap-1 text-[9px] text-slate-500"><MapPin className="h-2.5 w-2.5" /> {place}</div>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2.5 rounded-lg border border-mint/20 bg-mint/5 px-2.5 py-2">
                <ShieldCheck className="h-4 w-4 shrink-0 text-mint" />
                <div className="text-[9.5px] font-semibold leading-tight text-mint">No active alerts<br /><span className="font-normal text-slate-500">grid standing by — every phone watching</span></div>
              </div>
            )}
            {/* mini map */}
            <div className="relative h-20 overflow-hidden rounded-lg border border-line/70 bg-[#071022]">
              <div className="absolute inset-0 bg-grid opacity-70" />
              <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
                <span className="relative flex h-3 w-3">
                  <span className="absolute h-full w-full animate-ping rounded-full bg-amber-400 opacity-75" />
                  <span className="relative h-3 w-3 rounded-full border-2 border-white bg-amber-400" />
                </span>
              </div>
              <div className="absolute left-1/4 top-1/3 h-px w-1/2 rotate-12 border-t border-dashed border-amber-500/40" />
              <div className="absolute bottom-1 left-1.5 font-mono text-[7px] text-slate-600">GEOFENCE · 50km</div>
            </div>
            <div className="rounded-lg bg-[#071022] px-2.5 py-1.5 font-mono text-[8px] text-amber-300/90">{code}</div>
            <button className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-gradient-to-r from-amber-400 to-orange-500 py-2 text-[10px] font-black text-[#1a1205]">
              <Camera className="h-3 w-3" /> I MAY HAVE SEEN THEM
            </button>
            <div className="flex items-center justify-between px-1 text-[8px] text-slate-600">
              <span className="flex items-center gap-1"><Radio className="h-2.5 w-2.5 text-mint" /> SMS · USSD · Radio</span>
              <span className="flex items-center gap-1">E2E <ChevronLeft className="h-2 w-2 rotate-180" /></span>
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
