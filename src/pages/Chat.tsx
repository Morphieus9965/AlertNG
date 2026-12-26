import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, BadgeCheck, Check, Eye, GraduationCap, HeartHandshake, Loader2, Lock, MapPin,
  MessageSquare, Moon, Plus, Radar, Search, Send, Siren, Sun, Users2, X,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { loadChatProfile, saveChatProfile, type ChatProfile } from '../lib/chat';
import { useTheme } from '../lib/theme';
import { timeAgo } from '../lib/format';
import ChatOnboard from '../components/ChatOnboard';

/* ---------------- helpers ---------------- */

const ICONS: Record<string, any> = {
  siren: Siren, map: MapPin, eye: Eye, heart: HeartHandshake, users: Users2,
  graduation: GraduationCap, radar: Radar,
};
const RoomIcon = ({ name, className }: { name?: string; className?: string }) => {
  const Icon = (name && ICONS[name]) || MessageSquare;
  return <Icon className={className} />;
};

const hueOf = (name: string) => {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h + name.charCodeAt(i) * 7) % 360;
  return h;
};

const Avatar = ({ name, size = 'h-8 w-8 text-xs' }: { name: string; size?: string }) => (
  <span className={`flex ${size} shrink-0 items-center justify-center rounded-full font-display font-bold text-white`}
    style={{ background: `hsl(${hueOf(name)} 60% 40%)` }}>
    {(name || '?').slice(0, 1).toUpperCase()}
  </span>
);

const hhmm = (ts?: string) => {
  if (!ts) return '';
  try { return new Date(ts).toLocaleTimeString('en-NG', { hour: '2-digit', minute: '2-digit' }); } catch { return ''; }
};

/* ---------------- page ---------------- */

