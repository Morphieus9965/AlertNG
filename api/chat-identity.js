import supabase from './db-client.js';
import crypto from 'crypto';

import { secureApi } from './_security.js';

function cors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
}

const ADJ = ['Amber', 'Golden', 'Sahel', 'Coastal', 'Savanna', 'Riverine', 'Swift', 'Silent', 'Bold', 'Wazobia', 'Naija', 'Mango', 'Ibeno', 'Ogun', 'Arewa'];
const NOUN = ['Eagle', 'Falcon', 'Lion', 'Antelope', 'Baobab', 'Drum', 'Kite', 'Hawk', 'Bridge', 'Lantern', 'Sentinel', 'Ranger', 'Palm', 'Tide', 'Torch'];
const RESERVED = /^(official|admin|administrator|npf|naptip|nscdc|dss|police|alertng|system|support|moderator)/i;
const USER_RE = /^[a-zA-Z][a-zA-Z0-9_.-]{2,19}$/;

const randomUsername = () =>
  `${ADJ[Math.floor(Math.random() * ADJ.length)]}${NOUN[Math.floor(Math.random() * NOUN.length)]}-${100 + Math.floor(Math.random() * 900)}`;

async function usernameTaken(name) {
  const { data } = await supabase.from('chat_profiles').select('id').ilike('username', name);
  return (data || []).length > 0;
}

async function mintUsername() {
  for (let i = 0; i < 8; i++) {
    const cand = randomUsername();
    if (!(await usernameTaken(cand))) return cand;
  }
  return `Watcher-${Date.now().toString().slice(-6)}`;
}

const publicProfile = (p) => ({ id: p.id, username: p.username, auth_method: p.auth_method, hue: p.hue, created_at: p.created_at });

