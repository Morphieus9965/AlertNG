import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Fingerprint, Loader2, Lock, Mail, ShieldCheck, Siren } from 'lucide-react';
import supabase from '../lib/supabase';
import { signInWithGoogle } from '../lib/googleAuth';
import { useAuth } from '../contexts/AuthContext';
import { useEffect } from 'react';

export default function Login() {
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!loading && user) navigate('/dashboard', { replace: true });
  }, [user, loading, navigate]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setError(''); setNotice('');
    try {
      if (mode === 'signin') {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      } else {
        const { error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        setNotice('Credential request received. If verification email is enabled, confirm then sign in.');
      }
    } catch (err: any) {
      setError(err.message || 'Authentication failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center px-4 pb-16 pt-32">
      <div className="absolute inset-0 bg-grid bg-fade" />
      <div className="absolute left-1/2 top-1/3 h-72 w-72 -translate-x-1/2 rounded-full bg-amber-500/10 blur-[100px]" />

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="relative w-full max-w-md">
        <div className="mb-6 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-600 glow-amber">
            <ShieldCheck className="h-7 w-7 text-[#1a1205]" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-bold text-white">Officials Console</h1>
          <p className="mt-1.5 text-xs text-slate-500">Restricted to credentialed NAPTIP, NPF, NSCDC and DSS personnel. All sessions are audited.</p>
        </div>

        <div className="rounded-3xl border border-line bg-panel/90 p-7 shadow-2xl shadow-black/50 backdrop-blur">
          <form onSubmit={submit} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">Official email</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
                  placeholder="officer@agency.gov.ng"
                  className="w-full rounded-xl border border-line bg-ink/60 py-3 pl-10 pr-4 text-sm text-white placeholder:text-slate-600 focus:border-amber-500/50 focus:outline-none" />
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">Passphrase</label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-line bg-ink/60 py-3 pl-10 pr-4 text-sm text-white placeholder:text-slate-600 focus:border-amber-500/50 focus:outline-none" />
              </div>
            </div>

            {error && <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs text-red-300">{error}</div>}
            {notice && <div className="rounded-xl border border-mint/30 bg-mint/10 px-4 py-2.5 text-xs text-mint">{notice}</div>}

            <button type="submit" disabled={busy}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 py-3.5 text-sm font-bold text-[#1a1205] transition hover:brightness-110 disabled:opacity-50">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Fingerprint className="h-4 w-4" />}
              {mode === 'signin' ? 'Authenticate' : 'Request credentials'}
            </button>
          </form>

          <div className="my-5 flex items-center gap-3 text-[10px] uppercase tracking-widest text-slate-600">
            <div className="h-px flex-1 bg-line" /> or <div className="h-px flex-1 bg-line" />
          </div>

          <button onClick={() => signInWithGoogle('AlertNG Officials')}
            className="flex w-full items-center justify-center gap-3 rounded-xl border border-line bg-ink/60 py-3 text-sm font-semibold text-white transition hover:border-slate-500">
            <svg className="h-4 w-4" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>
            Sign in with Google
          </button>

          <div className="mt-5 rounded-xl border border-line bg-ink/40 p-3.5 text-[11px] leading-relaxed text-slate-500">
            Access is by invitation only — credentials are issued in person by your agency's Controller of Alerts after identity verification. All authentication events are written to the national audit log.
          </div>

          <button onClick={() => { setMode((m) => (m === 'signin' ? 'signup' : 'signin')); setError(''); setNotice(''); }}
            className="mt-4 w-full text-center text-xs text-slate-500 hover:text-amber-300">
            {mode === 'signin' ? 'Need a new credential? Request access' : 'Already credentialed? Sign in'}
          </button>
        </div>

        <div className="mt-5 flex items-center justify-center gap-2 text-[11px] text-slate-600">
          <Siren className="h-3.5 w-3.5" /> Unauthorized access attempts are logged and reported. <Link to="/" className="text-amber-300 hover:underline">Back to grid</Link>
        </div>
      </motion.div>
    </div>
  );
}
