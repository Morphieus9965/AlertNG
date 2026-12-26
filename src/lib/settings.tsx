import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { SirenType } from './siren';

export interface EmergencyContact {
  name: string;
  phone: string;
}

export interface GridSettings {
  radiusKm: number;
  siren: SirenType;
  sirenEnabled: boolean;
  liveAlerts: boolean;
  simpleMode: boolean;
  chSms: boolean;
  chPush: boolean;
  chUssd: boolean;
  anonymousDefault: boolean;
  contacts: EmergencyContact[];
  hc: boolean;
  rm: boolean;
}

const DEFAULTS: GridSettings = {
  radiusKm: 50,
  siren: 'wail',
  sirenEnabled: true,
  liveAlerts: true,
  chSms: true,
  chPush: true,
  chUssd: true,
  anonymousDefault: true,
  simpleMode: false,
  contacts: [{ name: 'National Emergency', phone: '112' }],
  hc: false,
  rm: false,
};

const KEY = 'alertng-settings';

interface Ctx {
  settings: GridSettings;
  patch: (p: Partial<GridSettings>) => void;
  addContact: (c: EmergencyContact) => void;
  removeContact: (i: number) => void;
  reset: () => void;
}

const SettingsCtx = createContext<Ctx>({
  settings: DEFAULTS,
  patch: () => {},
  addContact: () => {},
  removeContact: () => {},
  reset: () => {},
});

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<GridSettings>(() => {
    try {
      const raw = localStorage.getItem(KEY);
      return raw ? { ...DEFAULTS, ...JSON.parse(raw) } : DEFAULTS;
    } catch {
      return DEFAULTS;
    }
  });

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(settings));
  }, [settings]);

  // Apply accessibility preferences to the document so every screen honours them.
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('hc', !!(settings as any).hc);
    root.classList.toggle('rm', !!(settings as any).rm);
    root.classList.toggle('simple', !!settings.simpleMode);
  }, [settings.hc, settings.rm, settings.simpleMode]);

  const patch = (p: Partial<GridSettings>) => setSettings((s) => ({ ...s, ...p }));
  const addContact = (c: EmergencyContact) => setSettings((s) => ({ ...s, contacts: [...s.contacts, c].slice(0, 8) }));
  const removeContact = (i: number) => setSettings((s) => ({ ...s, contacts: s.contacts.filter((_, x) => x !== i) }));
  const reset = () => setSettings(DEFAULTS);

  return <SettingsCtx.Provider value={{ settings, patch, addContact, removeContact, reset }}>{children}</SettingsCtx.Provider>;
}

export const useSettings = () => useContext(SettingsCtx);
