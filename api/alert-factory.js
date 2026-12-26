import supabase from './db-client.js';

/** Shared constants + CAP generation + the 10-minute auto-promotion engine. */

export const COVERAGE = {
  Lagos: 3200000, 'FCT, Abuja': 1450000, Kano: 980000, Rivers: 760000, Oyo: 830000,
  Kaduna: 690000, Enugu: 450000, Anambra: 520000, Sokoto: 380000, Edo: 470000,
  Borno: 410000, Delta: 500000, Ogun: 540000, Imo: 430000, Plateau: 360000, Abia: 460000,
};

export function buildCap(a) {
  const adult = Number(a.age) > 17;
  return `<?xml version="1.0" encoding="UTF-8"?>
<alert xmlns="urn:oasis:names:tc:emergency:cap:1.2">
  <identifier>${a.case_code}</identifier>
  <sender>ops@alertng.gov.ng</sender>
  <sent>${a.created_at}</sent>
  <status>Actual</status>
  <msgType>Alert</msgType>
  <source>AlertNG National Grid</source>
  <scope>Public</scope>
  <info>
    <language>en-NG</language>
    <category>Rescue</category>
    <event>${adult ? 'Endangered Missing Adult (at-risk)' : 'Child Abduction Emergency'}</event>
    <urgency>Immediate</urgency>
    <severity>Extreme</severity>
    <certainty>Observed</certainty>
    <senderName>${a.agency}</senderName>
    <headline>${adult ? 'ADULT AT-RISK ALERT' : 'AMBER ALERT'}: ${a.child_name}, ${a.age}, missing from ${a.last_seen_location}</headline>
    <description>${a.description} Last seen wearing ${a.clothing}. Suspect vehicle: ${a.vehicle || 'unknown'}. Suspect: ${a.abductor || 'unknown'}.</description>
    <instruction>Report sightings via USSD *347#, SMS 34447, or the AlertNG app. Do not approach suspects. Emergency line: 112.</instruction>
    <area>
      <areaDesc>${a.state} \u2014 50km cell-broadcast geofence around last confirmed location</areaDesc>
      <circle>${a.lat},${a.lng} 50.0</circle>
    </area>
  </info>
</alert>`;
}

/**
 * Automated 10-minute verification \u2014 replaces manual authorization for citizen intake.
 * Only hard blocks: incomplete identity/location, no geo-tag, or a duplicate live alert.
 */
export function runAutomatedChecks(r, dupe) {
  const fails = [];
  if (!r.child_name || !r.child_name.trim()) fails.push('name missing');
  if (!Number.isFinite(Number(r.age)) || Number(r.age) <= 0) fails.push('age missing or invalid');
  if (!r.last_seen || !r.state) fails.push('last-seen location incomplete');
  if (!r.lat || !r.lng) fails.push('no geo-tag \u2014 the 50km broadcast fence needs coordinates');
  const desc = (r.description || '').trim().length;
  const cloth = (r.clothing || '').trim().length;
  if (desc < 20 && cloth < 4 && !r.photo_url) fails.push('insufficient descriptive detail for the public to act on');
  if (dupe) fails.push(`live national alert ${dupe.case_code} already covers this name and state`);
  return fails;
}

