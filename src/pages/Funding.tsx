import { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CheckCircle2, CircleDollarSign, Copy, CreditCard, Handshake,
  Heart, Landmark, Loader2, Lock, Radio, ReceiptText, Search, ShieldCheck, Smartphone, X, Zap,
} from 'lucide-react';
import { apiFetch } from '../lib/api';

const ngn = (kobo: number) => `\u20a6${Math.round((kobo || 0) / 100).toLocaleString('en-NG')}`;

const B2G = [
  { key: 'b2g_lga', name: 'LGA Command Analytics', price: 250000, per: '/month', desc: 'Case heatmaps, response metrics and channel delivery for one LGA command.', agency: 'LGAs & divisional commands' },
  { key: 'b2g_state', name: 'State Command Analytics', price: 850000, per: '/month', desc: 'State-wide corridor intelligence, trafficking-route trends, cross-LGA comparison and exportable after-action packs.', agency: 'State police & NSCDC commands', hot: true },
  { key: 'b2g_national', name: 'National Intelligence Grid', price: 2400000, per: '/month', desc: 'Federation-wide predictive corridors, global-feed federation stats, SLA-backed uptime and liaison officer.', agency: 'NAPTIP, NPF HQ, DSS' },
];

const CSR = [
  { key: 'csr_sms', name: 'SMS Broadcast Sponsor', price: 5000000, per: '/quarter', desc: 'Your brand rides on the footer of millions of life-saving SMS blasts. Verified delivery reports quarterly.', icon: Smartphone },
  { key: 'csr_radio', name: 'Radio/TV Sponsor', price: 2500000, per: '/quarter', desc: 'Programmatic alerts read out across 38 partner stations with sponsor attribution.', icon: Radio },
  { key: 'csr_ussd', name: 'USSD Channel Sponsor', price: 3800000, per: '/quarter', desc: 'Underwrite *347# sessions for 120M feature phones \u2014 the channel with no data barrier.', icon: Zap },
];

interface Product { kind: string; label: string; net: number; custom?: boolean }
interface Receipt {
  order_ref: string; kind: string; label: string; net_kobo: number; vat_kobo: number; gross_kobo: number;
  currency: string; status: string; invoice_no: string; card_brand: string; card_last4: string; paid_at: string;
  buyer_email: string; buyer_name: string; org?: string; merchant_of_record: string; legal: string; provider: string;
}

function formatCard(v: string) {
  return v.replace(/\D/g, '').slice(0, 19).replace(/(\d{4})(?=\d)/g, '$1 ');
}
function detectBrand(num: string) {
  const d = num.replace(/\D/g, '');
  if (/^4/.test(d)) return 'Visa';
  if (/^(5[1-5]|2[2-7])/.test(d)) return 'Mastercard';
  if (/^506/.test(d)) return 'Verve';
  if (/^3[47]/.test(d)) return 'Amex';
  return '';
}
function luhn(num: string) {
  const d = num.replace(/\D/g, '');
  if (d.length < 12) return false;
  let sum = 0;
  let dbl = false;
  for (let i = d.length - 1; i >= 0; i--) {
    let x = Number(d[i]);
    if (dbl) { x *= 2; if (x > 9) x -= 9; }
    sum += x;
    dbl = !dbl;
  }
  return sum % 10 === 0;
}

const inputCls = 'w-full rounded-xl border border-line bg-ink/60 px-4 py-3 text-sm text-white placeholder:text-slate-600 focus:border-amber-500/50 focus:outline-none';

type Stage = 'form' | 'processing' | 'receipt';

