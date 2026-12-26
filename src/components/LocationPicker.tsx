import { useState } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { Crosshair, LocateFixed, Loader2, MapPin, X } from 'lucide-react';

export interface GeoFix {
  lat: number;
  lng: number;
  acc?: number;
  src: 'gps' | 'map';
}

function ClickHandler({ onPick }: { onPick: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(e) {
      onPick(Number(e.latlng.lat.toFixed(5)), Number(e.latlng.lng.toFixed(5)));
    },
  });
  return null;
}

const pinIcon = L.divIcon({
  className: '',
  html: '<div class="mk"><span></span></div>',
  iconSize: [16, 16],
  iconAnchor: [8, 8],
});

/** Choose a location two ways: precise device GPS, or tap-to-drop a pin on the map. */
export default function LocationPicker({ value, onChange, compact = false }: {
  value: GeoFix | null;
  onChange: (g: GeoFix | null) => void;
  compact?: boolean;
}) {
  const [mode, setMode] = useState<'gps' | 'map'>('gps');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const useGps = () => {
    setErr('');
    if (!navigator.geolocation) { setErr('Geolocation not supported \u2014 use the map instead'); setMode('map'); return; }
    setBusy(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        onChange({
          lat: Number(pos.coords.latitude.toFixed(5)),
          lng: Number(pos.coords.longitude.toFixed(5)),
          acc: Math.round(pos.coords.accuracy),
          src: 'gps',
        });
        setBusy(false);
      },
      () => { setErr('GPS permission denied \u2014 drop a pin on the map instead'); setMode('map'); setBusy(false); },
      { enableHighAccuracy: true, timeout: 12000 }
    );
  };

  return (
    <div>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setMode('gps')}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-[11px] font-semibold transition ${mode === 'gps' ? 'border-amber-500/50 bg-amber-500/10 text-amber-300' : 'border-line text-slate-400 hover:text-white'}`}
        >
          <LocateFixed className="h-3.5 w-3.5" /> Use my precise location
        </button>
        <button
          type="button"
          onClick={() => setMode('map')}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-[11px] font-semibold transition ${mode === 'map' ? 'border-amber-500/50 bg-amber-500/10 text-amber-300' : 'border-line text-slate-400 hover:text-white'}`}
        >
          <MapPin className="h-3.5 w-3.5" /> Choose on map
        </button>
      </div>

      <div className="mt-2.5">
        {mode === 'gps' ? (
          value && value.src === 'gps' ? null : (
            <button type="button" onClick={useGps} disabled={busy}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-mint/40 bg-mint/5 py-3.5 text-xs font-semibold text-mint transition hover:bg-mint/10 disabled:opacity-50">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Crosshair className="h-4 w-4" />}
              {busy ? 'Acquiring satellite lock\u2026' : 'Tag my current GPS position'}
            </button>
          )
        ) : (
          <div className="relative overflow-hidden rounded-xl border border-line" style={{ height: compact ? 200 : 240 }}>
            <MapContainer center={value ? [value.lat, value.lng] : [9.1, 8.4]} zoom={value ? 13 : 5} style={{ height: '100%', width: '100%' }} scrollWheelZoom={false} zoomControl={false} attributionControl={false}>
              <TileLayer url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png" />
              <ClickHandler onPick={(lat, lng) => { onChange({ lat, lng, src: 'map' }); setErr(''); }} />
              {value && <Marker position={[value.lat, value.lng]} icon={pinIcon} />}
            </MapContainer>
            <div className="pointer-events-none absolute inset-x-0 top-0 z-[500] bg-gradient-to-b from-ink/90 to-transparent px-3 pb-4 pt-2 text-center text-[10px] font-semibold text-sky-200">
              Tap anywhere on the map to drop the incident pin
            </div>
          </div>
        )}
      </div>

      {value && (
        <div className="mt-2.5 flex items-center gap-2 rounded-xl border border-mint/30 bg-mint/5 px-3 py-2.5">
          <LocateFixed className="h-4 w-4 shrink-0 text-mint" />
          <span className="font-mono text-[11px] font-semibold text-mint">{value.lat}, {value.lng}</span>
          <span className="text-[10px] text-slate-500">
            {value.src === 'gps' ? `GPS \u00b1${value.acc}m` : 'map pin'}
          </span>
          <button type="button" onClick={() => onChange(null)} className="ml-auto text-slate-500 transition hover:text-red-300" title="Clear location">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
      {err && <div className="mt-1.5 text-[10px] text-amber-300">{err}</div>}
    </div>
  );
}
