import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Bell, ChevronRight, Hash, MapPin, MessageSquare, Radio } from 'lucide-react';
import { avatarStyle, compact, initials, timeAgo, victimPhoto } from '../lib/format';
import { RISK_COLORS } from '../lib/data';

export interface AlertRow {
  id: number;
  case_code: string;
  child_name: string;
  age: number;
  gender: string;
  description: string;
  last_seen_location: string;
  state: string;
  status: string;
  risk_level: string;
  agency?: string;
  created_at: string;
  sms_delivered: number;
  ussd_sessions: number;
  radio_stations: number;
  push_delivered: number;
}

const channelIcons = [
  { icon: MessageSquare, key: 'sms_delivered', label: 'SMS' },
  { icon: Hash, key: 'ussd_sessions', label: 'USSD' },
  { icon: Radio, key: 'radio_stations', label: 'Radio' },
  { icon: Bell, key: 'push_delivered', label: 'Push' },
] as const;

export default function AlertCard({ alert, index = 0 }: { alert: AlertRow; index?: number }) {
  const found = alert.status === 'found';
  const cancelled = alert.status === 'cancelled';
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: Math.min(index * 0.05, 0.4) }}
    >
      <Link
        to={`/alerts/${alert.id}`}
        className={`group relative block overflow-hidden rounded-2xl border p-5 transition-all duration-300 hover:-translate-y-0.5 ${
          found
            ? 'border-mint/20 bg-panel hover:border-mint/50 hover:shadow-[0_0_40px_rgba(45,212,167,0.08)]'
            : 'border-line bg-panel hover:border-amber-500/40 hover:shadow-[0_0_40px_rgba(255,176,32,0.07)]'
        }`}
      >
        <div className="flex items-start gap-4">
          <div className="relative shrink-0">
            {victimPhoto(alert) ? (
              <img src={victimPhoto(alert)!} alt={alert.child_name} className="h-14 w-14 rounded-2xl object-cover ring-1 ring-white/20" loading="lazy" />
            ) : (
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl font-display text-lg font-bold text-[#ffffff]/95" style={avatarStyle(alert.child_name)}>
                {initials(alert.child_name)}
              </div>
            )}
            <span
              className={`absolute -bottom-1 -right-1 h-3.5 w-3.5 rounded-full border-2 border-panel ${found ? 'bg-mint' : cancelled ? 'bg-slate-500' : 'bg-amberx blink'}`}
            />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-display text-[15px] font-bold text-white">{alert.child_name}</h3>
              {alert.age > 17 && <span className="rounded border border-violet-500/40 bg-violet-500/10 px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-wider text-violet-300" title="Endangered adult broadcast class">At-risk adult</span>}
              <span className="text-xs text-slate-500">{alert.age} yrs · {alert.gender === 'F' ? 'Female' : 'Male'}</span>
              {(alert.agency || '').includes('Citizen Intake') && (
                <span className="rounded-md border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 text-[9px] font-bold tracking-widest text-emerald-300" title="Auto-verified citizen intake">
                  COMMUNITY
                </span>
              )}
              <span className={`ml-auto rounded-md border px-2 py-0.5 text-[9px] font-bold tracking-widest ${found ? 'border-mint/30 bg-mint/10 text-mint' : cancelled ? 'border-slate-500/40 bg-slate-500/10 text-slate-400' : 'border-amber-500/30 bg-amber-500/10 text-amber-300'}`}>
                {alert.status.toUpperCase()}
              </span>
            </div>
            <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-400">
              <MapPin className="h-3 w-3 text-slate-500" />
              <span className="truncate">{alert.last_seen_location}, {alert.state}</span>
              <span className="text-slate-600">·</span>
              <span className="whitespace-nowrap text-slate-500">{timeAgo(alert.created_at)}</span>
            </div>
            <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-500">{alert.description}</p>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-line/60 pt-3">
          <div className="flex items-center gap-3">
            {channelIcons.map(({ icon: Icon, key, label }) => (
              <span key={key} className="flex items-center gap-1 text-[10px] text-slate-500" title={`${label}: ${compact((alert as any)[key])}`}>
                <Icon className="h-3 w-3 text-slate-600" />
                {label === 'Radio' ? `${(alert as any)[key]}` : compact((alert as any)[key])}
              </span>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <span className={`rounded border px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider ${RISK_COLORS[alert.risk_level] || RISK_COLORS.high}`}>{alert.risk_level}</span>
            <span className="font-mono text-[10px] text-slate-600">{alert.case_code}</span>
            <ChevronRight className={`h-4 w-4 transition-transform group-hover:translate-x-0.5 ${found ? 'text-mint' : cancelled ? 'text-slate-500' : 'text-amberx'}`} />
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
