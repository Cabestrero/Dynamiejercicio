import { useRef, useState } from 'react';
import { BESTIARY, CATEGORY_NAMES } from '../data/bestiary';
import { classById, SKILLS, backgroundById } from '../data/classes';
import { factionName, ORGANIZATIONS, POWERS } from '../data/factions';
import { itemById, RECIPES } from '../data/items';
import { DISCIPLINES, spellById } from '../data/magic';
import { COMPANIONS, questById, QUESTS } from '../data/quests';
import { RACES, raceById } from '../data/races';
import { DEITIES } from '../data/religion';
import { locationById, NPCS, REGION } from '../data/valdoria';
import { CONTINENTS, ERAS, PRIMER_SILENCIO_PUBLIC } from '../data/world';
import { ABILITIES, ABILITY_NAMES } from '../data/types';
import { attackBonus, availableAbilities, countItem, defense, proficiency, saveBonus, skillBonus, spellDc, weaponOf } from '../engine/character';
import { approvalLabel } from '../engine/companions';
import { buyPrice, sellPrice, formatCoins } from '../engine/economy';
import { verifyDice } from '../engine/rng';
import { parseDice } from '../engine/dice';
import { travelOptions } from '../engine/travel';
import { exportCampaign, importCampaign } from '../state/persistence';
import { dispatch, getState, maybeSummarize, saveTo, setApp, setGame, updateSettings, useApp } from '../state/store';
import type { CampaignState } from '../state/types';
import { MODELS, providerLabel, type ProviderId } from '../narrative/providers';
import { Portrait, RegionMap, WorldMap } from './art';
import { Bar, Coins, Section, Statuses, sign } from './common';

// ---------------- Personaje ----------------
export function CharacterSheet({ g }: { g: CampaignState }) {
  const ch = g.character; const cls = classById(ch.classId)!; const w = weaponOf(ch);
  return (
    <div className="parch stack-page">
      <div className="grid2">
        <div style={{ maxWidth: 220 }}><Portrait raceId={ch.raceId} appearance={ch.appearance} /></div>
        <div>
          <h2>{ch.name}</h2>
          <p>{raceById(ch.raceId)?.name} · {cls.name} nivel {ch.level}{ch.specialization ? ` · ${cls.specializations.find(s => s.id === ch.specialization)?.name}` : ''} · {backgroundById(ch.backgroundId)?.name}</p>
          <p className="small">{ch.appearance.description || 'Sin descripción.'}</p>
          <dl className="kv small">
            <dt>Defensa</dt><dd>{defense(ch)}</dd><dt>Ataque</dt><dd>{sign(attackBonus(ch))} con {w.item?.name ?? 'puños'} ({w.damage} {w.type})</dd>
            <dt>Competencia</dt><dd>{sign(proficiency(ch.level))}</dd>{ch.maxMana > 0 && <><dt>CD de conjuros</dt><dd>{spellDc(ch)}</dd></>}
            <dt>XP</dt><dd>{ch.xp}</dd>
          </dl>
        </div>
      </div>
      <Section title="Atributos y salvaciones">
        <table style={{ width: '100%', borderCollapse: 'collapse' }}><tbody>{ABILITIES.map(a => <tr key={a}><td>{ABILITY_NAMES[a]}</td><td style={{ textAlign: 'right' }}>{ch.abilities[a]}</td><td style={{ textAlign: 'right' }}>Salv. {sign(saveBonus(ch, a))}{ch.saves.includes(a) ? ' ●' : ''}</td></tr>)}</tbody></table>
      </Section>
      <Section title="Habilidades (d20 + atributo + competencia)">
        <div className="grid2 small">{SKILLS.map(s => <div key={s.id}>{ch.skills.includes(s.id) ? '● ' : '○ '}{s.name} ({s.ability}) <b>{sign(skillBonus(ch, s.id))}</b></div>)}</div>
      </Section>
      <Section title="Habilidades de clase">
        <ul className="list small">{availableAbilities(ch).map(a => <li key={a.id}><b>{a.name}</b> — {a.description} <span className="tag">{a.cost.stamina ? `${a.cost.stamina} resistencia` : `${a.cost.mana} maná`}</span></li>)}</ul>
        {cls.abilities.filter(a => a.level > ch.level).map(a => <div key={a.id} className="tiny muted">Nivel {a.level}: {a.name}</div>)}
      </Section>
      {ch.spells.length > 0 && <Section title="Hechizos conocidos">
        <ul className="list small">{ch.spells.map(id => { const s = spellById(id)!; return <li key={id}><b>{s.name}</b> ({DISCIPLINES.find(d => d.id === s.discipline)?.name}, {s.manaCost} maná) — {s.description}{s.consequence && <i> Consecuencia: {s.consequence}</i>}</li>; })}</ul>
      </Section>}
      <Section title="Especialización">
        {ch.specialization ? <p className="small">{cls.specializations.find(s => s.id === ch.specialization)?.text}</p> :
          <div className="row">{cls.specializations.map(s => <button key={s.id} className="small" disabled={ch.level < s.level} title={s.text} onClick={() => dispatch({ type: 'specialize', id: s.id })}>{s.name} (nv {s.level})</button>)}</div>}
      </Section>
      <Section title="Estados"><Statuses list={ch.statuses} /></Section>
      <Section title="Reputación">
        <div className="grid2 small">{Object.entries(g.reputation).map(([k, v]) => <div key={k}>{factionName(k)}: <b>{sign(v)}</b></div>)}</div>
      </Section>
    </div>
  );
}

