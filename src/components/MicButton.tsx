import { useRef, useState } from 'react';
import { Mic, MicOff } from 'lucide-react';

/** Voice-first input: speech-to-text mic toggle. Calls onText with each final transcript chunk. */
export default function MicButton({ onText, compact = false, lang = 'en-NG' }: { onText: (t: string) => void; compact?: boolean; lang?: string }) {
  const [listening, setListening] = useState(false);
  const recRef = useRef<any>(null);
  const supported = typeof window !== 'undefined' && ((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);

  const toggle = () => {
    if (!supported) return;
    if (listening) {
      recRef.current?.stop();
      setListening(false);
      return;
    }
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const rec = new SR();
    rec.lang = lang;
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (e: any) => {
      for (const r of e.results) {
        if (r.isFinal && r[0]?.transcript) onText(r[0].transcript.trim());
      }
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    recRef.current = rec;
    rec.start();
    setListening(true);
  };

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={!supported}
      title={supported ? 'Voice note — auto-transcribed' : 'Speech recognition not supported in this browser'}
      className={`flex items-center gap-1.5 rounded-lg border font-semibold transition ${
        listening
          ? 'border-red-500/40 bg-red-500/10 text-red-300'
          : 'border-line text-slate-300 hover:border-amber-500/40 hover:text-amber-300'
      } ${!supported ? 'cursor-not-allowed opacity-40' : ''} ${compact ? 'px-2.5 py-1.5 text-[11px]' : 'px-3 py-1.5 text-[11px]'}`}
    >
      {listening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
      {listening ? 'Listening… stop' : 'Voice note'}
    </button>
  );
}
