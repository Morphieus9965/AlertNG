import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { ChevronDown, EllipsisVertical, FilePlus2, Globe, LayoutDashboard, LogOut, Menu, Moon, Radar, Settings as SettingsIcon, Sun, TriangleAlert, X } from 'lucide-react';
import Logo3D from './Logo3D';
import { useLanguage, LANGS, type Lang } from '../lib/i18n';
import { useSettings } from '../lib/settings';
import { useTheme } from '../lib/theme';
import { useLayer } from '../lib/layers';
import { useAuth } from '../contexts/AuthContext';
import supabase from '../lib/supabase';
import { apiFetch } from '../lib/api';

const links = [
  { to: '/', key: 'nav.home' },
  { to: '/alerts', key: 'nav.alerts' },
  { to: '/submit', key: 'nav.submit' },
  { to: '/report', key: 'nav.report' },
  { to: '/community', key: 'nav.community' },
  { to: '/news', key: 'nav.news' },
  { to: '/chat', key: 'nav.chat' },
  { to: '/global', key: 'nav.global' },
  { to: '/analytics', key: 'nav.analytics' },
];

const simpleLinks = [
  { to: '/alerts', key: 'nav.alerts' },
  { to: '/report', key: 'nav.report' },
  { to: '/chat', key: 'nav.chat' },
];

const moreLinks = [
  { to: '/broadcast', label: 'Broadcast Grid' },
  { to: '/my-tips', label: 'My Tips' },
  { to: '/transparency', label: 'Transparency' },
  { to: '/support', label: 'Support Hub' },
  { to: '/privacy', label: 'Privacy & NDPR' },
  { to: '/business', label: 'Business' },
  { to: '/developers', label: 'Developers' },
];

