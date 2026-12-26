import supabase from './db-client.js';

import { secureApi } from './_security.js';

function cors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
}

/** Corporate emergency API onboarding \u2014 schools, hotels, transport unions request keys. */
async function handler(req, res) {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    if (req.method === 'POST') {
      const { org, contact, tier, use_case } = req.body || {};
      if (!org?.trim() || !contact?.trim()) return res.status(400).json({ error: 'org and contact are required' });
      const { data, error } = await supabase
        .from('api_requests')
        .insert({ org: org.trim().slice(0, 120), contact: contact.trim().slice(0, 120), tier: tier || 'starter', use_case: (use_case || '').slice(0, 300) })
        .select()
        .single();
      if (error) throw error;
      return res.status(201).json(data);
    }

    if (req.method === 'GET') {
      const token = (req.headers.authorization || '').replace('Bearer ', '');
      if (!token) return res.status(401).json({ error: 'Unauthorized' });
      const { data: { user }, error: authErr } = await supabase.auth.getUser(token);
      if (authErr || !user) return res.status(401).json({ error: 'Invalid token' });
      const { data, error } = await supabase.from('api_requests').select('*').order('created_at', { ascending: false }).limit(50);
      if (error) throw error;
      return res.status(200).json(data);
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    return res.status(500).json({ error: 'Internal server error' });
  }
}

export default secureApi(handler, {
  methods: ['GET', 'POST'],
  scope: 'api-requests',
  ipCeiling: 240,
  limitByMethod: { GET: 30, POST: 5 },
  windowByMethod: { POST: 600000 },
});
