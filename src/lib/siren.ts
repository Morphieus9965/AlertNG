/** Customizable alert siren — synthesized in-browser via Web Audio. No assets, works offline. */

export type SirenType = 'wail' | 'yelp' | 'hilo' | 'pulse';

export const SIRENS: { type: SirenType; name: string; desc: string }[] = [
  { type: 'wail', name: 'Wail', desc: 'Slow sweeping rise-and-fall, like a distant patrol' },
  { type: 'yelp', name: 'Yelp', desc: 'Rapid urgent sweep — hard to sleep through' },
  { type: 'hilo', name: 'Hi-Lo', desc: 'European two-tone, distinct in traffic noise' },
  { type: 'pulse', name: 'Pulse', desc: 'Short repeating beeps — discreet, office safe' },
];

export function playSiren(type: SirenType, seconds = 2.4, volume = 0.16): () => void {
  if (typeof window === 'undefined') return () => {};
  const AC: any = (window as any).AudioContext || (window as any).webkitAudioContext;
  if (!AC) return () => {};
  const ctx = new AC();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.connect(gain);
  gain.connect(ctx.destination);
  gain.gain.value = volume;
  const now = ctx.currentTime;
  const end = now + seconds;

  let lfoRef: OscillatorNode | null = null;
  if (type === 'wail' || type === 'yelp') {
    osc.type = 'sawtooth';
    osc.frequency.value = type === 'wail' ? 950 : 1050;
    const lfo = ctx.createOscillator();
    const lg = ctx.createGain();
    lfo.frequency.value = type === 'wail' ? 0.45 : 3.6;
    lg.gain.value = type === 'wail' ? 470 : 360;
    lfo.connect(lg);
    lg.connect(osc.frequency);
    lfo.start();
    lfo.stop(end);
    lfoRef = lfo;
  } else if (type === 'hilo') {
    osc.type = 'square';
    let hi = false;
    for (let t = 0; t < seconds; t += 0.42) {
      osc.frequency.setValueAtTime(hi ? 740 : 990, now + t);
      hi = !hi;
    }
  } else {
    osc.type = 'square';
    osc.frequency.value = 940;
    for (let t = 0; t < seconds; t += 0.34) {
      gain.gain.setValueAtTime(volume, now + t);
      gain.gain.setValueAtTime(0.0001, now + t + 0.17);
    }
  }

  osc.start();
  osc.stop(end);
  let closed = false;
  const closer = () => {
    if (closed) return;
    closed = true;
    try { osc.stop(); lfoRef?.stop(); } catch { /* already stopped */ }
    try { ctx.close(); } catch { /* noop */ }
  };
  setTimeout(closer, seconds * 1000 + 120);
  return closer;
}
