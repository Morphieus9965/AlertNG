/** Client-side CAP 1.2 builder — mirrors the server generator, used as a fallback for legacy rows. */
export function buildCap(a: any): string {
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
      <areaDesc>${a.state} — 50km cell-broadcast geofence around last confirmed location</areaDesc>
      <circle>${a.lat},${a.lng} 50.0</circle>
    </area>
  </info>
</alert>`;
}
