// La vela del Rito: la llama cambia de forma según el Tono. Es el momento visual central de la creación.
import { tonoById, type TonoId } from '../data/creation';

const FLAME = 'M60,34 Q80,66 73,90 Q67,106 60,106 Q53,106 47,90 Q40,66 60,34Z';
const CRYSTAL = 'M60,36 L75,74 L68,104 L52,104 L45,74Z';

export function Candle({ tono, size = 200 }: { tono: TonoId | null; size?: number }) {
  const t = tono ? tonoById(tono) : undefined;
  const color = t?.color ?? '#f3e7c4';
  const out = tono === 'vacio';
  return (
    <svg viewBox="0 0 120 230" width={size * 0.52} height={size} className={`candle tono-${tono ?? 'none'}`} role="img"
      aria-label={t ? `La llama ${t.flame}` : 'Una vela de estelita encendida'}>
      <defs>
        <radialGradient id="candle-glow"><stop offset="0" stopColor={color} stopOpacity=".55" /><stop offset="1" stopColor={color} stopOpacity="0" /></radialGradient>
        <linearGradient id="wax" x1="0" x2="1"><stop offset="0" stopColor="#b9cfca" /><stop offset=".45" stopColor="#e6f1ee" /><stop offset="1" stopColor="#9fb7b2" /></linearGradient>
      </defs>
      {!out && <circle className="glow" cx="60" cy="78" r="56" fill="url(#candle-glow)" />}
      <g className="flame-wrap" key={tono ?? 'none'}>
        {out ? <path d="M60,106 Q56,92 62,80 Q58,70 63,60" stroke="#a59ad6" strokeOpacity=".7" strokeWidth="2.5" fill="none" strokeLinecap="round" className="smoke" />
          : tono === 'roca' ? <g className="flame"><path d={CRYSTAL} fill={color} /><path d="M60,36 L60,104 M45,74 L75,74" stroke="#fff" strokeOpacity=".45" strokeWidth="1.4" /></g>
            : <g className="flame"><path d={FLAME} fill={color} /><path d="M60,62 Q68,80 65,94 Q62,102 60,102 Q58,102 55,94 Q52,80 60,62Z" fill="#fffaf0" opacity=".75" /></g>}
        {tono === 'trueno' && <g className="sparks" stroke={color} strokeWidth="2.2" strokeLinecap="round" fill="none">
          <path d="M82,52 L90,46 L88,56 L97,50" /><path d="M36,64 L28,58 L31,68 L22,64" /><path d="M78,30 L84,22" /></g>}
        {tono === 'marea' && <g className="drops" fill={color}><circle cx="56" cy="30" r="3" /><circle cx="66" cy="22" r="2.4" /><circle cx="60" cy="12" r="2" /></g>}
      </g>
      <path d="M60,104 L60,114" stroke="#2a2420" strokeWidth="2.4" />
      <rect x="40" y="112" width="40" height="92" rx="4" fill="url(#wax)" />
      <path d="M44,112 Q46,124 44,132 M70,112 Q72,120 70,126" stroke="#f7fbfa" strokeWidth="3" strokeLinecap="round" opacity=".7" />
      <ellipse cx="60" cy="208" rx="42" ry="9" fill="#2b3242" stroke="#8fe0d2" strokeOpacity=".35" />
    </svg>
  );
}
