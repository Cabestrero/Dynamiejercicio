// Ilustraciones de los orígenes: un paisaje en tinta por origen, con su clima. Es la imagen que acompaña
// al personaje (creación y ficha). Todo SVG, sin imágenes externas; el clima respeta «reducir movimiento».
import { useId, useState, type ReactNode } from 'react';
import type { OriginId } from '../data/creation';

const W = 640, H = 300;

/** Generador determinista (mismo dibujo en cada visita). */
function rng(seed: number) { let r = seed >>> 0; return () => ((r = (Math.imul(r, 1664525) + 1013904223) >>> 0) / 4294967296); }

/** Cordillera: suave (curvas) o dentada (rectas). */
function ridge(seed: number, y: number, amp: number, step: number, jagged = false) {
  const r = rng(seed); const pts: [number, number][] = [];
  for (let x = -step; x <= W + step; x += step) pts.push([x, y - r() * amp]);
  let d = `M${-step},${H} L${pts[0][0]},${pts[0][1].toFixed(1)}`;
  for (let i = 1; i < pts.length; i++) {
    const [x, yy] = pts[i];
    if (jagged) d += ` L${x},${yy.toFixed(1)}`;
    else { const [px, py] = pts[i - 1]; d += ` Q${px},${py.toFixed(1)} ${((px + x) / 2).toFixed(1)},${((py + yy) / 2).toFixed(1)}`; }
  }
  return `${d} L${W + step},${H}Z`;
}

/** Figura humana (estatuas de Mirr). */
function Person({ x, y, s = 1, armUp = false, fill }: { x: number; y: number; s?: number; armUp?: boolean; fill: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill={fill}>
      <circle cx="0" cy="-58" r="7" />
      <path d="M-9,-49 Q0,-53 9,-49 L12,-18 L7,-18 L6,0 L1,0 L0,-16 L-1,0 L-6,0 L-7,-18 L-12,-18Z" />
      {armUp ? <path d="M8,-47 L20,-70 L23,-68 L12,-44Z" /> : <path d="M8,-47 L14,-22 L10,-21 L6,-40Z" />}
      <path d="M-8,-47 L-14,-22 L-10,-21 L-6,-40Z" />
    </g>
  );
}

type Weather = 'lluvia' | 'nieve' | 'brasas' | 'olas' | 'paginas' | 'polvo';
export const ORIGIN_WEATHER: Record<OriginId, { kind: Weather; label: string }> = {
  kirasame: { kind: 'lluvia', label: 'la lluvia' }, hjaldmark: { kind: 'nieve', label: 'la nieve' }, ceniza: { kind: 'brasas', label: 'la ceniza' },
  velas: { kind: 'olas', label: 'el mar' }, vael: { kind: 'paginas', label: 'las páginas' }, mirr: { kind: 'polvo', label: 'el polvo' },
};

function Particles({ kind, seed }: { kind: Weather; seed: number }) {
  if (kind === 'olas') return null; // el mar se anima en su propio dibujo
  const r = rng(seed);
  const n = { lluvia: 46, nieve: 40, brasas: 26, paginas: 12, polvo: 22 }[kind];
  return (
    <g className={`wx wx-${kind}`} aria-hidden="true">
      {Array.from({ length: n }, (_, i) => {
        const x = r() * (W + 80) - 40, y = r() * H, dur = 0.55 + r() * 0.5, delay = -r() * 10;
        const style = { ['--d' as string]: `${kind === 'lluvia' ? dur : dur * 12}s`, animationDelay: `${delay}s` };
        if (kind === 'lluvia') return <line key={i} x1={x} y1={y - 40} x2={x - 6} y2={y - 22} style={style} />;
        if (kind === 'paginas') return <rect key={i} x={x} y={y} width="7" height="9" rx="1" style={style} />;
        const rad = kind === 'nieve' ? 1 + r() * 2.2 : kind === 'brasas' ? 0.8 + r() * 1.8 : 0.7 + r() * 1.4;
        return <circle key={i} cx={x} cy={y} r={rad} className={kind === 'brasas' && r() > 0.6 ? 'hot' : undefined} style={style} />;
      })}
    </g>
  );
}

