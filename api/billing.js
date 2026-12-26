import crypto from 'crypto';
import supabase from './db-client.js';
import {
  audit, cardBrand, clientIp, expiryOk, luhnOk, maskEmail, maskName,
  rateLimit, signWebhook, verifyWebhook, webhookSecret,
} from './_security.js';

function cors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Idempotency-Key, X-MoR-Signature');
}

const MOR_ENTITY = 'AlertNG Payments Ltd (RC 1884772) \u2014 Merchant of Record for the AlertNG grid';
const VAT_RATE = 0.075; // Nigeria VAT 7.5%

const PRODUCTS = {
  b2g_lga: { label: 'B2G \u2014 LGA Command Analytics (monthly)', net: 250000, kind: 'b2g' },
  b2g_state: { label: 'B2G \u2014 State Command Analytics (monthly)', net: 850000, kind: 'b2g' },
  b2g_national: { label: 'B2G \u2014 National Intelligence Grid (monthly)', net: 2400000, kind: 'b2g' },
  csr_sms: { label: 'CSR \u2014 SMS Broadcast Sponsorship (quarterly)', net: 5000000, kind: 'csr' },
  csr_radio: { label: 'CSR \u2014 Radio/TV Sponsorship (quarterly)', net: 2500000, kind: 'csr' },
  csr_ussd: { label: 'CSR \u2014 USSD Channel Sponsorship (quarterly)', net: 3800000, kind: 'csr' },
};

const EMAIL_RE = /^[^@\s]{1,64}@[^@\s]{1,191}\.[^@\s]{2,}$/;

function publicOrder(o) {
  return {
    order_ref: o.order_ref,
    kind: o.kind,
    label: o.label,
    net_kobo: o.net_kobo,
    vat_kobo: o.vat_kobo,
    gross_kobo: o.gross_kobo,
    currency: o.currency,
    status: o.status,
    invoice_no: o.invoice_no,
    card_brand: o.card_brand,
    card_last4: o.card_last4,
    paid_at: o.paid_at,
    created_at: o.created_at,
  };
}

function receiptOf(o) {
  return {
    ...publicOrder(o),
    buyer_email: maskEmail(o.buyer_email),
    buyer_name: maskName(o.buyer_name),
    org: o.org,
    merchant_of_record: MOR_ENTITY,
    legal: 'Sold by the Merchant of Record. The MoR is the seller of record: it processes payment, computes and remits VAT, issues this tax invoice and owns refund obligations. Funds are net-settled to the AlertNG grid after MoR compliance review.',
    provider: o.provider,
    provider_ref: o.provider_ref,
  };
}

/** Webhook event processing \u2014 HMAC-verified and idempotent. Shared by production webhook + sandbox completer. */
async function processGatewayEvent(rawBody, signature) {
  const ok = verifyWebhook(rawBody, signature);
  let event = null;
  try { event = JSON.parse(rawBody); } catch { /* falls through */ }

  const eventId = event?.id || `bad_${Date.now()}`;
  const { data: seen } = await supabase.from('mo_webhook_events').select('id, processed').eq('event_id', eventId).maybeSingle();

  if (seen) {
    return { status: 200, body: { received: true, replay: true, signature_ok: ok } };
  }

  if (!ok) {
    await supabase.from('mo_webhook_events').insert({ provider: event?.provider || 'unknown', event_id: eventId, signature_ok: false, processed: false, payload: event });
    return { status: 401, body: { error: 'Invalid webhook signature' } };
  }

  const ref = event?.data?.reference;
  const type = event?.type;
  if (!ref || !event) {
    await supabase.from('mo_webhook_events').insert({ provider: 'AlertNG MoR Sandbox', event_id: eventId, signature_ok: true, processed: false, payload: event });
    return { status: 400, body: { error: 'Malformed event' } };
  }

  const { data: order } = await supabase.from('mo_orders').select('*').eq('order_ref', ref).maybeSingle();
  if (!order) {
    await supabase.from('mo_webhook_events').insert({ provider: event.provider || 'AlertNG MoR Sandbox', event_id: eventId, signature_ok: true, processed: false, payload: event });
    return { status: 404, body: { error: 'Unknown order reference' } };
  }

  if (order.status === 'paid') {
    await supabase.from('mo_webhook_events').insert({ provider: event.provider || 'AlertNG MoR Sandbox', event_id: eventId, signature_ok: true, processed: true, payload: event });
    return { status: 200, body: { received: true, already: true, order: publicOrder(order) } };
  }

  if (type === 'charge.success') {
    const invoice = `INV-${new Date().getFullYear()}-${String(10000 + order.id)}`;
    const paidAt = new Date().toISOString();
    const { data: updated } = await supabase
      .from('mo_orders')
      .update({ status: 'paid', invoice_no: invoice, paid_at: paidAt, provider_ref: event.data.provider_ref || null })
      .eq('id', order.id)
      .select()
      .single();
    await supabase.from('mo_webhook_events').insert({ provider: event.provider || 'AlertNG MoR Sandbox', event_id: eventId, signature_ok: true, processed: true, payload: event });
    await audit(order.buyer_email, 'order_paid', order.order_ref, `${order.label} \u00b7 \u20a6${Math.round(order.gross_kobo / 100).toLocaleString()} \u00b7 invoice ${invoice}`);
    return { status: 200, body: { received: true, order: publicOrder(updated), receipt: receiptOf(updated) } };
  }

  if (type === 'charge.failed') {
    await supabase.from('mo_orders').update({ status: 'failed' }).eq('id', order.id);
    await supabase.from('mo_webhook_events').insert({ provider: event.provider || 'AlertNG MoR Sandbox', event_id: eventId, signature_ok: true, processed: true, payload: event });
    await audit(order.buyer_email, 'order_failed', order.order_ref, `Gateway declined \u2014 ${order.label}`);
    return { status: 200, body: { received: true, failed: true, order: publicOrder({ ...order, status: 'failed' }) } };
  }

  await supabase.from('mo_webhook_events').insert({ provider: event.provider || 'AlertNG MoR Sandbox', event_id: eventId, signature_ok: true, processed: false, payload: event });
  return { status: 200, body: { received: true, ignored: type } };
}