export default function Chat() {
  const { theme, toggle: toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [profile, setProfile] = useState<ChatProfile | null>(() => loadChatProfile());
  const [rooms, setRooms] = useState<any[]>([]);
  const [roomsErr, setRoomsErr] = useState('');
  const [loadingRooms, setLoadingRooms] = useState(true);
  const [search, setSearch] = useState('');

  const [activeId, setActiveId] = useState<number | null>(null);
  const [view, setView] = useState<'rooms' | 'thread'>('rooms');
  const [messages, setMessages] = useState<any[]>([]);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [msgErr, setMsgErr] = useState('');

  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [sendErr, setSendErr] = useState('');
  const [showJump, setShowJump] = useState(false);

  const [membersOpen, setMembersOpen] = useState(false);
  const [members, setMembers] = useState<any[]>([]);
  const [createOpen, setCreateOpen] = useState(false);
  const [alertOpen, setAlertOpen] = useState(false);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [gName, setGName] = useState('');
  const [gDesc, setGDesc] = useState('');
  const [creating, setCreating] = useState(false);

  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const lastIdRef = useRef(0);

  const activeRoom = useMemo(() => rooms.find((r) => r.id === activeId) || null, [rooms, activeId]);
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rooms;
    return rooms.filter((r) => [r.name, r.description, r.state].filter(Boolean).join(' ').toLowerCase().includes(q));
  }, [rooms, search]);
  const officialRooms = filtered.filter((r) => r.kind === 'room');
  const groupRooms = filtered.filter((r) => r.kind !== 'room');

  /* ----- rooms loader ----- */
  const loadRooms = async (p = profile) => {
    try {
      const d = await apiFetch<any[]>(`/api/chat-groups?action=rooms&profile_id=${p?.id || 0}`);
      if (Array.isArray(d)) {
        setRooms(d);
        if (!activeId && d.length) setActiveId(d[0].id);
        setRoomsErr('');
      }
    } catch (e: any) {
      setRoomsErr(e.message || 'Could not load rooms');
    } finally {
      setLoadingRooms(false);
    }
  };

  useEffect(() => { if (profile) loadRooms(); }, [profile]);

  /* ----- messages loader/polling ----- */
  const list = listRef.current;
  const nearBottom = () => !list || list.scrollHeight - list.scrollTop - list.clientHeight < 160;
  const scrollEnd = (smooth = false) => {
    const el = listRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: smooth ? 'smooth' : 'auto' });
    setShowJump(false);
  };

  const loadMessages = async (roomId: number, after: number, first = false) => {
    try {
      const d = await apiFetch<any[]>(`/api/chat-groups?action=messages&room_id=${roomId}${after ? `&after=${after}` : ''}`);
      if (!Array.isArray(d)) return;
      if (d.length) {
        lastIdRef.current = d.reduce((mx, m) => Math.max(mx, m.id), lastIdRef.current);
        setMessages((prev) => {
          const have = new Set(prev.map((m) => m.id));
          const fresh = d.filter((m) => !have.has(m.id));
          return fresh.length ? [...prev, ...fresh] : prev;
        });
        if (first || nearBottom()) requestAnimationFrame(() => scrollEnd(!first));
        else setShowJump(true);
      }
      setMsgErr('');
    } catch (e: any) {
      if (first) setMsgErr(e.message || 'Could not load messages');
    } finally {
      if (first) setLoadingMsgs(false);
    }
  };

  useEffect(() => {
    if (!activeId || !profile) return;
    lastIdRef.current = 0;
    setMessages([]);
    setShowJump(false);
    setLoadingMsgs(true);
    setMsgErr('');
    loadMessages(activeId, 0, true);
    const t = setInterval(() => loadMessages(activeId, lastIdRef.current), 4500);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeId, profile]);

  /* ----- actions ----- */
  const act = async (payload: any) => {
    if (!profile) throw new Error('No chat identity');
    return apiFetch('/api/chat-groups', { method: 'POST', body: JSON.stringify({ ...payload, profile_id: profile.id, username: profile.username }) });
  };

  const send = async () => {
    const body = text.trim();
    if (!body || !activeId || sending) return;
    setSending(true); setSendErr('');
    try {
      const row = await act({ action: 'send', room_id: activeId, body, kind: 'text' });
      setMessages((prev) => (prev.some((m) => m.id === row.id) ? prev : [...prev, row]));
      setText('');
      if (inputRef.current) inputRef.current.style.height = 'auto';
      requestAnimationFrame(() => scrollEnd(true));
      loadRooms();
    } catch (e: any) {
      setSendErr(e.message || 'Send failed');
    } finally {
      setSending(false);
    }
  };

  const shareAlert = async (a: any) => {
    setAlertOpen(false); setSending(true); setSendErr('');
    try {
      const row = await act({
        action: 'send', room_id: activeId, kind: 'alert', alert_id: a.id,
        alert_snapshot: { id: a.id, child_name: a.child_name, age: a.age, state: a.state, case_code: a.case_code, location: a.last_seen_location, status: a.status },
      });
      setMessages((prev) => (prev.some((m) => m.id === row.id) ? prev : [...prev, row]));
      requestAnimationFrame(() => scrollEnd(true));
      loadRooms();
    } catch (e: any) {
      setSendErr(e.message || 'Could not share alert');
    } finally {
      setSending(false);
    }
  };

  const toggleJoin = async () => {
    if (!activeRoom) return;
    try {
      await act({ action: activeRoom.joined ? 'leave' : 'join', room_id: activeRoom.id });
      await loadRooms();
    } catch (e: any) {
      setSendErr(e.message || 'Membership change failed');
    }
  };

  const openMembers = async () => {
    if (!activeRoom) return;
    setMembersOpen(true);
    try {
      const d = await apiFetch<any[]>(`/api/chat-groups?action=members&room_id=${activeRoom.id}`);
      setMembers(Array.isArray(d) ? d : []);
    } catch { setMembers([]); }
  };

  const createGroup = async () => {
    if (gName.trim().length < 3) return;
    setCreating(true);
    try {
      const room = await act({ action: 'create', name: gName.trim(), description: gDesc.trim() });
      setCreateOpen(false); setGName(''); setGDesc('');
      await loadRooms();
      setActiveId(room.id);
      setView('thread');
    } catch (e: any) {
      setSendErr(e.message || 'Could not create group');
    } finally {
      setCreating(false);
    }
  };

  const openAlerts = async () => {
    setAlertOpen(true);
    if (!alerts.length) {
      try {
        const d = await apiFetch<any[]>('/api/alerts?status=active');
        setAlerts(Array.isArray(d) ? d : []);
      } catch { setAlerts([]); }
    }
  };

  const onInput = (el: HTMLTextAreaElement) => {
    setText(el.value);
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
  };

  /* ------------- identity gate -------------
     Without a verified handle, show the onboarding flow inside the same full-screen shell. */
  if (!profile) {
    return (
      <div className="chat-full relative flex flex-col overflow-hidden bg-ink text-slate-200">
        <MiniHeader title="Watch Chat" subtitle="community coordination grid" onBack={() => (window.history.length > 1 ? navigate(-1) : navigate('/'))} theme={theme} onToggleTheme={toggleTheme} />
        <div className="flex-1 overflow-y-auto overscroll-contain">
          <ChatOnboard onDone={(p) => { saveChatProfile(p); setProfile(p); }} />
        </div>
      </div>
    );
  }

  const joined = !!activeRoom?.joined;
  const systemMsg = (m: any) => m.kind === 'system';

  return (
    <div className="chat-full relative flex overflow-hidden bg-ink text-slate-200">
      {/* ================= ROOMS PANE ================= */}
      <aside className={`${view === 'thread' ? 'hidden md:flex' : 'flex'} w-full shrink-0 flex-col border-r border-line bg-panel/40 md:w-80 lg:w-96`}>
        <MiniHeader
          title="Watch Chat"
          subtitle={`@${profile.username} \u00b7 ${rooms.length} rooms live`}
          onBack={() => (window.history.length > 1 ? navigate(-1) : navigate('/'))}
          theme={theme}
          onToggleTheme={toggleTheme}
          extra={
            <button onClick={() => setCreateOpen(true)} title="Create a group"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-line bg-panel text-slate-300 transition hover:border-emerald-500/40 hover:text-emerald-300">
              <Plus className="h-4 w-4" />
            </button>
          }
        />

        <div className="shrink-0 border-b border-line/60 p-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search rooms and groups\u2026"
              className="w-full rounded-xl border border-line bg-ink/50 py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-slate-600 focus:border-amber-500/40 focus:outline-none" />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain">
          {loadingRooms && (
            <div className="space-y-2 p-3">
              {[0, 1, 2, 3].map((i) => <div key={i} className="h-16 animate-pulse rounded-2xl bg-line/50" />)}
            </div>
          )}
          {roomsErr && <div className="m-3 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-300">{roomsErr}</div>}

          {!loadingRooms && !roomsErr && filtered.length === 0 && (
            <div className="p-6 text-center text-sm text-slate-500">No rooms match \u201C{search}\u201D</div>
          )}

          {officialRooms.length > 0 && <PaneLabel label="Official rooms" />}
          {officialRooms.map((r) => <RoomRow key={r.id} room={r} active={r.id === activeId} onPick={() => { setActiveId(r.id); setView('thread'); }} />)}
          {groupRooms.length > 0 && <PaneLabel label="Community groups" />}
          {groupRooms.map((r) => <RoomRow key={r.id} room={r} active={r.id === activeId} onPick={() => { setActiveId(r.id); setView('thread'); }} />)}
        </div>

        <div className="shrink-0 border-t border-line/60 px-4 py-3 text-center text-[10px] text-slate-500">
          <Lock className="mr-1 inline h-3 w-3 text-mint" /> AI-moderated \u00b7 links & money requests blocked \u00b7 72h purge-ready
        </div>
      </aside>

      {/* ================= THREAD PANE ================= */}
      <section className={`${view === 'rooms' ? 'hidden md:flex' : 'flex'} min-w-0 flex-1 flex-col`}>
        {/* thread header */}
        <div className="flex h-14 shrink-0 items-center gap-3 border-b border-line/70 bg-panel/95 px-3 backdrop-blur sm:px-4">
          <button onClick={() => setView('rooms')} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-line bg-panel text-slate-300 transition hover:text-white md:hidden" aria-label="Rooms">
            <ArrowLeft className="h-4 w-4" />
          </button>
          {activeRoom ? (
            <>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-amber-500/25 bg-amber-500/10">
                <RoomIcon name={activeRoom.icon} className="h-4 w-4 text-amber-300" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <h2 className="truncate font-display text-sm font-bold text-white">{activeRoom.name}</h2>
                  {joined && <span className="flex shrink-0 items-center gap-0.5 rounded-full border border-mint/40 bg-mint/10 px-1.5 py-px text-[8px] font-bold tracking-widest text-mint"><Check className="h-2.5 w-2.5" /> JOINED</span>}
                </div>
                <p className="truncate text-[10px] text-slate-500">
                  {activeRoom.member_count} member{activeRoom.member_count === 1 ? '' : 's'}
                  {activeRoom.state ? ` \u00b7 ${activeRoom.state}` : ''} \u00b7 AI moderation on
                </p>
              </div>
              <button onClick={openMembers} title="Members" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-line bg-panel text-slate-300 transition hover:text-white">
                <Users2 className="h-4 w-4" />
              </button>
              <button onClick={toggleJoin}
                className={`hidden shrink-0 rounded-xl px-3.5 py-2 text-[11px] font-bold transition sm:block ${joined ? 'border border-line text-slate-400 hover:text-white' : 'bg-gradient-to-r from-emerald-500 to-teal-500 text-[#03211a]'}`}>
                {joined ? 'Leave' : 'Join'}
              </button>
            </>
          ) : (
            <div className="text-sm text-slate-500">Pick a room to open the channel</div>
          )}
        </div>

        {/* messages — everything reachable, first message included */}
        <div ref={listRef} onScroll={() => nearBottom() && setShowJump(false)} className="flex-1 overflow-y-auto overscroll-contain">
          <div className="mx-auto max-w-3xl space-y-3 px-3 py-4 sm:px-5">
            {activeRoom && (
              <div className="rounded-2xl border border-line bg-panel p-4">
                <div className="flex items-center gap-2 font-display text-sm font-bold text-white">
                  <RoomIcon name={activeRoom.icon} className="h-4 w-4 text-amber-300" /> {activeRoom.name}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-500">{activeRoom.description}</p>
                <p className="mt-2 flex flex-wrap items-center gap-2 text-[10px]">
                  <span className="flex items-center gap-1 font-semibold text-mint"><Lock className="h-3 w-3" /> Anonymity shielded</span>
                  <span className="text-slate-600">\u00b7</span>
                  <span className="text-slate-500">Post as <span className="font-mono font-semibold text-amber-300">@{profile.username}</span></span>
                </p>
              </div>
            )}

            {loadingMsgs && (
              <div className="space-y-3 pt-1">
                {[0, 1, 2].map((i) => <div key={i} className={`h-14 animate-pulse rounded-2xl bg-line/50 ${i % 2 ? 'ml-auto w-2/3' : 'w-3/4'}`} />)}
              </div>
            )}
            {msgErr && <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-300">{msgErr}</div>}
            {!loadingMsgs && !msgErr && activeRoom && messages.length === 0 && (
              <div className="rounded-2xl border border-dashed border-line p-6 text-center text-sm text-slate-500">
                <MessageSquare className="mx-auto mb-2 h-5 w-5 opacity-50" />
                No transmissions yet \u2014 open the channel.
              </div>
            )}

            {messages.map((m) => {
              if (systemMsg(m)) {
                return (
                  <div key={m.id} className="flex justify-center">
                    <div className="max-w-[92%] rounded-full border border-line bg-panel px-3.5 py-1.5 text-center text-[10px] font-medium text-slate-500">
                      {m.body}
                    </div>
                  </div>
                );
              }
              const mine = profile && m.username === profile.username;
              return (
                <div key={m.id} className={`flex gap-2.5 ${mine ? 'flex-row-reverse' : ''}`}>
                  {!mine && <Avatar name={m.username} />}
                  <div className={`max-w-[82%] sm:max-w-[72%] ${mine ? 'text-right' : ''}`}>
                    <div className={`mb-1 flex items-center gap-1.5 px-1 text-[10px] text-slate-500 ${mine ? 'justify-end' : ''}`}>
                      {!mine && <span className="font-semibold text-amber-300">@{m.username}</span>}
                      <span>{hhmm(m.created_at)}</span>
                      <span className="text-slate-600">\u00b7 {timeAgo(m.created_at)}</span>
                    </div>

                    {m.kind === 'alert' && m.alert_snapshot ? (
                      <Link to={`/alerts/${m.alert_snapshot.id || m.alert_id}`}
                        className="block overflow-hidden rounded-2xl border border-amber-500/30 bg-gradient-to-br from-amber-500/15 to-transparent text-left transition hover:border-amber-500/50">
                        <div className="flex items-center gap-2 border-b border-amber-500/20 bg-amber-500/10 px-3.5 py-2">
                          <Siren className="h-3.5 w-3.5 text-amber-300" />
                          <span className="text-[9px] font-bold uppercase tracking-[0.18em] text-amber-300">Shared an active alert</span>
                        </div>
                        <div className="px-3.5 py-2.5">
                          <div className="font-display text-sm font-bold text-white">{m.alert_snapshot.child_name}, {m.alert_snapshot.age}</div>
                          <div className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-400">
                            <MapPin className="h-3 w-3" /> {m.alert_snapshot.location}, {m.alert_snapshot.state}
                          </div>
                          <div className="mt-1 font-mono text-[10px] text-slate-500">{m.alert_snapshot.case_code}</div>
                        </div>
                      </Link>
                    ) : m.kind === 'image' && m.alert_snapshot?.url ? (
                      <img loading="lazy" decoding="async" src={m.alert_snapshot.url} alt="shared" className="max-h-64 rounded-2xl border border-line object-cover" />
                    ) : m.kind === 'audio' && m.alert_snapshot?.url ? (
                      <audio controls src={m.alert_snapshot.url} className="w-full max-w-xs" />
                    ) : m.kind === 'file' && m.alert_snapshot?.url ? (
                      <a href={m.alert_snapshot.url} target="_blank" rel="noreferrer" className="block rounded-2xl border border-line bg-panel2 px-4 py-3 text-xs font-semibold text-sky-300 underline">
                        {m.alert_snapshot.name || 'Attachment'}
                      </a>
                    ) : (
                      <div className={`whitespace-pre-wrap break-words rounded-2xl px-4 py-2.5 text-[13px] leading-relaxed ${
                        mine ? 'rounded-br-md bg-gradient-to-br from-amber-400 to-orange-500 text-[#1a1205]' : 'rounded-bl-md border border-line bg-panel2 text-slate-200'
                      }`}>
                        {m.body}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* jump pill */}
        {showJump && (
          <button onClick={() => scrollEnd(true)}
            className="absolute bottom-28 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-line bg-panel2 px-4 py-2 text-xs font-bold text-amber-300 shadow-xl shadow-black/40">
            \u2193 New messages
          </button>
        )}

        {/* composer */}
        <footer className="shrink-0 border-t border-line/70 bg-panel/95 backdrop-blur">
          <div className="mx-auto max-w-3xl px-3 pt-2 sm:px-5" style={{ paddingBottom: 'max(0.65rem, env(safe-area-inset-bottom))' }}>
            {sendErr && (
              <div className="mb-2 flex items-start justify-between gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-[11px] text-red-300">
                <span>{sendErr}</span>
                <button onClick={() => setSendErr('')} className="shrink-0 text-slate-400 hover:text-white"><X className="h-3.5 w-3.5" /></button>
              </div>
            )}
            <div className="flex items-end gap-2">
              <button onClick={openAlerts} title="Share an active alert" disabled={!activeRoom}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-line bg-panel text-amber-300 transition hover:border-amber-500/40 disabled:opacity-40">
                <Siren className="h-4.5 w-4.5 h-5 w-5" />
              </button>
              <textarea
                ref={inputRef}
                value={text}
                onChange={(e) => onInput(e.target)}
                onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }}
                rows={1}
                maxLength={500}
                disabled={!activeRoom}
                placeholder={activeRoom ? `Message ${activeRoom.name}\u2026` : 'Pick a room first\u2026'}
                className="max-h-[120px] w-full flex-1 resize-none rounded-2xl border border-line bg-ink/50 px-4 py-3 text-[13px] leading-relaxed text-white placeholder:text-slate-600 focus:border-amber-500/40 focus:outline-none disabled:opacity-50"
              />
              <button onClick={send} disabled={sending || !text.trim() || !activeRoom}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-[#1a1205] shadow-[0_4px_18px_rgba(255,176,32,0.4)] transition hover:brightness-110 disabled:opacity-40 disabled:shadow-none"
                aria-label="Send">
                {sending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5" />}
              </button>
            </div>
            <div className="mt-1.5 flex items-center justify-between px-1 text-[9px] text-slate-600">
              <span>Enter to send \u00b7 Shift+Enter newline \u00b7 {text.length}/500</span>
              <span className="flex items-center gap-1"><Lock className="h-2.5 w-2.5 text-mint" /> moderated by the fake-news filter</span>
            </div>
          </div>
        </footer>
      </section>

      {/* ================= MODALS ================= */}
      {membersOpen && activeRoom && (
        <Modal onClose={() => setMembersOpen(false)} title={`Members \u00b7 ${activeRoom.name}`}>
          {members.length === 0 && <div className="py-6 text-center text-xs text-slate-500"><Loader2 className="mx-auto h-4 w-4 animate-spin" /></div>}
          <div className="max-h-80 space-y-2 overflow-y-auto">
            {members.map((m) => {
              const p = m.profile;
              const name = p?.username || 'unknown';
              return (
                <div key={m.profile_id} className="flex items-center gap-3 rounded-xl border border-line bg-ink/40 px-3 py-2.5">
                  <Avatar name={name} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-mono text-xs font-bold text-white">@{name}</div>
                    <div className="text-[10px] text-slate-500">{p?.auth_method === 'google' ? 'Google-verified' : 'Phone-verified'} \u00b7 joined {timeAgo(m.joined_at)}</div>
                  </div>
                  {m.role === 'owner' && <span className="flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-[9px] font-bold text-amber-300"><BadgeCheck className="h-2.5 w-2.5" /> OWNER</span>}
                </div>
              );
            })}
          </div>
        </Modal>
      )}

      {createOpen && (
        <Modal onClose={() => setCreateOpen(false)} title="Start a watch group">
          <div className="space-y-3">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-300">Group name</label>
              <input value={gName} onChange={(e) => setGName(e.target.value.slice(0, 40))} placeholder="e.g. Surulere Night Watch"
                className="w-full rounded-xl border border-line bg-ink/60 px-4 py-3 text-sm text-white placeholder:text-slate-600 focus:border-amber-500/50 focus:outline-none" />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-300">What is it for?</label>
              <textarea value={gDesc} onChange={(e) => setGDesc(e.target.value.slice(0, 180))} rows={2}
                placeholder="Estate watch, park volunteers, school-run buddies\u2026"
                className="w-full rounded-xl border border-line bg-ink/60 px-4 py-3 text-sm text-white placeholder:text-slate-600 focus:border-amber-500/50 focus:outline-none" />
            </div>
            <button onClick={createGroup} disabled={creating || gName.trim().length < 3}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 py-3 text-sm font-bold text-[#03211a] transition hover:brightness-110 disabled:opacity-40">
              {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Create group
            </button>
          </div>
        </Modal>
      )}

      {alertOpen && (
        <Modal onClose={() => setAlertOpen(false)} title="Share an active alert">
          <div className="max-h-96 space-y-2 overflow-y-auto">
            {alerts.length === 0 && <div className="py-6 text-center text-xs text-slate-500"><Loader2 className="mx-auto h-4 w-4 animate-spin" /></div>}
            {alerts.map((a) => (
              <button key={a.id} onClick={() => shareAlert(a)}
                className="flex w-full items-center gap-3 rounded-xl border border-line bg-ink/40 p-3 text-left transition hover:border-amber-500/40">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-amber-500/25 bg-amber-500/10">
                  <Siren className="h-4 w-4 text-amber-300" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-white">{a.child_name}, {a.age}</span>
                  <span className="block truncate text-[11px] text-slate-500">{a.last_seen_location}, {a.state} \u00b7 {a.case_code}</span>
                </span>
              </button>
            ))}
          </div>
        </Modal>
      )}
    </div>
  );
}

/* ---------------- small pieces ---------------- */

function MiniHeader({ title, subtitle, onBack, theme, onToggleTheme, extra }: any) {
  return (
    <div className="flex h-14 shrink-0 items-center gap-3 border-b border-line/70 bg-panel/95 px-3 backdrop-blur sm:px-4" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
      <button onClick={onBack} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-line bg-panel text-slate-300 transition hover:text-white" aria-label="Back">
        <ArrowLeft className="h-4 w-4" />
      </button>
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-teal-600 shadow-[0_0_18px_rgba(45,212,167,0.3)]">
        <MessageSquare className="h-4 w-4 text-[#03211a]" />
      </span>
      <div className="min-w-0 flex-1">
        <h1 className="truncate font-display text-sm font-bold text-white">{title}</h1>
        <p className="truncate text-[10px] text-slate-500">{subtitle}</p>
      </div>
      {extra}
      <button onClick={onToggleTheme} title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-line bg-panel text-slate-300 transition hover:border-amber-500/40 hover:text-amber-300">
        {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
      </button>
    </div>
  );
}

function PaneLabel({ label }: { label: string }) {
  return <div className="px-4 pb-1.5 pt-4 text-[9px] font-bold uppercase tracking-[0.2em] text-slate-600">{label}</div>;
}

function RoomRow({ room, active, onPick }: any) {
  const joined = !!room.joined;
  const last = room.last;
  return (
    <button onClick={onPick}
      className={`group flex w-full items-center gap-3 border-b border-line/40 px-4 py-3.5 text-left transition ${active ? 'bg-amber-500/10' : 'hover:bg-white/[0.03]'}`}>
      <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border ${active ? 'border-amber-500/40 bg-amber-500/15' : 'border-line bg-panel2'}`}>
        <RoomIcon name={room.icon} className={`h-5 w-5 ${active ? 'text-amber-300' : 'text-slate-400'}`} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className={`truncate text-sm font-semibold ${active ? 'text-amber-200' : 'text-white'}`}>{room.name}</span>
          {joined && <Check className="h-3 w-3 shrink-0 text-mint" />}
        </span>
        <span className="mt-0.5 block truncate text-[11px] text-slate-500">
          {last ? <>{last.kind === 'system' ? '' : <span className="text-slate-400">@{last.username}: </span>}{last.body || 'shared an alert'}</> : room.description}
        </span>
      </span>
      <span className="flex shrink-0 flex-col items-end gap-1">
        {last && <span className="text-[9px] text-slate-600">{timeAgo(last.created_at)}</span>}
        <span className="rounded-full border border-line bg-ink/50 px-1.5 py-px text-[9px] font-semibold text-slate-500">{room.member_count}</span>
      </span>
    </button>
  );
}

function Modal({ children, title, onClose }: any) {
  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/60 p-0 backdrop-blur-sm sm:items-center sm:p-4" onClick={onClose}>
      <div className="w-full max-w-md rounded-t-3xl border border-line bg-panel2 p-5 shadow-2xl sm:rounded-3xl" onClick={(e) => e.stopPropagation()}
        style={{ paddingBottom: 'max(1.25rem, env(safe-area-inset-bottom))' }}>
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-display text-base font-bold text-white">{title}</h3>
          <button onClick={onClose} className="flex h-8 w-8 items-center justify-center rounded-lg border border-line text-slate-400 transition hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
