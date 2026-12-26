import { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Circle, Tooltip, ZoomControl, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useTheme } from '../lib/theme';

/** Keeps leaflet healthy across container resizes (grid reflows, orientation changes) and recentres on focus change. */
function MapSync({ focused }: { focused?: MapAlert }) {
  const map = useMap();
  useEffect(() => {
    const el = map.getContainer();
    const ro = new ResizeObserver(() => map.invalidateSize());
    ro.observe(el);
    const t = setTimeout(() => map.invalidateSize(), 150);
    return () => { ro.disconnect(); clearTimeout(t); };
  }, [map]);
  useEffect(() => {
    if (focused) map.flyTo([focused.lat, focused.lng], Math.max(map.getZoom(), 10), { duration: 0.6 });
  }, [focused, map]);
  return null;
}

export interface MapAlert {
  id: number;
  child_name: string;
  age: number;
  lat: number;
  lng: number;
  status: string;
  state?: string;
  case_code?: string;
}

interface Props {
  alerts: MapAlert[];
  height?: number | string;
  zoom?: number;
  center?: [number, number];
  geofence?: boolean;
  onSelect?: (id: number) => void;
  focusId?: number;
  radiusKm?: number;
}

const mkIcon = (status: string, focused: boolean) =>
  L.divIcon({
    className: '',
    html: `<div class="mk ${status === 'found' ? 'found' : status === 'cancelled' ? 'cancelled' : ''}" style="${focused ? 'transform:scale(1.5)' : ''}"><span></span></div>`,
    iconSize: [16, 16],
    iconAnchor: [8, 8],
  });

export default function AlertMap({ alerts, height = 420, zoom = 6, center = [9.1, 8.4], geofence = true, onSelect, focusId, radiusKm = 50 }: Props) {
  const { theme } = useTheme();
  const focused = focusId ? alerts.find((a) => a.id === focusId) : undefined;
  return (
    <div className="relative overflow-hidden rounded-2xl border border-line" style={{ height }}>
      <MapContainer
        center={focused ? [focused.lat, focused.lng] : center}
        zoom={focusId ? 10 : zoom}
        style={{ height: '100%', width: '100%' }}
        scrollWheelZoom
        zoomControl={false}
        attributionControl
      >
        <TileLayer
          key={theme}
          url={theme === 'dark'
            ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
            : 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png'}
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a> &copy; <a href="https://carto.com/">CARTO</a>'
        />
        <ZoomControl position="bottomright" />
        <MapSync focused={focused} />
        {alerts.map((a) => (
          <span key={a.id}>
            {geofence && a.status === 'active' && (
              <Circle
                center={[a.lat, a.lng]}
                radius={radiusKm * 1000}
                pathOptions={{ color: '#ffb020', weight: 1, opacity: 0.5, fillColor: '#ffb020', fillOpacity: 0.045, dashArray: '5 7' }}
              />
            )}
            <Marker
              position={[a.lat, a.lng]}
              icon={mkIcon(a.status, focusId === a.id)}
              eventHandlers={{ click: () => onSelect?.(a.id) }}
            >
              <Tooltip direction="top" offset={[0, -10]} className="cap-tip" opacity={1}>
                <div className="font-semibold text-[#ffffff]">{a.child_name}, {a.age}</div>
                <div className="text-[10px] uppercase tracking-wider" style={{ color: a.status === 'found' ? '#2dd4a7' : '#ffb020' }}>
                  {a.status} {a.case_code ? `· ${a.case_code}` : ''}
                </div>
              </Tooltip>
            </Marker>
          </span>
        ))}
      </MapContainer>
      <div className={`pointer-events-none absolute inset-0 rounded-2xl ${theme === 'dark' ? 'shadow-[inset_0_0_60px_rgba(5,10,22,0.9)]' : 'shadow-[inset_0_0_50px_rgba(20,35,70,0.18)]'}`} />
    </div>
  );
}
