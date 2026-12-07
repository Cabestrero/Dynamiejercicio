import { useEffect, useMemo, useRef, useState } from 'react';
import { D20, DiceTray } from './DiceTray';
import { classById } from '../data/classes';
import { itemById } from '../data/items';
import { COMPANIONS, questById } from '../data/quests';
import { raceById } from '../data/races';
import { locationById, NPCS } from '../data/valdoria';
import { ABILITIES } from '../data/types';
import { mod, xpForNext, XP_TABLE, defense } from '../engine/character';
import { approvalLabel } from '../engine/companions';
import { timeLabel, travelOptions } from '../engine/travel';
import { dispatch, playerTurn, setApp, useApp, View } from '../state/store';
import type { CampaignState, NarrativeEntry } from '../state/types';
import { Portrait, SceneArt } from './art';
import { Bar, Coins, Section, Statuses, sign } from './common';
import { CombatView } from './CombatView';
import { CharacterSheet, CompanionsView, InventoryView, JournalView, QuestsView, SettingsView, WorldView } from './views';

const NAV: [View, string][] = [['juego', 'Aventura'], ['personaje', 'Personaje'], ['mundo', 'Mundo'], ['inventario', 'Inventario'], ['misiones', 'Misiones'], ['diario', 'Diario'], ['compañeros', 'Compañeros'], ['combate', 'Registro de combate'], ['config', 'Configuración']];

export function GameLayout({ game }: { game: CampaignState }) {
  const view = useApp(s => s.view);
  const saveStatus = useApp(s => s.saveStatus);
  const [banner, setBanner] = useState<number | null>(null);
  const prevLevel = useRef(game.character.level);
  useEffect(() => {
    if (game.character.level > prevLevel.current) { setBanner(game.character.level); const t = window.setTimeout(() => setBanner(null), 3200); prevLevel.current = game.character.level; return () => clearTimeout(t); }
    prevLevel.current = game.character.level;
  }, [game.character.level]);
  return (
    <div className="app">
      <DiceTray rolls={game.rollLog} compact={!!game.combat && !game.combat.over} />
      {banner && <div className="levelup" role="status" onClick={() => setBanner(null)}><div className="ribbon"><small>{game.character.name} alcanza el</small>Nivel {banner}</div></div>}
      <header className="topbar">
        <div className="brand">AETHORIA<small>Las Crónicas de los Cinco Continentes</small></div>
        <nav className="nav" aria-label="Secciones">
          {NAV.map(([v, label]) => <button key={v} className={view === v ? 'on' : ''} aria-current={view === v ? 'page' : undefined} onClick={() => setApp({ view: v })}>{label}{v === 'combate' && game.combat && !game.combat.over ? ' ⚔' : ''}</button>)}
        </nav>
        {saveStatus && <span className={`save-status ${saveStatus.ok ? 'ok' : 'err'}`} title={saveStatus.text}>{saveStatus.ok ? '✓ Guardado' : '✗ Sin guardar'}</span>}
      </header>
      <div className="layout">
        <LeftPanel g={game} />
        <main className="center">
          {view === 'juego' && <SceneView g={game} />}
          {view === 'combate' && <CombatView g={game} />}
          {view === 'personaje' && <CharacterSheet g={game} />}
          {view === 'mundo' && <WorldView g={game} />}
          {view === 'inventario' && <InventoryView g={game} />}
          {view === 'misiones' && <QuestsView g={game} />}
          {view === 'diario' && <JournalView g={game} />}
          {view === 'compañeros' && <CompanionsView g={game} />}
          {view === 'config' && <SettingsView g={game} />}
        </main>
        <RightPanel g={game} />
      </div>
    </div>
  );
}

