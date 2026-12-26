import supabase from './db-client.js';
import crypto from 'crypto';
import { secureApi, validate } from './_security.js';
import { requireUser, buildCap, logDistribution, channelDimensions, STATES } from './_shared.js';

const PUBLIC_FIELDS = 'id, ref_code, child_name, age, gender, last_seen, state, lga, clothing, description, photo_url, status, officer_note, linked_alert_id, created_at, anonymous';

const postSchema = {
  child_name: { type: 'string', required: true, minLen: 2, maxLen: 120 },
  age: { type: 'int', required: true, min: 0, max: 25 },
  gender: { type: 'enum', values: ['F', 'M'], default: 'F' },
  last_seen: { type: 'string', required: true, minLen: 3, maxLen: 200 },
  state: { type: 'enum', required: true, values: STATES },
  lga: { type: 'string', maxLen: 80 },
  lat: { type: 'gps', kind: 'lat' },
  lng: { type: 'gps', kind: 'lng' },
  clothing: { type: 'string', required: true, minLen: 4, maxLen: 200 },
  description: { type: 'string', maxLen: 700 },
  photo_url: { type: 'url', maxLen: 800 },
  contact_name: { type: 'string', maxLen: 120 },
  contact_phone: { type: 'phone' },
  anonymous: { type: 'boolean', default: true },
};

const putSchema = {
  id: { type: 'int', required: true, min: 1 },
  action: { type: 'enum', required: true, values: ['under_review', 'resolved', 'rejected', 'escalate'] },
  officer_note: { type: 'string', maxLen: 300 },
  criteria: {
    type: 'object',
    fields: {
      abductionConfirmed: { type: 'boolean', required: true },
      imminentDanger: { type: 'boolean', required: true },
    },
  },
};

