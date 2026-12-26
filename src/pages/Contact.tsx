import { useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, Building2, CheckCircle2, Handshake, Loader2, Mail, MapPin, Megaphone, Send, Ticket } from 'lucide-react';
import { apiFetch } from '../lib/api';

const KINDS = [
  { key: 'general', label: 'General', icon: Mail },
  { key: 'misuse', label: 'Report misuse', icon: AlertTriangle },
  { key: 'partnership', label: 'Partnership', icon: Handshake },
  { key: 'media', label: 'Media', icon: Megaphone },
] as const;

const DESKS = [
  { icon: MapPin, title: 'National Operations Centre', line1: '4th Floor, Takwa House, Central Area', line2: 'Abuja FCT, Nigeria' },
  { icon: Mail, title: 'Secure desk', line1: 'ops@alertng.gov.ng (officials)', line2: 'public@alertng.gov.ng (citizens)' },
  { icon: Building2, title: 'Agency liaison', line1: 'NAPTIP: 627 toll-free', line2: 'NPF command secretary: 112 × 4' },
];

export default function Contact() {
  const [kind, setKind] = useState<(typeof KINDS)[number]['key']>('general');
  const [form, setForm] = useState({ name: '', contact: '', alert_code: '', message: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [ticket, setTicket] = useState('');
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setError(''); setTicket('');
    try {
      const data = await apiFetch('/api/contact', {
        method: 'POST',
        body: JSON.stringify({ kind, ...form }),
      });
      setTicket(data.ref_code);
      setForm({ name: '', contact: '', alert_code: '', message: '' });
    } catch (err: any) {
      setError(err.message || 'Could not send your message');
    } finally {
      setBusy(false);
    }
  };

  const inputCls = 'w-full rounded-xl border border-line bg-ink/60 px-4 py-3 text-sm text-white placeholder:text-slate-600 focus:border-amber-500/50 focus:outline-none';

  return (
    <div className="mx-auto max-w-5xl px-4 pb-24 pt-32 sm:px-6">
      <div className="text-[10px] font-bold uppercase tracking-[0.25em] text-amberx">Contact desk</div>
      <h1 className="mt-2 font-display text-3xl font-bold text-white sm:text-4xl">Reach the grid</h1>
      <p className="mt-2 max-w-xl text-sm text-slate-400">Questions, partnerships, press — or report misuse of an alert. Every message gets a trackable ticket reference.</p>

      <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <div className="rounded-3xl border border-line bg-panel p-6 sm:p-8">
          <div className="flex flex-wrap gap-2">
            {KINDS.map(({ key, label, icon: Icon }) => (
              <button key={key} onClick={() => setKind(key)}
                className={`flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold transition ${kind === key ? (key === 'misuse' ? 'border-red-500/50 bg-red-500/10 text-red-300' : 'border-amber-500/50 bg-amber-500/10 text-amber-300') : 'border-line text-slate-400 hover:border-slate-500 hover:text-white'}`}>
                <Icon className="h-3.5 w-3.5" /> {label}
              </button>
            ))}
          </div>

          {kind === 'misuse' && (
            <div className="mt-4 rounded-xl border border-red-500/25 bg-red-500/5 p-4 text-xs leading-relaxed text-slate-400">
              <span className="font-semibold text-red-300">Report a false, stale or abused alert</span> — include the case code (e.g. NG-AMB-2026-0147). Trust-team officers review every misuse report and can suspend the alert; deliberate misuse by officials is escalated to their agency oversight within 24h.
            </div>
          )}

          {ticket && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-4 flex items-center gap-3 rounded-xl border border-mint/30 bg-mint/10 px-4 py-3">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-mint" />
              <div className="text-xs text-slate-300">Received. Your ticket reference is <span className="font-mono font-bold text-mint">{ticket}</span> — quote it in any follow-up.</div>
            </motion.div>
          )}
          {error && <div className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">{error}</div>}

          <form onSubmit={submit} className="mt-5 space-y-4">
            {kind === 'misuse' && (
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-300">Alert case code *</label>
                <input required className={`${inputCls} font-mono`} value={form.alert_code} onChange={(e) => set('alert_code', e.target.value.toUpperCase())} placeholder="NG-AMB-2026-0147" />
              </div>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-300">Name</label>
                <input className={inputCls} value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="Optional — anonymous is fine" />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-300">Reply channel</label>
                <input className={inputCls} value={form.contact} onChange={(e) => set('contact', e.target.value)} placeholder="Email or phone (optional)" />
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">Message *</label>
              <textarea required minLength={10} rows={5} className={inputCls} value={form.message} onChange={(e) => set('message', e.target.value)}
                placeholder={kind === 'misuse' ? 'What is wrong with this alert, and how do you know? Timeline, evidence, links…' : 'How can the grid help?'} />
            </div>
            <button type="submit" disabled={busy}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 py-4 text-sm font-bold text-[#1a1205] glow-amber transition hover:brightness-110 disabled:opacity-50">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              {kind === 'misuse' ? 'FILE MISUSE REPORT' : 'SEND MESSAGE'}
            </button>
          </form>
        </div>

        <div className="space-y-4">
          {DESKS.map((d) => (
            <div key={d.title} className="rounded-2xl border border-line bg-panel p-5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-amber-500/25 bg-amber-500/10">
                <d.icon className="h-4 w-4 text-amber-300" />
              </div>
              <h3 className="mt-3 font-display text-sm font-bold text-white">{d.title}</h3>
              <p className="mt-1 text-xs text-slate-500">{d.line1}<br />{d.line2}</p>
            </div>
          ))}
          <div className="flex items-start gap-3 rounded-2xl border border-amber-500/25 bg-amber-500/5 p-5 text-xs leading-relaxed text-slate-400">
            <Ticket className="mt-0.5 h-4 w-4 shrink-0 text-amberx" />
            This inbox is for coordination, not emergencies. In immediate danger, call <span className="font-mono font-bold text-white">112</span> first. Missing person case? Use the <a href="/submit" className="font-semibold text-amber-300 hover:underline">intake portal</a> — it feeds officers directly.
          </div>
        </div>
      </div>
    </div>
  );
}