function LeftPanel({ g }: { g: CampaignState }) {
  const ch = g.character; const [open, setOpen] = useState(false);
  const pcHp = g.combat && !g.combat.over ? g.combat.combatants.find(c => c.uid === 'pc')!.hp : ch.hp;
  const prev = XP_TABLE[ch.level - 1] ?? 0; const next = xpForNext(ch.level);
  return (
    <aside className={`side left ${open ? '' : 'collapsed'}`} aria-label="Personaje">
      <div className="panel">
        <Portrait raceId={ch.raceId} appearance={ch.appearance} />
        <div className="charname">{ch.name}</div>
        <div className="small muted">{raceById(ch.raceId)?.name} · {classById(ch.classId)?.name} · Nivel {ch.level}</div>
        <div style={{ clear: 'both' }} />
        <Bar kind="hp" value={pcHp} max={ch.maxHp} label="Salud" />
        <Bar kind="st" value={ch.stamina} max={ch.maxStamina} label="Resistencia" />
        {ch.maxMana > 0 && <Bar kind="mp" value={ch.mana} max={ch.maxMana} label="Maná" />}
        <Bar kind="xp" value={ch.xp - prev} max={Number.isFinite(next) ? next - prev : 1} label={`XP (${ch.xp})`} />
        <button className="drawer-toggle dark small" onClick={() => setOpen(!open)} aria-expanded={open}>{open ? 'Ocultar detalles' : 'Ver atributos y recursos'}</button>
      </div>
      <div className="panel">
        <div className="attrs">{ABILITIES.map(a => <div className="attr" key={a}><b>{a}</b><span>{ch.abilities[a]}</span> <em>{sign(mod(ch.abilities[a]))}</em></div>)}</div>
        <Section title="Defensa y recursos"><div className="small">Defensa {defense(ch)} · Monedas: <Coins copper={g.coins} /></div></Section>
        <Section title="Estados"><Statuses list={ch.statuses} /></Section>
      </div>
    </aside>
  );
}

function RightPanel({ g }: { g: CampaignState }) {
  const loc = locationById(g.locationId)!;
  const npcs = NPCS.filter(n => n.locationId === g.locationId && g.npcs[n.id]?.alive !== false);
  const recruitable = COMPANIONS.filter(c => c.locationId === g.locationId && !g.companions[c.id].recruited && g.companions[c.id].alive);
  const party = COMPANIONS.filter(c => g.companions[c.id].inParty);
  const active = Object.entries(g.quests).filter(([, q]) => q.status === 'activa');
  return (
    <aside className="side right" aria-label="Contexto">
      <div className="panel">
        <h3 style={{ color: 'var(--brass2)' }}>{loc.name}</h3>
        <div className="tiny muted">Día {g.world.day} · {String(Math.floor(g.world.hour)).padStart(2, '0')}:00 · {timeLabel(g.world.hour)}</div>
        <Section title="Aquí se encuentra">
          <ul className="list small">
            {npcs.map(n => <li key={n.id}><b>{n.name}</b> — {n.role}{n.merchant && <> · <button className="small ghost" onClick={() => setApp({ view: 'inventario' })}>Comerciar</button></>}
              <div className="row" style={{ marginTop: 4 }}><button className="small dark" onClick={() => void playerTurn(`Me acerco a ${n.name} y hablo con ${n.name.split(' ')[0]}.`)}>Hablar</button></div></li>)}
            {recruitable.map(c => <li key={c.id}><b>{c.name}</b> — {raceById(c.race)?.name} {classById(c.classId)?.name.toLowerCase()} <span className="tag">reclutable</span>
              <div className="row" style={{ marginTop: 4 }}><button className="small dark" onClick={() => void playerTurn(`Me acerco a ${c.name} para conocerle.`)}>Hablar</button><button className="small" onClick={() => dispatch({ type: 'recruit', companion: c.id })}>Reclutar ({c.recruit.skill} CD {c.recruit.dc})</button></div></li>)}
            {!npcs.length && !recruitable.length && <li className="muted">Nadie a la vista.</li>}
          </ul>
        </Section>
      </div>
      <div className="panel">
        <Section title="Misiones activas">
          <ul className="list small">{active.length ? active.map(([id, q]) => { const qd = questById(id)!; return <li key={id}><b>{qd.name}</b><div className="muted">{qd.stages.find(s => s.id === q.stage)?.text}</div></li>; }) : <li className="muted">Ninguna. Habla con la gente o explora.</li>}</ul>
        </Section>
        <Section title="Grupo">
          <ul className="list small">{party.length ? party.map(c => { const st = g.companions[c.id]; return <li key={c.id}><b>{c.name}</b> · {approvalLabel(st.approval)}<Bar kind="hp" value={st.hp} max={st.maxHp} label="PV" /></li>; }) : <li className="muted">Viajas solo.</li>}</ul>
        </Section>
        <Section title="Equipo">
          <div className="small">{(['weapon', 'armor', 'shield'] as const).map(k => g.character.equipment[k] ? itemById(g.character.equipment[k]!)?.name : null).filter(Boolean).join(' · ') || 'Nada equipado'}</div>
          <div className="tiny muted">{g.inventory.reduce((a, e) => a + e.qty, 0)} objetos en la mochila</div>
        </Section>
      </div>
    </aside>
  );
}

