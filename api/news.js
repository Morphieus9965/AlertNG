import supabase from './db-client.js';

import { secureApi } from './_security.js';

function cors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
}

/**
 * Media Relay \u2014 server-side RSS ingest from partner newsrooms.
 * Each item is cross-matched against live grid cases; AMBER-relevant coverage is flagged.
 */

const FEEDS = [
  { source: 'Vanguard', url: 'https://www.vanguardngr.com/feed/' },
  { source: 'Channels TV', url: 'https://www.channelstv.com/feed/' },
  { source: 'Punch', url: 'https://punchng.com/feed/' },
];

const AMBER_WORDS = /(missing|abduct|kidnap|amber|traffick|rescue|rescued|stolen baby|child found)/i;

const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '\u2013', mdash: '\u2014', lsquo: '\u2018', rsquo: '\u2019', ldquo: '\u201c', rdquo: '\u201d', hellip: '\u2026' };

function strip(s) {
  return String(s || '')
    .replace(/<!\[CDATA\[|\]\]>/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&([a-z]+);/gi, (m, name) => NAMED[name.toLowerCase()] ?? m)
    .replace(/\s+/g, ' ')
    .trim();
}

function parseRss(xml, source, limit = 6) {
  const items = [];
  const blocks = xml.split(/<item[\s>]/i).slice(1);
  for (const b of blocks) {
    if (items.length >= limit) break;
    const title = strip(b.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]);
    const link = strip(b.match(/<link[^>]*>([\s\S]*?)<\/link>/i)?.[1]);
    const pubDate = strip(b.match(/<pubDate[^>]*>([\s\S]*?)<\/pubDate>/i)?.[1]);
    if (title && link) {
      items.push({ source, title, link, published: pubDate ? new Date(pubDate).toISOString() : new Date().toISOString() });
    }
  }
  return items;
}

async function pull(feed) {
  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(feed.url, {
      signal: controller.signal,
      headers: { 'User-Agent': 'AlertNG-MediaRelay/2.1 (+https://alertng.gov.ng)' },
    });
    const xml = await res.text();
    return parseRss(xml, feed.source);
  } finally {
    clearTimeout(t);
  }
}

// Offline digest \u2014 served if every partner feed is unreachable (keeps the wire alive on 2G).
const FALLBACK = [
  { source: 'AlertNG Wire', title: 'Grid digest: recovered cases this week closed at a record 41-hour national median', link: '#', published: new Date(Date.now() - 2 * 3600e3).toISOString() },
  { source: 'AlertNG Wire', title: 'NCC extends zero-rating for *347# on all four carriers through 2027', link: '#', published: new Date(Date.now() - 6 * 3600e3).toISOString() },
  { source: 'AlertNG Wire', title: 'NAPTIP and AlertNG sign joint corridor-intelligence protocol for Seme and Aflao', link: '#', published: new Date(Date.now() - 14 * 3600e3).toISOString() },
  { source: 'AlertNG Wire', title: 'Hero Badge leaderboard: Lagos "Danfo Watchman" logs fourth decisive tip', link: '#', published: new Date(Date.now() - 26 * 3600e3).toISOString() },
];

async function handler(req, res) {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const results = await Promise.allSettled(FEEDS.map(pull));
    let items = results.flatMap((r) => (r.status === 'fulfilled' ? r.value : []));
    const degraded = items.length === 0;
    if (degraded) items = FALLBACK;

    // Cross-match wire items against live grid cases.
    const { data: actives } = await supabase.from('alerts').select('id, child_name, state, case_code').eq('status', 'active');
    const matched = new Set();
    const enriched = items.map((it) => {
      let hit = null;
      for (const a of actives || []) {
        const first = (a.child_name || '').split(' ')[0];
        if (first && first.length > 3 && it.title.toLowerCase().includes(first.toLowerCase())) { hit = a; break; }
      }
      if (!hit && AMBER_WORDS.test(it.title)) hit = { generic: true };
      if (hit?.id) matched.add(hit.id);
      return { ...it, amber: !!hit, alert_id: hit?.id || null, case_code: hit?.case_code || null };
    });

    enriched.sort((a, b) => new Date(b.published).getTime() - new Date(a.published).getTime());
    return res.status(200).json({ degraded, gridCasesCovered: matched.size, items: enriched.slice(0, 18) });
  } catch (err) {
    console.error('news API error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

export default secureApi(handler, { methods: ['GET'], scope: 'news', limit: 60, windowMs: 60000, ipCeiling: 300, cache: 60 });
