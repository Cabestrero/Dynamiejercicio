// Ilustraciones procedurales en SVG: retratos, escenas por bioma y hora, mapas regional y mundial.
import type { Biome } from '../data/types';
import type { Appearance } from '../state/types';
import { LOCATIONS, ROUTES } from '../data/valdoria';
import { CONTINENTS } from '../data/world';
import type { Discovery } from '../state/types';

export function Portrait({ raceId, appearance, size }: { raceId: string; appearance: Appearance; size?: number }) {
  const { skin, hair, accent } = appearance;
  const elf = raceId === 'elfo' || raceId === 'feerico';
  return (
    <svg className="portrait" viewBox="0 0 100 100" role="img" aria-label="Retrato" style={size ? { width: size, height: size } : undefined}>
      <defs>
        <radialGradient id="pbg" cx="50%" cy="35%" r="70%"><stop offset="0" stopColor="#5a4632" /><stop offset="1" stopColor="#17100b" /></radialGradient>
        <linearGradient id="pcl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={accent} /><stop offset="1" stopColor="#000" stopOpacity=".7" /></linearGradient>
      </defs>
      <rect width="100" height="100" fill="url(#pbg)" />
      <path d="M12 100 Q16 70 50 66 Q84 70 88 100Z" fill="url(#pcl)" />
      <path d="M38 64 L50 74 L62 64" fill="none" stroke="#e2c27d" strokeWidth="2" />
      {raceId === 'tiefling' && <><path d="M34 30 Q22 12 30 4 Q32 18 40 26Z" fill="#3a2a2a" /><path d="M66 30 Q78 12 70 4 Q68 18 60 26Z" fill="#3a2a2a" /></>}
      {elf && <><path d="M28 44 L14 30 L31 52Z" fill={skin} /><path d="M72 44 L86 30 L69 52Z" fill={skin} /></>}
      <ellipse cx="50" cy={raceId === 'enano' || raceId === 'mediano' || raceId === 'gnomo' ? 48 : 45} rx={raceId === 'orco' || raceId === 'draconido' ? 22 : 19} ry="23" fill={skin} />
      {raceId === 'draconido' && <path d="M34 40 Q50 30 66 40 M36 50 Q50 44 64 50" stroke="#000" strokeOpacity=".25" strokeWidth="2" fill="none" />}
      <path d={raceId === 'draconido' ? 'M30 34 Q50 14 70 34 L66 26 Q50 18 34 26Z' : 'M29 42 Q28 18 50 18 Q72 18 71 42 Q66 28 50 28 Q36 28 29 42Z'} fill={raceId === 'draconido' ? '#00000044' : hair} />
      <ellipse cx="42" cy="46" rx="2.6" ry="2" fill={raceId === 'tiefling' ? '#f0c040' : '#1b130d'} />
      <ellipse cx="58" cy="46" rx="2.6" ry="2" fill={raceId === 'tiefling' ? '#f0c040' : '#1b130d'} />
      <path d="M44 58 Q50 61 56 58" stroke="#5a2a1a" strokeWidth="1.6" fill="none" />
      {raceId === 'orco' && <><path d="M42 60 L41 54 L44 59Z" fill="#f4ecd8" /><path d="M58 60 L59 54 L56 59Z" fill="#f4ecd8" /></>}
      {raceId === 'enano' && <path d="M32 52 Q34 80 50 84 Q66 80 68 52 Q60 62 50 62 Q40 62 32 52Z" fill={hair} />}
      {raceId === 'gnomo' && <ellipse cx="50" cy="52" rx="4" ry="3" fill="#00000022" />}
    </svg>
  );
}

const SKY = (h: number) => h < 5 || h >= 21 ? ['#0b1026', '#263055'] : h < 8 ? ['#f0a46a', '#7d6a9a'] : h < 18 ? ['#8fc0e8', '#e7e2c8'] : ['#e8875a', '#5a3d6a'];

