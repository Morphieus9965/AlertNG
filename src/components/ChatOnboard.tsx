import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AtSign, CheckCircle2, Dices, Loader2, Lock, MessageCircle, Phone, ShieldCheck, Volume2, XCircle,
} from 'lucide-react';
import supabase from '../lib/supabase';
import { apiFetch } from '../lib/api';
import { signInWithGoogle } from '../lib/googleAuth';
import { useAuth } from '../contexts/AuthContext';
import { USER_RE, type ChatProfile } from '../lib/chat';

function speak(code: string) {
  try {
    const u = new SpeechSynthesisUtterance(`Your AlertNG community code is ${code.split('').join(', ')}. Again: ${code.split('').join(', ')}.`);
    u.rate = 0.85;
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
  } catch { /* no TTS */ }
}

export default function ChatOnboard({ onDone }: { onDone: (p: ChatProfile) => void }) {
  const { user, session } = useAuth();
  const [phase, setPhase] = useState<'method' | 'otp' | 'username'>('method');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const [phone, setPhone] = useState('');
  const [otpId, setOtpId] = useState<number | null>(null);
  const [demoCode, setDemoCode] = useState('');
  const [phoneHint, setPhoneHint] = useState('');
  const [code, setCode] = useState('');

  const [profile, setProfile] = useState<ChatProfile | null>(null);
  const [custom, setCustom] = useState('');
  const [check, setCheck] = useState<null | { state: 'idle' | 'checking' | 'ok' | 'bad'; reason?: string }>(null);
  const triedSession = useRef(false);

  // If an app session already exists (or appears after Google sign-in), register immediately.
  useEffect(() => {
    if (!user || !session || triedSession.current || profile) return;
    triedSession.current = true;
    setBusy(true);
    apiFetch('/api/chat-identity', { method: 'POST', body: JSON.stringify({ action: 'register' }) }, session.access_token)
      .then((d) => {
        setProfile(d.profile);
        setPhase('username');
      })
      .catch((e) => setError(e.message || 'Could not create chat profile'))
      .finally(() => setBusy(false));
  }, [user, session, profile]);

  // live availability check
  useEffect(() => {
    const name = custom.trim();
    if (!name) { setCheck(null); return; }
    if (!USER_RE.test(name)) { setCheck({ state: 'bad', reason: 'format' }); return; }
    setCheck({ state: 'checking' });
    const t = setTimeout(async () => {
      try {
        const d = await apiFetch(`/api/chat-identity?action=check&username=${encodeURIComponent(name)}`);
        setCheck(d.available ? { state: 'ok' } : { state: 'bad', reason: d.reason || 'taken' });
      } catch {
        setCheck({ state: 'idle' });
      }
    }, 450);
    return () => clearTimeout(t);
  }, [custom]);

  const sendOtp = async () => {
    setBusy(true); setError('');
    try {
      const d = await apiFetch('/api/chat-identity', { method: 'POST', body: JSON.stringify({ action: 'send-otp', phone }) });
      setOtpId(d.otp_id);
      setDemoCode(d.demo_code);
      setPhoneHint(d.hint);
      setPhase('otp');
      speak(d.demo_code);
    } catch (e: any) {
      setError(e.message || 'Could not send code');
    } finally {
      setBusy(false);
    }
  };

  const verifyOtp = async () => {
    setBusy(true); setError('');
    try {
      const d = await apiFetch('/api/chat-identity', {
        method: 'POST',
        body: JSON.stringify({ action: 'verify-otp', otp_id: otpId, code, phone: phone.replace(/[^0-9+]/g, '') }),
      });
      setProfile(d.profile);
      setPhase('username');
    } catch (e: any) {
      setError(e.message || 'Verification failed');
    } finally {
      setBusy(false);
    }
  };

  const reroll = async () => {
    if (!profile) return;
    setBusy(true);
    try {
      const d = await apiFetch('/api/chat-identity', { method: 'POST', body: JSON.stringify({ action: 'reroll', profile_id: profile.id, current_username: profile.username }) });
      setProfile(d.profile);
    } catch { /* keep current */ } finally {
      setBusy(false);
    }
  };

  const finish = async () => {
    if (!profile) return;
    const name = custom.trim();
    if (!name || name === profile.username) { onDone(profile); return; }
    if (check?.state !== 'ok') return;
    setBusy(true); setError('');
    try {
      const d = await apiFetch('/api/chat-identity', {
        method: 'POST',
        body: JSON.stringify({ action: 'set-username', profile_id: profile.id, current_username: profile.username, new_username: name }),
      });
      onDone(d.profile);
    } catch (e: any) {
      setError(e.message || 'Could not save username');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[80vh] max-w-md flex-col justify-center px-4 pb-16 pt-32 sm:px-6">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="rounded-3xl border border-line bg-panel p-8">
        <div className="text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-600 glow-mint">
            <MessageCircle className="h-7 w-7 text-[#03211a]" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-bold text-white">Join the Watch Chat</h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-400">
            {phase === 'method' && 'One verified identity, one unique handle. Takes 30 seconds.'}
            {phase === 'otp' && `Code sent to ${phoneHint} by SMS and voice call.`}
            {phase === 'username' && 'Verified. Now claim the handle the community will know you by.'}
          </p>
        </div>

        {error && <div className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs text-red-300">{error}</div>}

        {phase === 'method' && (
          <div className="mt-6 space-y-3">
            <button onClick={() => { triedSession.current = false; signInWithGoogle('AlertNG Community'); }} disabled={busy}
              className="flex w-full items-center justify-center gap-3 rounded-xl border border-line bg-ink/60 py-3.5 text-sm font-semibold text-white transition hover:border-emerald-500/50 disabled:opacity-50">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : (
                <svg className="h-4 w-4" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>
              )}
              Continue with Google
            </button>

            <div className="flex items-center gap-3 text-[10px] uppercase tracking-widest text-slate-600">
              <div className="h-px flex-1 bg-line" /> or verify by phone <div className="h-px flex-1 bg-line" />
            </div>

            <div className="flex gap-2">
              <div className="relative flex-1">
                <Phone className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input value={phone} onChange={(e) => setPhone(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && phone.trim().length >= 10 && sendOtp()}
                  placeholder="0803 000 0000" inputMode="tel"
                  className="w-full rounded-xl border border-line bg-ink/60 py-3.5 pl-10 pr-4 text-sm text-white placeholder:text-slate-600 focus:border-emerald-500/50 focus:outline-none" />
              </div>
              <button onClick={sendOtp} disabled={busy || phone.replace(/\D/g, '').length < 10}
                className="shrink-0 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-500 px-5 text-sm font-bold text-[#03211a] transition hover:brightness-110 disabled:opacity-40">
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Get code'}
              </button>
            </div>

            <div className="flex items-center justify-center gap-1.5 pt-2 text-[10px] text-slate-600">
              <Lock className="h-3 w-3 text-emerald-400" /> Your number is hashed — never shown, never sold, purged on request
            </div>
          </div>
        )}

        {phase === 'otp' && (
          <div className="mt-6 space-y-4">
            <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-3.5 text-center">
              <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-400">SMS rail · sandbox (no carrier gateway)</div>
              <div className="mt-1.5 font-mono text-3xl font-bold tracking-[0.35em] text-white">{demoCode}</div>
              <button onClick={() => speak(demoCode)} className="mx-auto mt-2 flex items-center gap-1.5 text-[11px] font-semibold text-emerald-300 hover:underline">
                <Volume2 className="h-3.5 w-3.5" /> Replay voice call
              </button>
            </div>
            <input value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" placeholder="Enter 6-digit code"
              className="w-full rounded-xl border border-line bg-ink/60 px-4 py-3.5 text-center font-mono text-xl tracking-[0.4em] text-white placeholder:text-slate-600 focus:border-emerald-500/50 focus:outline-none" />
            <button onClick={verifyOtp} disabled={busy || code.length !== 6}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-500 py-3.5 text-sm font-bold text-[#03211a] transition hover:brightness-110 disabled:opacity-40">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />} Verify & create account
            </button>
            <button onClick={() => { setPhase('method'); setCode(''); setError(''); }} className="w-full text-center text-xs text-slate-500 hover:text-white">
              Use a different method
            </button>
          </div>
        )}

        {phase === 'username' && profile && (
          <div className="mt-6 space-y-4">
            <div className="flex items-center gap-3 rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-full font-display text-sm font-bold text-white" style={{ background: `hsl(${profile.hue} 65% 38%)` }}>
                {profile.username.slice(0, 1).toUpperCase()}
              </span>
              <div className="min-w-0 flex-1">
                <div className="truncate font-mono text-sm font-bold text-white">{profile.username}</div>
                <div className="text-[10px] text-slate-500">Auto-assigned · via {profile.auth_method === 'google' ? 'Google' : 'phone verification'}</div>
              </div>
              <button onClick={reroll} disabled={busy} title="Re-roll handle"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-line text-slate-300 transition hover:border-emerald-500/40 hover:text-emerald-300 disabled:opacity-40">
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Dices className="h-4 w-4" />}
              </button>
            </div>

            <div>
              <div className="relative">
                <AtSign className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input value={custom} onChange={(e) => setCustom(e.target.value.slice(0, 20))} placeholder="or choose your own handle"
                  className="w-full rounded-xl border border-line bg-ink/60 py-3 pl-10 pr-10 text-sm text-white placeholder:text-slate-600 focus:border-emerald-500/50 focus:outline-none" />
                <span className="absolute right-3 top-1/2 -translate-y-1/2">
                  {check?.state === 'checking' && <Loader2 className="h-4 w-4 animate-spin text-slate-500" />}
                  {check?.state === 'ok' && <CheckCircle2 className="h-4 w-4 text-emerald-400" />}
                  {check?.state === 'bad' && <XCircle className="h-4 w-4 text-red-400" />}
                </span>
              </div>
              {check?.state === 'bad' && (
                <div className="mt-1.5 text-[11px] text-red-300">
                  {check.reason === 'taken' ? 'Taken — someone beat you to it' : check.reason === 'reserved' ? 'Reserved for agencies' : '3–20 chars: letters, digits, _ . -(start with a letter)'}
                </div>
              )}
              {check?.state === 'ok' && <div className="mt-1.5 flex items-center gap-1 text-[11px] text-emerald-300"><ShieldCheck className="h-3 w-3" /> Available — nice one</div>}
            </div>

            <button onClick={finish} disabled={busy || (!!custom.trim() && check?.state !== 'ok')}
              className="w-full rounded-xl bg-gradient-to-r from-emerald-400 to-teal-500 py-3.5 text-sm font-bold text-[#03211a] transition hover:brightness-110 disabled:opacity-40">
              {busy ? <Loader2 className="mx-auto h-4 w-4 animate-spin" /> : custom.trim() && check?.state === 'ok' ? 'Claim handle & enter' : 'Keep handle & enter'}
            </button>
          </div>
        )}
      </motion.div>
    </div>
  );
}
