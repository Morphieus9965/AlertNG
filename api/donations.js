import supabase from './db-client.js';
import { secureApi } from './_security.js';

function cors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
}

const GOAL = 10_000_000;

async function handler(req, res) {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    if (req.method === 'GET') {
      const { data, error } = await supabase.from('donations').select('amount');
      if (error) throw error;
      const raised = (data || []).reduce((n, d) => n + (d.amount || 0), 0);
      const { data: recent } = await supabase.from('donations').select('donor, amount, note, anonymous, created_at').order('created_at', { ascending: false }).limit(6);
      return res.status(200).json({ raised, count: (data || []).length, goal: GOAL, recent: recent || [] });
    }

    if (req.method === 'POST') {
      const { donor, amount, note, anonymous } = req.body || {};
      const amt = Math.round(Number(amount));
      if (!Number.isFinite(amt) || amt < 100) return res.status(400).json({ error: 'Minimum donation is \u20a6100' });
      if (amt > 100_000_000) return res.status(400).json({ error: 'Amount exceeds single-donation cap' });
      const { data, error } = await supabase
        .from('donations')
        .insert({ donor: (donor || '').slice(0, 80) || 'Friend of the Grid', amount: amt, note: (note || '').slice(0, 200), anonymous: anonymous !== false })
        .select()
        .single();
      if (error) throw error;
      return res.status(201).json(data);
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    return res.status(500).json({ error: 'Internal server error' });
  }
}

export default secureApi(handler, {
  methods: ['GET', 'POST'],
  scope: 'donations',
  ipCeiling: 300,
  limitByMethod: { GET: 60, POST: 10 },
  windowByMethod: { POST: 600000 },
});