export function SceneArt({ biome, hour, seed = 1 }: { biome: Biome; hour: number; seed?: number }) {
  const [top, bottom] = SKY(hour);
  const night = hour < 5 || hour >= 21;
  const r = (n: number) => { const x = Math.sin(seed * 999 + n * 77.7) * 10000; return x - Math.floor(x); };
  const trees = Array.from({ length: 14 }, (_, i) => ({ x: i * 75 + r(i) * 40, h: 70 + r(i + 30) * 70 }));
  return (
    <svg viewBox="0 0 1000 375" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={top} /><stop offset="1" stopColor={bottom} /></linearGradient>
        <linearGradient id="fog" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#fff" stopOpacity=".18" /></linearGradient>
      </defs>
      <rect width="1000" height="375" fill="url(#sky)" />
      {night ? <circle cx="820" cy="70" r="26" fill="#f4f0d8" opacity=".9" /> : <circle cx="160" cy="80" r="34" fill="#fff3c4" opacity=".85" />}
      {night && Array.from({ length: 40 }, (_, i) => <circle key={i} cx={r(i) * 1000} cy={r(i + 99) * 180} r={r(i + 7) * 1.4 + .3} fill="#fff" opacity=".7" />)}
      <path d="M0 230 L120 150 L240 210 L380 120 L520 200 L660 140 L800 210 L1000 150 L1000 375 L0 375Z" fill="#5d6a7a" opacity=".55" />
      {biome === 'montana' || biome === 'fortaleza' || biome === 'subterraneo' ? <>
        <path d="M0 280 L180 90 L300 220 L460 60 L620 240 L760 110 L1000 280 L1000 375 L0 375Z" fill="#4a423b" />
        <path d="M460 60 L500 110 L470 100 L440 120Z M180 90 L210 130 L180 120 L160 135Z" fill="#eee" opacity=".8" />
        {biome === 'fortaleza' && <g fill="#2b2420"><rect x="560" y="200" width="160" height="110" /><rect x="545" y="180" width="40" height="130" /><rect x="695" y="180" width="40" height="130" /><path d="M610 310 L610 255 Q640 230 670 255 L670 310Z" fill="#c98a3a" opacity=".8" /></g>}
        {biome === 'subterraneo' && <rect width="1000" height="375" fill="#000" opacity=".55" />}
      </> : null}
      {(biome === 'bosque' || biome === 'aldea' || biome === 'camino') && trees.map((t, i) => (
        <g key={i}><rect x={t.x + 14} y={330 - t.h * .3} width="8" height={t.h * .35} fill="#3a2a1a" />
          <path d={`M${t.x} ${335 - t.h * .25} L${t.x + 18} ${335 - t.h} L${t.x + 36} ${335 - t.h * .25}Z`} fill={biome === 'bosque' ? '#1f3a24' : '#355a32'} /></g>
      ))}
      {biome === 'costa' && <><rect y="260" width="1000" height="115" fill="#2f5f86" /><path d="M0 268 Q50 262 100 268 T200 268 T300 268 T400 268 T500 268 T600 268 T700 268 T800 268 T900 268 T1000 268" stroke="#cde" strokeOpacity=".5" fill="none" strokeWidth="3" />
        <g fill="#3a2a1a"><rect x="760" y="120" width="26" height="150" /><path d="M752 120 L773 90 L794 120Z" fill="#9b2c22" /><circle cx="773" cy="110" r="6" fill="#ffe38a" /></g>
        <path d="M280 255 L330 255 L320 270 L290 270Z M305 255 L305 215 L330 245Z" fill="#2a1d12" /></>}
      {(biome === 'aldea' || biome === 'ciudad') && <g>
        {Array.from({ length: biome === 'ciudad' ? 11 : 6 }, (_, i) => { const x = 160 + i * (biome === 'ciudad' ? 62 : 110); const h = biome === 'ciudad' ? 70 + r(i) * 60 : 45; return (
          <g key={i}><rect x={x} y={315 - h} width="52" height={h} fill={biome === 'ciudad' ? '#6b5d52' : '#8a7356'} /><path d={`M${x - 6} ${315 - h} L${x + 26} ${290 - h} L${x + 58} ${315 - h}Z`} fill="#4a2f22" />
            <rect x={x + 20} y={300 - h / 2} width="10" height="12" fill="#ffd98a" opacity={night ? 1 : .5} /></g>); })}
        {biome === 'ciudad' && <g fill="#5d5249"><rect x="420" y="110" width="120" height="120" /><rect x="400" y="80" width="34" height="150" /><rect x="526" y="80" width="34" height="150" /><path d="M396 80 L417 50 L438 80Z M522 80 L543 50 L564 80Z" fill="#4a2f22" /></g>}
      </g>}
      {biome === 'ruinas' && <g fill="#1c1a1f">
        {[120, 260, 430, 610, 780].map((x, i) => <rect key={x} x={x} y={90 + (i % 2) * 40} width="38" height={260 - (i % 2) * 40} />)}
        <rect x="240" y="80" width="240" height="22" /><circle cx="450" cy="200" r="60" fill="none" stroke="#7fd0c8" strokeOpacity=".25" strokeWidth="2" />
      </g>}
      {biome === 'desierto' && <path d="M0 290 Q250 240 500 290 T1000 280 L1000 375 L0 375Z" fill="#d6aa62" />}
      <path d="M0 330 Q250 310 500 330 T1000 325 L1000 375 L0 375Z" fill={biome === 'costa' ? '#c9b07a' : biome === 'ruinas' ? '#4a4652' : '#3e4f2c'} />
      <rect width="1000" height="375" fill="url(#fog)" />
      {night && <rect width="1000" height="375" fill="#0b1026" opacity=".35" />}
    </svg>
  );
}

