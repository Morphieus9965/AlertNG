import supabase from './db-client.js';
import { secureApi } from './_security.js';

async function handler(req, res) {
  const { data, error } = await supabase.from('safety_tips').select('*').order('id', { ascending: true }).limit(24);
  if (error) throw error;
  return res.status(200).json(data);
}

export default secureApi(handler, {
  methods: ['GET'],
  scope: 'safety-tips',
  limit: 60,
  windowMs: 60000,
  ipCeiling: 240,
  cache: 300,
});
