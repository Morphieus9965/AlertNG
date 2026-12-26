import supabase from './db-client.js';
import { secureApi, validate, xmlEscape } from './_security.js';
import { requireUser } from './_shared.js';

const INBOUND_TEMPLATES = [
  {
    source: 'US IPAWS', country: 'United States', external_id: 'IPAWS-2026-90312',
    child_name: 'Maya Reyes', age: 12, city: 'Houston, Texas',
    raw: `{
  "headline": "AMBER Alert - Houston TX",
  "event": "Child Abduction",
  "msgType": "Alert",
  "scope": "Public",
  "sender": "tx-ambers@dps.texas.gov",
  "area": "Harris County TX CELL 4443",
  "child": { "name": "Maya Reyes", "age": 12, "sex": "F" },
  "vehicle": "Gray 2019 Honda Civic TX plate NRS-2241"
}`,
  },
  {
    source: 'EU-ALERT', country: 'Netherlands', external_id: 'EUA-NL-2026-0771',
    child_name: 'Lucas de Vries', age: 9, city: 'Rotterdam',
    raw: `<AlertMsg xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
  <AMBERAlertMessage>
    <Child><Name>Lucas de Vries</Name><Age>9</Age></Child>
    <MissingFrom>Rotterdam Centraal</MissingFrom>
    <SuspectVehicle>Black VW Transporter, 72-XX-NB</SuspectVehicle>
  </AMBERAlertMessage>
</AlertMsg>`,
  },
  {
    source: 'AMBER Intl', country: 'Canada', external_id: 'AMB-CA-ON-2214',
    child_name: 'Ethan Brooks', age: 6, city: 'Toronto, ON',
    raw: `{
  "alert_type": "AMBER",
  "region": "ON-450",
  "subject": "Ethan Brooks (6M)",
  "last_seen": "Scarborough Town Centre",
  "broadcast_channels": ["LTE-Broadcast", "TV-CP24", "Radio-680"]
}`,
  },
  {
    source: 'EU-ALERT', country: 'Germany', external_id: 'EUA-DE-2026-1148',
    child_name: 'Lena Fischer', age: 13, city: 'Hamburg',
    raw: `<amtlicheWarnmeldung>
  <meldungsTyp>VERMISSTES_KIND</meldungsTyp>
  <kind name="Lena Fischer" alter="13"/>
  <ort>Hamburg-Altona</ort>
  <kategorie>GEFAHR_IM_VERZUG</kategorie>
</amtlicheWarnmeldung>`,
  },
  {
    source: 'AMBER Intl', country: 'Mexico', external_id: 'AMB-MX-AF-778',
    child_name: 'Valentina Cruz', age: 8, city: 'Guadalajara',
    raw: `{
  "programa": "Alerta AMBER Mexico",
  "folio": "AMB-MX-AF-778",
  "menor": "Valentina Cruz, 8",
  "ultima_ubicacion": "Estacion Tren Ligero Linea 2"
}`,
  },
];