// ---------------- Mundo ----------------
export function WorldView({ g }: { g: CampaignState }) {
  const [tab, setTab] = useState<'mapa' | 'mundo' | 'codice'>('mapa');
  const reach = travelOptions(g).map(t => t.dest);
  const sel = locationById(g.locationId)!;
  return (
    <div className="parch stack-page">
      <div className="tabs">{(['mapa', 'mundo', 'codice'] as const).map(t => <button key={t} className={`small ${tab === t ? '' : 'dark'}`} onClick={() => setTab(t)}>{t === 'mapa' ? 'Mapa de Valdoria' : t === 'mundo' ? 'Mapa de Aethoria' : 'Códice'}</button>)}</div>
      {tab === 'mapa' && <>
        <RegionMap discovered={g.discovered} current={g.locationId} reachable={reach} onPick={id => { if (!g.combat || g.combat.over) dispatch({ type: 'travel', dest: id }); setApp({ view: 'juego' }); }} />
        <p className="small">Pulsa un lugar marcado con un punto dorado para viajar. Sólo aparecen los lugares que conoces; «(?)» indica que sólo has oído hablar de él.</p>
        <h3>{sel.name}</h3><p className="small">{sel.description}</p>
        <p className="small"><b>Recursos:</b> {sel.resources.join(', ') || '—'} · <b>Conflictos conocidos:</b> {sel.conflicts.join('; ') || '—'}</p>
        <p className="small"><b>Secretos descubiertos aquí:</b> {sel.secrets.filter(s => g.secretsFound.includes(s.id)).map(s => s.text).join(' ') || 'ninguno'}</p>
      </>}
      {tab === 'mundo' && <>
        <WorldMap known={['eldoria']} />
        <p className="small">{REGION.summary}</p>
        <p className="small muted">Sólo Eldoria es conocida de primera mano. Los demás continentes se revelarán cuando el protagonista viaje o aprenda de ellos (fases posteriores).</p>
      </>}
      {tab === 'codice' && <Codex />}
    </div>
  );
}

