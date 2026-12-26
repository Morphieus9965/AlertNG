import { useEffect, useRef } from 'react';
import { LAND_RINGS } from '../lib/land';

export interface GlobeMarker {
  id: number;
  lat: number;
  lng: number;
  found?: boolean;
}

interface Props {
  markers: GlobeMarker[];
  height?: number;
  onTap?: () => void;
  spin?: number;
}

interface Projected { sx: number; sy: number; z: number }

const TILT = -0.34;

export default function GlobeMap({ markers, height = 420, onTap, spin = 0.12 }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const markersRef = useRef(markers);
  markersRef.current = markers;
  const tapRef = useRef(onTap);
  tapRef.current = onTap;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const st = { rot: -0.15, vel: 0, drag: false, lx: 0, ly: 0, moved: 0 };
    let raf = 0;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      canvas.width = Math.max(1, rect.width * dpr);
      canvas.height = Math.max(1, rect.height * dpr);
    };
    resize();
    const ro = new ResizeObserver(resize);
    if (canvas.parentElement) ro.observe(canvas.parentElement);

    const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const t0 = performance.now();
    let last = t0;

    const project = (lat: number, lon: number, R: number, cx: number, cy: number): Projected => {
      const la = (lat * Math.PI) / 180;
      const lo = (lon * Math.PI) / 180 + st.rot;
      const x = Math.cos(la) * Math.sin(lo);
      const y = Math.sin(la);
      const z = Math.cos(la) * Math.cos(lo);
      const ct = Math.cos(TILT);
      const tn = Math.sin(TILT);
      const y2 = y * ct - z * tn;
      const z2 = y * tn + z * ct;
      return { sx: cx + x * R, sy: cy - y2 * R, z: z2 };
    };

    const frame = (now: number) => {
      const dt = Math.min(60, now - last);
      last = now;
      if (!st.drag) {
        st.rot += ((spin + st.vel) * dt) / 1000;
        st.vel *= 0.95;
        if (Math.abs(st.vel) < 0.0005) st.vel = 0;
      }

      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      const R = Math.min(w, h) * 0.4;
      const cx = w / 2;
      const cy = h / 2;

      // atmosphere halo
      const atm = ctx.createRadialGradient(cx, cy, R * 0.88, cx, cy, R * 1.32);
      atm.addColorStop(0, 'rgba(64,130,246,0.13)');
      atm.addColorStop(1, 'rgba(64,130,246,0)');
      ctx.fillStyle = atm;
      ctx.beginPath();
      ctx.arc(cx, cy, R * 1.32, 0, Math.PI * 2);
      ctx.fill();

      // sphere body
      const body = ctx.createRadialGradient(cx - R * 0.35, cy - R * 0.42, R * 0.18, cx, cy, R);
      body.addColorStop(0, '#16294f');
      body.addColorStop(0.55, '#0d1a36');
      body.addColorStop(1, '#060c1c');
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(96,140,232,0.4)';
      ctx.lineWidth = 1 * dpr;
      ctx.stroke();

      // graticule
      ctx.lineWidth = 0.55 * dpr;
      ctx.strokeStyle = 'rgba(84,122,205,0.16)';
      for (let lat = -60; lat <= 60; lat += 30) {
        ctx.beginPath();
        let pen = false;
        for (let lon = -180; lon <= 180; lon += 6) {
          const p = project(lat, lon, R, cx, cy);
          if (p.z > -0.02) {
            if (!pen) { ctx.moveTo(p.sx, p.sy); pen = true; } else ctx.lineTo(p.sx, p.sy);
          } else pen = false;
        }
        ctx.stroke();
      }
      for (let lon = -180; lon < 180; lon += 30) {
        ctx.beginPath();
        let pen = false;
        for (let lat = -84; lat <= 84; lat += 6) {
          const p = project(lat, lon, R, cx, cy);
          if (p.z > -0.02) {
            if (!pen) { ctx.moveTo(p.sx, p.sy); pen = true; } else ctx.lineTo(p.sx, p.sy);
          } else pen = false;
        }
        ctx.stroke();
      }

      // landmass rings (hologram style: dim line + vertex dots)
      for (const ring of LAND_RINGS) {
        ctx.beginPath();
        let pen = false;
        let segs = 0;
        for (let k = 0; k < ring.length; k++) {
          const p = project(ring[k][1], ring[k][0], R, cx, cy);
          if (p.z > 0) {
            if (!pen) { ctx.moveTo(p.sx, p.sy); pen = true; } else ctx.lineTo(p.sx, p.sy);
            segs++;
            if (k % 2 === 0 && k > 0) {
              ctx.fillStyle = `rgba(148,190,255,${0.12 + p.z * 0.28})`;
              ctx.fillRect(p.sx - 0.7 * dpr, p.sy - 0.7 * dpr, 1.4 * dpr, 1.4 * dpr);
            }
          } else pen = false;
        }
        if (segs > 1) {
          ctx.strokeStyle = 'rgba(150,196,255,0.6)';
          ctx.lineWidth = 0.9 * dpr;
          ctx.stroke();
        }
      }

      // alert markers with pulse rings
      const time = (now - t0) / 1000;
      for (const m of markersRef.current) {
        const p = project(m.lat, m.lng, R, cx, cy);
        if (p.z <= 0.02) continue;
        const color = m.found ? '#2dd4a7' : '#ffb020';
        ctx.save();
        ctx.globalAlpha = 0.4 + p.z * 0.6;
        if (!m.found) {
          const denom = 7;
          const phase = (time * 0.62 + (m.id % denom) / denom) % 1;
          ctx.beginPath();
          ctx.arc(p.sx, p.sy, (4 + phase * 18) * dpr, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(255,176,32,${(1 - phase) * 0.5})`;
          ctx.lineWidth = 1.2 * dpr;
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, (m.found ? 2.8 : 3.6) * dpr, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.shadowColor = color;
        ctx.shadowBlur = 14 * dpr;
        ctx.fill();
        ctx.restore();
      }

      // hub label
      const hub = project(9.4, 7.2, R, cx, cy);
      if (hub.z > 0.12) {
        ctx.font = `700 ${11 * dpr}px 'Space Grotesk', sans-serif`;
        ctx.fillStyle = 'rgba(255,209,122,0.95)';
        ctx.fillText('NIGERIA', hub.sx + 9 * dpr, hub.sy - 7 * dpr);
        ctx.beginPath();
        ctx.arc(hub.sx, hub.sy, 2.2 * dpr, 0, Math.PI * 2);
        ctx.fillStyle = '#ffd17a';
        ctx.fill();
      }

      raf = requestAnimationFrame(frame);
    };

    if (reduced) {
      frame(performance.now());
    } else {
      raf = requestAnimationFrame(frame);
    }

    const down = (e: PointerEvent) => {
      st.drag = true;
      st.lx = e.clientX;
      st.ly = e.clientY;
      st.moved = 0;
      try { canvas.setPointerCapture(e.pointerId); } catch { /* noop */ }
    };
    const move = (e: PointerEvent) => {
      if (!st.drag) return;
      const dx = e.clientX - st.lx;
      st.lx = e.clientX;
      st.ly = e.clientY;
      st.moved += Math.abs(dx) + Math.abs(e.clientY - st.ly);
      st.rot += dx * 0.0052;
      st.vel = dx * 0.02;
    };
    const up = () => {
      if (!st.drag) return;
      st.drag = false;
      if (st.moved < 8) tapRef.current?.();
    };
    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', up);
      canvas.removeEventListener('pointercancel', up);
    };
  }, [spin]);

  return (
    <div className="relative overflow-hidden rounded-2xl border border-line bg-[#050a16]" style={{ height }}>
      <canvas
        ref={canvasRef}
        className="h-full w-full cursor-grab active:cursor-grabbing"
        style={{ touchAction: 'pan-y' }}
      />
      <div className="pointer-events-none absolute inset-0 rounded-2xl shadow-[inset_0_0_80px_rgba(5,10,22,0.75)]" />
    </div>
  );
}
