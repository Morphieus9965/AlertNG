import type { Lang } from './i18n';

export interface BroadcastAlert {
  case_code: string;
  child_name: string;
  age: number;
  gender?: string;
  last_seen_location: string;
  state: string;
  clothing?: string;
  vehicle?: string;
}

/** Renders the SMS/cell-broadcast text of an alert in all five supported languages. */
export function broadcastText(a: BroadcastAlert, lang: Lang): string {
  const g = a.gender === 'F' ? 'F' : a.gender === 'M' ? 'M' : '';
  switch (lang) {
    case 'ha':
      return `FAƊAKARWA ${a.case_code}: ${a.child_name}, shekara ${a.age}${g ? ` (${g})` : ''}, ta ɓace a ${a.last_seen_location}, ${a.state}. Kaya: ${a.clothing || 'ba a san ba'}. Mota: ${a.vehicle || 'babu'}. Kira 112 ko buga *347#.`;
    case 'ig':
      return `ỊDỌ AKA NÁ NTỊ ${a.case_code}: ${a.child_name}, afọ ${a.age}${g ? ` (${g})` : ''}, furu efu na ${a.last_seen_location}, ${a.state}. Uwe: ${a.clothing || 'amaghị'}. Ụgbọ ala: ${a.vehicle || 'enweghị'}. Kpọọ 112 ma ọ bụ pịa *347#.`;
    case 'yo':
      return `ÌKÌLỌ̀ ${a.case_code}: ${a.child_name}, ọmọ ọdún ${a.age}${g ? ` (${g})` : ''}, sọnù ní ${a.last_seen_location}, ${a.state}. Aṣọ: ${a.clothing || 'a kò mọ̀'}. Ọkọ̀: ${a.vehicle || 'kò sí'}. Pe 112 tàbí tẹ *347#.`;
    case 'pcm':
      return `ALERT ${a.case_code}: ${a.child_name}, ${a.age} years${g ? ` (${g})` : ''}, don miss for ${a.last_seen_location}, ${a.state}. E wear ${a.clothing || 'we no know'}. Motor: ${a.vehicle || 'none'}. Abeg call 112 or dial *347# if you see am.`;
    default:
      return `AMBER ALERT ${a.case_code}: ${a.child_name}, ${a.age}${g ? ` (${g})` : ''}, missing in ${a.last_seen_location}, ${a.state}. Last seen wearing ${a.clothing || 'unknown'}. Vehicle: ${a.vehicle || 'unknown'}. Call 112 or dial *347#.`;
  }
}
