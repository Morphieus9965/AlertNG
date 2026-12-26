import { useState } from 'react';
import { CheckCircle2, Loader2, PhoneCall, ShieldCheck, Volume2 } from 'lucide-react';
import { apiFetch } from '../lib/api';

/** Aunty/Uncle verification: robocall speaks 4 digits; verifying lifts tip credibility (+6). */
export default function VoiceOtp({ entityId, phone: initialPhone, onVerified }: { entityId?: number; phone?: string | null; onVerified?: () => void }) {
  const [phone, setPhone] = useState(initialPhone || '');
  const [phase, setPhase] = useState<'idle' | 'sent' | 'done'>('idle');
  const [otpId, setOtpId] = useState<number | null>(null);
  const [digits, setDigits] = useState('');
  const [voiceDigits, setVoiceDigits] = useState('');
  const [hint, setHint] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const speak = (code: string) => {
    try {
      const u = new SpeechSynthesisUtterance(`Your AlertNG verification code is ${code.split('').join(', ')}. I repeat, ${code.split('').join(', ')}.`);
      u.rate = 0.82;
      speechSynthesis.cancel();
      speechSynthesis.speak(u);
    } catch { /* no TTS */ }
  };

  const request = async () => {
    if (!entityId) return;
    setBusy(true); setError('');
    try {
      const data = await apiFetch('/api/otp', {
        method: 'POST',
        body: JSON.stringify({ action: 'request', entity_type: 'sighting', entity_id: entityId, phone }),
      });
      setOtpId(data.otp_id);
      setVoiceDigits(data.voice_digits);
      setHint(data.message);
      setPhase('sent');
      speak(data.voice_digits);
    } catch (e: any) {
      setError(e.message || 'Could not dispatch robocall');
    } finally {
      setBusy(false);
    }
  };

  const verify = async () => {
    setBusy(true); setError('');
    try {
      await apiFetch('/api/otp', { method: 'POST', body: JSON.stringify({ action: 'verify', otp_id: otpId, code: digits }) });
      setPhase('done');
      onVerified?.();
    } catch (e: any) {
      setError(e.message || 'Verification failed');
    } finally {
      setBusy(false);
    }
  };

  if (!entityId) return null;

  return (
    <div className="rounded-2xl border border-sky-500/25 bg-sky-500/5 p-4">
      <div className="flex items-center gap-2 text-xs font-semibold text-sky-300">
        <PhoneCall className="h-4 w-4" /> Verify your number by voice OTP
        <span className="ml-auto rounded bg-sky-500/15 px-1.5 py-0.5 text-[9px] font-bold text-sky-200">+6 CREDIBILITY</span>
      </div>
      <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500">
        No email needed — the grid robo-calls and a voice reads 4 digits. Proves the line is live without ever storing your number in the clear.
      </p>

      {phase === 'done' ? (
        <div className="mt-3 flex items-center gap-2 rounded-xl border border-mint/30 bg-mint/10 px-3 py-2.5 text-xs font-semibold text-mint">
          <ShieldCheck className="h-4 w-4" /> Number verified — credibility boosted. Thanks, hero.
        </div>
      ) : phase === 'idle' ? (
        <div className="mt-3 flex gap-2">
          {!initialPhone && (
            <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="0803 000 0000"
              className="w-full rounded-xl border border-line bg-ink/60 px-3 py-2.5 text-xs text-white placeholder:text-slate-600 focus:border-sky-500/50 focus:outline-none" />
          )}
          <button onClick={request} disabled={busy || phone.trim().length < 7}
            className="flex shrink-0 items-center gap-2 rounded-xl bg-sky-500/15 px-4 py-2.5 text-xs font-bold text-sky-300 transition hover:bg-sky-500/25 disabled:opacity-40">
            {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <PhoneCall className="h-3.5 w-3.5" />} Call me
          </button>
        </div>
      ) : (
        <div className="mt-3 space-y-2.5">
          <div className="flex items-center gap-2 text-[11px] text-sky-200">{hint}</div>
          <button onClick={() => speak(voiceDigits)} className="flex items-center gap-2 rounded-lg border border-sky-500/30 bg-sky-500/10 px-3 py-1.5 text-[10px] font-semibold text-sky-200">
            <Volume2 className="h-3.5 w-3.5" /> Replay the robocall voice
          </button>
          <div className="flex gap-2">
            <input value={digits} onChange={(e) => setDigits(e.target.value.replace(/\D/g, '').slice(0, 4))} inputMode="numeric" placeholder="4 digits"
              className="w-28 rounded-xl border border-line bg-ink/60 px-3 py-2.5 text-center font-mono text-lg tracking-[0.4em] text-white placeholder:text-slate-600 focus:border-sky-500/50 focus:outline-none" />
            <button onClick={verify} disabled={busy || digits.length !== 4}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-sky-500 px-4 py-2.5 text-xs font-bold text-[#ffffff] transition hover:brightness-110 disabled:opacity-40">
              {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />} Verify
            </button>
          </div>
        </div>
      )}
      {error && <div className="mt-2 text-[11px] text-red-300">{error}</div>}
    </div>
  );
}