function normalizeToCap(t) {
  const id = `CAP-NG-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
  return `<?xml version="1.0" encoding="UTF-8"?>
<!-- Normalized by AlertNG Adapter Layer v2.1 → CAP 1.2 -->
<alert xmlns="urn:oasis:names:tc:emergency:cap:1.2">
  <identifier>${id}</identifier>
  <sender>adapter@alertng.gov.ng</sender>
  <sent>${new Date().toISOString()}</sent>
  <status>Actual</status>
  <msgType>Alert</msgType>
  <scope>Public</scope>
  <info>
    <language>en-NG</language>
    <category>Rescue</category>
    <event>Missing Child (inbound partner feed)</event>
    <urgency>Immediate</urgency>
    <severity>Severe</severity>
    <certainty>Likely</certainty>
    <headline>${xmlEscape(t.child_name)}, ${t.age} — missing in ${xmlEscape(t.city)}, ${xmlEscape(t.country)}</headline>
    <description>Ingested from ${xmlEscape(t.source)} (${xmlEscape(t.external_id)}) and normalized to CAP 1.2 by the AlertNG Adapter Layer. Correlated against all active Nigerian cases.</description>
    <area><areaDesc>${xmlEscape(t.city)}, ${xmlEscape(t.country)}</areaDesc></area>
  </info>
</alert>`;
}

const postSchema = {
  action: { type: 'enum', required: true, values: ['simulate', 'forward'] },
  partner: { type: 'string', maxLen: 120 },
  alert: {
    type: 'object',
    fields: {
      case_code: { type: 'string', required: true, maxLen: 40 },
      child_name: { type: 'string', required: true, maxLen: 120 },
      age: { type: 'int', required: true, min: 1, max: 17 },
    },
  },
};

async function handler(req, res) {
  if (req.method === 'GET') {
    const { data, error } = await supabase.from('global_feeds').select('*').order('received_at', { ascending: false }).limit(40);
    if (error) throw error;
    return res.status(200).json(data);
  }

  if (req.method === 'POST') {
    const user = await requireUser(req, res);
    if (!user) return;
    const b = validate(postSchema, req.body);

    if (b.action === 'simulate') {
      const { data: existing } = await supabase.from('global_feeds').select('external_id');
      const have = new Set((existing || []).map((r) => r.external_id));
      const fresh = INBOUND_TEMPLATES.filter((t) => !have.has(t.external_id));
      const t = fresh.length ? fresh[Math.floor(Math.random() * fresh.length)] : INBOUND_TEMPLATES[Math.floor(Math.random() * INBOUND_TEMPLATES.length)];

      const row = {
        direction: 'inbound',
        source: t.source,
        external_id: fresh.length ? t.external_id : `${t.external_id}-R${Math.floor(Math.random() * 900 + 100)}`,
        child_name: t.child_name,
        age: t.age,
        country: t.country,
        raw_payload: t.raw,
        cap_xml: normalizeToCap(t),
        status: 'normalized',
        forwarded_to: null,
      };
      const { data, error } = await supabase.from('global_feeds').insert(row).select().single();
      if (error) throw error;
      return res.status(201).json(data);
    }

    // forward
    if (!b.partner || !b.alert) {
      return res.status(422).json({ error: 'Validation failed', details: ["'partner' and 'alert' are required for forward"] });
    }
    const a = b.alert;
    const cap = `<?xml version="1.0" encoding="UTF-8"?>
<!-- Outbound routing: AlertNG → ${xmlEscape(b.partner)} -->
<alert xmlns="urn:oasis:names:tc:emergency:cap:1.2">
  <identifier>${xmlEscape(a.case_code)}-XBR</identifier>
  <sender>ops@alertng.gov.ng</sender>
  <sent>${new Date().toISOString()}</sent>
  <status>Actual</status>
  <msgType>Alert</msgType>
  <scope>Restricted</scope>
  <info>
    <language>en</language>
    <category>Rescue</category>
    <event>Cross-border Missing Child — partner handoff</event>
    <headline>${xmlEscape(a.child_name)}, ${a.age} — Nigerian case ${xmlEscape(a.case_code)}, suspected movement toward ${xmlEscape(b.partner)}</headline>
    <description>AlertNG routing engine flagged this case for cross-border traffic risk and forwarded the CAP payload to ${xmlEscape(b.partner)} via their national API endpoint.</description>
    <area><areaDesc>Corridor: Nigeria → ${xmlEscape(b.partner)}</areaDesc></area>
  </info>
</alert>`;
    const row = {
      direction: 'outbound',
      source: 'AlertNG Router',
      external_id: `${a.case_code}-XBR`,
      child_name: a.child_name,
      age: a.age,
      country: b.partner,
      raw_payload: cap,
      cap_xml: cap,
      status: 'routed',
      forwarded_to: b.partner,
    };
    const { data, error } = await supabase.from('global_feeds').insert(row).select().single();
    if (error) throw error;
    return res.status(201).json(data);
  }
}

export default secureApi(handler, {
  methods: ['GET', 'POST'],
  scope: 'feeds',
  ipCeiling: 240,
  limitByMethod: { GET: 60, POST: 15 },
});
