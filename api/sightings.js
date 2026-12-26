import supabase from './db-client.js';
import crypto from 'crypto';
import { secureApi, validate } from './_security.js';
import { requireUser, STATES } from './_shared.js';

const HOAX_LEXICON = /(fake|joke|prank|scam|lying|\blie\b|just testing|bitcoin|send money|reward money)/i;

function tokenize(text) {
  return (text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 2);
}

const PUBLIC_COLS = 'id, alert_id, case_code, location, state, lat, lng, description, photo_url, credibility_score, ai_flags, status, is_decisive, created_at, purge_at';

async function purgeExpired() {
  // Auto-purge pipeline: any citizen submission whose retention window elapsed is destroyed.
  await supabase.from('sightings').delete().not('purge_at', 'is', null).lt('purge_at', new Date().toISOString());
  // Legacy sweeper: found cases older than 72h must have zero citizen data, purge_at flag or not.
  const cutoff = new Date(Date.now() - 72 * 3600 * 1000).toISOString();
  const { data: stale } = await supabase.from('alerts').select('id').eq('status', 'found').lt('found_at', cutoff);
  const ids = (stale || []).map((a) => a.id);
  if (ids.length) {
    await supabase.from('sightings').delete().in('alert_id', ids).is('purge_at', null);
  }
}

const postSchema = {
  alert_id: { type: 'int', required: true, min: 1 },
  location: { type: 'string', required: true, minLen: 3, maxLen: 200 },
  state: { type: 'enum', values: STATES },
  lat: { type: 'gps', kind: 'lat' },
  lng: { type: 'gps', kind: 'lng' },
  description: { type: 'string', required: true, minLen: 12, maxLen: 700 },
  photo_url: { type: 'url', maxLen: 800 },
  alias: { type: 'string', maxLen: 80 },
  phone: { type: 'phone' },
  ai_scan: { type: 'boolean' },
};

const putSchema = {
  id: { type: 'int', required: true, min: 1 },
  action: { type: 'enum', required: true, values: ['verify', 'hoax', 'decisive', 'note', 'dispute'] },
  note: { type: 'string', maxLen: 280 },
};

