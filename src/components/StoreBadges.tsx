/** App download badges — Play Store / App Store / direct APK (lightweight build). */
export default function StoreBadges() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <a href="#waitlist"
        className="flex items-center gap-3 rounded-xl border border-line bg-[#050a16] px-5 py-3 transition hover:border-slate-500/60">
        <svg viewBox="0 0 24 24" className="h-6 w-6">
          <path fill="#00D9FF" d="M3.6 1.8 13.7 12 3.6 22.2c-.4-.3-.6-.9-.6-1.6V3.4c0-.7.2-1.3.6-1.6z" />
          <path fill="#FFCE00" d="m17.3 8.4-3.6 3.6 3.6 3.6 3.9-2.2c1.1-.6 1.1-2.1 0-2.8l-3.9-2.2z" />
          <path fill="#FF3A44" d="M6.9 1.2l10.4 7.2-3.6 3.6L6.9 1.2z" />
          <path fill="#00F076" d="m6.9 22.8 6.8-10.8 3.6 3.6-10.4 7.2z" />
        </svg>
        <span className="text-left leading-tight">
          <span className="block text-[9px] uppercase tracking-wider text-slate-500">Get it on</span>
          <span className="block text-sm font-bold text-white">Google Play</span>
        </span>
      </a>
      <a href="#waitlist"
        className="flex items-center gap-3 rounded-xl border border-line bg-[#050a16] px-5 py-3 transition hover:border-slate-500/60">
        <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor">
          <path className="text-white" fill="currentColor" d="M16.7 12.9c0-2.4 2-3.6 2.1-3.6-1.1-1.7-2.9-1.9-3.5-1.9-1.5-.2-3 .9-3.7.9-.8 0-1.9-.9-3.2-.9-1.6 0-3.2 1-4 2.4-1.7 2.6-.4 6.3 1.3 8.4.9 1.1 1.9 2.3 3.2 2.3 1.3 0 1.8-.8 3.3-.8s1.9.8 3.2.8c1.3 0 2.1-1.1 2.9-2.3.9-1.3 1.3-2.6 1.3-2.7-.1-.1-2.7-1.1-2.6-3.6zM14.3 5.1c.7-.8 1.1-1.9 1-3-1 .1-2.1.7-2.8 1.5-.6.7-1.2 1.9-1 3 1 .1 2.1-.6 2.8-1.5z" />
        </svg>
        <span className="text-left leading-tight">
          <span className="block text-[9px] uppercase tracking-wider text-slate-500">Download on the</span>
          <span className="block text-sm font-bold text-white">App Store</span>
        </span>
      </a>
      <div className="text-[11px] text-slate-500">
        Field build for low-end devices: <span className="font-mono font-bold text-emerald-300">APK · 14MB</span>
        <span className="block">Photos auto-compress under 200KB — 2G safe.</span>
      </div>
    </div>
  );
}