export default function Navbar() {
  const { t, lang, setLang } = useLanguage();
  const { user } = useAuth();
  const { settings } = useSettings();
  const { theme, toggle: toggleTheme } = useTheme();
  const simple = !!settings.simpleMode;
  const navigate = useNavigate();
  const dd = useLayer('nav-chrome', 55);
  const [open, setOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [userOpen, setUserOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);
  const [activeCount, setActiveCount] = useState<number | null>(null);
  const langRef = useRef<HTMLDivElement>(null);
  const userRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    apiFetch<{ length?: number } & any[]>('/api/alerts?status=active')
      .then((d) => setActiveCount(Array.isArray(d) ? d.length : 0))
      .catch(() => setActiveCount(null));
  }, []);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (langRef.current && !langRef.current.contains(e.target as Node)) setLangOpen(false);
      if (userRef.current && !userRef.current.contains(e.target as Node)) setUserOpen(false);
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) setMoreOpen(false);
    };
    document.addEventListener('click', close);
    return () => document.removeEventListener('click', close);
  }, []);

  // One open surface at a time; last tap always wins focus.
  useEffect(() => {
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setOpen(false); setLangOpen(false); setUserOpen(false); setMoreOpen(false); }
    };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, []);

  const pick = (which: 'lang' | 'user' | 'more' | 'menu') => {
    dd.bump();
    setLangOpen(which === 'lang' ? !langOpen : false);
    setUserOpen(which === 'user' ? !userOpen : false);
    setMoreOpen(which === 'more' ? !moreOpen : false);
    setOpen(which === 'menu' ? !open : false);
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setUserOpen(false);
    navigate('/');
  };

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-line/60 bg-ink/80 backdrop-blur-xl">
      {/* live strip */}
      <div className="flex h-7 items-center justify-center gap-2 border-b border-line/40 bg-amber-500/10 px-4 text-[10px] font-semibold tracking-[0.18em] text-amber-300">
        <span className="relative flex h-1.5 w-1.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-75" /><span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-amber-400" /></span>
        <TriangleAlert className="h-3 w-3" />
        {activeCount !== null ? `${activeCount} ACTIVE ALERT${activeCount === 1 ? '' : 'S'} ON THE NATIONAL GRID` : 'NATIONAL GRID SYNCING…'}
        <span className="hidden sm:inline text-slate-500">· EMERGENCY 112 · USSD *347#</span>
      </div>

      <nav className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6">
        <Link to="/" className="group flex items-center gap-3">
          <div className="transition-transform duration-500 group-hover:scale-110">
            <Logo3D size={40} />
          </div>
          <div className="leading-tight">
            <div className="font-display text-[17px] font-bold tracking-tight text-white">Alert<span className="text-amberx">NG</span></div>
            <div className="hidden text-[9px] font-medium uppercase tracking-[0.22em] text-slate-500 sm:block">National Missing Persons Grid</div>
          </div>
        </Link>

        <div className="mx-auto hidden items-center gap-1 lg:flex">
          {(simple ? simpleLinks : links.slice(0, 4)).map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.to === '/'}
              className={({ isActive }) =>
                `relative rounded-lg ${simple ? 'px-4 py-2.5 text-[15px]' : 'px-3.5 py-2 text-[13px]'} font-medium transition-colors ${isActive ? 'text-amber-300' : 'text-slate-400 hover:text-white'}`
              }
            >
              {({ isActive }) => (
                <>
                  {t(l.key)}
                  {isActive && <span className="absolute inset-x-3 -bottom-[13px] h-[2px] rounded-full bg-gradient-to-r from-transparent via-amber-400 to-transparent" />}
                </>
              )}
            </NavLink>
          ))}
          {(simple ? [] : links.slice(4)).map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              className={({ isActive }) =>
                `relative hidden rounded-lg px-3 py-2 text-[13px] font-medium transition-colors xl:block ${isActive ? 'text-amber-300' : 'text-slate-400 hover:text-white'}`
              }
            >
              {({ isActive }) => (
                <>
                  {t(l.key)}
                  {isActive && <span className="absolute inset-x-3 -bottom-[13px] h-[2px] rounded-full bg-gradient-to-r from-transparent via-amber-400 to-transparent" />}
                </>
              )}
            </NavLink>
          ))}
          <div className={`relative ${simple ? 'hidden' : ''}`} ref={moreRef}>
            <button onClick={() => pick('more')} className="rounded-lg p-2 text-slate-400 transition hover:text-white" title="More">
              <EllipsisVertical className="h-4 w-4" />
            </button>
            {moreOpen && (
              <div style={{ zIndex: dd.zIndex }} className="absolute right-0 mt-2 w-48 overflow-hidden rounded-xl border border-line bg-panel2 shadow-2xl shadow-black/60">
                {moreLinks.map((l) => (
                  <NavLink key={l.to} to={l.to} onClick={() => setMoreOpen(false)}
                    className={({ isActive }) => `block px-4 py-2.5 text-xs transition hover:bg-white/5 ${isActive ? 'text-amber-300' : 'text-slate-300'}`}>
                    {l.label}
                  </NavLink>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="ml-auto flex items-center gap-2 lg:ml-0">
          {simple && (
            <a href="tel:112" className="rounded-lg border border-red-500/50 bg-red-500/15 px-3.5 py-2 font-display text-sm font-bold text-red-300 shadow-[0_0_16px_rgba(239,68,68,0.25)]">
              112
            </a>
          )}
          <button onClick={toggleTheme} title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} className="rounded-lg border border-line bg-panel p-2 text-slate-300 transition hover:border-amber-500/40 hover:text-amber-300">
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          <Link to="/settings" title="Profile & settings" className="hidden rounded-lg border border-line bg-panel p-2 text-slate-300 transition hover:border-amber-500/40 hover:text-amber-300 sm:block">
            <SettingsIcon className="h-4 w-4" />
          </Link>
          {/* language */}
          <div className="relative" ref={langRef}>
            <button
              onClick={() => pick('lang')}
              className="flex items-center gap-1.5 rounded-lg border border-line bg-panel px-2.5 py-2 text-xs font-medium text-slate-300 transition hover:border-slate-500 hover:text-white"
            >
              <Globe className="h-3.5 w-3.5 text-amberx" />
              <span className="hidden sm:inline">{LANGS.find((l) => l.code === lang)?.name}</span>
              <span className="sm:hidden uppercase">{lang}</span>
              <ChevronDown className="h-3 w-3 opacity-60" />
            </button>
            {langOpen && (
              <div style={{ zIndex: dd.zIndex }} className="absolute right-0 mt-2 w-44 overflow-hidden rounded-xl border border-line bg-panel2 shadow-2xl shadow-black/60">
                {LANGS.map((l) => (
                  <button
                    key={l.code}
                    onClick={() => { setLang(l.code as Lang); setLangOpen(false); }}
                    className={`flex w-full items-center justify-between px-4 py-2.5 text-left text-xs transition hover:bg-white/5 ${l.code === lang ? 'text-amber-300' : 'text-slate-300'}`}
                  >
                    {l.name}
                    {l.code === lang && <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />}
                  </button>
                ))}
              </div>
            )}
          </div>

          {user ? (
            <div className="relative" ref={userRef}>
              <button
                onClick={() => pick('user')}
                className="flex items-center gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/20"
              >
                <LayoutDashboard className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{t('nav.dashboard')}</span>
                <ChevronDown className="h-3 w-3 opacity-60" />
              </button>
              {userOpen && (
                <div style={{ zIndex: dd.zIndex }} className="absolute right-0 mt-2 w-52 overflow-hidden rounded-xl border border-line bg-panel2 shadow-2xl shadow-black/60">
                  <div className="border-b border-line/60 px-4 py-3">
                    <div className="text-[10px] uppercase tracking-widest text-slate-500">Signed in official</div>
                    <div className="truncate text-xs font-medium text-white">{user.email}</div>
                  </div>
                  <Link to="/dashboard" onClick={() => setUserOpen(false)} className="flex items-center gap-2 px-4 py-2.5 text-xs text-slate-300 transition hover:bg-white/5">
                    <LayoutDashboard className="h-3.5 w-3.5 text-amberx" /> {t('nav.dashboard')}
                  </Link>
                  <button onClick={signOut} className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-xs text-red-300 transition hover:bg-white/5">
                    <LogOut className="h-3.5 w-3.5" /> {t('nav.signOut')}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link to="/login" className="hidden items-center gap-2 rounded-lg border border-line bg-panel px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-slate-500 hover:text-white sm:flex">
              <Radar className="h-3.5 w-3.5 text-amberx" /> {t('nav.officials')}
            </Link>
          )}

          <Link to="/report" className="hidden rounded-lg border border-amber-500/40 bg-amber-500/10 px-3.5 py-2 text-xs font-bold text-amber-300 transition hover:bg-amber-500/20 xl:block">
            {t('nav.report').toUpperCase()}
          </Link>
          <Link to="/submit" className="hidden items-center gap-1.5 rounded-lg bg-gradient-to-r from-amber-400 to-orange-500 px-4 py-2 text-xs font-bold text-[#1a1205] shadow-[0_0_20px_rgba(255,176,32,0.3)] transition hover:brightness-110 md:flex">
            <FilePlus2 className="h-3.5 w-3.5" /> FILE A CASE
          </Link>

          <button onClick={() => pick('menu')} className="rounded-lg border border-line bg-panel p-2 text-slate-300 lg:hidden">
            {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </nav>

      {open && (
        <div style={{ zIndex: dd.zIndex }} className="relative max-h-[calc(100dvh-96px)] overflow-y-auto border-t border-line/60 bg-ink/95 px-4 py-3 backdrop-blur-xl lg:hidden">
          {[...links].map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.to === '/'}
              onClick={() => setOpen(false)}
              className={({ isActive }) => `block rounded-lg px-3 py-2.5 text-sm font-medium ${isActive ? 'bg-amber-500/10 text-amber-300' : 'text-slate-400'}`}
            >
              {t(l.key)}
            </NavLink>
          ))}
          <div className="my-1.5 border-t border-line/60" />
          {[...moreLinks, { to: '/settings', label: 'Settings' }].map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              onClick={() => setOpen(false)}
              className={({ isActive }) => `block rounded-lg px-3 py-2 text-[13px] ${isActive ? 'text-amber-300' : 'text-slate-500'}`}
            >
              {l.label}
            </NavLink>
          ))}
          {!user && (
            <NavLink to="/login" onClick={() => setOpen(false)} className="block rounded-lg px-3 py-2.5 text-sm font-medium text-slate-400">
              {t('nav.officials')}
            </NavLink>
          )}
        </div>
      )}
    </header>
  );
}