function Codex() {
  return (
    <div className="codex small">
      <p><i>Lo que cualquier erudito de Valdoria podría saber. Los secretos no figuran aquí.</i></p>
      <details open><summary>Los cinco continentes</summary>{CONTINENTS.map(c => <p key={c.id}><b>{c.name}.</b> {c.summary} <i>Clima: {c.climate}.</i></p>)}<p>{PRIMER_SILENCIO_PUBLIC}</p></details>
      <details><summary>Historia: las cinco eras</summary>{ERAS.map(e => <div key={e.id}><h4>{e.order}. {e.name} ({e.span})</h4><p>{e.summary}</p>
        <ul>{e.events.map(ev => <li key={ev.year + ev.text}><b>{ev.year}:</b> {ev.text}</li>)}</ul>
        <p><b>Figuras:</b> {e.figures.map(f => `${f.name} (${f.role})`).join('; ')}. <b>Conflictos:</b> {e.conflicts.join('; ')}. <b>Legado:</b> {e.legacy}</p></div>)}</details>
      <details><summary>Razas y pueblos</summary>{RACES.map(r => <p key={r.id}><b>{r.plural}.</b> {r.physical} Longevidad: {r.lifespan}. {r.cultures} Territorios: {r.territories.join(', ')}. {r.relations} <i>{r.diversity}</i></p>)}</details>
      <details><summary>La magia: seis disciplinas</summary>{DISCIPLINES.map(d => <div key={d.id}><h4>{d.name}</h4><p>{d.source} <b>Requisitos:</b> {d.requirements} <b>Costes:</b> {d.costs} <b>Especializaciones:</b> {d.specializations.join(', ')}. <b>Limitaciones:</b> {d.limitations} <b>Progresión:</b> {d.progression} <b>Interacciones:</b> {d.interactions} <i>{d.perception}</i></p></div>)}</details>
      <details><summary>Dioses y religiones</summary>{DEITIES.map(d => <div key={d.id}><h4>{d.name} — {d.domain}</h4><p><b>Símbolo:</b> {d.symbol}. <b>Templos:</b> {d.temples} <b>Clero:</b> {d.clergy} <b>Órdenes:</b> {d.orders.join(', ')}. <b>Creencias:</b> {d.beliefs} <b>Cultos:</b> {d.cults} <b>Conflictos:</b> {d.conflicts} <b>Presencia:</b> {d.presence.join(', ')}{d.absent.length ? ` · ausente en ${d.absent.join(', ')}` : ''}.</p></div>)}</details>
      <details><summary>Potencias políticas</summary>{POWERS.map(p => <div key={p.id}><h4>{p.name}</h4><p><b>Territorios:</b> {p.territories.join(', ')}. <b>Gobierno:</b> {p.government} <b>Líderes:</b> {p.leaders.join(', ')}. <b>Ejército:</b> {p.army} <b>Recursos:</b> {p.resources.join(', ')}. <b>Diplomacia:</b> {Object.entries(p.diplomacy).map(([k, v]) => `${k}: ${v}`).join('; ')}. <b>Conflictos:</b> {p.conflicts.join('; ')}. <b>Objetivos:</b> {p.goals.join('; ')}.</p></div>)}</details>
      <details><summary>Organizaciones</summary>{ORGANIZATIONS.map(o => <div key={o.id}><h4>{o.name}</h4><p>{o.description} <b>Sede:</b> {o.headquarters}. <b>Objetivos:</b> {o.goals.join('; ')}. <b>Rangos:</b> {o.ranks.join(' → ')}. <b>Servicios:</b> {o.services}</p></div>)}</details>
      <details><summary>Bestiario</summary>{Object.entries(CATEGORY_NAMES).map(([cat, name]) => <div key={cat}><h4>{name}</h4><ul>{BESTIARY.filter(b => b.category === cat).map(b => <li key={b.id}><b>{b.name}</b> (nivel {b.level}, PV {b.hp}, DEF {b.def}) — {b.description} <i>{b.habitat}.</i>{b.personality ? ` Carácter: ${b.personality}` : ''}{b.canParley ? ' Puede negociar.' : ''}</li>)}</ul></div>)}</details>
    </div>
  );
}