export default async function handler(req, res) {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    /* ---------------- public summary + receipt lookup ---------------- */
    if (req.method === 'GET') {
      const { summary, receipt, email } = req.query || {};

      if (summary) {
        const { data: paid } = await supabase.from('mo_orders').select('kind, gross_kobo, buyer_name, org, paid_at').eq('status', 'paid').order('paid_at', { ascending: false }).limit(200);
        const by = (k) => (paid || []).filter((o) => o.kind === k);
        const sum = (arr) => arr.reduce((n, o) => n + (o.gross_kobo || 0), 0);
        const recent = (paid || []).slice(0, 8).map((o) => ({
          kind: o.kind,
          who: o.kind === 'donation' ? maskName(o.buyer_name) : (o.org || maskName(o.buyer_name)),
          gross_kobo: o.gross_kobo,
          paid_at: o.paid_at,
        }));
        return res.status(200).json({
          totals: { donation: sum(by('donation')), b2g: sum(by('b2g')), csr: sum(by('csr')) },
          counts: { donation: by('donation').length, b2g: by('b2g').length, csr: by('csr').length },
          recent,
          mor: MOR_ENTITY,
          sandbox: !webhookSecret().fromEnv,
        });
      }

      if (receipt) {
        if (!email || !EMAIL_RE.test(email)) return res.status(400).json({ error: 'Provide the purchase email for receipt lookup' });
        const { data: order } = await supabase.from('mo_orders').select('*').eq('order_ref', String(receipt).trim().toUpperCase()).maybeSingle();
        if (!order || order.buyer_email.toLowerCase() !== String(email).toLowerCase()) {
          return res.status(404).json({ error: 'No order found for that reference + email pair' });
        }
        return res.status(200).json({ receipt: receiptOf(order) });
      }

      return res.status(200).json({ ok: true, mor: MOR_ENTITY, sandbox: !webhookSecret().fromEnv });
    }

    /* ---------------- mutations ---------------- */
    if (req.method === 'POST') {
      const rl = rateLimit(`billing:${clientIp(req)}`, 40, 3600_000);
      if (!rl.ok) return res.status(429).json({ error: 'Rate limited \u2014 too many payment attempts from this network.', retryAfterSec: rl.retryAfterSec });

      const { action } = req.body || {};

      /* ---- production webhook endpoint (gateway \u2192 MoR) ---- */
      if (action === 'webhook') {
        const rawBody = typeof req.body?.raw === 'string' ? req.body.raw : JSON.stringify(req.body?.payload || {});
        const signature = req.headers['x-mor-signature'] || req.headers['X-MoR-Signature'];
        const out = await processGatewayEvent(rawBody, signature);
        return res.status(out.status).json(out.body);
      }

      /* ---- create checkout order ---- */
      if (action === 'create') {
        const b = req.body || {};
        const idkRaw = req.headers['x-idempotency-key'] || b.idempotency_key;
        const idk = /^[A-Za-z0-9-]{8,64}$/.test(String(idkRaw || '')) ? String(idkRaw) : crypto.randomUUID();

        const { data: dupe } = await supabase.from('mo_orders').select('*').eq('idempotency_key', idk).maybeSingle();
        if (dupe) {
          return res.status(200).json({ duplicate: true, order: publicOrder(dupe), idempotency_key: idk });
        }

        let kind, label, net, vat;
        if (b.kind === 'donation') {
          const amt = Math.round(Number(b.amountNgn));
          if (!Number.isFinite(amt) || amt < 500 || amt > 50_000_000) {
            return res.status(400).json({ error: 'Donations must be between \u20a6500 and \u20a650,000,000' });
          }
          kind = 'donation'; label = 'Public donation \u2014 fuel the grid'; net = amt; vat = 0;
        } else if (PRODUCTS[b.kind]) {
          const p = PRODUCTS[b.kind];
          kind = p.kind; label = p.label; net = p.net; vat = Math.round(net * VAT_RATE);
        } else {
          return res.status(400).json({ error: 'Unknown product kind' });
        }

        const name = String(b.name || '').trim();
        const email = String(b.email || '').trim().toLowerCase();
        if (name.length < 2 || name.length > 80) return res.status(400).json({ error: 'Buyer name is required (2\u201380 chars)' });
        if (!EMAIL_RE.test(email)) return res.status(400).json({ error: 'A valid email is required for the tax invoice' });

        const card = b.card || {};
        const pan = String(card.number || '').replace(/\D/g, '');
        if (!luhnOk(pan)) return res.status(400).json({ error: 'Card number failed validation (Luhn)' });
        if (!expiryOk(card.expMonth, card.expYear)) return res.status(400).json({ error: 'Card is expired' });
        if (!/^\d{3,4}$/.test(String(card.cvv || ''))) return res.status(400).json({ error: 'Invalid CVV' });

        const gross = net + vat;
        const orderRef = `MOR-${new Date().getFullYear()}-${String(Math.floor(100000 + Math.random() * 900000))}`;
        const row = {
          order_ref: orderRef,
          kind,
          label,
          buyer_name: name,
          buyer_email: email,
          org: String(b.org || '').slice(0, 120) || null,
          net_kobo: net * 100,
          vat_kobo: vat * 100,
          gross_kobo: gross * 100,
          currency: 'NGN',
          status: 'processing',
          idempotency_key: idk,
          card_brand: cardBrand(pan),
          card_last4: pan.slice(-4),
          provider: 'AlertNG MoR Sandbox',
          meta: { note: String(b.note || '').slice(0, 160), ua: String(req.headers['user-agent'] || '').slice(0, 120) },
        };
        const { data: order, error } = await supabase.from('mo_orders').insert(row).select().single();
        if (error) throw error;
        await audit(email, 'order_created', orderRef, `${label} \u00b7 \u20a6${gross.toLocaleString()} ${vat ? `(incl. VAT \u20a6${vat.toLocaleString()})` : '(donation, VAT-exempt)'}`);

        return res.status(201).json({
          order: publicOrder(order),
          idempotency_key: idk,
          next: { action: 'complete', order_ref: orderRef },
          mor: MOR_ENTITY,
        });
      }

      /* ---- sandbox gateway completion: builds the same signed webhook payload a production gateway would ---- */
      if (action === 'complete') {
        const ref = String(req.body?.order_ref || '').trim().toUpperCase();
        if (!ref) return res.status(400).json({ error: 'order_ref required' });
        const { data: order } = await supabase.from('mo_orders').select('*').eq('order_ref', ref).maybeSingle();
        if (!order) return res.status(404).json({ error: 'Order not found' });
        if (order.status === 'paid') return res.status(200).json({ order: publicOrder(order), receipt: receiptOf(order), already: true });
        if (order.status === 'failed') return res.status(402).json({ error: 'Gateway declined this card. Retry with a different card.' });
        if (order.status !== 'processing') return res.status(400).json({ error: `Order is ${order.status}` });

        const success = order.card_last4 !== '0000'; // sandbox decline rule
        const event = {
          id: `evt_${crypto.randomBytes(8).toString('hex')}`,
          type: success ? 'charge.success' : 'charge.failed',
          provider: 'AlertNG MoR Sandbox',
          created: Date.now(),
          data: {
            reference: order.order_ref,
            amount: order.gross_kobo,
            currency: 'NGN',
            channel: 'card',
            card: { brand: order.card_brand, last4: order.card_last4 },
            provider_ref: `ch_${crypto.randomBytes(10).toString('hex')}`,
          },
        };
        const rawBody = JSON.stringify(event);
        const signature = signWebhook(rawBody);
        const out = await processGatewayEvent(rawBody, signature);
        return res.status(out.status).json({ ...out.body, signature_valid: true });
      }

      return res.status(400).json({ error: 'action must be create | complete | webhook' });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('billing API error:', err);
    return res.status(500).json({ error: err.message });
  }
}
