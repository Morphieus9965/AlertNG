import supabase from './db-client.js';

import { secureApi } from './_security.js';

function cors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
}

/** Green-Badge network: verified community leaders (chiefs, Iyaloja, imams, pastors). */
async function handler(req, res) {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  try {
    const { data, error } = await supabase.from('verified_leaders').select('*').order('tips', { ascending: false }).limit(16);
    if (error) throw error;
    return res.status(200).json(data);
  } catch (err) {
    return res.status(500).json({ error: 'Internal server error' });
  }
}

export default secureApi(handler, { methods: ['GET'], scope: 'leaders', limit: 90, windowMs: 60000, ipCeiling: 300, cache: 120 });
