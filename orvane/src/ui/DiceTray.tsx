// Bandeja de dados: enseña cada d20 del protagonista. El valor final es SIEMPRE el del motor;
// las caras que pasan mientras rueda son decorativas.
import { useEffect, useRef, useState } from 'react';
import type { RollRecord } from '../engine/rng';

const TUMBLE_MS = 820, HOLD_MS = 2300;
const reduce = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export function D20({ value, state, size = 110 }: { value: number | string; state?: string | null; size?: number }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={`d20 ${state ?? ''}`} aria-hidden="true">
      <polygon points="50,3 91,26 91,74 50,97 9,74 9,26" fill="#1d2431" stroke="#8fe0d2" strokeOpacity=".5" strokeWidth="1.5" />
      <polygon points="50,3 91,26 50,30" fill="#2a3444" /><polygon points="50,3 9,26 50,30" fill="#232c3a" />
      <polygon points="9,26 9,74 22,66" fill="#171d28" /><polygon points="91,26 91,74 78,66" fill="#2a3444" />
      <polygon points="22,66 50,97 78,66" fill="#171d28" />
      <polygon points="50,30 78,66 22,66" fill="#ece6d8" />
      <path d="M9,26 L50,30 L91,26 M9,26 L22,66 M91,26 L78,66 M9,74 L22,66 M91,74 L78,66 M50,97 L22,66 M50,97 L78,66" stroke="#8fe0d2" strokeOpacity=".35" strokeWidth="1" fill="none" />
      <text x="50" y="59" textAnchor="middle" fontFamily="'Shippori Mincho', Georgia, serif" fontWeight="800" fontSize={String(value).length > 1 ? 19 : 22} fill="#1c1b20">{value}</text>
    </svg>
  );
}

export function DiceTray({ rolls, compact = false }: { rolls: RollRecord[]; compact?: boolean }) {
  const seen = useRef<number | null>(null);
  const [roll, setRoll] = useState<RollRecord | null>(null);
  const [phase, setPhase] = useState<'tumble' | 'land' | null>(null);
  const [face, setFace] = useState(20);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    const pc = rolls.filter(r => r.actor === 'pc' && r.kept !== undefined);
    const last = pc[pc.length - 1];
    if (seen.current === null) { seen.current = last?.id ?? -1; return; } // al cargar no se repiten tiradas viejas
    if (!last || last.id <= seen.current) return;
    seen.current = last.id;
    timers.current.forEach(clearTimeout); timers.current = [];
    setRoll(last);
    if (reduce()) { setFace(last.kept!); setPhase('land'); }
    else {
      setPhase('tumble');
      let t = 0, step = 45;
      for (t += step; t < TUMBLE_MS - 60; step *= 1.13, t += step) timers.current.push(window.setTimeout(() => setFace(1 + Math.floor(Math.random() * 20)), t));
      timers.current.push(window.setTimeout(() => { setFace(last.kept!); setPhase('land'); }, TUMBLE_MS));
    }
    timers.current.push(window.setTimeout(() => setPhase(null), (reduce() ? 0 : TUMBLE_MS) + (compact ? 1300 : HOLD_MS)));
  }, [rolls, compact]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  useEffect(() => {
    if (!phase) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setPhase(null); };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, [phase]);

  if (!roll || !phase) return null;
  const landed = phase === 'land';
  const state = !landed ? null : roll.crit === 'exito' ? 'crit' : roll.crit === 'fracaso' ? 'pifia' : roll.success ? 'exito' : 'fracaso';
  const mod = roll.modifier;
  return (
    <div className={`tray-backdrop ${compact ? 'compact' : ''}`} onClick={() => setPhase(null)} role="status" aria-live="assertive"
      aria-label={landed ? `${roll.purpose}: ${roll.kept}${mod ? (mod > 0 ? ' más ' : ' menos ') + Math.abs(mod) : ''} = ${roll.total} contra ${roll.target}. ${roll.success ? 'Éxito' : 'Fallo'}` : 'Rueda el dado'}>
      <div className={`tray ${state ?? ''}`}>
        <div className="tray-purpose">{roll.purpose}</div>
        <div className={`die-wrap ${phase}`}><D20 value={face} state={state} size={compact ? 76 : 112} /></div>
        <div className={`tray-sum ${landed ? 'show' : ''}`}>
          <b>{landed ? roll.kept : '…'}</b>{mod !== 0 && <span>{mod > 0 ? '+' : '−'} {Math.abs(mod)}</span>}<span>=</span><b>{landed ? roll.total : '…'}</b>
          <span className="vs">contra {roll.target}</span>
        </div>
        {landed && <div className={`tray-seal ${roll.success ? 'ok' : 'ko'}`}>{roll.crit === 'exito' ? 'Crítico' : roll.crit === 'fracaso' ? 'Pifia' : roll.success ? 'Éxito' : 'Fallo'}</div>}
        {landed && roll.dice.length > 1 && <div className="tray-note">{roll.notation.includes('desventaja') ? 'Con desventaja: se queda el menor' : 'Con ventaja: se queda el mayor'} ({roll.dice.join(' y ')})</div>}
      </div>
    </div>
  );
}
