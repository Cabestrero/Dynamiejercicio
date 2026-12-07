// El mundo: mapa con niebla de guerra, Códice por capas y Bestiario. Solo muestra lo que el personaje sabe.
import { useState } from 'react';
import { CODEX, CREATURES, PLACES, REGIONS, SIZE_NAME, TAME_NAME, regionById, type CodexCat } from '../data/world';
import { useApp } from '../state/store';
import { GameNav } from './Sheet';

type Tab = 'mapa' | 'codice' | 'bestiario';

export function World() {
  const { game } = useApp();
  const [tab, setTab] = useState<Tab>('mapa');
  if (!game) return null;
  return (
    <div className="sheet">
      <GameNav />
      <div className="world-tabs" role="tablist" aria-label="El mundo">
        {([['mapa', 'Mapa'], ['codice', 'Códice'], ['bestiario', 'Bestiario']] as const).map(([id, name]) =>
          <button key={id} role="tab" aria-selected={tab === id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>{name}</button>)}
      </div>
      {tab === 'mapa' && <WorldMap visited={game.visited} />}
      {tab === 'codice' && <Codex known={game.codex} />}
      {tab === 'bestiario' && <Bestiary levels={game.bestiary} />}
    </div>
  );
}

function WorldMap({ visited }: { visited: string[] }) {
  const [sel, setSel] = useState<string>(visited[0] ?? 'aurelia');
  const r = regionById(sel)!; const been = visited.includes(sel);
  return (
    <div className="map-layout">
      <figure className="map-frame">
        <svg viewBox="0 0 1000 700" className="map" role="group" aria-label="Mapa de las Tierras Amuralladas">
          <defs>
            <radialGradient id="fog" cx="50%" cy="50%" r="50%"><stop offset=".78" stopColor="#1a2130" /><stop offset=".9" stopColor="#3a4456" /><stop offset="1" stopColor="#10141c" /></radialGradient>
            <pattern id="unknown" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
              <rect width="10" height="10" fill="#222a38" /><line x1="0" y1="0" x2="0" y2="10" stroke="#2f394b" strokeWidth="4" /></pattern>
          </defs>
          <ellipse cx="500" cy="365" rx="490" ry="330" fill="url(#fog)" />
          <ellipse cx="500" cy="365" rx="430" ry="290" fill="#152131" />
          <text x="500" y="44" textAnchor="middle" className="map-niebla">LA NIEBLA</text>
          {REGIONS.map(g => {
            const v = visited.includes(g.id);
            return (
              <g key={g.id} className={`map-region ${v ? 'visited' : 'rumor'} ${sel === g.id ? 'sel' : ''}`} role="button" tabIndex={0}
                aria-label={`${g.name}${v ? ', visitada' : ', conocida de oídas'}`} aria-pressed={sel === g.id}
                onClick={() => setSel(g.id)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSel(g.id); } }}>
                {g.islands ? <>
                  <path d={g.path} className="hit" />
                  {g.islands.map((p, i) => <path key={i} d={p} className="land" />)}
                </> : <path d={g.path} className="land" />}
                <text x={g.label[0]} y={g.label[1]} textAnchor="middle" className="map-label">{g.name}</text>
              </g>);
          })}
          {PLACES.filter(p => p.public || visited.includes(p.region)).map(p => (
            <g key={p.id} className="map-place" aria-hidden="true">
              <circle cx={p.at[0]} cy={p.at[1]} r="6" /><text x={p.at[0] + 10} y={p.at[1] + 5}>{p.name}</text>
            </g>))}
        </svg>
        <figcaption className="small muted">Las regiones que has pisado se ven con detalle; el resto solo las conoces de oídas.</figcaption>
      </figure>
      <aside className="paper region-card" aria-live="polite">
        <div className="region-body" key={sel}>
        <h2>{r.name}</h2>
        <p className="region-epithet">{r.epithet}</p>
        <p>{r.common}</p>
        {been ? <p>{r.detail}</p> : <p className="sealed-li small">No has estado aquí. Lo que sabes es lo que cuenta la gente.</p>}
        <p className="small">Peligro: <span className="danger" aria-label={`${r.danger} de 5`}>{Array.from({ length: 5 }, (_, i) => <i key={i} className={i < r.danger ? 'on' : ''} />)}</span></p>
        </div>
        <ul className="region-list" aria-label="Todas las regiones">{REGIONS.map(g => <li key={g.id}>
          <button className={`small ${sel === g.id ? 'on' : ''}`} onClick={() => setSel(g.id)}>{g.name}{visited.includes(g.id) ? ' ✓' : ''}</button></li>)}</ul>
      </aside>
    </div>
  );
}

const CATS: CodexCat[] = ['El mundo', 'Historia', 'El poder', 'Facciones', 'Lugares'];

function Codex({ known }: { known: string[] }) {
  const [cat, setCat] = useState<CodexCat>('El mundo');
  const entries = CODEX.filter(c => c.cat === cat);
  const shown = entries.filter(c => known.includes(c.id));
  const hidden = entries.length - shown.length;
  return (
    <div className="codex">
      <div className="seg wrap">{CATS.map(c => <button key={c} className={cat === c ? 'on' : ''} aria-pressed={cat === c} onClick={() => setCat(c)}>{c}</button>)}</div>
      <div className="codex-list">
        {shown.map(e => {
          const layers = e.layers ?? []; const open = layers.filter(l => known.includes(l.id));
          return (
            <article key={e.id} className="paper codex-entry">
              <h3>{e.title}</h3>
              <p className="codex-said"><span className="said-label">Lo que se cuenta</span>{e.text}</p>
              {open.map(l => <p key={l.id} className="codex-truth"><span className="said-label">{l.title}</span>{l.text}</p>)}
              {layers.length > open.length && <p className="small codex-more">Hay algo más que todavía no sabes.</p>}
            </article>);
        })}
        {shown.length === 0 && <p className="muted">Aún no sabes nada de esto.</p>}
        {hidden > 0 && <p className="small muted">{hidden} entrada{hidden > 1 ? 's' : ''} por descubrir en esta sección.</p>}
      </div>
    </div>
  );
}

const LEVEL_NAME = ['', 'Vista', 'Estudiada', 'Comprendida'];

function Bestiary({ levels }: { levels: Record<string, number> }) {
  const seen = CREATURES.filter(c => (levels[c.id] ?? 0) > 0);
  const unknown = CREATURES.length - seen.length;
  return (
    <div className="codex-list">
      <p className="small muted">Cada criatura se completa estudiándola: observándola, leyendo sobre ella o con una tirada de Naturaleza o Deducción. Saber qué teme y qué respeta abre el camino para vencerla… o para forjar un Lazo con ella.</p>
      {seen.map(c => { const lv = levels[c.id]; return (
        <article key={c.id} className="paper codex-entry">
          <h3>{c.name} <span className="tag">{LEVEL_NAME[lv]}</span></h3>
          <p className="small muted">{c.kind === 'hueco' ? 'Hueco' : 'Criatura'} · {SIZE_NAME[c.size]}{c.region !== '?' ? ` · ${regionById(c.region)?.name}` : ''}{c.tame && lv >= 2 ? ` · Lazo: ${TAME_NAME[c.tame]}` : ''}</p>
          <ul>{c.lore.slice(0, lv).map((l, i) => <li key={i}>{l}</li>)}</ul>
          {lv < 3 && <p className="small codex-more">Estudiándola sabrás más.</p>}
        </article>); })}
      {unknown > 0 && <p className="small muted">{unknown} criatura{unknown > 1 ? 's' : ''} que aún no has visto.</p>}
    </div>
  );
}
