// Bandeja de dados: muestra cada tirada d20 del protagonista. El valor final SIEMPRE es el del motor;
// los números que pasan durante el giro son sólo decorativos.
import { useEffect, useRef, useState } from 'react';
import type { RollRecord } from '../engine/rng';

const TUMBLE_MS = 950;
const HOLD_MS = 2600;
const reduceMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export function D20({ value, state, size = 120, dim }: { value: number | string; state?: 'exito' | 'fracaso' | 'crit' | 'pifia' | null; size?: number; dim?: boolean }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={`d20 ${state ?? ''} ${dim ? 'dim' : ''}`} aria-hidden="true">
      <defs>
        <linearGradient id="d20face" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f6e7bf" /><stop offset="1" stopColor="#b98f40" /></linearGradient>
        <linearGradient id="d20side" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#a87d33" /><stop offset="1" stopColor="#5c4216" /></linearGradient>
      </defs>
      <polygon points="50,3 91,26 91,74 50,97 9,74 9,26" fill="url(#d20side)" stroke="#3b2a10" strokeWidth="2" />
      <polygon points="50,3 91,26 50,30" fill="#c9a256" opacity=".9" />
      <polygon points="50,3 9,26 50,30" fill="#8a6526" opacity=".9" />
      <polygon points="9,26 9,74 22,66" fill="#6e5020" /><polygon points="91,26 91,74 78,66" fill="#b48a3c" />
      <polygon points="22,66 50,97 78,66" fill="#7a5a22" />
      <polygon points="50,30 78,66 22,66" fill="url(#d20face)" stroke="#3b2a10" strokeWidth="1.5" />
      <path d="M9,26 L50,30 L91,26 M9,26 L22,66 M91,26 L78,66 M9,74 L22,66 M91,74 L78,66 M50,97 L22,66 M50,97 L78,66" stroke="#3b2a10" strokeWidth="1.2" fill="none" opacity=".7" />
      <text x="50" y="58" textAnchor="middle" fontFamily="Cinzel, Georgia, serif" fontWeight="700" fontSize={String(value).length > 1 ? 19 : 22} fill="#2a1d12">{value}</text>
    </svg>
  );
}

// En combate la bandeja es compacta, en una esquina y no bloquea los botones: hay muchas tiradas seguidas.
export function DiceTray({ rolls, compact = false }: { rolls: RollRecord[]; compact?: boolean }) {
  const seen = useRef<number | null>(null);
  const [roll, setRoll] = useState<RollRecord | null>(null);
  const [phase, setPhase] = useState<'tumble' | 'land' | null>(null);
  const [face, setFace] = useState<number>(20);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    const pcD20 = rolls.filter(r => r.actor === 'pc' && r.kept !== undefined);
    const last = pcD20[pcD20.length - 1];
    if (seen.current === null) { seen.current = last?.id ?? -1; return; } // no repetir tiradas antiguas al cargar
    if (!last || last.id <= seen.current) return;
    seen.current = last.id;
    timers.current.forEach(clearTimeout); timers.current = [];
    setRoll(last);
    if (reduceMotion()) { setFace(last.kept!); setPhase('land'); }
    else {
      setPhase('tumble');
      // Cara aleatoria decorativa mientras gira, cada vez más lenta
      let t = 0; let step = 45;
      while (t < TUMBLE_MS - 120) { t += step; step *= 1.12; timers.current.push(window.setTimeout(() => setFace(1 + Math.floor(Math.random() * 20)), t)); }
      timers.current.push(window.setTimeout(() => { setFace(last.kept!); setPhase('land'); }, TUMBLE_MS));
    }
    timers.current.push(window.setTimeout(() => setPhase(null), (reduceMotion() ? 0 : TUMBLE_MS) + (compact ? 1500 : HOLD_MS)));
  }, [rolls, compact]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  useEffect(() => {
    if (!phase) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setPhase(null); };
    window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey);
  }, [phase]);

  if (!roll || !phase) return null;
  const landed = phase === 'land';
  const crit = roll.crit === 'exito', fumble = roll.crit === 'fracaso';
  const state = !landed ? null : crit ? 'crit' : fumble ? 'pifia' : roll.success ? 'exito' : roll.success === false ? 'fracaso' : null;
  const other = roll.dice.length > 1 ? roll.dice.filter((_, i) => i !== roll.dice.indexOf(roll.kept!)) : [];
  const mod = roll.modifier;
  return (
    <div className={`tray-backdrop ${compact ? 'compact' : ''}`} onClick={() => setPhase(null)} role="status" aria-live="assertive"
      aria-label={landed ? `${roll.purpose}: ${roll.kept}${mod ? (mod > 0 ? ' más ' : ' menos ') + Math.abs(mod) : ''} = ${roll.total}${roll.target !== undefined ? ` contra ${roll.target}` : ''}. ${roll.success ? 'Éxito' : roll.success === false ? 'Fallo' : ''}` : 'Rodando el dado'}>
      <div className={`tray ${landed ? 'landed' : ''} ${state ?? ''}`}>
        <div className="tray-purpose">{roll.purpose}</div>
        <div className="tray-felt">
          <div className={`die-wrap ${phase}`}><D20 value={face} state={state} size={compact ? 84 : 128} /></div>
          {landed && other.map((d, i) => <div key={i} className="die-ghost"><D20 value={d} size={64} dim /></div>)}
        </div>
        <div className={`tray-sum ${landed ? 'show' : ''}`}>
          <span className="big">{landed ? roll.kept : '…'}</span>
          {mod !== 0 && <span>{mod > 0 ? '+' : '−'} {Math.abs(mod)}</span>}
          <span>=</span><span className="big">{landed ? roll.total : '…'}</span>
          {roll.target !== undefined && <span className="vs">contra {roll.target}</span>}
        </div>
        {landed && roll.success !== undefined && <div className={`seal ${roll.success ? 'ok' : 'ko'}`}>{crit ? '¡Crítico!' : fumble ? '¡Pifia!' : roll.success ? 'Éxito' : 'Fallo'}</div>}
        {landed && roll.dice.length > 1 && <div className="tiny tray-note">{roll.notation.includes('ventaja') ? 'Con ventaja: se queda el mayor' : roll.notation.includes('desventaja') ? 'Con desventaja: se queda el menor' : 'Suerte mediana: se repitió el 1'}</div>}
        {!compact && <div className="tiny tray-note">Pulsa para cerrar</div>}
      </div>
    </div>
  );
}
