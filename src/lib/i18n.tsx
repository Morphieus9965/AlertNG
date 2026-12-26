import { createContext, useContext, useState, type ReactNode } from 'react';

export type Lang = 'en' | 'ha' | 'ig' | 'yo' | 'pcm';

export const LANGS: { code: Lang; name: string }[] = [
  { code: 'en', name: 'English' },
  { code: 'ha', name: 'Hausa' },
  { code: 'ig', name: 'Igbo' },
  { code: 'yo', name: 'Yorùbá' },
  { code: 'pcm', name: 'Naijá (Pidgin)' },
];

const dict: Record<Lang, Record<string, string>> = {
  en: {
    'nav.home': 'Home', 'nav.alerts': 'Active Alerts', 'nav.report': 'Report Sighting',
    'nav.global': 'Global Feed', 'nav.analytics': 'Analytics', 'nav.officials': 'Officials',
    'nav.dashboard': 'Dashboard', 'nav.signIn': 'Sign in', 'nav.signOut': 'Sign out',
    'hero.badge': 'NATIONAL NETWORK · LIVE', 'hero.t1': 'Every child.', 'hero.t2': 'Every minute.', 'hero.t3': 'Everywhere.',
    'hero.sub': 'Nigeria’s sovereign missing-persons grid. Verified officials trigger CAP-standard alerts that reach SMS, USSD, radio and push within seconds — and a million citizens become the search party.',
    'hero.cta1': 'Report a sighting', 'hero.cta2': 'View active alerts',
    'stats.active': 'Active alerts', 'stats.found': 'Children recovered', 'stats.tips': 'Citizen tips', 'stats.states': 'States covered',
    'common.loading': 'Loading…', 'common.active': 'ACTIVE', 'common.found': 'FOUND', 'common.viewAll': 'View all',
    'nav.submit': 'Submit Case', 'nav.community': 'News Feed', 'nav.settings': 'Settings', 'nav.news': 'News',
    'hero.cta3': 'File a missing-person case',
    'nav.chat': 'Watch Chat', 'nav.broadcast': 'Broadcast Grid',
  },
  ha: {
    'nav.home': 'Gida', 'nav.alerts': 'Faɗakarwa Ayyuka', 'nav.report': 'Bayar da Rahoto',
    'nav.global': 'Abokan Duniya', 'nav.analytics': 'Bincike', 'nav.officials': 'Jami’ai',
    'nav.dashboard': 'Allon Aiki', 'nav.signIn': 'Shiga', 'nav.signOut': 'Fita',
    'hero.badge': 'TSARIN ƊASA · KAI TSAYE', 'hero.t1': 'Kowane yaro.', 'hero.t2': 'Kowane minti.', 'hero.t3': 'A ko’ina.',
    'hero.sub': 'Tsarin Ɖasa na binciken yara ɓace. Jami’ai da aka tantance suna aika faɗakarwa ta SMS, USSD, rediyo da push cikin daƉiƉa — miliyoyin ƍan Ɖasa suna zama Ɖungiyar bincike.',
    'hero.cta1': 'Bayar da rahoto', 'hero.cta2': 'Duba faɗakarwa',
    'stats.active': 'Faɗakarwa ayyuka', 'stats.found': 'Yara da aka samu', 'stats.tips': 'Bayanai daga jama’a', 'stats.states': 'Jihohi',
    'common.loading': 'Ana lodawa…', 'common.active': 'AYYUKA', 'common.found': 'AN SAMU', 'common.viewAll': 'Duba duka',
    'nav.submit': 'Rahoton Bacewa', 'nav.community': 'Labarai', 'nav.settings': 'Saiti', 'nav.news': 'Jaridu',
    'hero.cta3': 'Cika fom din bacewa',
    'nav.chat': 'Tattaunawa', 'nav.broadcast': 'Tashoshin Watsawa',
  },
  ig: {
    'nav.home': 'Ụlọ', 'nav.alerts': 'Ịdọ Aka Ná Ntị', 'nav.report': 'Kọwa Ihe Ị Hụrụ',
    'nav.global': 'Ọwa Ụwa', 'nav.analytics': 'Nyocha', 'nav.officials': 'Ndị Ọchịchị',
    'nav.dashboard': 'Ọwa Ọrụ', 'nav.signIn': 'Banye', 'nav.signOut': 'Pụọ',
    'hero.badge': 'NETWỌK MBA · DỊ NDỤ', 'hero.t1': 'Nwa ọ bụla.', 'hero.t2': 'Nkeji ọ bụla.', 'hero.t3': 'Ebe ọ bụla.',
    'hero.sub': 'Usoro mba maka ụmụaka furu efu. Ndị ọrụ akwadoro na-ezipụta ịdọ aka n’ọọ SMS, USSD, redio na push n’otu sekọnd — ndị obodo niile na-aghọ ndị na-achọ ha.',
    'hero.cta1': 'Kọwa ihe ị hụrụ', 'hero.cta2': 'Lee ịdọ aka ná ntị',
    'stats.active': 'Ịdọ aka ugbu a', 'stats.found': 'Ụmụaka achọtara', 'stats.tips': 'Ozi ndị obodo', 'stats.states': 'Steeti',
    'common.loading': 'Ọ na-ebudata…', 'common.active': 'UGBU A', 'common.found': 'ACHỌTALA', 'common.viewAll': 'Lee ihe niile',
    'nav.submit': 'Kọrọ Onye Furu Efu', 'nav.community': 'Akụkọ', 'nav.settings': 'Ntọala', 'nav.news': 'Akwụkwọ Akụkọ',
    'hero.cta3': 'Kọrọ onye furu efu',
    'nav.chat': 'Nkata Obodo', 'nav.broadcast': 'Ihe Mgbasa',
  },
  yo: {
    'nav.home': 'Ilé', 'nav.alerts': 'Àwọn Ìkìlọ̀', 'nav.report': 'Jábọ̀ Rírí',
    'nav.global': 'Ìṣopọ̀ Ayé', 'nav.analytics': 'Àtúpalẹ̀', 'nav.officials': 'Àwọn Ọ̀ṣọ́',
    'nav.dashboard': 'Pátákò Iṣẹ́', 'nav.signIn': 'Wọlé', 'nav.signOut': 'Jáde',
    'hero.badge': 'NẸ́TÌWỌ̀KÌ ORÍLẸ̀-ÈDÈ · LÁÀYÈ', 'hero.t1': 'Gbogbo ọmọ.', 'hero.t2': 'Gbogbo ìṣẹ́jú.', 'hero.t3': 'Ní gbogbo ibi.',
    'hero.sub': 'Nẹ́tìwọ̀kì orílẹ̀-èdè fún àwọn ọmọ tí ó sọnù. Àwọn ọ̀ṣọ́ tó dájú máa n rá ìkìlọ̀ lọ sí SMS, USSD, rédíò àti push lábẹ́ ìṣẹ́jú díẹ́ — gbogbo aráàlú sì di ojú ìwádìí.',
    'hero.cta1': 'Jábọ̀ ohun tó rí', 'hero.cta2': 'Wo àwọn ìkìlọ̀',
    'stats.active': 'Ìkìlọ̀ tó wà', 'stats.found': 'Ọmọ tí a rí padà', 'stats.tips': 'Ìṣọfúnì aráàlú', 'stats.states': 'Ìpínlẹ̀',
    'common.loading': 'Ó ń gbéọ̀de…', 'common.active': 'TÓ WÀ', 'common.found': 'A RÍ', 'common.viewAll': 'Wo gbogbo rè',
    'nav.submit': 'Jábọ̀ Ẹni Sọnù', 'nav.community': 'Ìròyìn', 'nav.settings': 'Àwọn Ètò', 'nav.news': 'Okèré Ìròyìn',
    'hero.cta3': 'Jábọ̀ ọmọ sọnù',
    'nav.chat': 'Ọ̀rọ̀ Aráàlú', 'nav.broadcast': 'Ìlò Ìkáṣẹ̀',
  },
  pcm: {
    'nav.home': 'Home', 'nav.alerts': 'Alert Dem', 'nav.report': 'Report Wetin You See',
    'nav.global': 'World Feed', 'nav.analytics': 'Stats', 'nav.officials': 'Oga Dem',
    'nav.dashboard': 'Work Board', 'nav.signIn': 'Enter', 'nav.signOut': 'Comot',
    'hero.badge': 'NATIONAL NETWORK · E DEY LIVE', 'hero.t1': 'Every pikin.', 'hero.t2': 'Every minute.', 'hero.t3': 'Everywhere.',
    'hero.sub': 'Na Naija get dis network for missing pikin. Na only correct officials fit trigger alert wey go reach SMS, USSD, radio and push in seconds — and everybody go join find di pikin.',
    'hero.cta1': 'Report wetin you see', 'hero.cta2': 'See active alerts',
    'stats.active': 'Active alerts', 'stats.found': 'Pikin wey dem don find', 'stats.tips': 'Tips from people', 'stats.states': 'States',
    'common.loading': 'E dey load…', 'common.active': 'ACTIVE', 'common.found': 'DEM DON SEE AM', 'common.viewAll': 'See all',
    'nav.submit': 'Report Missing Pikin', 'nav.community': 'News Gist', 'nav.settings': 'Settings', 'nav.news': 'News',
    'hero.cta3': 'File missing pikin case',
    'nav.chat': 'Watch Gist', 'nav.broadcast': 'Stations Dem',
  },
};

interface LangCtx {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (k: string) => string;
}

const Ctx = createContext<LangCtx>({ lang: 'en', setLang: () => {}, t: (k) => k });

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => {
    const saved = localStorage.getItem('alertng-lang') as Lang | null;
    return saved && ['en', 'ha', 'ig', 'yo', 'pcm'].includes(saved) ? saved : 'en';
  });
  const setLang = (l: Lang) => { localStorage.setItem('alertng-lang', l); setLangState(l); };
  const t = (k: string) => dict[lang][k] ?? dict.en[k] ?? k;
  return <Ctx.Provider value={{ lang, setLang, t }}>{children}</Ctx.Provider>;
}

export const useLanguage = () => useContext(Ctx);
