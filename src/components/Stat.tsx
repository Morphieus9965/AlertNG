import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useInView } from 'framer-motion';

function useCountUp(target: number, active: boolean, duration = 1400) {
  const [val, setVal] = useState(0);
  useEffect(() => {
    if (!active) return;
    let raf: number;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      setVal(Math.round(target * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, active, duration]);
  return val;
}

export default function Stat({
  value, label, icon, suffix = '', accent = 'amber', compactFmt = true,
}: {
  value: number; label: string; icon?: ReactNode; suffix?: string; accent?: 'amber' | 'mint' | 'sky' | 'red'; compactFmt?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: '-40px' });
  const shown = useCountUp(value, inView);
  const display = compactFmt ? new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(shown) : new Intl.NumberFormat('en-NG').format(shown);
  const colors = {
    amber: 'text-amber-300 border-amber-500/20 bg-amber-500/5',
    mint: 'text-mint border-mint/20 bg-mint/5',
    sky: 'text-sky-300 border-sky-500/20 bg-sky-500/5',
    red: 'text-red-300 border-red-500/20 bg-red-500/5',
  };
  return (
    <div ref={ref} className={`relative overflow-hidden rounded-2xl border p-5 ${colors[accent]}`}>
      <div className="flex items-center justify-between">
        <div className="font-display text-2xl font-bold text-white sm:text-3xl">{display}{suffix}</div>
        {icon && <div className="opacity-70">{icon}</div>}
      </div>
      <div className="mt-1 text-[11px] font-medium uppercase tracking-[0.14em] opacity-80">{label}</div>
    </div>
  );
}
