// Retrato de estilo anime, generado a partir del aspecto elegido. SVG puro, sin imágenes externas.
import { useId } from 'react';
import type { Appearance } from '../engine/character';
import { tonoById, type TonoId } from '../data/creation';

const shade = (hex: string, f: number) => {
  const n = parseInt(hex.slice(1), 16);
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v * f)));
  return `rgb(${c(n >> 16)},${c((n >> 8) & 255)},${c(n & 255)})`;
};

const FRONT: Record<string, string> = {
  corto: 'M56,100 Q52,40 100,38 Q148,40 144,100 Q140,72 122,66 Q104,82 78,70 Q62,78 56,100Z',
  punta: 'M54,100 L46,62 L66,64 L62,38 L84,52 L92,26 L104,50 L120,30 L122,54 L142,40 L136,64 L156,60 L146,100 Q138,72 118,68 L108,84 L98,70 L84,86 L76,70 Q62,78 54,100Z',
  largo: 'M54,104 Q50,38 100,36 Q150,38 146,104 Q140,74 124,66 Q108,84 82,70 Q64,80 54,104Z',
  coleta: 'M56,98 Q52,40 100,38 Q148,40 144,98 Q138,70 116,64 Q96,76 74,68 Q60,76 56,98Z',
  flequillo: 'M56,104 Q52,40 100,38 Q148,40 144,104 L136,94 L128,106 L118,92 L108,106 L98,92 L88,106 L78,92 L68,104 L62,94Z',
  rapado: 'M60,92 Q60,50 100,48 Q140,50 140,92 Q130,66 100,63 Q70,66 60,92Z',
};
const BACK: Record<string, string | null> = {
  corto: null, punta: null, flequillo: null, rapado: null,
  largo: 'M50,96 Q46,34 100,32 Q154,34 150,96 L158,206 Q130,196 128,150 L72,150 Q70,196 42,206Z',
  coleta: 'M128,52 Q182,64 168,162 Q160,126 150,104 Q144,80 128,70Z',
};

export function Portrait({ a, tono, size = 220, title }: { a: Appearance; tono?: TonoId | null; size?: number; title?: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const t = tono ? tonoById(tono) : undefined;
  const hair = a.hairColor; const hairDark = shade(hair, 0.7); const skinShadow = shade(a.skin, 0.86);
  return (
    <svg viewBox="0 0 200 240" width={size} height={size * 1.2} className="portrait" role="img" aria-label={title ?? 'Retrato del personaje'}>
      <defs>
        <radialGradient id={`aura${uid}`} cx="50%" cy="45%" r="55%">
          <stop offset="0" stopColor={t?.color ?? '#8fe0d2'} stopOpacity={t ? 0.45 : 0.12} />
          <stop offset="1" stopColor="#10141c" stopOpacity="0" />
        </radialGradient>
        <clipPath id={`eyeL${uid}`}><path d="M70,118 Q82,104 95,114 Q84,127 70,118Z" /></clipPath>
        <clipPath id={`eyeR${uid}`}><path d="M130,118 Q118,104 105,114 Q116,127 130,118Z" /></clipPath>
      </defs>
      <rect width="200" height="240" fill={`url(#aura${uid})`} />
      {BACK[a.hair] && <path d={BACK[a.hair]!} fill={hairDark} />}
      {/* Ropa: haori oscuro con cuello claro */}
      <path d="M26,240 Q32,194 72,184 L100,200 L128,184 Q168,194 174,240Z" fill="#283041" />
      <path d="M72,184 L100,222 L128,184" fill="none" stroke="#ece6d8" strokeWidth="7" strokeLinejoin="round" />
      <path d="M88,156 L88,190 Q100,198 112,190 L112,156Z" fill={skinShadow} />
      {/* Cara */}
      <ellipse cx="60" cy="121" rx="6" ry="10" fill={skinShadow} />
      <ellipse cx="140" cy="121" rx="6" ry="10" fill={skinShadow} />
      <path d="M60,96 Q60,58 100,56 Q140,58 140,96 L138,124 Q132,160 100,172 Q68,160 62,124Z" fill={a.skin} />
      {/* Ojos */}
      {([['eyeL', 83, 'M68,114 Q81,102 97,112'], ['eyeR', 117, 'M132,114 Q119,102 103,112']] as const).map(([clip, cx, lash]) => (
        <g key={clip}>
          <path d={clip === 'eyeL' ? 'M70,118 Q82,104 95,114 Q84,127 70,118Z' : 'M130,118 Q118,104 105,114 Q116,127 130,118Z'} fill="#fbf8f1" />
          <g clipPath={`url(#${clip}${uid})`}>
            <ellipse cx={cx} cy={116} rx="7.5" ry="9.5" fill={a.eyes} />
            <ellipse cx={cx} cy={117} rx="3.6" ry="5" fill="#141218" />
            <circle cx={cx + 3} cy={112} r="2.4" fill="#fff" />
          </g>
          <path d={lash} fill="none" stroke="#1c1b20" strokeWidth="3.2" strokeLinecap="round" />
        </g>
      ))}
      <path d="M70,101 Q80,96 92,99" stroke={hairDark} strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M130,101 Q120,96 108,99" stroke={hairDark} strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M100,128 L98,136 L102,136" stroke={shade(a.skin, 0.7)} strokeWidth="1.6" fill="none" strokeLinecap="round" />
      <path d="M93,148 Q100,151 107,148" stroke="#7a3d36" strokeWidth="2" fill="none" strokeLinecap="round" />
      {/* Marcas */}
      {a.mark === 'cicatriz-ojo' && <path d="M112,98 L125,138" stroke="#9a4a3a" strokeWidth="2.4" strokeLinecap="round" />}
      {a.mark === 'cicatriz-mejilla' && <path d="M70,136 L86,141" stroke="#9a4a3a" strokeWidth="2.4" strokeLinecap="round" />}
      {a.mark === 'pecas' && [[76, 134], [81, 137], [86, 134], [114, 134], [119, 137], [124, 134]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="1.3" fill={shade(a.skin, 0.68)} />)}
      {/* Pelo delantero */}
      <path d={FRONT[a.hair]} fill={hair} />
      {a.hair === 'largo' && <><path d="M56,96 Q50,140 58,168 L66,160 Q60,130 64,102Z" fill={hair} /><path d="M144,96 Q150,140 142,168 L134,160 Q140,130 136,102Z" fill={hair} /></>}
      {a.hair !== 'rapado' && <path d="M80,52 Q96,44 112,48" stroke="#fff" strokeOpacity=".25" strokeWidth="4" fill="none" strokeLinecap="round" />}
      {a.mark === 'vendaje' && <><path d="M58,84 Q100,74 142,84 L142,94 Q100,84 58,94Z" fill="#ece6d8" /><path d="M136,88 L150,104 M138,90 L156,98" stroke="#ece6d8" strokeWidth="4" strokeLinecap="round" /></>}
    </svg>
  );
}
