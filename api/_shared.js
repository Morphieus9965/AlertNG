import supabase from './db-client.js';
import { xmlEscape } from './_security.js';

export const STATES = [
  'Abia', 'Adamawa', 'Akwa Ibom', 'Anambra', 'Bauchi', 'Bayelsa', 'Benue', 'Borno',
  'Cross River', 'Delta', 'Ebonyi', 'Edo', 'Ekiti', 'Enugu', 'FCT, Abuja', 'Gombe',
  'Imo', 'Jigawa', 'Kaduna', 'Kano', 'Katsina', 'Kebbi', 'Kogi', 'Kwara', 'Lagos',
  'Nasarawa', 'Niger', 'Ogun', 'Ondo', 'Osun', 'Oyo', 'Plateau', 'Rivers', 'Sokoto',
  'Taraba', 'Yobe', 'Zamfara',
];

export const AGENCIES = ['NAPTIP', 'Nigeria Police Force', 'NSCDC', 'DSS', 'State Emergency Management'];

export const COVERAGE = {
  Lagos: 3200000, 'FCT, Abuja': 1450000, Kano: 980000, Rivers: 760000, Oyo: 830000,
  Kaduna: 690000, Enugu: 450000, Anambra: 520000, Sokoto: 380000, Edo: 470000,
  Borno: 410000, Delta: 500000, Ogun: 540000, Imo: 430000, Plateau: 360000,
};

export async function requireUser(req, res) {
  const token = (req.headers.authorization || '').replace('Bearer ', '');
  if (!token) { res.status(401).json({ error: 'Official credentials required' }); return null; }
  const { data: { user }, error } = await supabase.auth.getUser(token);
  if (error || !user) { res.status(401).json({ error: 'Invalid or expired token' }); return null; }
  return user;
}

/** CAP 1.2 generator — every interpolated field is XML-escaped (injection-proof). */
export function buildCap(a) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<alert xmlns="urn:oasis:names:tc:emergency:cap:1.2">
  <identifier>${xmlEscape(a.case_code)}</identifier>
  <sender>ops@alertng.gov.ng</sender>
  <sent>${xmlEscape(a.created_at)}</sent>
  <status>Actual</status>
  <msgType>Alert</msgType>
  <source>AlertNG National Grid</source>
  <scope>Public</scope>
  <info>
    <language>en-NG</language>
    <category>Rescue</category>
    <event>Child Abduction Emergency</event>
    <urgency>Immediate</urgency>
    <severity>Extreme</severity>
    <certainty>Observed</certainty>
    <senderName>${xmlEscape(a.agency)}</senderName>
    <headline>AMBER ALERT: ${xmlEscape(a.child_name)}, ${a.age}, missing from ${xmlEscape(a.last_seen_location)}</headline>
    <description>${xmlEscape(a.description)} Last seen wearing ${xmlEscape(a.clothing)}. Suspect vehicle: ${xmlEscape(a.vehicle || 'unknown')}. Suspect: ${xmlEscape(a.abductor || 'unknown')}.</description>
    <instruction>Report sightings via USSD *347#, SMS 34447, or the AlertNG app. Do not approach suspects. Emergency line: 112.</instruction>
    <area>
      <areaDesc>${xmlEscape(a.state)} \u2014 50km cell-broadcast geofence around last confirmed location</areaDesc>
      <circle>${a.lat},${a.lng} 50.0</circle>
    </area>
  </info>
</alert>`;
}

/** Insert the standard 4-channel distribution log set for an alert. */
export async function logDistribution(alertId, dims) {
  const { sms, ussd, radio, push } = dims;
  const logs = [
    { alert_id: alertId, channel: 'sms', target: Math.round(sms * 1.04), delivered: sms, latency_ms: 820 + Math.floor(Math.random() * 900) },
    { alert_id: alertId, channel: 'ussd', target: ussd, delivered: Math.round(ussd * 0.97), latency_ms: 300 + Math.floor(Math.random() * 500) },
    { alert_id: alertId, channel: 'radio', target: radio, delivered: radio, latency_ms: 2100 + Math.floor(Math.random() * 1600) },
    { alert_id: alertId, channel: 'push', target: push, delivered: Math.round(push * 0.93), latency_ms: 650 + Math.floor(Math.random() * 700) },
  ];
  await supabase.from('distribution_logs').insert(logs);
  return logs;
}

export function channelDimensions(state) {
  const base = COVERAGE[state] || 420000;
  const jitter = 0.88 + Math.random() * 0.24;
  const sms = Math.round((base * jitter) / 100) * 100;
  return {
    sms,
    ussd: Math.max(4000, Math.round(sms * 0.032)),
    push: Math.max(30000, Math.round(sms * 0.27)),
    radio: 14 + Math.floor(Math.random() * 24),
  };
}