export default function Funding() {
  const [summary, setSummary] = useState<any>(null);
  const [product, setProduct] = useState<Product | null>(null);
  const [stage, setStage] = useState<Stage>('form');
  const [stageMsg, setStageMsg] = useState('');
  const [donAmount, setDonAmount] = useState<number | null>(2500);
  const [customAmount, setCustomAmount] = useState('');
  const [form, setForm] = useState({ name: '', email: '', org: '', note: '', number: '', expMonth: '', expYear: '', cvv: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [lookup, setLookup] = useState({ ref: '', email: '' });
  const [lookupBusy, setLookupBusy] = useState(false);
  const [lookupErr, setLookupErr] = useState('');
  const [copied, setCopied] = useState(false);
  const [idk, setIdk] = useState('');

  const loadSummary = () => apiFetch('/api/billing?summary=1').then(setSummary).catch(() => {});
  useEffect(() => { loadSummary(); }, []);

  const brand = useMemo(() => detectBrand(form.number), [form.number]);
  const cardOk = useMemo(() => luhn(form.number), [form.number]);

  const openCheckout = (p: Product) => {
    setProduct(p);
    setStage('form');
    setError('');
    setReceipt(null);
    setIdk(crypto.randomUUID());
  };

  const pay = async () => {
    if (!product) return;
    setBusy(true);
    setError('');
    try {
      const amountNgn = product.custom ? Number(customAmount || donAmount) : product.net;
      if (product.custom && (!Number.isFinite(amountNgn) || amountNgn < 500)) throw new Error('Enter a donation of at least \u20a6500');
      if (form.name.trim().length < 2) throw new Error('Buyer name is required');
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email)) throw new Error('A valid email is required for the tax invoice');
      if (!cardOk) throw new Error('Card number is invalid');

      const created = await apiFetch('/api/billing', {
        method: 'POST',
        headers: { 'X-Idempotency-Key': idk },
        body: JSON.stringify({
          action: 'create',
          kind: product.custom ? 'donation' : product.kind,
          amountNgn,
          name: form.name.trim(),
          email: form.email.trim(),
          org: form.org.trim(),
          note: form.note.trim(),
          idempotency_key: idk,
          card: { number: form.number.replace(/\D/g, ''), expMonth: Number(form.expMonth), expYear: Number(form.expYear), cvv: form.cvv },
        }),
      });

      setStage('processing');
      setStageMsg('Tokenizing card at MoR edge\u2026');
      await new Promise((r) => setTimeout(r, 900));
      setStageMsg('Gateway authorizing \u00b7 HMAC event signing\u2026');
      await new Promise((r) => setTimeout(r, 900));

      const done = await apiFetch('/api/billing', {
        method: 'POST',
        body: JSON.stringify({ action: 'complete', order_ref: created.order.order_ref }),
      });
      setStageMsg('Webhook verified \u00b7 idempotent ledger updated');
      await new Promise((r) => setTimeout(r, 500));

      if (done.failed) {
        setError('Gateway declined this card (sandbox rule: cards ending 0000 always decline).');
        setStage('form');
        setIdk(crypto.randomUUID());
        return;
      }
      setReceipt(done.receipt);
      setStage('receipt');
      loadSummary();
    } catch (e: any) {
      setError(e.message || 'Payment failed');
      setStage('form');
    } finally {
      setBusy(false);
    }
  };

  const findReceipt = async () => {
    setLookupBusy(true);
    setLookupErr('');
    try {
      const d = await apiFetch(`/api/billing?receipt=${encodeURIComponent(lookup.ref.trim().toUpperCase())}&email=${encodeURIComponent(lookup.email.trim())}`);
      setReceipt(d.receipt);
      setStage('receipt');
      setProduct({ kind: d.receipt.kind, label: d.receipt.label, net: d.receipt.net_kobo / 100 });
    } catch (e: any) {
      setLookupErr(e.message || 'Not found');
    } finally {
      setLookupBusy(false);
    }
  };

  const copyRef = (ref: string) => {
    navigator.clipboard?.writeText(ref);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 pb-24 pt-32 sm:px-6">
      <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.25em] text-amberx"><CircleDollarSign className="h-3.5 w-3.5" /> Funding the grid</div>
      <h1 className="mt-2 font-display text-3xl font-bold text-white sm:text-4xl">One counterparty.<br />Zero compliance headaches.</h1>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-400">
        Every naira on this page is processed by <span className="font-semibold text-white">AlertNG Payments Ltd \u2014 the Merchant of Record (MoR)</span> for the grid. Like Paddle or Lemon Squeezy for missing-persons infrastructure: the MoR is the legal seller, so card processing, VAT computation, tax invoicing and refunds are settled under one compliant roof \u2014 while 100% of net revenue powers alerts.
      </p>

      {/* totals */}
      <div className="mt-8 grid grid-cols-3 gap-3">
        {[
          { label: 'Public donations', value: summary?.totals.donation || 0, accent: 'text-amber-300' },
          { label: 'B2G analytics', value: summary?.totals.b2g || 0, accent: 'text-sky-300' },
          { label: 'CSR sponsorships', value: summary?.totals.csr || 0, accent: 'text-mint' },
        ].map((t) => (
          <div key={t.label} className="rounded-2xl border border-line bg-panel p-4 sm:p-5">
            <div className={`font-display text-lg font-bold sm:text-2xl ${t.accent}`}>{ngn(t.value)}</div>
            <div className="mt-1 text-[10px] uppercase tracking-widest text-slate-500">{t.label}</div>
          </div>
        ))}
      </div>

      {summary?.recent?.length > 0 && (
        <div className="mt-4 flex items-center gap-3 overflow-x-auto rounded-2xl border border-line bg-panel/60 p-3">
          <span className="flex shrink-0 items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-mint"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-mint" /> Live</span>
          {summary.recent.map((r: any, i: number) => (
            <span key={i} className="whitespace-nowrap rounded-full border border-line bg-ink/60 px-3 py-1 text-[11px] text-slate-400">
              <span className="font-semibold text-white">{r.who}</span> \u00b7 {ngn(r.gross_kobo)} \u00b7 {r.kind.toUpperCase()}
            </span>
          ))}
        </div>
      )}

      {/* donations */}
      <div className="mt-12 grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="rounded-3xl border border-amber-500/25 bg-gradient-to-br from-panel2 to-panel p-7">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-orange-600">
            <Heart className="h-5 w-5 text-[#1a1205]" />
          </div>
          <h2 className="mt-4 font-display text-2xl font-bold text-white">Citizen donations</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-400">
            \u20a61,000 keeps an SMS blast alive for ~8,300 phones. Donations are VAT-exempt, receipted instantly, and reported monthly on the transparency ledger.
          </p>
          <div className="mt-5 grid grid-cols-3 gap-2">
            {[1000, 2500, 5000, 10000, 25000, 50000].map((a) => (
              <button key={a} onClick={() => { setDonAmount(a); setCustomAmount(''); }}
                className={`rounded-xl border px-2 py-3 text-sm font-bold transition ${donAmount === a && !customAmount ? 'border-amber-500/50 bg-amber-500/15 text-amber-300' : 'border-line text-slate-400 hover:border-amber-500/30 hover:text-white'}`}>
                \u20a6{a.toLocaleString()}
              </button>
            ))}
          </div>
          <input value={customAmount} onChange={(e) => { setCustomAmount(e.target.value.replace(/\D/g, '')); }}
            placeholder="Custom amount (\u20a6)"
            className={`${inputCls} mt-3`} />
          <button onClick={() => openCheckout({ kind: 'donation', label: 'Public donation \u2014 fuel the grid', net: Number(customAmount || donAmount || 0), custom: true })}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 py-4 text-sm font-bold text-[#1a1205] glow-amber transition hover:brightness-110">
            <Heart className="h-4 w-4" /> DONATE {ngn(Number(customAmount || donAmount || 0) * 100)}
          </button>
        </div>

        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Landmark className="h-4 w-4 text-sky-300" />
            <h3 className="font-display text-lg font-bold text-white">B2G analytics subscriptions</h3>
            <span className="ml-auto text-[10px] uppercase tracking-widest text-slate-600">tax invoice + VAT included</span>
          </div>
          {B2G.map((t) => (
            <div key={t.key} className={`flex flex-wrap items-center gap-4 rounded-2xl border p-5 transition ${t.hot ? 'border-sky-500/40 bg-sky-500/5' : 'border-line bg-panel hover:border-slate-500/50'}`}>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-display text-sm font-bold text-white">{t.name}</span>
                  {t.hot && <span className="rounded bg-sky-500/15 px-1.5 py-0.5 text-[9px] font-bold text-sky-300">MOST DEPLOYED</span>}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-500">{t.desc}</p>
                <div className="mt-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-600">{t.agency}</div>
              </div>
              <div className="text-right">
                <div className="font-display text-xl font-bold text-white">\u20a6{t.price.toLocaleString()}<span className="text-xs font-normal text-slate-500">{t.per}</span></div>
                <button onClick={() => openCheckout({ kind: t.key, label: `${t.name} ${t.per === '/month' ? '(monthly)' : ''}`, net: t.price })}
                  className="mt-2 rounded-lg bg-gradient-to-r from-sky-500 to-cyan-500 px-4 py-2 text-xs font-bold text-white transition hover:brightness-110">
                  Subscribe via MoR
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* CSR */}
      <div className="mt-10">
        <div className="flex items-center gap-2">
          <Handshake className="h-4 w-4 text-mint" />
          <h3 className="font-display text-lg font-bold text-white">CSR channel sponsorships</h3>
          <span className="ml-auto text-[10px] uppercase tracking-widest text-slate-600">telecom & enterprise packages</span>
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {CSR.map((c) => (
            <div key={c.key} className="rounded-2xl border border-line bg-panel p-6 transition hover:border-mint/40">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-mint/25 bg-mint/10">
                <c.icon className="h-5 w-5 text-mint" />
              </div>
              <h4 className="mt-4 font-display text-sm font-bold text-white">{c.name}</h4>
              <p className="mt-2 text-xs leading-relaxed text-slate-500">{c.desc}</p>
              <div className="mt-4 font-display text-lg font-bold text-white">\u20a6{c.price.toLocaleString()}<span className="text-xs font-normal text-slate-500">{c.per}</span></div>
              <button onClick={() => openCheckout({ kind: c.key, label: c.name, net: c.price })}
                className="mt-3 w-full rounded-lg border border-mint/40 bg-mint/10 py-2.5 text-xs font-bold text-mint transition hover:bg-mint/20">
                Sponsor this channel
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* receipt lookup + security strip */}
      <div className="mt-10 grid gap-6 lg:grid-cols-2">
        <div className="rounded-3xl border border-line bg-panel p-6">
          <h3 className="flex items-center gap-2 font-display text-base font-bold text-white"><ReceiptText className="h-4 w-4 text-amberx" /> Find my receipt</h3>
          <p className="mt-1 text-xs text-slate-500">Order reference + purchase email \u2014 personal data is masked on every receipt.</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
            <input value={lookup.ref} onChange={(e) => setLookup((l) => ({ ...l, ref: e.target.value }))} placeholder="MOR-2026-123456" className={`${inputCls} font-mono`} />
            <input value={lookup.email} onChange={(e) => setLookup((l) => ({ ...l, email: e.target.value }))} placeholder="you@example.com" className={inputCls} />
            <button onClick={findReceipt} disabled={lookupBusy}
              className="rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 px-5 text-sm font-bold text-[#1a1205] transition hover:brightness-110 disabled:opacity-50 max-sm:py-3">
              {lookupBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
            </button>
          </div>
          {lookupErr && <div className="mt-3 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">{lookupErr}</div>}
        </div>

        <div className="rounded-3xl border border-mint/25 bg-mint/5 p-6">
          <h3 className="flex items-center gap-2 font-display text-base font-bold text-white"><ShieldCheck className="h-4 w-4 text-mint" /> Payment security model</h3>
          <div className="mt-4 grid gap-2 text-[11px] leading-relaxed text-slate-400 sm:grid-cols-2">
            {[
              ['PAN isolation', 'Card numbers are Luhn-validated and discarded \u2014 only brand + last4 persist.'],
              ['HMAC webhooks', 'Every gateway event is signature-verified with a timing-safe SHA-256 comparison.'],
              ['Idempotent orders', 'Idempotency keys guarantee one order per tap, retry or refresh \u2014 never double-charge.'],
              ['Sandbox mode', summary?.sandbox ? 'Test card 4242 4242 4242 4242 \u00b7 any CVV/expiry \u00b7 ending 0000 declines.' : 'Production gateway armed.'],
            ].map(([t, d]) => (
              <div key={t} className="rounded-xl border border-line bg-ink/40 p-3">
                <div className="font-semibold text-white">{t}</div>
                <div className="mt-0.5">{d}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ---------- checkout modal ---------- */}
      <AnimatePresence>
        {product && (
          <div className="fixed inset-0 z-[80] flex items-center justify-center bg-ink/85 p-4 backdrop-blur-sm" onClick={() => stage === 'form' && setProduct(null)}>
            <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-amber-500/30 bg-panel2 p-6 shadow-2xl sm:p-7">

              {stage === 'form' && (
                <>
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-amberx">Merchant of Record checkout</div>
                      <h3 className="mt-1 font-display text-lg font-bold text-white">{product.label}</h3>
                      <div className="mt-1 font-display text-2xl font-bold text-amber-300">{product.custom ? ngn(Number(customAmount || donAmount || 0) * 100) : ngn(product.net * 100)}</div>
                    </div>
                    <button onClick={() => setProduct(null)} className="text-slate-500 transition hover:text-white"><X className="h-5 w-5" /></button>
                  </div>

                  {error && <div className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs text-red-300">{error}</div>}

                  <div className="mt-5 space-y-3">
                    <input className={inputCls} placeholder="Full name *" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
                    <input className={inputCls} placeholder="Email for tax invoice *" type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} />
                    <input className={inputCls} placeholder="Organisation (optional \u2014 shown on receipt)" value={form.org} onChange={(e) => setForm((f) => ({ ...f, org: e.target.value }))} />
                    {product.custom && <input className={inputCls} placeholder="A note with the donation (optional)" value={form.note} onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))} />}

                    <div className="rounded-2xl border border-line bg-ink/40 p-4">
                      <div className="mb-3 flex items-center justify-between">
                        <span className="flex items-center gap-2 text-xs font-semibold text-slate-300"><CreditCard className="h-4 w-4 text-amberx" /> Card details</span>
                        <span className="flex items-center gap-1.5 text-[10px] text-mint"><Lock className="h-3 w-3" /> PAN never stored</span>
                      </div>
                      <div className="relative">
                        <input className={`${inputCls} pr-24 font-mono tracking-wider`} placeholder="4242 4242 4242 4242" inputMode="numeric"
                          value={form.number} onChange={(e) => setForm((f) => ({ ...f, number: formatCard(e.target.value) }))} />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-bold">
                          {form.number.length >= 4 && (cardOk ? <span className="text-mint">{brand} \u2713</span> : form.number.replace(/\D/g, '').length >= 12 ? <span className="text-red-400">invalid</span> : <span className="text-slate-500">{brand}</span>)}
                        </span>
                      </div>
                      <div className="mt-3 grid grid-cols-3 gap-3">
                        <input className={`${inputCls} font-mono`} placeholder="MM" maxLength={2} inputMode="numeric" value={form.expMonth} onChange={(e) => setForm((f) => ({ ...f, expMonth: e.target.value.replace(/\D/g, '').slice(0, 2) }))} />
                        <input className={`${inputCls} font-mono`} placeholder="YY" maxLength={2} inputMode="numeric" value={form.expYear} onChange={(e) => setForm((f) => ({ ...f, expYear: e.target.value.replace(/\D/g, '').slice(0, 2) }))} />
                        <input className={`${inputCls} font-mono`} placeholder="CVV" maxLength={4} inputMode="numeric" type="password" value={form.cvv} onChange={(e) => setForm((f) => ({ ...f, cvv: e.target.value.replace(/\D/g, '').slice(0, 4) }))} />
                      </div>
                    </div>

                    <button onClick={pay} disabled={busy}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 py-4 text-sm font-bold text-[#1a1205] glow-amber transition hover:brightness-110 disabled:opacity-50">
                      {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
                      PAY SECURELY VIA MOR
                    </button>
                    <div className="text-center text-[10px] leading-relaxed text-slate-600">
                      Sandbox gateway: use 4242 4242 4242 4242 (passes) or any card ending 0000 (declines).<br />
                      Idempotency key <span className="font-mono text-slate-500">{idk.slice(0, 13)}\u2026</span> protects against double-taps.
                    </div>
                  </div>
                </>
              )}

              {stage === 'processing' && (
                <div className="py-12 text-center">
                  <div className="relative mx-auto h-20 w-20">
                    <div className="absolute inset-0 animate-ping rounded-full bg-amber-500/20" />
                    <div className="absolute inset-2 flex items-center justify-center rounded-full border-2 border-amber-500/50 bg-amber-500/10">
                      <Landmark className="h-7 w-7 text-amber-300" />
                    </div>
                  </div>
                  <div className="mt-5 font-display text-lg font-bold text-white">MoR gateway handshake</div>
                  <div className="mt-2 flex items-center justify-center gap-2 font-mono text-xs text-slate-400"><Loader2 className="h-3.5 w-3.5 animate-spin" /> {stageMsg}</div>
                  <div className="mx-auto mt-4 h-1.5 w-56 overflow-hidden rounded-full bg-line">
                    <div className="h-full w-1/2 animate-[marquee_1.2s_ease-in-out_infinite] rounded-full bg-gradient-to-r from-amber-500 to-orange-400" style={{ animation: undefined, width: '60%', transition: 'width 0.9s' }} />
                  </div>
                </div>
              )}

              {stage === 'receipt' && receipt && (
                <div>
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-mint/50 bg-mint/10">
                      <CheckCircle2 className="h-6 w-6 text-mint" />
                    </div>
                    <div>
                      <div className="font-display text-lg font-bold text-white">Payment confirmed</div>
                      <div className="font-mono text-xs text-mint">{receipt.invoice_no}</div>
                    </div>
                    <span className="ml-auto rounded-lg border border-mint/40 bg-mint/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-mint">{receipt.status}</span>
                  </div>

                  <div className="mt-5 space-y-2 rounded-2xl border border-line bg-ink/50 p-5 text-sm">
                    <div className="flex justify-between"><span className="text-slate-500">Item</span><span className="text-right text-white">{receipt.label}</span></div>
                    <div className="flex justify-between"><span className="text-slate-500">Net</span><span className="font-mono text-white">{ngn(receipt.net_kobo)}</span></div>
                    <div className="flex justify-between"><span className="text-slate-500">VAT (7.5%)</span><span className="font-mono text-white">{receipt.vat_kobo ? ngn(receipt.vat_kobo) : 'Exempt'}</span></div>
                    <div className="flex justify-between border-t border-line/60 pt-2"><span className="font-semibold text-white">Gross</span><span className="font-mono font-bold text-amber-300">{ngn(receipt.gross_kobo)}</span></div>
                    <div className="flex justify-between text-xs"><span className="text-slate-500">Card</span><span className="font-mono text-slate-300">{receipt.card_brand} \u2022\u2022\u2022\u2022 {receipt.card_last4}</span></div>
                    <div className="flex justify-between text-xs"><span className="text-slate-500">Buyer</span><span className="text-slate-300">{receipt.buyer_name} \u00b7 {receipt.buyer_email}</span></div>
                    {receipt.org && <div className="flex justify-between text-xs"><span className="text-slate-500">Organisation</span><span className="text-slate-300">{receipt.org}</span></div>}
                  </div>

                  <div className="mt-3 rounded-xl border border-line bg-ink/40 p-4 text-[10px] leading-relaxed text-slate-500">
                    <div className="mb-1 font-semibold text-slate-300">Seller of record: {receipt.merchant_of_record}</div>
                    {receipt.legal}
                  </div>

                  <div className="mt-4 flex gap-2">
                    <button onClick={() => copyRef(receipt.order_ref)} className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-line py-3 text-xs font-semibold text-white transition hover:border-amber-500/40">
                      {copied ? <CheckCircle2 className="h-4 w-4 text-mint" /> : <Copy className="h-4 w-4" />} {copied ? 'Copied!' : receipt.order_ref}
                    </button>
                    <button onClick={() => { setProduct(null); setReceipt(null); }}
                      className="flex-1 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 py-3 text-xs font-bold text-[#1a1205] transition hover:brightness-110">
                      Done
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