// ---------------- Inventario, comercio y fabricación ----------------
export function InventoryView({ g }: { g: CampaignState }) {
  const merchants = NPCS.filter(n => n.locationId === g.locationId && n.merchant && g.npcs[n.id]?.alive !== false);
  const [shop, setShop] = useState(merchants[0]?.id ?? '');
  const m = merchants.find(x => x.id === shop);
  const eq = g.character.equipment;
  const weight = g.inventory.reduce((a, e) => a + (itemById(e.itemId)?.weight ?? 0) * e.qty, 0);
  const cap = g.character.abilities.FUE * 7.5;
  return (
    <div className="parch stack-page">
      <div className="row"><h2 style={{ margin: 0 }}>Inventario</h2><span className="spacer" /><Coins copper={g.coins} /></div>
      <p className="tiny">Carga: {weight.toFixed(1)} / {cap} kg{weight > cap ? ' — ¡sobrecargado!' : ''}. Equivalencias: 100 c = 1 p · 100 p = 1 o · 100 o = 1 pt.</p>
      <Section title="Mochila">
        {g.inventory.map(e => { const it = itemById(e.itemId)!; const equipped = Object.values(eq).includes(it.id);
          return <div key={e.itemId} className="item-row">
            <span className="name">{it.name}{e.qty > 1 ? ` ×${e.qty}` : ''} {equipped && <span className="tag">equipado</span>}</span>
            <span className="tag">{it.kind}</span>
            <span className="tiny" style={{ flex: '1 1 200px' }}>{it.description}{it.weapon ? ` (${it.weapon.damage} ${it.weapon.type})` : ''}{it.armor ? ` (+${it.armor.def} DEF${it.armor.maxDex !== undefined ? `, DES máx +${it.armor.maxDex}` : ''})` : ''}</span>
            {(it.weapon || it.armor || it.shield) && !equipped && <button className="small" onClick={() => dispatch({ type: 'equip', itemId: it.id })}>Equipar</button>}
            {equipped && <button className="small dark" onClick={() => dispatch({ type: 'unequip', slot: it.weapon ? 'weapon' : it.armor ? 'armor' : 'shield' })}>Quitar</button>}
            {it.use && <button className="small" onClick={() => dispatch({ type: 'use-item', itemId: it.id })}>Usar</button>}
            {m && sellPrice(g, m.id, it.id) > 0 && <button className="small dark" onClick={() => dispatch({ type: 'sell', npc: m.id, itemId: it.id })}>Vender · {formatCoins(sellPrice(g, m.id, it.id))}</button>}
            {it.kind !== 'clave' && <button className="small ghost" style={{ color: '#7a3b12' }} onClick={() => dispatch({ type: 'drop-item', itemId: it.id })}>Tirar</button>}
          </div>; })}
        {!g.inventory.length && <p className="small">La mochila está vacía.</p>}
      </Section>
      <Section title="Comercio">
        {merchants.length ? <>
          <div className="tabs">{merchants.map(n => <button key={n.id} className={`small ${shop === n.id ? '' : 'dark'}`} onClick={() => setShop(n.id)}>{n.name}</button>)}</div>
          {m && <>
            <p className="small">{m.publicDesc} Actitud: {g.npcs[m.id]?.attitude ?? m.startingAttitude}. Los precios cambian según la región, los acontecimientos y su trato contigo.</p>
            {m.merchant!.stock.map(id => { const it = itemById(id)!; const p = buyPrice(g, m.id, id);
              return <div key={id} className="item-row"><span className="name">{it.name}</span><span className="tiny" style={{ flex: '1 1 200px' }}>{it.description}</span><span className="price">{formatCoins(p)}</span>
                <button className="small" disabled={g.coins < p} onClick={() => dispatch({ type: 'buy', npc: m.id, itemId: id })}>Comprar</button></div>; })}
          </>}
        </> : <p className="small">No hay comerciantes aquí.</p>}
      </Section>
      <Section title="Fabricación">
        {RECIPES.map(r => { const ok = r.inputs.every(i => countItem(g.inventory, i.itemId) >= i.qty) && (!r.station || countItem(g.inventory, r.station) > 0);
          return <div key={r.id} className="item-row"><span className="name">{r.name}{r.qty > 1 ? ` ×${r.qty}` : ''}</span>
            <span className="tiny" style={{ flex: '1 1 220px' }}>{r.inputs.map(i => `${itemById(i.itemId)!.name} ×${i.qty} (${countItem(g.inventory, i.itemId)})`).join(', ')}{r.station ? ` · requiere ${itemById(r.station)!.name}` : ''} · {SKILLS.find(s => s.id === r.skill)?.name} CD {r.dc}</span>
            <button className="small" disabled={!ok} onClick={() => dispatch({ type: 'craft', recipeId: r.id })}>Fabricar (2 h)</button></div>; })}
      </Section>
    </div>
  );
}

