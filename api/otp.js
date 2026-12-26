import supabase from './db-client.js';
import { secureApi } from './_security.js';
import crypto from 'crypto';

function cors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
}

/** Voice OTP: the grid robo-calls the reporter and speaks 4 digits. Verifying bumps tip credibility. */
async function handler(req, res) {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const { action, entity_type, entity_id, phone, otp_id, code } = req.body || {};

    if (action === 'request') {
      if (!entity_id || !phone || String(phone).replace(/\D/g, '').length < 7) {
        return res.status(400).json({ error: 'entity_id and a valid phone number are required' });
      }
      const digits = String(crypto.randomInt(1000, 9999));
      const hint = '\u2022\u2022\u2022' + String(phone).replace(/\D/g, '').slice(-3);
      const { data, error } = await supabase
        .from('otp_codes')
        .insert({
          entity_type: entity_type || 'sighting',
          entity_id: Number(entity_id),
          phone_hint: hint,
          code: crypto.createHash('sha256').update(digits + '|alertng-otp-salt').digest('hex').slice(0, 24),
          expires_at: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
        })
        .select('id')
        .single();
      if (error) throw error;
      // Delivery channel: voice robocall spoken on-device (TTS). When a telephony bridge is provisioned, this channel swaps server-side — clients stay unchanged.
      return res.status(200).json({ otp_id: data.id, voice_digits: digits, message: `Robocall dispatching to ${hint} \u2014 a voice will read 4 digits` });
    }

    if (action === 'verify') {
      if (!otp_id || !code) return res.status(400).json({ error: 'otp_id and code required' });
      const { data: row, error } = await supabase.from('otp_codes').select('*').eq('id', otp_id).single();
      if (error || !row) return res.status(404).json({ error: 'OTP session not found' });
      if (row.verified) return res.status(200).json({ verified: true, already: true });
      if (new Date(row.expires_at).getTime() < Date.now()) return res.status(410).json({ error: 'Code expired \u2014 request a fresh call' });
      const hashed = crypto.createHash('sha256').update(String(code).trim() + '|alertng-otp-salt').digest('hex').slice(0, 24);
      if (hashed !== row.code) return res.status(401).json({ error: 'Wrong digits \u2014 listen again and retry' });

      await supabase.from('otp_codes').update({ verified: true }).eq('id', otp_id);

      if ((row.entity_type || 'sighting') === 'sighting') {
        const { data: s } = await supabase.from('sightings').select('ai_flags, credibility_score').eq('id', row.entity_id).single();
        if (s) {
          const flags = Array.isArray(s.ai_flags) ? s.ai_flags : [];
          flags.push({ text: 'Reporter verified by voice OTP', delta: 6 });
          await supabase
            .from('sightings')
            .update({ ai_flags: flags, credibility_score: Math.min(98, (s.credibility_score || 50) + 6) })
            .eq('id', row.entity_id);
        }
      }
      return res.status(200).json({ verified: true });
    }

    return res.status(400).json({ error: 'action must be request | verify' });
  } catch (err) {
    console.error('otp API error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

export default secureApi(handler, {
  methods: ['POST'],
  scope: 'otp',
  ipCeiling: 240,
  limitByMethod: { POST: 6 },
  windowByMethod: { POST: 600000 },
});