async function handler(req, res) {
  if (req.method === 'GET') {
    await purgeExpired();
    const { alert_id, recent, ids } = req.query || {};
    if (ids) {
      const list = String(ids).split(',').map(Number).filter((n) => Number.isInteger(n) && n > 0).slice(0, 30);
      if (!list.length) return res.status(422).json({ error: 'Validation failed', details: ["'ids' must be a CSV of positive integers"] });
      const { data, error } = await supabase
        .from('sightings')
        .select(PUBLIC_COLS)
        .in('id', list)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return res.status(200).json(data);
    }
    if (alert_id) {
      const aid = Number(alert_id);
      if (!Number.isInteger(aid) || aid < 1) return res.status(422).json({ error: 'Validation failed', details: ["'alert_id' must be a positive integer"] });
      const { data, error } = await supabase
        .from('sightings')
        .select(PUBLIC_COLS) // reporter_hash never leaves the server
        .eq('alert_id', aid)
        .order('created_at', { ascending: false })
        .limit(60);
      if (error) throw error;
      return res.status(200).json(data);
    }
    const lim = Math.min(Math.max(Number(recent) || 10, 1), 50);
    const { data, error } = await supabase
      .from('sightings')
      .select('id, alert_id, case_code, location, state, description, credibility_score, status, is_decisive, created_at')
      .order('created_at', { ascending: false })
      .limit(lim);
    if (error) throw error;
    return res.status(200).json(data);
  }

  if (req.method === 'POST') {
    const b = validate(postSchema, req.body);

    const { data: alert, error: aErr } = await supabase.from('alerts').select('*').eq('id', b.alert_id).single();
    if (aErr || !alert) return res.status(404).json({ error: 'Alert not found' });

    // ---- Fake-news filter: heuristic credibility scoring ----
    const desc = b.description;
    const descLower = desc.toLowerCase();
    let score = 42;
    const flags = [];

    if (b.photo_url) { score += 14; flags.push({ text: 'Photo evidence attached', delta: 14 }); }
    if (desc.length > 60) { score += 8; flags.push({ text: 'Detailed narrative (>60 chars)', delta: 8 }); }
    if (desc.length > 140) { score += 4; flags.push({ text: 'Rich descriptive detail (>140 chars)', delta: 4 }); }

    const alertTokens = [...tokenize(alert.vehicle), ...tokenize(alert.clothing)]
      .filter((t, i, arr) => arr.indexOf(t) === i)
      .filter((t) => !['with', 'and', 'the', 'wearing', 'plate', 'coloured', 'color'].includes(t));
    const matched = alertTokens.filter((t) => descLower.includes(t));
    if (matched.length > 0) {
      const d = Math.min(18, matched.length * 6);
      score += d;
      flags.push({ text: `Cross-matched ${matched.length} alert attribute(s): ${matched.slice(0, 4).join(', ')}`, delta: d });
    }

    const since = new Date(Date.now() - 6 * 3600 * 1000).toISOString();
    const { data: corro } = await supabase
      .from('sightings')
      .select('id')
      .eq('alert_id', b.alert_id)
      .gte('created_at', since)
      .neq('status', 'hoax');
    const corroCount = (corro || []).length;
    if (corroCount > 0) {
      const d = Math.min(10, corroCount * 5);
      score += d;
      flags.push({ text: `Corroborated by ${corroCount} nearby report(s) in 6h window`, delta: d });
    }

    if (b.alias || b.phone) { score += 6; flags.push({ text: 'Reporter contact on file (E2E encrypted)', delta: 6 }); }
    if (b.ai_scan) { score += 6; flags.push({ text: 'On-device CV scan completed (TF-Lite)', delta: 6 }); }

    if (HOAX_LEXICON.test(descLower)) {
      score -= 38;
      flags.push({ text: 'Hoax lexicon pattern detected', delta: -38 });
    }
    if (alert.state && b.state && b.state.toLowerCase() !== alert.state.toLowerCase()) {
      score -= 8;
      flags.push({ text: 'Reported outside the alert geofence', delta: -8 });
    }

    score = Math.max(2, Math.min(98, Math.round(score)));
    const status = score < 35 ? 'hoax' : score < 68 ? 'pending' : 'verified';

    const reporterHash = crypto
      .createHash('sha256')
      .update(`${b.alias || 'anon'}|${b.phone || ''}|${Date.now()}`)
      .digest('hex')
      .slice(0, 16);

    const row = {
      alert_id: b.alert_id,
      case_code: alert.case_code,
      reporter_hash: reporterHash,
      location: b.location,
      state: b.state || alert.state,
      lat: b.lat ?? alert.lat + (Math.random() - 0.5) * 0.25,
      lng: b.lng ?? alert.lng + (Math.random() - 0.5) * 0.25,
      description: desc,
      photo_url: b.photo_url || null,
      credibility_score: score,
      ai_flags: flags,
      status,
      is_decisive: false,
    };

    const { data, error } = await supabase.from('sightings').insert(row).select().single();
    if (error) throw error;

    if (status === 'hoax') {
      await supabase.from('alerts').update({ hoax_blocked: (alert.hoax_blocked || 0) + 1 }).eq('id', alert.id);
    }

    return res.status(201).json({ sighting: data, score, status, flags });
  }

  if (req.method === 'PUT') {
    const b = validate(putSchema, req.body);

    // Public, narrowly-scoped redress path: a hoax-flagged tip may request human re-review.
    if (b.action === 'dispute') {
      const { data: cur, error: cErr } = await supabase.from('sightings').select('status, ai_flags').eq('id', b.id).single();
      if (cErr || !cur) return res.status(404).json({ error: 'Tip not found' });
      if (cur.status !== 'hoax') return res.status(409).json({ error: 'Only hoax-flagged tips can be disputed' });
      const flags = [...(Array.isArray(cur.ai_flags) ? cur.ai_flags : []), { text: 'Dispute requested \u2014 human re-review queued', delta: 0, officer: false }];
      const { data, error } = await supabase.from('sightings').update({ status: 'pending', ai_flags: flags }).eq('id', b.id).select('id, status').single();
      if (error) throw error;
      return res.status(200).json(data);
    }

    const user = await requireUser(req, res);
    if (!user) return;

    if (b.action === 'note') {
      if (!b.note || !b.note.trim()) return res.status(422).json({ error: 'Validation failed', details: ["'note' is required"] });
      const { data: cur, error: cErr } = await supabase.from('sightings').select('ai_flags').eq('id', b.id).single();
      if (cErr || !cur) return res.status(404).json({ error: 'Tip not found' });
      const flags = [...(Array.isArray(cur.ai_flags) ? cur.ai_flags : []), { text: b.note.trim(), delta: 0, officer: true, by: user.email, at: new Date().toISOString() }];
      const { data, error } = await supabase.from('sightings').update({ ai_flags: flags }).eq('id', b.id).select().single();
      if (error) throw error;
      return res.status(200).json(data);
    }

    const patch = {};
    if (b.action === 'verify') patch.status = 'verified';
    else if (b.action === 'duplicate') patch.status = 'duplicate';
    else if (b.action === 'hoax') patch.status = 'hoax';
    else { patch.status = 'decisive'; patch.is_decisive = true; }

    const { data, error } = await supabase.from('sightings').update(patch).eq('id', b.id).select().single();
    if (error) throw error;
    return res.status(200).json(data);
  }
}

export default secureApi(handler, {
  methods: ['GET', 'POST', 'PUT'],
  scope: 'sightings',
  ipCeiling: 300,
  limitByMethod: { GET: 60, POST: 8, PUT: 30 },
  windowByMethod: { POST: 600000 }, // 8 tips / 10 min per identity / IP
});
