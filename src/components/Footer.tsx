import { Link } from 'react-router-dom';
import { Hash, Lock, Phone, Radio, ShieldCheck } from 'lucide-react';
import Logo3D from './Logo3D';
import { useLanguage } from '../lib/i18n';

export default function Footer() {
  const { t } = useLanguage();
  return (
    <footer className="border-t border-line/60 bg-panel2">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-2 lg:grid-cols-4">
        <div>
          <div className="flex items-center gap-3">
            <Logo3D size={38} slow />
            <div className="font-display text-lg font-bold text-white">Alert<span className="text-amberx">NG</span></div>
          </div>
          <p className="mt-4 max-w-xs text-xs leading-relaxed text-slate-500">
            Nigeria's sovereign, offline-first missing-persons grid. Common Alerting Protocol (CAP 1.2) compliant. Built under a Public-Private Partnership with NAPTIP, the Nigeria Police Force and the NCC.
          </p>
          <div className="mt-4 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-widest text-mint">
            <Lock className="h-3 w-3" /> E2E encrypted · 72h auto-purge
          </div>
        </div>

        <div>
          <h4 className="text-[11px] font-bold uppercase tracking-[0.2em] text-slate-400">Platform</h4>
          <ul className="mt-4 columns-2 space-y-2.5 text-xs text-slate-500">
            <li><Link to="/alerts" className="transition hover:text-amber-300">{t('nav.alerts')}</Link></li>
            <li><Link to="/report" className="transition hover:text-amber-300">{t('nav.report')}</Link></li>
            <li><Link to="/submit" className="transition hover:text-amber-300">{t('nav.submit')}</Link></li>
            <li><Link to="/my-tips" className="transition hover:text-amber-300">My Tips</Link></li>
            <li><Link to="/community" className="transition hover:text-amber-300">{t('nav.community')}</Link></li>
            <li><Link to="/transparency" className="transition hover:text-amber-300">Transparency</Link></li>
            <li><Link to="/funding" className="transition hover:text-amber-300">Funding (MoR)</Link></li>
            <li><Link to="/security" className="transition hover:text-amber-300">Trust Center</Link></li>
            <li><Link to="/support" className="transition hover:text-amber-300">Support hub</Link></li>
            <li><Link to="/global" className="transition hover:text-amber-300">{t('nav.global')}</Link></li>
            <li><Link to="/analytics" className="transition hover:text-amber-300">{t('nav.analytics')}</Link></li>
            <li><Link to="/business" className="transition hover:text-amber-300">Business</Link></li>
            <li><Link to="/developers" className="transition hover:text-amber-300">Developers</Link></li>
            <li><Link to="/privacy" className="transition hover:text-amber-300">Privacy</Link></li>
            <li><Link to="/settings" className="transition hover:text-amber-300">Settings</Link></li>
            <li><Link to="/login" className="transition hover:text-amber-300">{t('nav.officials')}</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-[11px] font-bold uppercase tracking-[0.2em] text-slate-400">Emergency channels</h4>
          <ul className="mt-4 space-y-2.5 text-xs text-slate-500">
            <li className="flex items-center gap-2"><Phone className="h-3.5 w-3.5 text-amberx" /> National emergency: <span className="font-mono text-white">112</span></li>
            <li className="flex items-center gap-2"><Hash className="h-3.5 w-3.5 text-amberx" /> USSD (any phone): <span className="font-mono text-white">*347#</span></li>
            <li className="flex items-center gap-2"><Radio className="h-3.5 w-3.5 text-amberx" /> SMS shortcode: <span className="font-mono text-white">34447</span></li>
            <li className="flex items-center gap-2"><ShieldCheck className="h-3.5 w-3.5 text-amberx" /> NAPTIP hotline: <span className="font-mono text-white">627 (toll-free)</span></li>
          </ul>
        </div>

        <div>
          <h4 className="text-[11px] font-bold uppercase tracking-[0.2em] text-slate-400">Partners on the grid</h4>
          <div className="mt-4 flex flex-wrap gap-2">
            {['NAPTIP', 'NPF', 'NSCDC', 'NCC', 'MTN', 'Glo', 'Airtel', 'IPAWS', 'EU-ALERT', 'AMBER Intl'].map((p) => (
              <span key={p} className="rounded-md border border-line bg-panel px-2.5 py-1 text-[10px] font-semibold tracking-wider text-slate-400">{p}</span>
            ))}
          </div>
          <p className="mt-4 text-[11px] leading-relaxed text-slate-600">
            SMS carriage sponsored by telecom CSR programmes. NDPR compliant. Reporter identities are salted hashes — never stored in the clear.
          </p>
        </div>
      </div>
      <div className="border-t border-line/40 py-5">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 text-[11px] text-slate-600 sm:flex-row sm:px-6">
          <span>© 2026 AlertNG · Every child. Every minute. Everywhere.</span>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <Link to="/about" className="transition hover:text-amber-300">About</Link>
            <Link to="/privacy" className="transition hover:text-amber-300">Privacy Policy</Link>
            <Link to="/terms" className="transition hover:text-amber-300">Terms of Service</Link>
            <Link to="/help" className="transition hover:text-amber-300">Help & FAQ</Link>
            <Link to="/contact" className="transition hover:text-amber-300">Contact</Link>
            <Link to="/funding" className="transition hover:text-amber-300">Merchant of Record</Link>
            <Link to="/security" className="transition hover:text-amber-300">Trust Center</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
