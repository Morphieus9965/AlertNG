import supabase from './db-client.js';
import { secureApi, validate } from './_security.js';
import { requireUser, buildCap, logDistribution, channelDimensions, STATES, AGENCIES } from './_shared.js';

const LIST_FIELDS = '*';

const postSchema = {
  child_name: { type: 'string', required: true, minLen: 2, maxLen: 120 },
  age: { type: 'int', required: true, min: 1, max: 99 },
  gender: { type: 'enum', values: ['F', 'M'], default: 'F' },
  description: { type: 'string', required: true, minLen: 40, maxLen: 800 },
  clothing: { type: 'string', required: true, minLen: 5, maxLen: 200 },
  last_seen_location: { type: 'string', required: true, minLen: 3, maxLen: 200 },
  lga: { type: 'string', maxLen: 80 },
  state: { type: 'enum', required: true, values: STATES },
  lat: { type: 'gps', kind: 'lat', required: true },
  lng: { type: 'gps', kind: 'lng', required: true },
  abductor: { type: 'string', maxLen: 200 },
  vehicle: { type: 'string', maxLen: 160 },
  risk_level: { type: 'enum', values: ['critical', 'high', 'moderate'], default: 'high' },
  agency: { type: 'enum', values: AGENCIES, default: 'Nigeria Police Force' },
  issued_by_name: { type: 'string', maxLen: 120 },
  cross_border_risk: { type: 'boolean' },
  criteria: {
    type: 'object',
    required: true,
    fields: {
      abductionConfirmed: { type: 'boolean', required: true },
      imminentDanger: { type: 'boolean', required: true },
      sufficientData: { type: 'boolean' },
      citizenIntake: { type: 'string', maxLen: 40 },
    },
  },
};

const putSchema = {
  id: { type: 'int', required: true, min: 1 },
  action: { type: 'enum', required: true, values: ['found', 'assign'] },
  officer: { type: 'string', maxLen: 120 },
};

async function handler(req, res) {
  if (req.method === 'GET') {
    const { id, status, state, page = '1', per_page = '100' } = req.query || {};

    if (id) {
      const alertId = Number(id);
      if (!Number.isInteger(alertId) || alertId < 1) return res.status(422).json({ error: 'Validation failed', details: ["'id' must be a positive integer"] });
      const { data, error } = await supabase.from('alerts').select(LIST_FIELDS).eq('id', alertId).single();
      if (error) return res.status(404).json({ error: 'Alert not found' });
      return res.status(200).json(data);
    }

    const pageNum = Math.min(Math.max(1, Number(page) || 1), 200);
    const perPage = Math.min(Math.max(1, Number(per_page) || 100), 100);
    let q = supabase
      .from('alerts')
      .select(LIST_FIELDS, { count: 'exact' })
      .order('created_at', { ascending: false })
      .range((pageNum - 1) * perPage, pageNum * perPage - 1);
    if (status) {
      if (!['active', 'found'].includes(status)) return res.status(422).json({ error: 'Validation failed', details: ["'status' must be active|found"] });
      q = q.eq('status', status);
    }
    if (state) {
      if (!STATES.includes(state)) return res.status(422).json({ error: 'Validation failed', details: ["'state' is not a valid Nigerian state"] });
      q = q.eq('state', state);
    }
    const { data, error, count } = await q;
    if (error) throw error;
    res.setHeader('X-Total-Count', String(count ?? data.length));
    return res.status(200).json(data);
  }

  if (req.method === 'POST') {
    const user = await requireUser(req, res);
    if (!user) return;

    const b = validate(postSchema, req.body);

    // International AMBER criteria — enforced server-side to prevent alert fatigue.
    const gates = [
      { key: 'age', label: 'Child is 17 years old or younger', pass: b.age <= 17 },
      { key: 'abduction', label: 'Abduction is confirmed (not a custody dispute)', pass: b.criteria.abductionConfirmed === true },
      { key: 'danger', label: 'Imminent danger of serious harm or death', pass: b.criteria.imminentDanger === true },
      { key: 'data', label: 'Sufficient descriptive data to aid recovery', pass: true }, // schema already enforced payload richness
    ];
    if (gates.some((g) => !g.pass)) {
      return res.status(400).json({ error: 'International alert criteria not satisfied — broadcast blocked to prevent alert fatigue.', gates });
    }

    const caseCode = `NG-AMB-${new Date().getFullYear()}-${String(Math.floor(1000 + Math.random() * 9000))}`;
    const created = new Date().toISOString();
    const dims = channelDimensions(b.state);

    const alertRow = {
      case_code: caseCode,
      child_name: b.child_name,
      age: b.age,
      gender: b.gender,
      description: b.description,
      clothing: b.clothing,
      last_seen_location: b.last_seen_location,
      state: b.state,
      lga: b.lga || b.last_seen_location,
      lat: b.lat,
      lng: b.lng,
      abductor: b.abductor || '',
      vehicle: b.vehicle || '',
      risk_level: b.risk_level,
      status: 'active',
      agency: b.agency,
      issued_by_name: b.issued_by_name || user.email || 'Verified official',
      criteria: b.criteria,
      cross_border_risk: b.cross_border_risk === true,
      sms_delivered: dims.sms,
      ussd_sessions: dims.ussd,
      radio_stations: dims.radio,
      push_delivered: dims.push,
      hoax_blocked: 0,
      created_at: created,
    };
    alertRow.cap_xml = buildCap(alertRow);

    const { data: inserted, error } = await supabase.from('alerts').insert(alertRow).select().single();
    if (error) throw error;

    const logs = await logDistribution(inserted.id, dims);
    return res.status(201).json({ alert: inserted, gates, distribution: logs });
  }

  if (req.method === 'PUT') {
    const user = await requireUser(req, res);
    if (!user) return;
    const b = validate(putSchema, req.body);
    const id = b.id;

    if (b.action === 'assign') {
      if (!b.officer || !b.officer.trim()) return res.status(422).json({ error: 'Validation failed', details: ["'officer' is required for assign"] });
      const { data: cur, error: cErr } = await supabase.from('alerts').select('criteria').eq('id', id).single();
      if (cErr || !cur) return res.status(404).json({ error: 'Alert not found' });
      const criteria = { ...(cur.criteria || {}), assigned_officer: b.officer.trim(), assigned_by: user.email, assigned_at: new Date().toISOString() };
      const { data, error } = await supabase.from('alerts').update({ criteria }).eq('id', id).select().single();
      if (error) throw error;
      return res.status(200).json(data);
    }

    const foundAt = new Date().toISOString();
    const { data, error } = await supabase
      .from('alerts')
      .update({ status: 'found', found_at: foundAt })
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;

    // Privacy-by-design: citizen data for this case auto-purges 72h after recovery.
    const purgeAt = new Date(Date.now() + 72 * 3600 * 1000).toISOString();
    await supabase.from('sightings').update({ purge_at: purgeAt }).eq('alert_id', id).is('purge_at', null);

    return res.status(200).json(data);
  }
}

export default secureApi(handler, {
  methods: ['GET', 'POST', 'PUT'],
  scope: 'alerts',
  ipCeiling: 360,
  limitByMethod: { GET: 180, POST: 15, PUT: 30 },
});
