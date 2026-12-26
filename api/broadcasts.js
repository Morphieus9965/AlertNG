import supabase from './db-client.js';

import { secureApi } from './_security.js';

function cors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
}

/** Resolution broadcasts \u2014 "CHILD FOUND SAFE" messages pushed to everyone who received the alert. */
async function handler(req, res) {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  try {
    const { data, error } = await supabase.from('broadcasts').select('*').order('created_at', { ascending: false }).limit(12);
    if (error) throw error;
    return res.status(200).json(data);
  } catch (err) {
    return res.status(500).json({ error: 'Internal server error' });
  }
}

export default secureApi(handler, { methods: ['GET'], scope: 'broadcasts', limit: 60, windowMs: 60000, ipCeiling: 300, cache: 30 });