function Kirasame({ id }: { id: string }) {
  return <>
    <defs>
      <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2e4049" /><stop offset="1" stopColor="#141c23" /></linearGradient>
      <radialGradient id={`${id}l`}><stop offset="0" stopColor="#8fe0d2" stopOpacity=".7" /><stop offset="1" stopColor="#8fe0d2" stopOpacity="0" /></radialGradient>
      <linearGradient id={`${id}m`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#c9d6d8" stopOpacity="0" /><stop offset=".5" stopColor="#c9d6d8" stopOpacity=".16" /><stop offset="1" stopColor="#c9d6d8" stopOpacity="0" /></linearGradient>
    </defs>
    <rect width={W} height={H} fill={`url(#${id}s)`} />
    <path d={ridge(11, 120, 70, 70)} fill="#3e525c" />
    <rect y="110" width={W} height="70" fill={`url(#${id}m)`} />
    <path d={ridge(23, 170, 50, 55)} fill="#2a3a43" />
    {/* Santuario en la ladera */}
    <g fill="#1c272e" transform="translate(470 146)">
      <rect x="-16" y="-6" width="32" height="22" />
      <path d="M-36,-6 Q0,-16 36,-6 L28,-14 Q0,-24 -28,-14Z" />
      <path d="M-24,-20 Q0,-30 24,-20 L18,-27 Q0,-34 -18,-27Z" />
    </g>
    <rect y="160" width={W} height="60" fill={`url(#${id}m)`} />
    <path d={ridge(5, 248, 26, 60)} fill="#18222a" />
    {/* Faroles de Tsuyuno: uno está apagado */}
    {[150, 230, 310, 390, 470].map((x, i) => <g key={x} transform={`translate(${x} ${236 - (i % 2) * 6})`}>
      {i !== 2 && <circle r="22" fill={`url(#${id}l)`} className="lantern-glow" style={{ animationDelay: `${-i * 0.7}s` }} />}
      <rect x="-1" y="0" width="2" height="26" fill="#0f161b" />
      <rect x="-5" y="-9" width="10" height="11" rx="2" fill={i === 2 ? '#2b353b' : '#bff3ea'} />
    </g>)}
    {/* Bambú en primer plano */}
    <g fill="#0f1a16">
      {[18, 44, 70, 588, 612].map((x, i) => <g key={x}><rect x={x} y="-10" width={8 + (i % 2) * 3} height={H + 20} />
        {[60, 130, 200, 260].map(y => <rect key={y} x={x - 1} y={y + i * 9} width={10 + (i % 2) * 3} height="3" fill="#1d2d27" />)}</g>)}
      <path d="M52,80 q30,-6 52,8 q-30,0 -52,-8z M600,120 q-30,-8 -56,6 q32,2 56,-6z M28,170 q26,-2 44,12 q-26,-2 -44,-12z" fill="#16261f" />
    </g>
  </>;
}

function Hjaldmark({ id }: { id: string }) {
  return <>
    <defs>
      <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4a5566" /><stop offset="1" stopColor="#1d2430" /></linearGradient>
      <radialGradient id={`${id}f`}><stop offset="0" stopColor="#e0663a" stopOpacity=".8" /><stop offset="1" stopColor="#e0663a" stopOpacity="0" /></radialGradient>
      <linearGradient id={`${id}p`} x1="0" y1="40" x2="0" y2="150" gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="#eef2f6" /><stop offset=".42" stopColor="#c3ccd6" /><stop offset=".5" stopColor="#6f7b8c" /><stop offset="1" stopColor="#5d6878" /></linearGradient>
    </defs>
    <rect width={W} height={H} fill={`url(#${id}s)`} />
    <path d={ridge(41, 150, 110, 64, true)} fill={`url(#${id}p)`} />
    <path d={ridge(7, 205, 60, 48, true)} fill="#3a4454" />
    <path d={ridge(3, 262, 14, 80)} fill="#c9d1da" />
    {/* Empalizada y tiendas */}
    <g fill="#1b1f27">
      {Array.from({ length: 26 }, (_, i) => <path key={i} d={`M${90 + i * 10},252 l0,-24 l4,-7 l4,7 l0,24z`} />)}
      <path d="M380,258 l26,-34 l26,34z M420,262 l20,-26 l20,26z M470,260 l24,-30 l24,30z" />
    </g>
    <circle cx="445" cy="252" r="34" fill={`url(#${id}f)`} className="lantern-glow" />
    {/* Estandarte del Cuervo */}
    <rect x="350" y="150" width="3" height="108" fill="#14171d" />
    <g className="banner"><path d="M353,154 L404,158 L398,172 L404,186 L353,190Z" fill="#7d2f2b" />
      <path d="M368,180 q4,-14 14,-16 q5,-1 8,2 l6,-1 l-5,4 q-2,9 -10,11 l3,6 l-5,-5 q-6,1 -11,-1z" fill="#14171d" /></g>
  </>;
}

function Ceniza({ id }: { id: string }) {
  const r = rng(77);
  return <>
    <defs>
      <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5a4630" /><stop offset=".3" stopColor="#2a211b" /><stop offset="1" stopColor="#120f0f" /></linearGradient>
    </defs>
    <rect width={W} height={H} fill={`url(#${id}s)`} />
    {/* Aurelia arriba, con su luz que no llega abajo */}
    <g fill="#b8925c" opacity=".6">{Array.from({ length: 15 }, (_, i) => {
      const w = 26 + (i * 17) % 22, x = i * 44 + (i % 3) * 4, top = 18 + (i * 29) % 44;
      return <path key={i} d={i % 3 === 0 ? `M${x},96 V${top} L${x + w / 2},${top - 22} L${x + w},${top} V96Z` : i % 3 === 1 ? `M${x},96 V${top} Q${x + w / 2},${top - 18} ${x + w},${top} V96Z` : `M${x},96 V${top} H${x + w} V96Z`} />;
    })}</g>
    <g fill="#f2d68f" opacity=".5">{Array.from({ length: 14 }, (_, i) => <rect key={i} x={14 + i * 46} y={50 + (i * 23) % 34} width="3" height="5" />)}</g>
    <rect y="88" width={W} height="26" fill="#0d0b0b" />
    {/* Arcos de los cimientos: la ciudad de arriba descansa sobre los Bajos */}
    <g fill="#0d0b0b">{[0, 1, 2, 3, 4].map(i => { const x = i * 150 - 30; return <g key={i}>
      <path d={`M${x},112 h150 v58 Q${x + 75},92 ${x},170Z`} /><rect x={x - 12} y="112" width="24" height="190" /></g>; })}</g>
    {/* Casas apiladas de los Bajos */}
    <g fill="#1d1715">{Array.from({ length: 16 }, (_, i) => { const x = i * 42, h = 50 + r() * 90; return <rect key={i} x={x} y={H - h} width="40" height={h} />; })}</g>
    <g fill="#e6c27a">{Array.from({ length: 22 }, (_, i) => <rect key={i} x={8 + r() * 620} y={180 + r() * 100} width="5" height="7" opacity={0.4 + r() * 0.6} />)}</g>
    <path d="M60,200 Q160,214 260,198 M340,214 Q450,228 560,210" stroke="#3a302a" strokeWidth="1.2" fill="none" />
    {/* La ventana con la vela */}
    <rect x="309" y="224" width="16" height="20" fill="#f2d68f" className="lantern-glow" />
  </>;
}

function Velas({ id }: { id: string }) {
  return <>
    <defs>
      <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1b3249" /><stop offset="1" stopColor="#30506a" /></linearGradient>
      <linearGradient id={`${id}w`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1d3a52" /><stop offset="1" stopColor="#0c1823" /></linearGradient>
      <linearGradient id={`${id}n`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#aeb6bf" stopOpacity="0" /><stop offset=".6" stopColor="#aeb6bf" stopOpacity=".55" /><stop offset="1" stopColor="#d6dbe0" stopOpacity=".85" /></linearGradient>
    </defs>
    <rect width={W} height={H} fill={`url(#${id}s)`} />
    <circle cx="120" cy="64" r="18" fill="#e9e3d6" opacity=".85" />
    {/* La Niebla en el horizonte */}
    <rect x="300" y="0" width="340" height="190" fill={`url(#${id}n)`} />
    <path d="M40,186 q30,-16 60,0z M150,188 q20,-10 44,0z" fill="#16283a" />
    <rect y="186" width={W} height={H - 186} fill={`url(#${id}w)`} />
    <g className="waves" stroke="#5d84a3" strokeOpacity=".55" fill="none" strokeWidth="1.4">
      {[204, 226, 252, 280].map((y, i) => <path key={y} d={`M-80,${y} ${Array.from({ length: 12 }, (_, k) => `q20,-${4 + i} 40,0 t40,0`).join(' ')}`} style={{ animationDelay: `${-i * 1.3}s` }} />)}
    </g>
    {/* La Garza Terca, remendada */}
    <g className="ship" fill="#0f1720">
      <path d="M170,214 L330,214 L312,238 L188,238Z" />
      <rect x="218" y="110" width="3" height="104" /><rect x="276" y="96" width="3" height="118" />
      <g fill="#e3dccb">
        <path d="M200,122 L242,122 Q248,140 242,158 L200,158 Q205,140 200,122Z" /><path d="M196,164 L246,164 Q253,184 246,204 L196,204 Q202,184 196,164Z" />
        <path d="M258,108 L300,108 Q306,128 300,148 L258,148 Q263,128 258,108Z" /><path d="M253,154 L305,154 Q313,178 305,204 L253,204 Q260,178 253,154Z" />
        <path d="M330,212 L372,190 L340,186Z" />
      </g>
      <rect x="226" y="172" width="12" height="14" fill="#c4b898" /><rect x="268" y="118" width="11" height="10" fill="#c4b898" /><rect x="284" y="176" width="9" height="16" fill="#c4b898" />
      <path d="M198,96 L219,110 M300,100 L278,96" stroke="#0f1720" strokeWidth="1" />
      <path d="M330,214 l40,-22" stroke="#0f1720" strokeWidth="2" />
    </g>
  </>;
}

function Vael({ id }: { id: string }) {
  const r = rng(5);
  return <>
    <defs>
      <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#151a2e" /><stop offset="1" stopColor="#2a3150" /></linearGradient>
    </defs>
    <rect width={W} height={H} fill={`url(#${id}s)`} />
    <g fill="#e9e3d6">{Array.from({ length: 40 }, (_, i) => <circle key={i} cx={r() * W} cy={r() * 150} r={r() * 1.2 + 0.3} opacity={0.3 + r() * 0.6} />)}</g>
    <rect y="240" width={W} height="60" fill="#0f1424" />
    <path d="M120,250 Q200,190 320,186 Q450,190 530,250Z" fill="#1a1f33" />
    {/* La Academia y su torre */}
    <g fill="#10142a">
      <rect x="200" y="150" width="70" height="60" /><rect x="372" y="146" width="80" height="64" />
      <rect x="296" y="60" width="50" height="150" /><path d="M290,62 L321,8 L352,62Z" />
      <path d="M196,152 L235,124 L274,152Z M368,148 L412,118 L456,148Z" />
    </g>
    <g fill="#f3e7c4">{[[306, 80], [326, 80], [306, 104], [326, 104], [306, 128], [326, 150], [214, 170], [246, 170], [390, 166], [430, 166], [410, 186]].map(([x, y], i) =>
      <rect key={i} x={x} y={y} width="8" height="12" rx="4" opacity={i === 5 ? 1 : 0.75} className={i === 5 ? 'lantern-glow' : undefined} />)}</g>
    <path d="M0,262 Q160,256 320,262 T640,262" stroke="#2d3757" fill="none" />
  </>;
}

function Mirr({ id }: { id: string }) {
  return <>
    <defs>
      <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ecebe6" /><stop offset="1" stopColor="#b8b4aa" /></linearGradient>
      <radialGradient id={`${id}g`}><stop offset="0" stopColor="#8fe0d2" stopOpacity=".9" /><stop offset="1" stopColor="#8fe0d2" stopOpacity="0" /></radialGradient>
    </defs>
    <rect width={W} height={H} fill={`url(#${id}s)`} />
    {/* Valdren, cubierta de hiedra */}
    <g fill="#a19c91">
      <rect x="20" y="90" width="90" height="170" /><path d="M20,90 L65,50 L110,90Z" />
      <rect x="500" y="70" width="110" height="190" /><rect x="530" y="30" width="30" height="40" />
      <rect x="140" y="150" width="60" height="110" /><rect x="430" y="140" width="56" height="120" />
    </g>
    <g fill="#ecebe6" opacity=".7">{[[40, 120], [74, 120], [40, 170], [520, 100], [570, 100], [520, 160], [570, 160], [154, 180], [446, 170]].map(([x, y], i) => <rect key={i} x={x} y={y} width="14" height="22" rx="7" />)}</g>
    <g fill="#5c7556" opacity=".8">
      <path d="M20,96 q10,40 -2,90 q14,-30 8,-90z M108,100 q-12,60 4,150 q-2,-80 -4,-150z M500,80 q14,70 -4,180 q16,-60 4,-180z M610,90 q-10,50 0,120 q4,-60 0,-120z" />
    </g>
    <rect y="258" width={W} height="42" fill="#9a958a" />
    {/* La plaza: estatuas. Elin levanta la mano hacia un pájaro de piedra. */}
    <Person x={250} y={262} s={1.15} fill="#87827a" />
    <Person x={300} y={262} s={0.82} armUp fill="#8d887f" />
    <g fill="#8d887f"><rect x="326" y="178" width="3" height="84" /><path d="M318,178 q8,-8 18,-2 l6,-3 l-4,5 q-6,4 -14,2z" /></g>
    <Person x={392} y={262} s={1.2} fill="#837e76" />
    {/* El fragmento del Anillo que te despertó */}
    <circle cx="470" cy="272" r="26" fill={`url(#${id}g)`} className="lantern-glow" />
    <path d="M458,276 l8,-14 l9,4 l6,12z" fill="#c8f3eb" />
  </>;
}

const SCENES: Record<OriginId, (p: { id: string }) => ReactNode> = {
  kirasame: Kirasame, hjaldmark: Hjaldmark, ceniza: Ceniza, velas: Velas, vael: Vael, mirr: Mirr,
};
const SEEDS: Record<OriginId, number> = { kirasame: 1, hjaldmark: 2, ceniza: 3, velas: 4, vael: 5, mirr: 6 };

/**
 * Paisaje del origen. `ambient` añade el clima animado y un botón para pararlo.
 * Sin `ambient`, es una miniatura quieta.
 */
export function OriginScene({ origin, ambient = false, label, className = '' }: { origin: OriginId; ambient?: boolean; label?: string; className?: string }) {
  const id = useId().replace(/:/g, '');
  const [still, setStill] = useState(false);
  const Scene = SCENES[origin];
  const w = ORIGIN_WEATHER[origin];
  return (
    <div className={`scene scene-${origin} ${ambient ? 'ambient' : 'thumb'} ${still ? 'still' : ''} ${className}`}>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
        <Scene id={id} />
        {ambient && <Particles kind={w.kind} seed={SEEDS[origin]} />}
      </svg>
      {ambient && <button className="scene-pause" onClick={() => setStill(s => !s)} aria-pressed={still}>
        {still ? `Reanudar ${w.label}` : `Detener ${w.label}`}</button>}
    </div>
  );
}

/** Sello rojo con el Anillo roto: marca lo que aún está sellado. */
export function SealMark({ size = 22 }: { size?: number }) {
  return (
    <svg className="seal-mark" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <rect x="1" y="1" width="22" height="22" rx="3" fill="#a8382b" />
      <ellipse cx="12" cy="12" rx="7.5" ry="4.2" transform="rotate(-12 12 12)" fill="none" stroke="#f3e9dc" strokeWidth="1.8" pathLength={100} strokeDasharray="82 10 100" />
      <circle cx="18.4" cy="6.6" r="1.1" fill="#f3e9dc" />
    </svg>
  );
}
