export interface ChatProfile {
  id: number;
  username: string;
  auth_method: 'google' | 'phone' | string;
  hue: number;
  created_at?: string;
}

const KEY = 'alertng-chat-profile';

export function loadChatProfile(): ChatProfile | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveChatProfile(p: ChatProfile) {
  localStorage.setItem(KEY, JSON.stringify(p));
}

export function clearChatProfile() {
  localStorage.removeItem(KEY);
}

export const USER_RE = /^[a-zA-Z][a-zA-Z0-9_.-]{2,19}$/;
