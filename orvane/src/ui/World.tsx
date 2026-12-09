import { beastById } from '../data/beasts';
import { rarityById } from '../data/rarity';
import { Rarity } from './Menus';
// El mundo: mapa con niebla de guerra, Códice por capas y Bestiario. Solo muestra lo que el personaje sabe.
import { useState } from 'react';
import { CODEX, CREATURES, PLACES, REGIONS, SIZE_NAME, TAME_NAME, regionById, type CodexCat } from '../data/world';
import { libreTravel, useApp, useLibreStatus } from '../state/store';
import { LOCATIONS, ROUTES, locationById, routesFrom, shortestPath, type MapLocation } from '../data/map';
import { FACTIONS } from '../data/factions';
import { sendaById } from '../data/sendas';
import type { CampaignState } from '../state/types';

type Tab = 'mapa' | 'codice' | 'bestiario';

export function World() {
  const { game } = useApp();
  const [tab, setTab] = useState<Tab>('mapa');
  if (!game) return null;
  return (
    <div className="sheet">
      <div className="world-tabs" role="tablist" aria-label="El mundo">
        {([['mapa', 'Mapa'], ['codice', 'Códice'], ['bestiario', 'Bestiario']] as const).map(([id, name]) =>
          <button key={id} role="tab" aria-selected={tab === id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>{name}</button>)}
      </div>
      {tab === 'mapa' && (game.chapter.id === 'mundo' && game.libre ? <OpenMap game={game} /> : <WorldMap visited={game.visited} />)}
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
          <Lands visited={visited} sel={sel} onSel={setSel} />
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
          <p className="small muted">{c.kind === 'hueco' ? 'Hueco' : c.kind === 'bestia' ? 'Bestia salvaje' : 'Criatura'} · {SIZE_NAME[c.size]}{c.region !== '?' ? ` · ${regionById(c.region)?.name}` : ''}{c.tame && c.tame !== 'nunca' && lv >= 2 ? ` · Lazo: ${TAME_NAME[c.tame]}` : ''}{beastById(c.id) ? <> · <Rarity tier={rarityById(beastById(c.id)!.rarity).tier} /></> : null}</p>
          <ul>{c.lore.slice(0, lv).map((l, i) => <li key={i}>{l}</li>)}</ul>
          {lv < 3 && <p className="small codex-more">Estudiándola sabrás más.</p>}
        </article>); })}
      {unknown > 0 && <p className="small muted">{unknown} criatura{unknown > 1 ? 's' : ''} que aún no has visto.</p>}
    </div>
  );
}

/** Fondo común de los mapas: la Niebla y las regiones (pisadas o de oídas). */
function Lands({ visited, sel, onSel }: { visited: string[]; sel: string | null; onSel?: (id: string) => void }) {
  return (
    <>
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
              <g key={g.id} className={`map-region ${v ? 'visited' : 'rumor'} ${sel === g.id ? 'sel' : ''} ${onSel ? '' : 'passive'}`} {...(onSel ? { role: 'button', tabIndex: 0, 'aria-pressed': sel === g.id,
                onClick: () => onSel(g.id), onKeyDown: (e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSel(g.id); } } } : { 'aria-hidden': true })}
                aria-label={`${g.name}${v ? ', visitada' : ', conocida de oídas'}`}>
                {g.islands ? <>
                  <path d={g.path} className="hit" />
                  {g.islands.map((p, i) => <path key={i} d={p} className="land" />)}
                </> : <path d={g.path} className="land" />}
                <text x={g.label[0]} y={g.label[1]} textAnchor="middle" className="map-label">{g.name}</text>
              </g>);
          })}
    </>
  );
}

const KIND_NAME: Record<MapLocation['kind'], string> = { ciudad: 'Ciudad', aldea: 'Aldea', puerto: 'Puerto', fortaleza: 'Fortaleza', ruina: 'Ruina', salvaje: 'Tierra salvaje', santuario: 'Santuario' };
const SERVICE_NAME: Record<string, string> = { posada: 'posada', mercado: 'mercado', sanador: 'sanador', herrero: 'herrero', biblioteca: 'biblioteca', arena: 'arena', barco: 'barcos' };