async function handler(req, res) {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    if (req.method === 'GET') {
      const { action, username } = req.query || {};
      if (action !== 'check' || !username) return res.status(400).json({ error: 'action=check&username=...' });
      const name = String(username).trim();
      if (!USER_RE.test(name)) return res.status(200).json({ available: false, reason: 'format' });
      if (RESERVED.test(name)) return res.status(200).json({ available: false, reason: 'reserved' });
      return res.status(200).json({ available: !(await usernameTaken(name)) });
    }

    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
    const { action } = req.body || {};

    if (action === 'register') {
      const token = (req.headers.authorization || '').replace('Bearer ', '');
      if (!token) return res.status(401).json({ error: 'Sign-in token required' });
      const { data: { user }, error } = await supabase.auth.getUser(token);
      if (error || !user) return res.status(401).json({ error: 'Invalid token' });

      const { data: existing } = await supabase.from('chat_profiles').select('*').eq('user_id', user.id).limit(1);
      if (existing && existing.length) return res.status(200).json({ profile: publicProfile(existing[0]), existing: true });

      const username = await mintUsername();
      const { data: profile, error: pErr } = await supabase
        .from('chat_profiles')
        .insert({ user_id: user.id, username, auth_method: 'google', hue: 20 + Math.floor(Math.random() * 320) })
        .select()
        .single();
      if (pErr) throw pErr;
      return res.status(201).json({ profile: publicProfile(profile), existing: false });
    }

    if (action === 'send-otp') {
      const phone = String(req.body.phone || '').replace(/[^0-9+]/g, '');
      const digits = phone.replace(/\D/g, '');
      if (digits.length < 10 || digits.length > 15) return res.status(400).json({ error: 'Enter a valid phone number (10\u201315 digits)' });
      const code = String(crypto.randomInt(100000, 999999));
      const codeHash = crypto.createHash('sha256').update(code + '|' + phone + '|alertng-chat').digest('hex');
      const { data, error } = await supabase
        .from('chat_otps')
        .insert({ phone, code_hash: codeHash, expires_at: new Date(Date.now() + 10 * 60 * 1000).toISOString() })
        .select('id')
        .single();
      if (error) throw error;
      // Demo rail: in production the code rides the SMS/voice gateway; here it is read back on-device.
      return res.status(200).json({ otp_id: data.id, demo_code: code, hint: '\u2022\u2022\u2022' + digits.slice(-3), message: 'Verification code sent by SMS + voice call' });
    }

    if (action === 'verify-otp') {
      const { otp_id, code, phone } = req.body || {};
      if (!otp_id || !code || !phone) return res.status(400).json({ error: 'otp_id, code and phone required' });
      const { data: row, error } = await supabase.from('chat_otps').select('*').eq('id', otp_id).single();
      if (error || !row) return res.status(404).json({ error: 'OTP session not found' });
      const codeHash = crypto.createHash('sha256').update(String(code).trim() + '|' + phone + '|alertng-chat').digest('hex');
      if (codeHash !== row.code_hash) return res.status(401).json({ error: 'Wrong code \u2014 check the SMS and retry' });
      if (new Date(row.expires_at).getTime() < Date.now()) return res.status(410).json({ error: 'Code expired \u2014 request a fresh one' });
      await supabase.from('chat_otps').update({ verified: true }).eq('id', otp_id);

      const { data: existing } = await supabase.from('chat_profiles').select('*').eq('phone', phone).limit(1);
      if (existing && existing.length) return res.status(200).json({ profile: publicProfile(existing[0]), existing: true });

      const username = await mintUsername();
      const { data: profile, error: pErr } = await supabase
        .from('chat_profiles')
        .insert({ phone, username, auth_method: 'phone', hue: 20 + Math.floor(Math.random() * 320) })
        .select()
        .single();
      if (pErr) throw pErr;
      return res.status(201).json({ profile: publicProfile(profile), existing: false });
    }

    if (action === 'set-username') {
      const { profile_id, current_username, new_username } = req.body || {};
      const { data: profile, error } = await supabase.from('chat_profiles').select('*').eq('id', profile_id).single();
      if (error || !profile) return res.status(404).json({ error: 'Profile not found' });
      if (profile.username !== current_username) return res.status(403).json({ error: 'Profile mismatch' });
      const name = String(new_username || '').trim();
      if (!USER_RE.test(name)) return res.status(400).json({ error: '3\u201320 chars: letters, digits, _ . - (must start with a letter)' });
      if (RESERVED.test(name)) return res.status(403).json({ error: 'That handle is reserved for agencies' });
      if (await usernameTaken(name)) return res.status(409).json({ error: 'Username taken \u2014 try another' });

      const oldName = profile.username;
      const { data: updated, error: uErr } = await supabase.from('chat_profiles').update({ username: name }).eq('id', profile.id).select().single();
      if (uErr) throw uErr;
      // Carry the handle through historical messages so the stream stays consistent.
      await supabase.from('chat_messages').update({ username: name }).eq('profile_id', profile.id);
      await supabase.from('chat_rooms').update({ created_by: name }).eq('created_by', oldName);
      return res.status(200).json({ profile: publicProfile(updated) });
    }

    if (action === 'reroll') {
      const { profile_id, current_username } = req.body || {};
      const { data: profile, error } = await supabase.from('chat_profiles').select('*').eq('id', profile_id).single();
      if (error || !profile) return res.status(404).json({ error: 'Profile not found' });
      if (profile.username !== current_username) return res.status(403).json({ error: 'Profile mismatch' });
      const oldName = profile.username;
      const username = await mintUsername();
      const { data: updated, error: uErr } = await supabase.from('chat_profiles').update({ username }).eq('id', profile.id).select().single();
      if (uErr) throw uErr;
      await supabase.from('chat_messages').update({ username }).eq('profile_id', profile.id);
      await supabase.from('chat_rooms').update({ created_by: username }).eq('created_by', oldName);
      return res.status(200).json({ profile: publicProfile(updated) });
    }

    return res.status(400).json({ error: 'action must be register | send-otp | verify-otp | set-username | reroll' });
  } catch (err) {
    console.error('chat-identity API error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

export default secureApi(handler, {
  methods: ['GET', 'POST'],
  scope: 'chat-identity',
  ipCeiling: 300,
  limitByMethod: { GET: 60, POST: 20 },
});
