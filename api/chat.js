import supabase from './db-client.js';

import { secureApi } from './_security.js';

function cors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
}

/** Inter-agency per-case coordination channel (officials only). */
async function requireUser(req, res) {
  const token = (req.headers.authorization || '').replace('Bearer ', '');
  if (!token) { res.status(401).json({ error: 'Official credentials required' }); return null; }
  const { data: { user }, error } = await supabase.auth.getUser(token);
  if (error || !user) { res.status(401).json({ error: 'Invalid or expired official token' }); return null; }
  return user;
}

async function handler(req, res) {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    const user = await requireUser(req, res);
    if (!user) return;

    if (req.method === 'GET') {
      const { alert_id } = req.query || {};
      if (!alert_id) return res.status(400).json({ error: 'alert_id is required' });
      const { data, error } = await supabase
        .from('agency_chat')
        .select('*')
        .eq('alert_id', Number(alert_id))
        .order('created_at', { ascending: true })
        .limit(200);
      if (error) throw error;
      return res.status(200).json(data || []);
    }

    if (req.method === 'POST') {
      const { alert_id, agency, body } = req.body || {};
      const text = String(body || '').trim().slice(0, 600);
      if (!alert_id || !agency || !text) return res.status(400).json({ error: 'alert_id, agency and body are required' });

      const { data, error } = await supabase
        .from('agency_chat')
        .insert({ alert_id: Number(alert_id), agency: String(agency).slice(0, 80), label: user.email, body: text })
        .select()
        .single();
      if (error) throw error;
      return res.status(201).json(data);
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('agency chat API error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

export default secureApi(handler, {
  methods: ['GET', 'POST'],
  scope: 'chat',
  ipCeiling: 360,
  limitByMethod: { GET: 90, POST: 60 },
});