async function handler(req, res) {
  if (req.method === 'GET') {
    const { ref, all } = req.query || {};
    if (all) {
      const user = await requireUser(req, res);
      if (!user) return;
      const { data, error } = await supabase.from('missing_reports').select('*').order('created_at', { ascending: false }).limit(60);
      if (error) throw error;
      return res.status(200).json(data);
    }
    if (req.query?.board) {
      // Public intake board: no hashes, no contacts, no rejected noise.
      const { data, error } = await supabase
        .from('missing_reports')
        .select(PUBLIC_FIELDS)
        .neq('status', 'rejected')
        .order('created_at', { ascending: false })
        .limit(30);
      if (error) throw error;
      return res.status(200).json(data);
    }
    if (!ref || typeof ref !== 'string' || !/^MP-\d{4}-\d{4}$/i.test(ref.trim())) {
      return res.status(422).json({ error: 'Validation failed', details: ["'ref' must look like MP-2026-1234"] });
    }
    const { data, error } = await supabase.from('missing_reports').select(PUBLIC_FIELDS).eq('ref_code', ref.trim().toUpperCase()).single();
    if (error || !data) return res.status(404).json({ error: 'No case found with that reference code' });
    return res.status(200).json(data);
  }

  if (req.method === 'POST') {
    const b = validate(postSchema, req.body);

    const ref = `MP-${new Date().getFullYear()}-${String(Math.floor(1000 + Math.random() * 9000))}`;
    const reporterHash = crypto
      .createHash('sha256')
      .update(`${b.anonymous ? 'anon' : b.contact_phone || ''}|${ref}`)
      .digest('hex')
      .slice(0, 16);

    const row = {
      ref_code: ref,
      child_name: b.child_name,
      age: b.age,
      gender: b.gender,
      last_seen: b.last_seen,
      state: b.state,
      lga: b.lga || null,
      lat: b.lat ?? null,
      lng: b.lng ?? null,
      clothing: b.clothing,
      description: b.description || '',
      photo_url: b.photo_url || null,
      reporter_hash: reporterHash,
      anonymous: b.anonymous,
      status: 'submitted',
      officer_note: 'Intake received — queued for command-desk review.',
    };
    const { data, error } = await supabase.from('missing_reports').insert(row).select().single();
    if (error) throw error;
    return res.status(201).json({ ref_code: ref, report: data });
  }

  if (req.method === 'PUT') {
    const user = await requireUser(req, res);
    if (!user) return;
    const b = validate(putSchema, req.body);

    if (b.action !== 'escalate') {
      const noteMap = {
        under_review: 'Command desk is actively verifying this case with the reporting party.',
        resolved: 'Case closed — child located and family confirmation recorded.',
        rejected: 'Closed — did not meet intake standards after review (duplicate or unverifiable).',
      };
      const { data, error } = await supabase
        .from('missing_reports')
        .update({ status: b.action, officer_note: b.officer_note || noteMap[b.action] })
        .eq('id', b.id)
        .select()
        .single();
      if (error) throw error;
      return res.status(200).json(data);
    }

    // ---- escalate to national alert ----
    const { data: report, error: rErr } = await supabase.from('missing_reports').select('*').eq('id', b.id).single();
    if (rErr || !report) return res.status(404).json({ error: 'Report not found' });
    if (report.status === 'escalated') return res.status(409).json({ error: 'Already escalated', details: [`Linked alert #${report.linked_alert_id}`] });
    if (!report.lat || !report.lng) return res.status(400).json({ error: 'Cannot escalate: report has no geo-tag. Ask the reporter to re-file with location.' });
    if (report.age > 17) return res.status(400).json({ error: 'Cannot escalate: fails the ≤17 age gate.' });
    if (!b.criteria || !b.criteria.abductionConfirmed || !b.criteria.imminentDanger) {
      return res.status(400).json({ error: 'Escalation requires officer attestation of abduction + imminent danger.' });
    }

    const caseCode = `NG-AMB-${new Date().getFullYear()}-${String(Math.floor(1000 + Math.random() * 9000))}`;
    const created = new Date().toISOString();
    const dims = channelDimensions(report.state);

    const alertRow = {
      case_code: caseCode,
      child_name: report.child_name,
      age: report.age,
      gender: report.gender,
      description: report.description || `Escalated from citizen intake ${report.ref_code}. ${report.last_seen}, ${report.state}.`,
      clothing: report.clothing || 'unknown',
      last_seen_location: report.last_seen,
      state: report.state,
      lga: report.lga || report.last_seen,
      lat: report.lat,
      lng: report.lng,
      abductor: `Under investigation — see intake ${report.ref_code}`,
      vehicle: 'unknown',
      risk_level: 'critical',
      status: 'active',
      agency: 'Nigeria Police Force',
      issued_by_name: `${user.email} (escalated from ${report.ref_code})`,
      criteria: { abductionConfirmed: true, imminentDanger: true, sufficientData: true, citizenIntake: report.ref_code },
      cross_border_risk: false,
      sms_delivered: dims.sms,
      ussd_sessions: dims.ussd,
      radio_stations: dims.radio,
      push_delivered: dims.push,
      hoax_blocked: 0,
      created_at: created,
    };
    alertRow.cap_xml = buildCap(alertRow);

    const { data: inserted, error: aErr } = await supabase.from('alerts').insert(alertRow).select().single();
    if (aErr) throw aErr;

    const logs = await logDistribution(inserted.id, dims);

    const { data: updated, error: uErr } = await supabase
      .from('missing_reports')
      .update({ status: 'escalated', linked_alert_id: inserted.id, officer_note: b.officer_note || `Escalated to national alert ${caseCode} by ${user.email}.` })
      .eq('id', b.id)
      .select()
      .single();
    if (uErr) throw uErr;

    return res.status(200).json({ report: updated, alert: inserted, distribution: logs });
  }
}

export default secureApi(handler, {
  methods: ['GET', 'POST', 'PUT'],
  scope: 'reports',
  ipCeiling: 300,
  limitByMethod: { GET: 90, POST: 8, PUT: 20 },
  windowByMethod: { POST: 600000 }, // 8 citizen intakes / 10 min per identity / IP
});