export function channelPack(state) {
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

export function distributionLogs(alertId, p) {
  return [
    { alert_id: alertId, channel: 'sms', target: Math.round(p.sms * 1.04), delivered: p.sms, latency_ms: 820 + Math.floor(Math.random() * 900) },
    { alert_id: alertId, channel: 'ussd', target: p.ussd, delivered: Math.round(p.ussd * 0.97), latency_ms: 300 + Math.floor(Math.random() * 500) },
    { alert_id: alertId, channel: 'radio', target: p.radio, delivered: p.radio, latency_ms: 2100 + Math.floor(Math.random() * 1600) },
    { alert_id: alertId, channel: 'push', target: p.push, delivered: Math.round(p.push * 0.93), latency_ms: 650 + Math.floor(Math.random() * 700) },
  ];
}

async function audit(entry) {
  try { await supabase.from('audit_log').insert(entry); } catch { /* audit sink optional */ }
}

/**
 * Lazy promotion sweep: any citizen intake older than AUTO_PROMOTE_MINUTES that has
 * not been manually handled is verified automatically and, on pass, blasted onto the
 * national alert grid \u2014 no manual authorization required.
 */
export const AUTO_PROMOTE_MINUTES = 10;

export async function promoteStale() {
  const cutoff = new Date(Date.now() - AUTO_PROMOTE_MINUTES * 60 * 1000).toISOString();
  const { data: stale, error } = await supabase
    .from('missing_reports')
    .select('*')
    .in('status', ['submitted', 'under_review'])
    .lt('created_at', cutoff)
    .order('created_at', { ascending: true })
    .limit(6);
  if (error || !stale || !stale.length) return { promoted: 0, scanned: 0 };

  const results = [];
  for (const r of stale) {
    // Atomic claim so concurrent sweeps cannot double-promote.
    const { data: claimed } = await supabase
      .from('missing_reports')
      .update({ status: 'promoting' })
      .eq('id', r.id)
      .in('status', ['submitted', 'under_review'])
      .select('id');
    if (!claimed || !claimed.length) continue;

    // Duplicate guard: same name + state already live on the grid.
    const { data: dupes } = await supabase
      .from('alerts')
      .select('id, case_code')
      .ilike('child_name', r.child_name.trim())
      .eq('state', r.state)
      .eq('status', 'active')
      .limit(1);
    const dupe = (dupes || [])[0];

    const fails = runAutomatedChecks(r, dupe);
    if (fails.length) {
      const isDupe = fails.some((f) => f.includes('already covers'));
      const { data: dupAlert } = isDupe
        ? await supabase.from('alerts').select('id').ilike('child_name', r.child_name.trim()).eq('state', r.state).eq('status', 'active').limit(1)
        : { data: null };
      await supabase
        .from('missing_reports')
        .update({
          status: isDupe ? 'escalated' : 'flagged',
          linked_alert_id: isDupe ? (dupAlert || [])[0]?.id ?? null : null,
          officer_note: isDupe
            ? `Auto-check: matched to ${(dupAlert || [])[0]?.case_code ?? 'the existing live alert'} \u2014 no duplicate blast needed.`
            : `Auto-check failed: ${fails.join('; ')}. Correct the details and re-file \u2014 an officer may also override manually.`,
        })
        .eq('id', r.id);
      results.push({ id: r.id, promoted: false, linked: isDupe });
      continue;
    }

    // PASS \u2192 straight onto the national grid.
    const caseCode = `NG-AMB-${new Date().getFullYear()}-${String(Math.floor(1000 + Math.random() * 9000))}`;
    const created = new Date().toISOString();
    const pack = channelPack(r.state);
    const minor = Number(r.age) <= 17;
    const alertRow = {
      case_code: caseCode,
      child_name: r.child_name,
      age: r.age,
      gender: r.gender || 'F',
      description: r.description || `Auto-escalated from citizen intake ${r.ref_code}: missing from ${r.last_seen}, ${r.state}.`,
      clothing: r.clothing || 'unknown',
      last_seen_location: r.last_seen,
      state: r.state,
      lga: r.lga || r.last_seen,
      lat: r.lat,
      lng: r.lng,
      abductor: 'Under investigation \u2014 see intake ' + r.ref_code,
      vehicle: 'unknown',
      risk_level: minor ? 'critical' : 'high',
      status: 'active',
      agency: 'Citizen Intake \u00b7 Auto-verified',
      issued_by_name: `Auto-verification engine (${r.ref_code})`,
      criteria: {
        autoEscalated: true,
        verificationWindowMinutes: AUTO_PROMOTE_MINUTES,
        checks: ['identity', 'location', 'geo-tag', 'detail', 'duplicate-scan'],
        citizenIntake: r.ref_code,
        ...(r.photo_url ? { victim_photo: r.photo_url } : {}),
      },
      cross_border_risk: false,
      sms_delivered: pack.sms,
      ussd_sessions: pack.ussd,
      radio_stations: pack.radio,
      push_delivered: pack.push,
      hoax_blocked: 0,
      created_at: created,
    };
    alertRow.cap_xml = buildCap(alertRow);

    const { data: inserted, error: aErr } = await supabase.from('alerts').insert(alertRow).select().single();
    if (aErr) {
      await supabase.from('missing_reports').update({ status: 'submitted' }).eq('id', r.id);
      continue;
    }
    await supabase.from('distribution_logs').insert(distributionLogs(inserted.id, pack));

    const { data: updated } = await supabase
      .from('missing_reports')
      .update({
        status: 'escalated',
        linked_alert_id: inserted.id,
        officer_note: `Auto-escalated \u2014 ${AUTO_PROMOTE_MINUTES}-minute automated verification passed. National blast ${caseCode} fired with no manual authorization.`,
      })
      .eq('id', r.id)
      .select()
      .single();

    await audit({ actor: 'auto-verify-engine', action: 'case_auto_escalated', entity: `${r.ref_code} \u2192 ${caseCode}`, detail: 'Citizen intake promoted by the 10-minute automated verification window' });
    results.push({ id: r.id, promoted: true, alert: inserted, report: updated });
  }
  return { promoted: results.filter((x) => x.promoted).length, scanned: stale.length, results };
}