// ---------------- Misiones ----------------
export function QuestsView({ g }: { g: CampaignState }) {
  const entries = Object.entries(g.quests);
  const label = { activa: 'Activa', completada: 'Completada', fallida: 'Fallida', alternativa: 'Resuelta a tu manera' };
  return (
    <div className="parch stack-page">
      <h2>Misiones</h2>
      {!entries.length && <p>No tienes misiones. Habla con la gente de Valdoria, escucha rumores o simplemente explora: el mundo tiene sus propios problemas.</p>}
      {entries.map(([id, q]) => { const qd = questById(id)!; return (
        <div key={id} className="card" style={{ marginBottom: 10 }}>
          <div className="row"><h3 style={{ margin: 0 }}>{qd.name}</h3><span className="tag">{label[q.status]}</span>{qd.personal && <span className="tag">personal: {COMPANIONS.find(c => c.id === qd.personal)?.name}</span>}</div>
          <p className="small">{qd.summary}</p>
          <ol className="small">{q.history.map((h, i) => <li key={i}>Día {h.day}: {qd.stages.find(s => s.id === h.stage)?.text}</li>)}</ol>
        </div>); })}
      <p className="tiny muted">{QUESTS.length - entries.length} historias más esperan en Valdoria.</p>
    </div>
  );
}

// ---------------- Diario ----------------
export function JournalView({ g }: { g: CampaignState }) {
  const [tab, setTab] = useState<'diario' | 'memoria' | 'decisiones' | 'tiradas' | 'rechazos'>('diario');
  const busy = useApp(s => s.busy);
  const [note, setNote] = useState('');
  return (
    <div className="parch stack-page">
      <div className="tabs">{(['diario', 'memoria', 'decisiones', 'tiradas', 'rechazos'] as const).map(t => <button key={t} className={`small ${tab === t ? '' : 'dark'}`} onClick={() => setTab(t)}>{{ diario: 'Diario', memoria: 'Memoria del DM', decisiones: 'Decisiones', tiradas: 'Tiradas verificables', rechazos: 'Propuestas rechazadas' }[t]}</button>)}</div>
      {tab === 'diario' && <>
        <form className="row" onSubmit={e => { e.preventDefault(); if (note.trim()) { dispatch({ type: 'note', text: note }); setNote(''); } }}>
          <input value={note} onChange={e => setNote(e.target.value)} placeholder="Añade una nota personal…" style={{ flex: 1 }} /><button type="submit">Anotar</button></form>
        <ul className="list small">{[...g.journal].reverse().map((j, i) => <li key={i}><span className="tag">{j.kind}</span> Día {j.day}: {j.text}</li>)}</ul>
      </>}
      {tab === 'memoria' && <>
        <p className="small">Lo que el Dungeon Master recuerda aunque los mensajes antiguos ya no quepan en su contexto. Claude reescribe la crónica cada pocos turnos y anota hechos, personajes e hilos mientras narra.</p>
        <div className="card"><h3>Crónica resumida</h3><p className="small" style={{ whiteSpace: 'pre-wrap' }}>{g.memory.summary || 'Aún no hay resumen: se crea tras unas cuantas escenas narradas por Claude.'}</p>
          <button className="small dark" disabled={!!busy} onClick={() => void maybeSummarize(true)}>Actualizar resumen ahora</button></div>
        <div className="grid2" style={{ marginTop: 10 }}>
          <div className="card"><h3>Hilos abiertos</h3><ul className="list small">{g.memory.threads.filter(t => t.open).map(t => <li key={t.id}>Día {t.day}: {t.text}</li>)}{!g.memory.threads.some(t => t.open) && <li>Ninguno.</li>}</ul>
            {g.memory.threads.some(t => !t.open) && <details className="small"><summary>Resueltos</summary><ul>{g.memory.threads.filter(t => !t.open).map(t => <li key={t.id}><s>{t.text}</s></li>)}</ul></details>}</div>
          <div className="card"><h3>Personajes conocidos</h3><ul className="list small">{g.memory.cast.map(c => <li key={c.name}><b>{c.name}</b>, {c.role}{c.note ? ` — ${c.note}` : ''}</li>)}{!g.memory.cast.length && <li>Nadie aún, aparte de los personajes del reino.</li>}</ul></div>
        </div>
        <div className="card" style={{ marginTop: 10 }}><h3>Hechos establecidos</h3><ul className="list small">{[...g.memory.facts].reverse().map(f => <li key={f.id}>Día {f.day}: {f.text}</li>)}{!g.memory.facts.length && <li>Ninguno todavía.</li>}</ul></div>
      </>}
      {tab === 'decisiones' && <ul className="list small">{g.decisions.length ? [...g.decisions].reverse().map((d, i) => <li key={i}>Día {d.day}: {d.summary} {d.tags.map(t => <span key={t} className="tag">{t}</span>)}</li>) : <li>Aún no has tomado decisiones de peso.</li>}</ul>}
      {tab === 'tiradas' && <>
        <p className="small">Cada tirada usa la semilla de la campaña (<b>{g.rng.seed}</b>) y un índice. Pulsa «Verificar» para recalcular los dados de forma independiente.</p>
        <ul className="list small">{[...g.rollLog].reverse().slice(0, 120).map(r => <RollRow key={`${r.id}-${r.purpose}`} seed={g.rng.seed} r={r} />)}</ul>
      </>}
      {tab === 'rechazos' && <>
        <p className="small">Propuestas del Dungeon Master que el motor no aceptó por incumplir las reglas (transparencia del sistema).</p>
        <ul className="list small">{g.rejected.length ? [...g.rejected].reverse().map((r, i) => <li key={i}>Día {r.day}: <code>{r.proposal}</code> — {r.reason}</li>) : <li>Ninguna.</li>}</ul>
      </>}
    </div>
  );
}

