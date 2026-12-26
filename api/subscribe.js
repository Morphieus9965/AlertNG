import supabase from './db-client.js';
import { secureApi } from './_security.js';

function cors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
}

const PHONE_RE = /^(\+?234|0)?[789][01]\d{8}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

async function handler(req, res) {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    if (req.method === 'POST') {
      const { contact, state, lang } = req.body || {};
      const c = String(contact || '').trim();
      let kind = null;
      if (PHONE_RE.test(c.replace(/[\s-]/g, ''))) kind = 'sms';
      else if (EMAIL_RE.test(c)) kind = 'email';
      if (!kind) return res.status(400).json({ error: 'Enter a valid Nigerian phone number (e.g. 0803 123 4567) or email address' });

      const { data: dup } = await supabase.from('subscribers').select('id').eq('contact', c).limit(1);
      if (dup && dup.length) return res.status(200).json({ ok: true, already: true, kind });

      const { data, error } = await supabase
        .from('subscribers')
        .insert({ contact: c, kind, state: state || null, lang: lang || 'en' })
        .select()
        .single();
      if (error) throw error;
      return res.status(201).json({ ok: true, kind, subscriber: data });
    }

    if (req.method === 'GET') {
      const { count } = await supabase.from('subscribers').select('*', { count: 'exact', head: true });
      return res.status(200).json({ count: count ?? 0 });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('subscribe API error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

export default secureApi(handler, {
  methods: ['GET', 'POST'],
  scope: 'subscribe',
  ipCeiling: 300,
  limitByMethod: { GET: 60, POST: 6 },
  windowByMethod: { POST: 600000 },
});
