import supabase from './db-client.js';

import { secureApi } from './_security.js';

function cors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
}

/** Public Community Watch chat \u2014 AI-moderated, no accounts, anonymity shield on by default. */
const SCAM_LEXICON = /(send money|account (no|number)|bitcoin|usdt|crypto wallet|whatsapp me|lottery|jackpot|\botp\b|password|pin number|click here|https?:\/\/|www\.)/i;

async function handler(req, res) {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    if (req.method === 'GET') {
      const { room = 'national', after } = req.query || {};
      let q = supabase
        .from('community_chat')
        .select('id, room, author_name, author_uid, body, created_at')
        .eq('room', String(room))
        .eq('flagged', false)
        .order('id', { ascending: false })
        .limit(50);
      if (after && Number(after) > 0) {
        q = supabase
          .from('community_chat')
          .select('id, room, author_name, author_uid, body, created_at')
          .eq('room', String(room))
          .eq('flagged', false)
          .gt('id', Number(after))
          .order('id', { ascending: true })
          .limit(50);
      }
      const { data, error } = await q;
      if (error) throw error;
      const rows = Array.isArray(data) ? data : [];
      return res.status(200).json(after && Number(after) > 0 ? rows : rows.reverse());
    }

    if (req.method === 'POST') {
      const b = req.body || {};
      const room = String(b.room || 'national').slice(0, 60);
      const author = String(b.author_name || '').trim().slice(0, 32);
      const uid = String(b.author_uid || '').slice(0, 40);
      const body = String(b.body || '').trim().slice(0, 500);
      if (!author || !uid || !body) return res.status(400).json({ error: 'author_name, author_uid and body are required' });
      if (room.length < 2) return res.status(400).json({ error: 'invalid room' });

      if (SCAM_LEXICON.test(body)) {
        await supabase.from('community_chat').insert({ room, author_name: author, author_uid: uid, body, flagged: true });
        return res.status(403).json({ error: 'Held by the moderation filter \u2014 scam-like content (links, money requests, codes) is blocked in Watch rooms.' });
      }

      const { data, error } = await supabase
        .from('community_chat')
        .insert({ room, author_name: author, author_uid: uid, body, flagged: false })
        .select()
        .single();
      if (error) throw error;
      return res.status(201).json(data);
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('community-chat API error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

export default secureApi(handler, {
  methods: ['GET', 'POST'],
  scope: 'community-chat',
  ipCeiling: 360,
  limitByMethod: { GET: 90, POST: 60 },
});