function RollRow({ seed, r }: { seed: number; r: CampaignState['rollLog'][number] }) {
  const [v, setV] = useState<null | boolean>(null);
  const verify = () => {
    let sides: number[] = [];
    if (r.notation.startsWith('1d20')) sides = r.dice.map(() => 20);
    else { try { const p = parseDice(r.notation.split(' ')[0]); sides = Array(r.dice.length).fill(p.sides); } catch { sides = []; } }
    setV(sides.length > 0 && JSON.stringify(verifyDice(seed, r.id, sides)) === JSON.stringify(r.dice));
  };
  return <li>Día {r.day ?? '?'} · #{r.id} · {r.purpose}: {r.notation} → [{r.dice.join(', ')}]{r.kept !== undefined ? ` (se usa ${r.kept})` : ''} = <b>{r.total}</b>{' '}
    <button className="small dark" onClick={verify}>Verificar</button> {v === true && '✓ coincide'}{v === false && '✗ no coincide'}</li>;
}

// ---------------- Compañeros ----------------
export function CompanionsView({ g }: { g: CampaignState }) {
  return (
    <div className="parch stack-page">
      <h2>Compañeros</h2>
      <p className="small">Los compañeros tienen opiniones propias: aprueban o desaprueban tus decisiones según sus valores, pueden abandonarte y morir. Algunos sólo se conocen viajando.</p>
      {COMPANIONS.map(c => { const st = g.companions[c.id]; const metHint = st.recruited || g.discovered[c.locationId] === 'visitado';
        return (
          <div key={c.id} className="card" style={{ marginBottom: 10 }}>
            <div className="row" style={{ alignItems: 'flex-start' }}>
              <div style={{ width: 90 }}><Portrait raceId={c.race} appearance={{ description: '', ...c.portrait }} /></div>
              <div style={{ flex: 1, minWidth: 220 }}>
                <h3 style={{ margin: 0 }}>{metHint ? c.name : '¿?'}</h3>
                <div className="small">{raceById(c.race)?.name} · {classById(c.classId)?.name} · nivel {st.level} · {st.alive ? (st.inParty ? 'En el grupo' : st.left ? 'Te abandonó' : st.recruited ? `Esperando en ${locationById(st.waitingAt ?? c.locationId)?.name}` : `En ${locationById(c.locationId)?.name}`) : '✝ Muerto'}</div>
                {metHint ? <>
                  <p className="small">{c.history} <i>{c.personality}</i> Objetivo: {c.goals}</p>
                  {st.recruited && <>
                    <div className="small">Aprobación: <b>{st.approval}</b> ({approvalLabel(st.approval)}) · abandona por debajo de {c.leaveBelow}</div>
                    <Bar kind="hp" value={st.hp} max={st.maxHp} label="PV" />
                    <div className="small">Valora: {c.likes.join(', ')}. Detesta: {c.dislikes.join(', ')}.</div>
                    <div className="small">Relaciones: {Object.entries(c.relationships).map(([k, v]) => `${COMPANIONS.find(x => x.id === k)?.name.split(' ')[0]}: ${v}`).join(' · ')}</div>
                    {st.memories.length > 0 && <ul className="small">{st.memories.slice(-4).map((m, i) => <li key={i}>Día {m.day}: {m.text} ({sign(m.delta)})</li>)}</ul>}
                    {st.alive && !st.left && <button className="small dark" onClick={() => dispatch({ type: 'party', companion: c.id, inParty: !st.inParty })}>{st.inParty ? 'Dejar esperando aquí' : 'Pedir que vuelva al grupo'}</button>}
                  </>}
                </> : <p className="small muted">Aún no has visitado {locationById(c.locationId)?.name}.</p>}
              </div>
            </div>
          </div>); })}
    </div>
  );
}