/** Mapa del mundo abierto: lugares, rutas, dónde estás y a dónde puedes ir. */
function OpenMap({ game }: { game: CampaignState }) {
  const here = game.libre!.place;
  const { busy } = useLibreStatus();
  const [sel, setSel] = useState<string>(here);
  const [msg, setMsg] = useState('');
  const near = new Set(routesFrom(here).map(r => r.to));
  // Ves lo que es público, lo de las regiones que has pisado y lo que está a un paso.
  const seen = (l: MapLocation) => l.public || game.visited.includes(l.region) || near.has(l.id) || l.id === here;
  const shown = LOCATIONS.filter(seen);
  const ids = new Set(shown.map(l => l.id));
  const loc = locationById(sel) ?? locationById(here)!;
  const path = shortestPath(here, loc.id);
  const known = game.visited.includes(loc.region);
  const factions = FACTIONS.filter(f => f.presence.includes(loc.id));
  const blocked = busy ? 'Espera a que termine el narrador.' : game.libre!.fight ? 'Estás en mitad de un combate.' : game.libre!.pending ? 'Hay una prueba pendiente.' : null;
  const go = async () => { setMsg(''); const e = await libreTravel(loc.id); if (e) setMsg(e); };
  const pick = (id: string) => { setSel(id); setMsg(''); };
  return (
    <div className="map-layout open-layout">
      <figure className="map-frame">
        <svg viewBox="0 0 1000 700" className="map open-map" role="group" aria-label="Mapa de las Tierras Amuralladas">
          <Lands visited={game.visited} sel={null} />
          <g className="map-routes" aria-hidden="true">
            {ROUTES.filter(([a, b]) => ids.has(a) && ids.has(b)).map(([a, b, , by]) => {
              const p = locationById(a)!.at, q = locationById(b)!.at;
              const on = path && path.stops.some((x, i) => i > 0 && ((path.stops[i - 1] === a && x === b) || (path.stops[i - 1] === b && x === a)));
              return <line key={`${a}-${b}`} x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} className={`route ${by} ${on ? 'on' : ''}`} />;
            })}
          </g>
          {shown.map(l => (
            <g key={l.id} className={`map-loc ${l.id === here ? 'here' : ''} ${l.id === loc.id ? 'sel' : ''} ${game.visited.includes(l.region) ? '' : 'rumor'}`} role="button" tabIndex={0}
              aria-label={`${l.name}${l.id === here ? ', estás aquí' : ''}`} aria-pressed={l.id === loc.id}
              onClick={() => pick(l.id)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(l.id); } }}>
              <circle cx={l.at[0]} cy={l.at[1]} r="18" className="hit" />
              <circle cx={l.at[0]} cy={l.at[1]} r={l.kind === 'ciudad' ? 9 : 7} className="dot" />
              {l.id === here && <circle cx={l.at[0]} cy={l.at[1]} r="15" className="ring-here" />}
              {(l.id === here || l.id === loc.id || near.has(l.id)) ? <text x={l.at[0] + 14} y={l.at[1] + 7}>{l.name}</text> : <title>{l.name}</title>}
            </g>))}
        </svg>
        <figcaption className="small muted">Ves los lugares públicos, los de las regiones que has pisado y los que están a un paso; se nombran los que tienes a un paso. Las líneas discontinuas son rutas en barco.</figcaption>
      </figure>
      <aside className="paper region-card" aria-live="polite">
        <div className="region-body" key={loc.id}>
          <h2>{loc.name}</h2>
          <p className="region-epithet">{KIND_NAME[loc.kind]} · {regionById(loc.region)?.name}</p>
          {known || loc.id === here ? <p>{loc.desc}</p> : <p className="sealed-li small">No has estado en esta región. Lo que sabes es lo que cuenta la gente.</p>}
          <p className="small">Peligro: <span className="danger" aria-label={`${loc.danger} de 5`}>{Array.from({ length: 5 }, (_, i) => <i key={i} className={i < loc.danger ? 'on' : ''} />)}</span></p>
          {known && loc.services.length > 0 && <p className="small">Hay {loc.services.map(x => SERVICE_NAME[x]).join(', ')}.</p>}
          {known && loc.trains.length > 0 && <p className="small">Aquí te pueden enseñar: {loc.trains.map(t => sendaById(t)!.name).join(', ')}.</p>}
          {known && factions.length > 0 && <p className="small">Aquí están: {factions.map(f => f.name).join(', ')}.</p>}
          {loc.id === here ? <p className="tag here-tag">Estás aquí</p> : path ? <>
            <p className="small">{path.days ? `${path.days} ${path.days === 1 ? 'día' : 'días'} de viaje` : 'Al lado'}{path.stops.length > 2 ? `, por ${path.stops.slice(1, -1).map(x => locationById(x)!.name).join(', ')}` : ''}.{path.days > 0 && loc.danger >= 3 ? ' El camino no es seguro.' : ''}</p>
            <button className="primary travel-btn" disabled={!!blocked} onClick={go}>{path.days ? `Viajar (${path.days} ${path.days === 1 ? 'día' : 'días'})` : 'Ir'}</button>
            {blocked && <p className="small muted">{blocked}</p>}
          </> : <p className="small muted">No conoces ningún camino hasta aquí.</p>}
          {msg && <p className="error small" role="alert">{msg}</p>}
        </div>
      </aside>
    </div>
  );
}