function SceneView({ g }: { g: CampaignState }) {
  const loc = locationById(g.locationId)!;
  const busy = useApp(s => s.busy);
  const provider = useApp(s => s.activeProvider);
  const [text, setText] = useState('');
  const logRef = useRef<HTMLDivElement>(null);
  const last = g.narrative[g.narrative.length - 1];
  const firstId = useRef(last?.id ?? 0); // las entradas anteriores al montaje no se animan
  const lastNarr = [...g.narrative].reverse().find(n => n.role === 'dm' || n.role === 'npc');
  useEffect(() => { logRef.current?.scrollTo({ top: logRef.current.scrollHeight }); }, [g.narrative.length, busy]);
  const send = (t: string) => { if (!t.trim() || busy) return; void playerTurn(t); setText(''); };
  const travel = travelOptions(g);
  const inCombat = g.combat && !g.combat.over;
  const sugg = g.suggestions ?? [];

  return (
    <>
      <div className="scene">
        <div className="scene-layer" key={loc.id}><SceneArt biome={loc.type} hour={g.world.hour} seed={loc.map[0]} /></div>
        <div className="caption"><div><h2>{loc.name}</h2><div className="tiny">{loc.population ?? 'Despoblado'} · Peligro {'◆'.repeat(loc.danger)}{'◇'.repeat(5 - loc.danger)}</div></div></div>
      </div>
      {g.pendingEncounter && <div className="encounter" role="alert">
        <b>Encuentro.</b> {g.pendingEncounter.text}
        <div className="row" style={{ marginTop: 8 }}>
          <button className="danger" onClick={() => dispatch({ type: 'encounter', choice: 'luchar' })}>Luchar</button>
          <button onClick={() => dispatch({ type: 'encounter', choice: 'evitar' })}>Evitar (Sigilo)</button>
          <button className="dark" onClick={() => dispatch({ type: 'encounter', choice: 'parlamentar' })}>Parlamentar (Persuasión)</button>
        </div>
      </div>}
      {inCombat && <div className="encounter">⚔ Estás en combate. <button onClick={() => setApp({ view: 'combate' })}>Ir al combate</button></div>}
      <div className="parch">
        <div className="chronicle" ref={logRef} aria-live="polite">
          {g.narrative.slice(-80).map(n => <Entry key={n.id} n={n} g={g} fresh={n.id > firstId.current} latest={n.id === lastNarr?.id} />)}
          {busy && <div className="busy">{busy}</div>}
          {!g.narrative.some(n => n.role === 'dm') && !busy && <p className="entry system">Escribe lo que quieres hacer, con tus palabras. Por ejemplo: «Entro en El Cuervo Tuerto y pido una sidra mientras escucho los rumores». El Dungeon Master narrará y, si hay riesgo, el motor tirará los dados.</p>}
        </div>
        {sugg && sugg.length > 0 && !busy && <div className="suggest" aria-label="Sugerencias">{sugg.map(s => <button key={s} onClick={() => send(s)}>{s}</button>)}</div>}
        <form className="composer" onSubmit={e => { e.preventDefault(); send(text); }}>
          <label htmlFor="act" className="tiny" style={{ position: 'absolute', left: -9999 }}>Tu acción</label>
          <textarea id="act" value={text} rows={2} placeholder={last?.role === 'roll' ? 'Esperando al narrador…' : '¿Qué haces? Escribe cualquier acción…'} disabled={!!busy || !!inCombat}
            onChange={e => setText(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(text); } }} />
          <button type="submit" disabled={!!busy || !text.trim() || !!inCombat}>Actuar</button>
        </form>
        <div className="tiny" style={{ padding: '0 12px 8px', color: '#6a5232' }}>Narrador: {provider === 'claude-artifact' ? 'Claude (claude.ai)' : provider === 'anthropic-api' ? 'Claude (API)' : provider === 'local' ? 'DM local sin IA — conecta Claude en Configuración para una narración libre' : provider}</div>
      </div>
      <div className="panel">
        <div className="section-title" style={{ marginTop: 0 }}>Acciones del motor</div>
        <div className="quick">
          <button className="dark small" disabled={!!busy || !!inCombat} onClick={() => dispatch({ type: 'search' })}>Explorar la zona (1 h)</button>
          <button className="dark small" disabled={!!busy || !!inCombat} onClick={() => dispatch({ type: 'rest', kind: 'corto' })}>Descanso corto (1 h)</button>
          <button className="dark small" disabled={!!busy || !!inCombat} onClick={() => dispatch({ type: 'rest', kind: 'largo' })}>{loc.services.includes('posada') ? 'Dormir en la posada (5 p)' : 'Acampar (1 ración)'}</button>
        </div>
        <div className="section-title">Viajar</div>
        <div className="quick">
          {travel.map(t => <button key={t.dest} className="small" disabled={!!busy || !!inCombat || !!g.pendingEncounter} onClick={() => dispatch({ type: 'travel', dest: t.dest })} title={t.note}>
            {locationById(t.dest)!.name}{g.discovered[t.dest] === 'rumor' ? ' (?)' : ''} · {t.km} km</button>)}
        </div>
      </div>
    </>
  );
}