export function RegionMap({ discovered, current, onPick, reachable }: { discovered: Record<string, Discovery>; current: string; onPick?: (id: string) => void; reachable: string[] }) {
  const S = 10; // escala
  const known = (id: string) => !!discovered[id];
  return (
    <svg className="map" viewBox="0 0 1000 700" role="img" aria-label="Mapa de Valdoria">
      <defs>
        <pattern id="hatch" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M0 8 L8 0" stroke="#8a7350" strokeOpacity=".25" /></pattern>
        <radialGradient id="fogm" cx="50%" cy="50%" r="60%"><stop offset=".55" stopColor="#e9dbb5" stopOpacity="0" /><stop offset="1" stopColor="#c8b38a" /></radialGradient>
      </defs>
      <rect width="1000" height="700" fill="#e9dbb5" />
      <path d="M0 0 L120 0 Q90 200 140 330 Q100 520 60 700 L0 700Z" fill="#9fb9c4" />
      <text x="40" y="380" fontSize="20" fill="#3f5f73" transform="rotate(-80 40 380)">Mar Callado</text>
      <path d="M770 0 L1000 0 L1000 380 Q900 300 860 220 Q800 120 770 0Z" fill="url(#hatch)" />
      <text x="760" y="60" fontSize="18" fill="#5a4632">Montañas de Drakhar</text>
      <path d="M260 30 Q420 0 520 60 Q500 170 360 170 Q250 150 260 30Z" fill="#7e9a6a" opacity=".55" />
      <path d="M560 520 Q620 480 680 540 Q660 640 560 640 Q500 600 560 520Z" fill="#9b8e88" opacity=".45" />
      <path d="M140 420 Q400 360 620 300 Q760 240 900 200" stroke="#6d8ea3" strokeWidth="5" fill="none" opacity=".6" />
      {ROUTES.filter(r => known(r.from) && known(r.to)).map(r => {
        const a = LOCATIONS.find(l => l.id === r.from)!, b = LOCATIONS.find(l => l.id === r.to)!;
        return <line key={r.from + r.to} x1={a.map[0] * S} y1={a.map[1] * S} x2={b.map[0] * S} y2={b.map[1] * S}
          stroke="#6b4a22" strokeWidth={r.road === 'calzada' ? 4 : 2.5} strokeDasharray={r.road === 'sendero' ? '6 6' : r.road === 'camino' ? '14 5' : undefined} opacity=".75" />;
      })}
      {LOCATIONS.filter(l => known(l.id)).map(l => {
        const here = l.id === current; const visited = discovered[l.id] === 'visitado'; const can = reachable.includes(l.id);
        return (
          <g key={l.id} className="node" transform={`translate(${l.map[0] * S} ${l.map[1] * S})`} onClick={() => can && onPick?.(l.id)}
            role={can ? 'button' : undefined} tabIndex={can ? 0 : undefined} onKeyDown={e => { if (can && (e.key === 'Enter' || e.key === ' ')) onPick?.(l.id); }} aria-label={can ? `Viajar a ${l.name}` : l.name}>
            {here && <circle r="22" fill="none" stroke="#9b2c22" strokeWidth="3"><animate attributeName="r" values="18;26;18" dur="2.4s" repeatCount="indefinite" /></circle>}
            <circle r={l.type === 'ciudad' ? 13 : 10} fill={visited ? '#7a3b12' : '#f3e8cf'} stroke="#3b2a16" strokeWidth="3" />
            {can && !here && <circle r="5" fill="#c19a4b" />}
            <text y={-20} textAnchor="middle" fontSize="20" fill="#2a1d12" fontWeight="700">{visited ? l.name : `${l.name} (?)`}</text>
          </g>);
      })}
      <rect width="1000" height="700" fill="url(#fogm)" pointerEvents="none" />
      <g transform="translate(930 620)"><circle r="34" fill="#f3e8cf" stroke="#6b4a22" /><path d="M0 -30 L7 0 L0 30 L-7 0Z" fill="#7a3b12" /><text y="-38" textAnchor="middle" fontSize="16">N</text></g>
    </svg>
  );
}

export function WorldMap({ known }: { known: string[] }) {
  return (
    <svg className="map" viewBox="0 0 900 600" role="img" aria-label="Mapa de Aethoria">
      <rect width="900" height="600" fill="#9fb9c4" />
      {CONTINENTS.map(c => {
        const k = known.includes(c.id);
        return (
          <g key={c.id}>
            <path d={c.mapShape} fill={k ? '#e9dbb5' : '#c8bfa8'} stroke="#6b4a22" strokeWidth="3" opacity={k ? 1 : .55} strokeDasharray={k ? undefined : '8 6'} />
            <text x={c.mapLabel[0]} y={c.mapLabel[1]} textAnchor="middle" fontSize="20" fill="#2a1d12">{k ? c.name : c.id === 'vhaltharen' ? '¿?' : c.name}</text>
          </g>);
      })}
      <circle cx="350" cy="250" r="6" fill="#9b2c22" /><text x="350" y="275" textAnchor="middle" fontSize="13">Valdoria</text>
      <text x="80" y="460" fontSize="15" fill="#3f5f73">Niebla perpetua</text>
    </svg>
  );
}