// ---------------- Configuración, guardado y carga ----------------
export function SettingsView({ g }: { g: CampaignState }) {
  const settings = useApp(s => s.settings);
  const store = useApp(s => s.saveStore);
  const status = useApp(s => s.saveStatus);
  const provider = useApp(s => s.activeProvider);
  const [slots, setSlots] = useState<{ slot: string; name: string; level: number; day: number; savedAt: string }[] | null>(null);
  const [slotName, setSlotName] = useState('manual-1');
  const [exported, setExported] = useState('');
  const [importText, setImportText] = useState('');
  const [msg, setMsg] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const refresh = async () => { try { setSlots(await getState().saveStore!.list()); } catch (e) { setMsg(`No se pudo listar: ${(e as Error).message}`); } };
  const doImport = (text: string) => { try { const s = importCampaign(text); setGame(s); setMsg('Partida importada correctamente.'); } catch (e) { setMsg(`Error al importar: ${(e as Error).message}`); } };
  const download = async () => {
    const text = exportCampaign(g); setExported(text);
    const filename = `aethoria-${g.character.name.replace(/[^\w-]+/g, '_')}-dia${g.world.day}.json`;
    if (window.claude?.use) {
      const dl = await window.claude.use('downloads').catch(() => null) as { save(o: { filename: string; data: string }): Promise<unknown> } | null;
      if (dl) { try { await dl.save({ filename, data: text }); setMsg('Archivo JSON ofrecido para descargar.'); } catch { setMsg('La descarga fue rechazada; puedes copiar el JSON de abajo.'); } return; }
    }
    try { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); } catch { /* entorno sin descargas: queda el texto para copiar */ }
  };
  const copy = async () => { try { await navigator.clipboard.writeText(exported || exportCampaign(g)); setMsg('JSON copiado al portapapeles.'); } catch { setMsg('El portapapeles no está disponible: selecciona el texto y cópialo a mano.'); } };

  return (
    <div className="parch stack-page">
      <h2>Configuración</h2>
      <Section title="Dungeon Master">
        <label htmlFor="prov">Narrador</label>
        <select id="prov" value={settings.provider} onChange={e => updateSettings({ provider: e.target.value as ProviderId })}>
          {(['auto', 'claude-artifact', 'anthropic-api', 'local'] as ProviderId[]).map(p => <option key={p} value={p}>{providerLabel(p)}</option>)}
        </select>
        <p className="small">Activo ahora: <b>{providerLabel(provider as ProviderId) ?? provider}</b>. Dentro de claude.ai el juego usa Claude directamente (se te pedirá permiso la primera vez). Fuera de claude.ai puedes usar tu propia clave de la API de Anthropic, o el DM local sin IA.</p>
        {settings.provider === 'anthropic-api' && <>
          <label htmlFor="key">Clave de la API de Anthropic</label>
          <input id="key" type="password" autoComplete="off" value={settings.apiKey} onChange={e => updateSettings({ apiKey: e.target.value })} />
          <label className="row small"><input type="checkbox" style={{ width: 'auto' }} checked={settings.rememberKey} onChange={e => updateSettings({ rememberKey: e.target.checked })} /> Recordar la clave en este navegador (localStorage, en texto plano)</label>
          <label htmlFor="model">Modelo</label>
          <select id="model" value={settings.model} onChange={e => updateSettings({ model: e.target.value })}>{MODELS.map(m => <option key={m}>{m}</option>)}</select>
        </>}
      </Section>
      <Section title="Guardado">
        <p className="small">Almacenamiento: <b>{store?.label ?? 'detectando…'}</b>{store && !store.persistent && ' — atención: no persiste al cerrar. Exporta tu partida en JSON.'}</p>
        {status && <p className={`small`} style={{ color: status.ok ? '#2c5a22' : '#9b2c22' }}>{status.text}{status.at ? ` · ${status.at}` : ''}</p>}
        <div className="row">
          <input value={slotName} onChange={e => setSlotName(e.target.value.replace(/[^a-z0-9-_]/gi, '').slice(0, 24))} style={{ maxWidth: 200 }} aria-label="Nombre de la ranura" />
          <button onClick={() => void saveTo(slotName || 'manual').then(refresh)}>Guardar partida</button>
          <button className="dark" onClick={() => void refresh()}>Ver partidas guardadas</button>
        </div>
        {slots && <ul className="list small">{slots.length ? slots.map(s => <li key={s.slot} className="row"><span style={{ flex: 1 }}><b>{s.slot}</b> — {s.name}, nivel {s.level}, día {s.day} · {new Date(s.savedAt).toLocaleString()}</span>
          <button className="small" onClick={async () => { const st = await getState().saveStore!.load(s.slot); if (st) { setGame(st); setMsg(`Cargada «${s.slot}».`); } }}>Cargar</button>
          <button className="small ghost" style={{ color: '#7a3b12' }} onClick={async () => { await getState().saveStore!.remove(s.slot); void refresh(); }}>Borrar</button></li>) : <li>No hay partidas guardadas.</li>}</ul>}
      </Section>
      <Section title="Exportar / importar JSON">
        <div className="row"><button onClick={() => void download()}>Exportar JSON</button><button className="dark" onClick={() => void copy()}>Copiar JSON</button>
          <button className="dark" onClick={() => fileRef.current?.click()}>Importar archivo…</button>
          <input ref={fileRef} type="file" accept="application/json,.json" style={{ display: 'none' }} onChange={async e => { const f = e.target.files?.[0]; if (f) doImport(await f.text()); e.target.value = ''; }} /></div>
        {exported && <textarea readOnly rows={5} value={exported} style={{ marginTop: 8, fontFamily: 'monospace', fontSize: 12 }} aria-label="JSON exportado" onFocus={e => e.target.select()} />}
        <label htmlFor="imp">O pega aquí un JSON de partida</label>
        <textarea id="imp" rows={4} value={importText} onChange={e => setImportText(e.target.value)} />
        <button className="small" disabled={!importText.trim()} onClick={() => doImport(importText)}>Importar texto</button>
      </Section>
      {msg && <p className="small"><b>{msg}</b></p>}
      <Section title="Partida">
        <button className="danger small" onClick={() => setGame(null)}>Salir al menú principal</button>
        <span className="tiny"> (la partida actual queda en el autoguardado)</span>
      </Section>
    </div>
  );
}
