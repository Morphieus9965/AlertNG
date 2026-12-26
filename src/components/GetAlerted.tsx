import { useState, type FormEvent } from 'react';
import { BellRing, CheckCircle2, Loader2, MessageSquare } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useLanguage } from '../lib/i18n';

/** "Get Alerted" — SMS/email signup into the subscribers table. */
export default function GetAlerted({ compact = false, heading }: { compact?: boolean; heading?: string }) {
  const { lang } = useLanguage();
  const [contact, setContact] = useState('');
  const [state, setState] = useState('');
  const [busy, setBusy] = useState(false);
  const [ok, setOk] = useState(false);
  const [err, setErr] = useState('');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setErr('');
    try {
      await apiFetch('/api/subscribe', { method: 'POST', body: JSON.stringify({ contact: contact.trim(), state: state || null, lang }) });
      setOk(true);
    } catch (e2: any) {
      setErr(e2.message || 'Signup failed — try again');
    } finally {
      setBusy(false);
    }
  };

  if (ok) {
    return (
      <div className={`flex items-center gap-3 rounded-2xl border border-mint/30 bg-mint/10 px-5 ${compact ? 'py-3' : 'py-4'}`}>
        <CheckCircle2 className="h-5 w-5 shrink-0 text-mint" />
        <div>
          <div className="text-sm font-bold text-white">You're on the grid</div>
          <div className="text-[11px] text-slate-400">Geo-fenced alerts will reach you the moment a case fires near you. Reply STOP anytime.</div>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className={compact ? '' : 'rounded-2xl border border-amber-500/25 bg-panel p-4'}>
      {!compact && (
        <div className="mb-3 flex items-center gap-2">
          <BellRing className="h-4 w-4 text-amberx" />
          <span className="text-xs font-bold text-white">{heading || 'Get alerted for your state'}</span>
          <span className="ml-auto text-[9px] font-bold uppercase tracking-widest text-mint">free · no app needed</span>
        </div>
      )}
      <div className="flex gap-2">
        <input
          value={contact}
          onChange={(e) => setContact(e.target.value)}
          placeholder="Phone (0803…) or email"
          className="w-full rounded-xl border border-line bg-ink/60 px-4 py-3 text-sm text-white placeholder:text-slate-600 focus:border-amber-500/50 focus:outline-none"
        />
        {!compact && (
          <select value={state} onChange={(e) => setState(e.target.value)}
            className="hidden w-32 appearance-none rounded-xl border border-line bg-ink/60 px-3 text-xs text-white focus:border-amber-500/50 focus:outline-none sm:block">
            <option value="">All states</option>
            <option value="Lagos">Lagos</option>
            <option value="FCT, Abuja">FCT, Abuja</option>
            <option value="Kano">Kano</option>
            <option value="Enugu">Enugu</option>
            <option value="Rivers">Rivers</option>
            <option value="Kaduna">Kaduna</option>
          </select>
        )}
        <button type="submit" disabled={busy || !contact.trim()}
          className="flex shrink-0 items-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 px-4 py-3 text-xs font-bold text-[#1a1205] transition hover:brightness-110 disabled:opacity-40">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <MessageSquare className="h-4 w-4" />}
          GET ALERTED
        </button>
      </div>
      {err && <div className="mt-2 text-[11px] text-red-300">{err}</div>}
    </form>
  );
}
