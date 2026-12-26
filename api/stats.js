import supabase from './db-client.js';
import { secureApi } from './_security.js';

function dayKey(d) {
  return d.toISOString().slice(0, 10);
}

async function handler(req, res) {
  // Column-limited + row-capped reads: no unbounded table scans.
  const [{ data: alerts, error: e1 }, { data: sights, error: e2 }, { data: logs, error: e3 }, { data: badges, error: e4 }] = await Promise.all([
    supabase.from('alerts').select('id, case_code, state, status, risk_level, created_at, found_at, sms_delivered, ussd_sessions, radio_stations, push_delivered, hoax_blocked').order('created_at', { ascending: false }).limit(500),
    supabase.from('sightings').select('id, alert_id, status, credibility_score, created_at, is_decisive').order('created_at', { ascending: false }).limit(2000),
    supabase.from('distribution_logs').select('alert_id, channel, target, delivered, latency_ms').limit(2000),
    supabase.from('hero_badges').select('*').order('decisive', { ascending: false }).limit(8),
  ]);
  if (e1 || e2 || e3 || e4) throw (e1 || e2 || e3 || e4);

  const A = alerts || [];
  const S = sights || [];
  const L = logs || [];

  const active = A.filter((a) => a.status === 'active').length;
  const found = A.filter((a) => a.status === 'found').length;
  const statesCovered = new Set(A.map((a) => a.state)).size;
  const hoaxBlocked = A.reduce((n, a) => n + (a.hoax_blocked || 0), 0) + S.filter((s) => s.status === 'hoax').length;

  const byStateMap = {};
  for (const a of A) {
    byStateMap[a.state] = byStateMap[a.state] || { state: a.state, total: 0, active: 0, found: 0 };
    byStateMap[a.state].total += 1;
    byStateMap[a.state][a.status === 'active' ? 'active' : 'found'] += 1;
  }
  const byState = Object.values(byStateMap).sort((x, y) => y.total - x.total);

  const days = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000);
    days.push({ key: dayKey(d), label: d.toLocaleDateString('en-NG', { day: 'numeric', month: 'short' }), alerts: 0, tips: 0 });
  }
  const dayIdx = Object.fromEntries(days.map((d, i) => [d.key, i]));
  for (const a of A) {
    const k = dayKey(new Date(a.created_at));
    if (dayIdx[k] !== undefined) days[dayIdx[k]].alerts += 1;
  }
  for (const s of S) {
    const k = dayKey(new Date(s.created_at));
    if (dayIdx[k] !== undefined) days[dayIdx[k]].tips += 1;
  }

  const channelAgg = { sms: 0, ussd: 0, radio: 0, push: 0 };
  for (const l of L) {
    if (channelAgg[l.channel] !== undefined) channelAgg[l.channel] += l.delivered || 0;
  }
  const channels = [
    { channel: 'SMS cell-broadcast', key: 'sms', value: channelAgg.sms },
    { channel: 'USSD sessions', key: 'ussd', value: channelAgg.ussd },
    { channel: 'Push geo-fence', key: 'push', value: channelAgg.push },
    { channel: 'Radio/TV stations', key: 'radio', value: channelAgg.radio },
  ];

  const funnel = [
    { name: 'Submitted', value: S.length },
    { name: 'Pending review', value: S.filter((s) => s.status === 'pending').length },
    { name: 'Verified', value: S.filter((s) => s.status === 'verified').length },
    { name: 'Decisive', value: S.filter((s) => s.status === 'decisive' || s.is_decisive).length },
    { name: 'Hoax blocked', value: S.filter((s) => s.status === 'hoax').length },
  ];

  const avgLatency = L.length ? Math.round(L.reduce((n, l) => n + (l.latency_ms || 0), 0) / L.length) : 0;

  const firstTipHours = [];
  for (const a of A) {
    if (!a.created_at) continue;
    const issued = new Date(a.created_at).getTime();
    if (!Number.isFinite(issued)) continue;
    const deltas = S.filter((s) => s.alert_id === a.id)
      .map((s) => (new Date(s.created_at).getTime() - issued) / 3600000)
      .filter((h) => Number.isFinite(h) && h >= 0 && h < 720);
    if (deltas.length) firstTipHours.push(Math.min(...deltas));
  }
  const avgFirstTip = firstTipHours.length ? firstTipHours.reduce((x, y) => x + y, 0) / firstTipHours.length : 0;
  const totalMessages = A.reduce((n, a) => n + (a.sms_delivered || 0) + (a.ussd_sessions || 0) + (a.push_delivered || 0), 0);

  return res.status(200).json({
    kpis: {
      active,
      found,
      tips: S.length,
      verified: S.filter((s) => s.status === 'verified' || s.status === 'decisive').length,
      hoaxBlocked,
      statesCovered,
      totalMessages,
      avgLatency,
      avgFirstTipHours: Math.round(avgFirstTip * 10) / 10,
      foundRate: A.length ? Math.round((found / A.length) * 100) : 0,
    },
    byState,
    days,
    channels,
    funnel,
    badges: badges || [],
  });
}

export default secureApi(handler, {
  methods: ['GET'],
  scope: 'stats',
  limit: 60,
  windowMs: 60000,
  ipCeiling: 240,
  cache: 30,
});
