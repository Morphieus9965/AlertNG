import { useState } from 'react';
import { Globe2, Hand, Mountain } from 'lucide-react';
import GlobeMap from './GlobeMap';
import AlertMap, { type MapAlert } from './AlertMap';

interface Props {
  alerts: MapAlert[];
  height?: number;
  zoom?: number;
  center?: [number, number];
  geofence?: boolean;
  focusId?: number;
  onSelect?: (id: number) => void;
  startRevealed?: boolean;
}

/** Shows the 3D command globe first; a tap reveals the interactive flat map. */
export default function MapReveal({ alerts, height = 420, zoom, center, geofence = true, focusId, onSelect, startRevealed = false }: Props) {
  const [revealed, setRevealed] = useState(startRevealed);
  const gHeight = typeof window !== 'undefined' && window.innerWidth < 640 ? Math.min(height, 360) : height;
  const markers = alerts.map((a) => ({ id: a.id, lat: a.lat, lng: a.lng, found: a.status === 'found' }));

  return (
    <div className="relative">
      {revealed ? (
        <>
          <AlertMap alerts={alerts} height={gHeight} zoom={zoom} center={center} geofence={geofence} focusId={focusId} onSelect={onSelect} />
          <button
            onClick={() => setRevealed(false)}
            className="glass-bright absolute right-3 top-3 z-[1100] flex items-center gap-1.5 rounded-lg px-3 py-2 text-[10px] font-bold uppercase tracking-widest text-slate-300 transition hover:text-amber-300"
          >
            <Globe2 className="h-3.5 w-3.5 text-amberx" /> 3D globe
          </button>
        </>
      ) : (
        <div className="relative">
          <GlobeMap markers={markers} height={gHeight} onTap={() => setRevealed(true)} />
          <button
            onClick={() => setRevealed(true)}
            className="glass-bright absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full px-4 py-2 text-[10px] font-bold uppercase tracking-widest text-amber-200 transition hover:text-white"
          >
            <Hand className="h-3.5 w-3.5" />
            Tap the globe to open the live map
            <Mountain className="h-3.5 w-3.5 opacity-60" />
          </button>
          <div className="pointer-events-none absolute left-3.5 top-3.5 rounded-md border border-line bg-ink/70 px-2 py-1 text-[9px] font-bold uppercase tracking-[0.2em] text-slate-500">
            Orbital view · drag to spin
          </div>
        </div>
      )}
    </div>
  );
}
