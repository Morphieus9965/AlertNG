import supabase from './db-client.js';

import { secureApi } from './_security.js';

function cors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
}

const SCAM_LEXICON = /(send money|account (no|number)|bitcoin|usdt|crypto wallet|whatsapp me|lottery|jackpot|\botp\b|password|pin number|click here|https?:\/\/|www\.)/i;

async function getProfile(id, username) {
  const { data, error } = await supabase.from('chat_profiles').select('*').eq('id', id).single();
  if (error || !data) return null;
  if (username && data.username !== username) return null;
  return data;
}

const slugify = (name) =>
  name.toLowerCase().trim().replace(/[^a-z0-9\s-]/g, '').replace(/[\s_]+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '').slice(0, 48);

async function handler(req, res) {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    if (req.method === 'GET') {
      const { action } = req.query || {};

      if (action === 'rooms') {
        const pid = Number(req.query.profile_id) || 0;
        const [{ data: rooms, error: e1 }, { data: members, error: e2 }, { data: recent, error: e3 }] = await Promise.all([
          supabase.from('chat_rooms').select('*').order('id', { ascending: true }),
          supabase.from('chat_members').select('room_id, profile_id, role'),
          supabase.from('chat_messages').select('room_id, created_at, username, body').eq('flagged', false).order('id', { ascending: false }).limit(120),
        ]);
        if (e1 || e2 || e3) throw (e1 || e2 || e3);

        const lastByRoom = {};
        for (const m of recent || []) {
          if (!lastByRoom[m.room_id]) lastByRoom[m.room_id] = m;
        }
        const countByRoom = {};
        const joinedRooms = new Set();
        const ownerRooms = {};
        for (const mm of members || []) {
          countByRoom[mm.room_id] = (countByRoom[mm.room_id] || 0) + 1;
          if (mm.profile_id === pid) joinedRooms.add(mm.room_id);
          if (mm.role === 'owner') ownerRooms[mm.room_id] = mm.profile_id;
        }
        return res.status(200).json(
          (rooms || []).map((r) => ({
            ...r,
            member_count: countByRoom[r.id] || 0,
            joined: joinedRooms.has(r.id),
            owner_profile_id: ownerRooms[r.id] || null,
            last: lastByRoom[r.id] || null,
          }))
        );
      }

      if (action === 'messages') {
        const roomId = Number(req.query.room_id);
        const after = Number(req.query.after) || 0;
        if (!roomId) return res.status(400).json({ error: 'room_id required' });
        let q = supabase
          .from('chat_messages')
          .select('id, room_id, profile_id, username, kind, body, alert_id, alert_snapshot, created_at')
          .eq('room_id', roomId)
          .eq('flagged', false)
          .order('id', { ascending: after > 0 })
          .limit(60);
        if (after > 0) q = q.gt('id', after);
        const { data, error } = await q;
        if (error) throw error;
        const rows = Array.isArray(data) ? data : [];
        return res.status(200).json(after > 0 ? rows : rows.reverse());
      }

      if (action === 'members') {
        const roomId = Number(req.query.room_id);
        if (!roomId) return res.status(400).json({ error: 'room_id required' });
        const { data: mem, error } = await supabase.from('chat_members').select('profile_id, role, joined_at').eq('room_id', roomId).order('joined_at', { ascending: true });
        if (error) throw error;
        const ids = (mem || []).map((m) => m.profile_id);
        let profiles = [];
        if (ids.length) {
          const { data: p } = await supabase.from('chat_profiles').select('id, username, hue, auth_method').in('id', ids);
          profiles = p || [];
        }
        return res.status(200).json(
          (mem || []).map((m) => ({ ...m, profile: profiles.find((p) => p.id === m.profile_id) || null }))
        );
      }

      return res.status(400).json({ error: 'action must be rooms | messages | members' });
    }

    if (req.method === 'POST') {
      const b = req.body || {};
      const { action } = b;
      const profile = await getProfile(Number(b.profile_id), b.username);
      if (!profile) return res.status(401).json({ error: 'Verify your chat identity first' });

      if (action === 'create') {
        const name = String(b.name || '').trim().slice(0, 40);
        const description = String(b.description || '').trim().slice(0, 180);
        if (name.length < 3) return res.status(400).json({ error: 'Group name needs at least 3 characters' });
        if (SCAM_LEXICON.test(name + ' ' + description)) return res.status(403).json({ error: 'Held by the moderation filter' });
        let slug = slugify(name) || 'group';
        const { data: clash } = await supabase.from('chat_rooms').select('id').eq('slug', slug);
        if (clash && clash.length) slug = `${slug}-${100 + Math.floor(Math.random() * 900)}`;

        const { data: room, error } = await supabase
          .from('chat_rooms')
          .insert({ slug, name, description, kind: 'group', state: b.state || null, icon: 'users', created_by: profile.username })
          .select()
          .single();
        if (error) throw error;
        await supabase.from('chat_members').insert({ room_id: room.id, profile_id: profile.id, role: 'owner' });
        await supabase.from('chat_messages').insert({
          room_id: room.id,
          profile_id: profile.id,
          username: profile.username,
          kind: 'system',
          body: `${profile.username} created this group. Welcome \u2014 keep it safe, verifiable and kind. No suspect addresses, no money requests.`,
          flagged: false,
        });
        return res.status(201).json(room);
      }

      if (action === 'join' || action === 'leave') {
        const roomId = Number(b.room_id);
        const { data: room, error } = await supabase.from('chat_rooms').select('*').eq('id', roomId).single();
        if (error || !room) return res.status(404).json({ error: 'Room not found' });

        if (action === 'join') {
          const { data: existing } = await supabase.from('chat_members').select('id').eq('room_id', roomId).eq('profile_id', profile.id);
          if (existing && existing.length) return res.status(200).json({ joined: true, already: true });
          const { error: jErr } = await supabase.from('chat_members').insert({ room_id: roomId, profile_id: profile.id, role: 'member' });
          if (jErr) throw jErr;
          return res.status(200).json({ joined: true });
        }

        const { data: membership } = await supabase.from('chat_members').select('id, role').eq('room_id', roomId).eq('profile_id', profile.id);
        if (!membership || !membership.length) return res.status(200).json({ left: true, already: true });
        if (membership[0].role === 'owner') return res.status(400).json({ error: 'Owners cannot leave their own group \u2014 transfer it or ask a moderator.' });
        const { error: lErr } = await supabase.from('chat_members').delete().eq('id', membership[0].id);
        if (lErr) throw lErr;
        return res.status(200).json({ left: true });
      }

      if (action === 'send') {
        const roomId = Number(b.room_id);
        const body = String(b.body || '').trim().slice(0, 500);
        const kind = ['text', 'alert', 'image', 'audio', 'file'].includes(b.kind) ? b.kind : 'text';
        const snap = b.alert_snapshot && typeof b.alert_snapshot === 'object' ? b.alert_snapshot : null;
        const isAttachment = kind === 'image' || kind === 'audio' || kind === 'file';
        if (!roomId || (!body && kind === 'text')) return res.status(400).json({ error: 'room_id and body required' });
        if (isAttachment && (!snap || !snap.url)) return res.status(400).json({ error: 'attachment payload missing' });
        const { data: room, error } = await supabase.from('chat_rooms').select('id').eq('id', roomId).single();
        if (error || !room) return res.status(404).json({ error: 'Room not found' });

        if (body && SCAM_LEXICON.test(body)) {
          await supabase.from('chat_messages').insert({ room_id: roomId, profile_id: profile.id, username: profile.username, kind: 'text', body, flagged: true });
          return res.status(403).json({ error: 'Held by the moderation filter \u2014 links, money requests and codes are blocked in Watch chats.' });
        }

        // Convenience: auto-join on first message.
        const { data: mem } = await supabase.from('chat_members').select('id').eq('room_id', roomId).eq('profile_id', profile.id);
        if (!mem || !mem.length) {
          await supabase.from('chat_members').insert({ room_id: roomId, profile_id: profile.id, role: 'member' });
        }

        const row = {
          room_id: roomId,
          profile_id: profile.id,
          username: profile.username,
          kind,
          body: body || (kind === 'alert' ? 'Shared an active alert' : null),
          alert_id: kind === 'alert' ? Number(b.alert_id) || null : null,
          alert_snapshot: kind === 'alert' ? b.alert_snapshot || null : snap,
          flagged: false,
        };
        const { data, error: sErr } = await supabase.from('chat_messages').insert(row).select().single();
        if (sErr) throw sErr;
        return res.status(201).json(data);
      }

      return res.status(400).json({ error: 'action must be create | join | leave | send' });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('chat-groups API error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

export default secureApi(handler, {
  methods: ['GET', 'POST'],
  scope: 'chat-groups',
  ipCeiling: 360,
  limitByMethod: { GET: 90, POST: 45 },
});
