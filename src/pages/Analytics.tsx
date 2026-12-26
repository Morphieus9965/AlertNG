import { useEffect, useState } from 'react';
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { Activity, BadgeCheck, Bell, Download, Eye, Gauge, Hash, Loader2, MapPin, MessageSquare, Radio, ShieldAlert, Siren, Timer, TrendingUp, Trophy, Waypoints } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { compact } from '../lib/format';
import Stat from '../components/Stat';

const tooltipStyle = {
  contentStyle: { background: 'var(--c-panel2)', border: '1px solid var(--c-line)', borderRadius: 12, fontSize: 12, color: 'var(--c-hi)' },
  labelStyle: { color: '#ffb020', fontWeight: 700, marginBottom: 4 },
  itemStyle: { padding: 0 },
  cursor: { fill: 'rgba(255,176,32,0.06)' },
};

const PIE_COLORS = ['#ffb020', '#2dd4a7', '#a78bfa', '#38bdf8'];
const CHANNEL_ICONS: Record<string, any> = { sms: MessageSquare, ussd: Hash, push: Bell, radio: Radio };

export default function Analytics() {
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    apiFetch('/api/stats').then(setData).catch((e) => setError(e.message || 'Stats unavailable'));
  }, []);

  if (error) {
    return <div className="mx-auto max-w-3xl px-4 pt-40 text-center text-sm text-red-300">{error}</div>;
  }
  if (!data) {
    return <div className="flex min-h-[70vh] items-center justify-center pt-24"><Loader2 className="h-8 w-8 animate-spin text-amberx" /></div>;
  }

  const k = data.kpis;
  const funnelColors: Record<string, string> = { Submitted: '#64748b', 'Pending review': '#ffb020', Verified: '#2dd4a7', Decisive: '#38bdf8', 'Hoax blocked': '#f87171' };

  const downloadCsv = (name: string, rows: (string | number)[][]) => {
    const csv = rows.map((r) => r.map((c) => `"${String(c).replaceAll('"', '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportCases = () => downloadCsv(
    'alertng-cases-by-state.csv',
    [['state', 'cases', 'active', 'found'], ...data.byState.map((s: any) => [s.state, s.total, s.active, s.found])]
  );

  const exportPulse = () => downloadCsv(
    'alertng-14d-pulse.csv',
    [['date', 'alerts_issued', 'citizen_tips'], ...data.days.map((d: any) => [d.key, d.alerts, d.tips])]
  );

  const corridors = [
    { route: 'Lagos → Seme → Cotonou', code: 'T-3', conf: 0.81, note: 'Academy-front lures; west-coast crossing attempts cluster within 72h of FCT/Lagos abductions.', tone: 'text-red-300 border-red-500/30 bg-red-500/5' },
    { route: 'Abuja → Kaduna → Kano axis', code: 'T-7', conf: 0.66, note: 'Motor-park movement; cloned-plate vehicles favoured on the Abuja–Kaduna expressway.', tone: 'text-amber-300 border-amber-500/30 bg-amber-500/5' },
    { route: 'Onitsha → Niger Bridge → Asaba', code: 'S-2', conf: 0.58, note: 'Market-adjacent lures moving west across the bridge within 24h windows.', tone: 'text-sky-300 border-sky-500/30 bg-sky-500/5' },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 pb-24 pt-32 sm:px-6">
      <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.25em] text-amberx"><Activity className="h-3.5 w-3.5" /> National intelligence</div>
      <h1 className="mt-2 font-display text-3xl font-bold text-white sm:text-4xl">Grid Analytics</h1>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <p className="mt-2 max-w-2xl text-sm text-slate-400">
          Operational pulse of the missing-persons network — the same B2G intelligence layer that funds the platform through government analytics partnerships.
        </p>
        <div className="flex gap-2">
          <button onClick={exportCases} className="flex items-center gap-1.5 rounded-lg border border-line bg-panel px-3.5 py-2 text-[11px] font-semibold text-slate-300 transition hover:border-amber-500/40 hover:text-amber-300">
            <Download className="h-3.5 w-3.5" /> Cases CSV
          </button>
          <button onClick={exportPulse} className="flex items-center gap-1.5 rounded-lg border border-line bg-panel px-3.5 py-2 text-[11px] font-semibold text-slate-300 transition hover:border-amber-500/40 hover:text-amber-300">
            <Download className="h-3.5 w-3.5" /> Pulse CSV
          </button>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat value={k.active} label="Active alerts" accent="amber" icon={<Siren className="h-4 w-4" />} compactFmt={false} />
        <Stat value={k.found} label={`Recovered · ${k.foundRate}% rate`} accent="mint" icon={<BadgeCheck className="h-4 w-4" />} compactFmt={false} />
        <Stat value={k.hoaxBlocked} label="Hoaxes blocked" accent="red" icon={<ShieldAlert className="h-4 w-4" />} compactFmt={false} />
        <Stat value={k.totalMessages} label="Messages delivered" accent="sky" icon={<MessageSquare className="h-4 w-4" />} />
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat value={k.tips} label="Citizen tips filed" accent="amber" icon={<Eye className="h-4 w-4" />} compactFmt={false} />
        <Stat value={k.avgLatency} label="Avg blast latency (ms)" accent="mint" icon={<Gauge className="h-4 w-4" />} compactFmt={false} />
        <Stat value={Math.round(k.avgFirstTipHours * 60)} label="First tip (min, avg)" accent="sky" icon={<Timer className="h-4 w-4" />} compactFmt={false} />
        <Stat value={k.statesCovered} label="States covered" accent="red" icon={<MapPin className="h-4 w-4" />} compactFmt={false} />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        {/* daily activity */}
        <div className="rounded-2xl border border-line bg-panel p-5">
          <h3 className="font-display text-sm font-bold text-white">14-day pulse — alerts vs tips</h3>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.days} margin={{ top: 4, right: 8, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="gTips" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#2dd4a7" stopOpacity={0.5} />
                    <stop offset="100%" stopColor="#2dd4a7" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gAlerts" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#ffb020" stopOpacity={0.5} />
                    <stop offset="100%" stopColor="#ffb020" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="var(--c-line)" strokeDasharray="3 6" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: 'var(--c-tick)', fontSize: 10 }} axisLine={{ stroke: 'var(--c-line)' }} tickLine={false} interval={2} />
                <YAxis tick={{ fill: 'var(--c-tick)', fontSize: 10 }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip {...tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: 11, color: '#94a3b8' }} />
                <Area type="monotone" dataKey="tips" stroke="#2dd4a7" strokeWidth={2} fill="url(#gTips)" name="Citizen tips" />
                <Area type="monotone" dataKey="alerts" stroke="#ffb020" strokeWidth={2} fill="url(#gAlerts)" name="Alerts issued" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* by state */}
        <div className="rounded-2xl border border-line bg-panel p-5">
          <h3 className="font-display text-sm font-bold text-white">Cases by state — trafficking corridor heat</h3>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.byState} margin={{ top: 4, right: 8, left: -22, bottom: 0 }}>
                <CartesianGrid stroke="var(--c-line)" strokeDasharray="3 6" vertical={false} />
                <XAxis dataKey="state" tick={{ fill: 'var(--c-tick)', fontSize: 9 }} axisLine={{ stroke: 'var(--c-line)' }} tickLine={false} angle={-28} textAnchor="end" height={52} interval={0} />
                <YAxis tick={{ fill: 'var(--c-tick)', fontSize: 10 }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip {...tooltipStyle} />
                <Bar dataKey="total" name="Cases" radius={[5, 5, 0, 0]}>
                  {data.byState.map((s: any, i: number) => (
                    <Cell key={s.state} fill={s.active > 0 ? '#ffb020' : '#2dd4a7'} opacity={1 - i * 0.05} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* channels */}
        <div className="rounded-2xl border border-line bg-panel p-5">
          <h3 className="font-display text-sm font-bold text-white">Distribution throughput by channel</h3>
          <div className="mt-2 flex flex-wrap items-center gap-4">
            <div className="h-56 w-full sm:w-56">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={data.channels} dataKey="value" nameKey="channel" innerRadius={52} outerRadius={82} paddingAngle={3} stroke="none">
                    {data.channels.map((_c: any, i: number) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                  </Pie>
                  <Tooltip {...tooltipStyle} formatter={(v: any) => compact(Number(v))} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex-1 space-y-3">
              {data.channels.map((c: any, i: number) => {
                const Icon = CHANNEL_ICONS[c.key] || Radio;
                return (
                  <div key={c.key} className="flex items-center gap-3">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-line" style={{ color: PIE_COLORS[i] }}><Icon className="h-4 w-4" /></span>
                    <div className="flex-1">
                      <div className="text-xs font-semibold text-white">{c.channel}</div>
                      <div className="text-[10px] text-slate-500">{compact(c.value)} delivered</div>
                    </div>
                    <span className="h-2 w-2 rounded-full" style={{ background: PIE_COLORS[i] }} />
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* funnel */}
        <div className="rounded-2xl border border-line bg-panel p-5">
          <h3 className="font-display text-sm font-bold text-white">Fake-news filter funnel</h3>
          <div className="mt-4 h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.funnel} layout="vertical" margin={{ top: 0, right: 16, left: 30, bottom: 0 }}>
                <CartesianGrid stroke="var(--c-line)" strokeDasharray="3 6" horizontal={false} />
                <XAxis type="number" tick={{ fill: 'var(--c-tick)', fontSize: 10 }} axisLine={false} tickLine={false} allowDecimals={false} />
                <YAxis type="category" dataKey="name" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} width={96} />
                <Tooltip {...tooltipStyle} />
                <Bar dataKey="value" name="Reports" radius={[0, 5, 5, 0]}>
                  {data.funnel.map((f: any) => <Cell key={f.name} fill={funnelColors[f.name] || '#64748b'} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* corridor intelligence */}
      <div className="mt-8 rounded-2xl border border-line bg-panel">
        <div className="flex items-center gap-2 border-b border-line bg-ink/40 px-5 py-3.5">
          <Waypoints className="h-4 w-4 text-amberx" />
          <h3 className="font-display text-sm font-bold text-white">Corridor intelligence — predictive trafficking routes</h3>
          <span className="ml-auto flex items-center gap-1.5 text-[10px] uppercase tracking-widest text-slate-600"><TrendingUp className="h-3 w-3 text-mint" /> model v3 · trained on after-action reviews</span>
        </div>
        <div className="grid gap-3 p-5 md:grid-cols-3">
          {corridors.map((c) => (
            <div key={c.code} className={`rounded-2xl border p-4 ${c.tone}`}>
              <div className="flex items-center justify-between">
                <span className="rounded bg-ink/60 px-1.5 py-0.5 font-mono text-[10px] font-bold">{c.code}</span>
                <span className="font-mono text-sm font-bold">{(c.conf * 100).toFixed(0)}%</span>
              </div>
              <div className="mt-2.5 text-sm font-semibold text-white">{c.route}</div>
              <div className="mt-1.5 text-[10px] leading-relaxed opacity-80">{c.note}</div>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-ink/60">
                <div className="h-full rounded-full bg-current opacity-70" style={{ width: `${c.conf * 100}%` }} />
              </div>
              <div className="mt-1.5 text-[9px] uppercase tracking-widest opacity-60">likelihood of attempted movement</div>
            </div>
          ))}
        </div>
      </div>

      {/* hero badges */}
      <div className="mt-8 overflow-hidden rounded-2xl border border-line bg-panel">
        <div className="flex items-center gap-2 border-b border-line bg-ink/40 px-5 py-3.5">
          <Trophy className="h-4 w-4 text-amberx" />
          <h3 className="font-display text-sm font-bold text-white">Hero Badge leaderboard</h3>
          <span className="ml-auto text-[10px] uppercase tracking-widest text-slate-600">identities anonymized by design</span>
        </div>
        <div className="divide-y divide-line/60">
          {data.badges.map((b: any, i: number) => (
            <div key={b.id} className="flex items-center gap-4 px-5 py-3.5">
              <span className={`flex h-8 w-8 items-center justify-center rounded-lg font-display text-xs font-bold ${i === 0 ? 'bg-amber-500/20 text-amber-300' : i === 1 ? 'bg-slate-400/15 text-slate-300' : i === 2 ? 'bg-orange-900/30 text-orange-300' : 'bg-line/50 text-slate-500'}`}>
                {i + 1}
              </span>
              <div className="flex-1">
                <div className="text-sm font-semibold text-white">{b.codename}</div>
                <div className="text-[10px] text-slate-500">{b.state}</div>
              </div>
              <div className="text-right text-xs">
                <div className="text-slate-300">{b.tips} tips · <span className="font-semibold text-mint">{b.decisive} decisive</span></div>
                <div className={`mt-0.5 inline-block rounded px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider ${b.badge_level === 'Platinum' ? 'bg-cyan-500/10 text-cyan-300' : b.badge_level === 'Gold' ? 'bg-amber-500/10 text-amber-300' : 'bg-slate-500/10 text-slate-400'}`}>{b.badge_level}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
