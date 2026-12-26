import supabase from './db-client.js';

import { secureApi } from './_security.js';

function cors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
}

async function getUser(req) {
  const token = (req.headers.authorization || '').replace('Bearer ', '');
  if (!token) return null;
  const { data: { user } } = await supabase.auth.getUser(token);
  return user || null;
}

async function handler(req, res) {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    if (req.method === 'POST') {
      const b = req.body || {};
      if (!b.message || String(b.message).trim().length < 10) {
        return res.status(400).json({ error: 'Please describe your message in at least 10 characters' });
      }
      const kind = ['general', 'misuse', 'partnership', 'media'].includes(b.kind) ? b.kind : 'general';
      if (kind === 'misuse' && !b.alert_code) {
        return res.status(400).json({ error: 'Include the alert case code you are reporting' });
      }
      const ref = `CT-${Date.now().toString(36).toUpperCase()}${Math.floor(Math.random() * 90 + 10)}`;
      const { data, error } = await supabase
        .from('contact_messages')
        .insert({
          ref_code: ref,
          kind,
          name: (b.name || 'Anonymous').slice(0, 120),
          contact: (b.contact || '').slice(0, 160),
          alert_code: (b.alert_code || null) && String(b.alert_code).slice(0, 40),
          message: String(b.message).slice(0, 1200),
        })
        .select()
        .single();
      if (error) throw error;
      return res.status(201).json({ ref_code: ref, message: data });
    }

    if (req.method === 'GET') {
      const user = await getUser(req);
      if (!user) return res.status(401).json({ error: 'Unauthorized' });
      const { data, error } = await supabase.from('contact_messages').select('*').order('created_at', { ascending: false }).limit(50);
      if (error) throw error;
      return res.status(200).json(data);
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('contact API error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

export default secureApi(handler, {
  methods: ['GET', 'POST'],
  scope: 'contact',
  ipCeiling: 300,
  limitByMethod: { GET: 60, POST: 5 },
  windowByMethod: { POST: 600000 },
});