/** Revela la narración más reciente palabra a palabra (pulsar = mostrar todo). */
function Reveal({ text }: { text: string }) {
  const words = useMemo(() => text.split(/(\s+)/), [text]);
  const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const [n, setN] = useState(reduce ? words.length : 0);
  useEffect(() => {
    if (n >= words.length) return;
    const id = window.setTimeout(() => setN(x => Math.min(words.length, x + 2)), 22);
    return () => clearTimeout(id);
  }, [n, words.length]);
  const done = n >= words.length;
  return <span onClick={() => setN(words.length)} style={{ cursor: done ? undefined : 'pointer' }} title={done ? undefined : 'Pulsa para mostrar todo'}>
    {words.slice(0, n).join('')}{!done && <span className="caret" aria-hidden="true" />}<span className="sr-only">{done ? '' : text}</span></span>;
}

function Entry({ n, g, fresh, latest }: { n: NarrativeEntry; g: CampaignState; fresh: boolean; latest: boolean }) {
  const cls = `entry ${n.role} ${fresh ? 'fresh' : ''}`;
  if (n.role === 'roll') {
    const r = g.rollLog.find(x => x.id === n.rollId && x.actor === 'pc');
    return (
      <div className={cls}>
        {r && <span className={`mini-die ${r.crit === 'exito' ? 'crit' : r.crit === 'fracaso' ? 'pifia' : r.success ? 'ok' : 'ko'}`}><D20 value={r.kept ?? r.dice[0]} size={40} /></span>}
        <span className="roll-text">{n.text}{n.rollId !== undefined && <span className="tiny roll-seed"> · tirada #{n.rollId}, verificable en el Diario</span>}</span>
      </div>);
  }
  return (
    <p className={cls}>
      {n.role === 'npc' && <b>{n.speaker}: </b>}
      {n.role === 'player' && <span className="day">Tú: </span>}
      {latest && fresh ? <Reveal text={n.text} /> : n.text}
    </p>);
}
