// El marco del juego, como en Aethoria: barra de secciones arriba, el personaje a la izquierda y el contexto a la derecha.
import { useEffect, useRef, useState } from 'react';
import { ATTRIBUTES, originById, tonoById } from '../data/creation';
import { unlockById } from '../data/unlocks';
import { placeName, timeLabel } from '../engine/libre';
import { currentNode, } from '../engine/story';
import { has } from '../engine/progress';
import { actOf, bibleOf } from '../story/libres';
import { storyFor } from '../story';
import type { CampaignState } from '../state/types';
import { exportFile, librePlay, saveGame, setApp, useApp, useLibreStatus, type View } from '../state/store';
import { Portrait } from './Portrait';
import { Bar, Story } from './Story';
import { Sheet, download } from './Sheet';
import { World } from './World';

/** «El taller» → «al taller»; «La plaza» → «a la plaza». */
const goTo = (name: string) => /^El /.test(name) ? `al ${name.slice(3)}` : `a ${name.replace(/^(La|Los|Las) /, m => m.toLowerCase())}`;

const NAV: [View, string][] = [['historia', 'Aventura'], ['ficha', 'Personaje'], ['mundo', 'Mundo'], ['diario', 'Diario'], ['ajustes', 'Ajustes']];

export function GameShell() {
  const { game, view, save } = useApp();
  const prev = useRef(view);
  useEffect(() => { if (prev.current !== view) { prev.current = view; window.scrollTo(0, 0); } }, [view]);
  if (!game) return null;
  const inFight = !!(game.libre?.fight || game.story?.fight);
  return (
    <div className="shell">
      <header className="topbar">
        <button className="brand" onClick={() => setApp({ view: 'titulo' })} title="Volver al menú principal">ORVANE<small>La Era del Anillo Roto</small></button>
        <nav className="topnav tabs" aria-label="Secciones">
          {NAV.map(([v, label]) => (
            <button key={v} className={view === v ? 'on' : ''} aria-current={view === v ? 'page' : undefined} onClick={() => setApp({ view: v })}>
              {label}{v === 'historia' && inFight && view !== 'historia' ? <span className="nav-alert" aria-label=" (combate en curso)">⚔</span> : null}
            </button>))}
        </nav>
        <span className={`save-state ${save.state}`} role="status">{save.state === 'saving' ? 'Guardando…' : save.state === 'ok' ? 'Guardado' : save.state === 'error' ? 'Sin guardar' : ''}</span>
      </header>
      <div className="shell-body">
        <LeftPanel s={game} />
        <main className="shell-main">
          {view === 'historia' && <Story />}
          {view === 'ficha' && <Sheet />}
          {view === 'mundo' && <World />}
          {view === 'diario' && <Journal s={game} />}
          {view === 'ajustes' && <Settings />}
        </main>
        <RightPanel s={game} />
      </div>
    </div>
  );
}

function LeftPanel({ s }: { s: CampaignState }) {
  const c = s.character; const o = originById(c.origin)!; const t = tonoById(c.tono)!;
  const rite = has(s, 'rito');
  const [open, setOpen] = useState(false);
  return (
    <aside className={`side-l ${open ? 'open' : ''}`} aria-label="Personaje">
      <div className="pc-card">
        <div className="pc-portrait"><Portrait a={c.appearance} tono={rite ? c.tono : null} size={92} title={`Retrato de ${c.name}`} /></div>
        <div className="pc-id">
          <p className="pc-name">{c.name}</p>
          <p className="pc-sub">{c.age} años · {o.name}</p>
          {rite ? <p className="pc-tono" style={{ ['--tc' as string]: t.color }}><span className="tono-dot" />Tono {t.name}</p> : <p className="pc-tono pending">Tono por revelar</p>}
        </div>
      </div>
      <Bar label="Vida" v={c.hp} max={c.maxHp} kind="hp" />
      <Bar label="Aliento" v={c.breath} max={c.maxBreath} kind="br" />
      <button className="side-toggle small ghost" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Ocultar atributos' : 'Ver atributos y equipo'}</button>
      <div className="pc-more">
        <dl className="pc-attrs">{ATTRIBUTES.map(a => <div key={a.id}><dt>{a.name.slice(0, 3)}</dt><dd>{c.attributes[a.id]}</dd></div>)}</dl>
        <p className="small"><span className="muted">Defensa</span> {c.defenseBase}{c.weapon.family === 'arco' ? <> · <span className="muted">Flechas</span> {c.arrows}</> : null}</p>
        <h4>Movimientos</h4>
        <ul className="pc-list">{c.movements.map(m => <li key={m.id}>{m.name}</li>)}</ul>
        <h4>Llevas</h4>
        <ul className="pc-list">{s.inventory.length ? s.inventory.map(i => <li key={i}>{i}</li>) : <li className="muted">Nada.</li>}</ul>
        {c.wounds.length > 0 && <><h4>Heridas</h4><ul className="pc-list">{c.wounds.map(w => <li key={w.id}>{w.name}</li>)}</ul></>}
      </div>
    </aside>
  );
}

function RightPanel({ s }: { s: CampaignState }) {
  const { busy } = useLibreStatus();
  const l = s.libre;
  const b = l ? bibleOf(s) : null;
  const talk = (text: string) => { setApp({ view: 'historia' }); void librePlay(text); };
  const blocked = !!busy || !!l?.fight || !!l?.pending || !!l?.ended;
  const here = b && l ? b.npcs.filter(n => l.npcs[n.id]?.alive && l.npcs[n.id]?.where === l.place) : [];
  const open = l?.threads.filter(x => x.open) ?? [];
  const node = s.story && !l ? currentNode(s) : null;
  return (
    <aside className="side-r" aria-label="Contexto">
      {l && b ? <section className="ctx">
        <h3>{placeName(s, l.place)}</h3>
        <p className="small muted">{timeLabel(l)}</p>
        <h4>Aquí</h4>
        <ul className="ctx-list">{here.length ? here.map(n => (
          <li key={n.id}><span><b>{n.name}</b><span className="muted"> · {n.role}</span></span>
            <button className="small" disabled={blocked} onClick={() => talk(`Hablo con ${n.name}.`)}>Hablar</button></li>))
          : <li className="muted">No hay nadie conocido.</li>}</ul>
        <details className="ctx-go">
          <summary>Ir a otro sitio</summary>
          <ul className="ctx-list">{b.places.filter(p => p.id !== l.place).map(p => (
            <li key={p.id}><span>{p.name}{p.away ? <span className="muted"> · lejos</span> : null}</span>
              <button className="small ghost" disabled={blocked} onClick={() => talk(`Voy ${goTo(p.name)}.`)}>Ir</button></li>))}</ul>
        </details>
      </section> : node ? <section className="ctx">
        <h3>{node.title}</h3>
        <p className="small muted">«{storyFor(s.character.origin).title}», escena {node.scene}</p>
      </section> : <section className="ctx"><h3>{originById(s.character.origin)!.title}</h3><p className="small muted">{actOf(s) ? 'El Acto I aún no ha empezado.' : 'El prólogo aún no ha empezado.'}</p></section>}
      <section className="ctx">
        <h4>Tu gente</h4>
        <ul className="ctx-bonds">{s.bonds.map(x => (
          <li key={x.npc} className={x.fallen ? 'fallen' : ''}><span>{x.npc}</span>
            {x.fallen ? <span className="small muted">murió</span> : <span className={`bond ${x.value >= 0 ? 'pos' : 'neg'}`} aria-label={`Vínculo ${x.value}`}><i style={{ transform: `scaleX(${Math.abs(x.value) / 100})` }} /></span>}</li>))}</ul>
      </section>
      {open.length > 0 && <section className="ctx"><h4>Hilos abiertos</h4><ul className="pc-list">{open.slice(-6).map(x => <li key={x.id}>{x.text}</li>)}</ul></section>}
    </aside>
  );
}

/** El diario: todo lo vivido, por días, y lo que se ha aprendido. */
function Journal({ s }: { s: CampaignState }) {
  const l = s.libre;
  const days = l ? [...new Set(l.chronicle.map(e => e.day))] : [];
  return (
    <div className="journal">
      <section className="paper">
        <h2>Diario</h2>
        {(s.past ?? []).map(p => (
          <details key={p.title} className="j-past">
            <summary>{p.act === 0 ? 'Prólogo' : `Acto ${p.act}`}: «{p.title}». {p.outcome.title}</summary>
            {p.chronicle.filter(e => e.role === 'jugador' || e.role === 'narrador').map(e => <p key={e.id} className={`j-${e.role}`}>{e.role === 'jugador' ? `Tú: ${e.text}` : e.text.split(/\n+/)[0]}</p>)}
          </details>))}
        {s.past?.length ? <h3 className="j-act">Acto I: «{bibleOf(s)?.title}»</h3> : null}
        {l ? days.map(d => (
          <div key={d} className="j-day">
            <h3>Día {d}</h3>
            {l.chronicle.filter(e => e.day === d && e.role !== 'tirada').map(e => (
              <p key={e.id} className={`j-${e.role}`}>{e.role === 'jugador' ? `Tú: ${e.text}` : e.text.split(/\n+/)[0]}</p>))}
          </div>))
          : s.story ? s.story.log.map((e, i) => <p key={i}>{e.choice && !e.choice.startsWith('·') ? <b>{e.choice}. </b> : null}{e.result.join(' ')}</p>)
          : <p className="muted">Todavía no ha pasado nada. Empieza el prólogo en Aventura.</p>}
      </section>
      <div className="journal-side">
        {l && l.facts.length > 0 && <section className="paper"><h3>Hechos</h3><ul>{l.facts.map(f => <li key={f.id}>{f.text}</li>)}</ul></section>}
        {l && l.threads.length > 0 && <section className="paper"><h3>Hilos</h3><ul>{l.threads.map(t => <li key={t.id} className={t.open ? '' : 'done'}>{t.text}</li>)}</ul></section>}
        <section className="paper"><h3>Lo que sabes</h3><ul>{s.knowledge.map(k => <li key={k.id}>{k.text}</li>)}</ul></section>
        {s.unlockLog.length > 0 && <section className="paper"><h3>Sellos rotos</h3><ul>{s.unlockLog.map(u => <li key={u.id}><b>{unlockById(u.id)?.name ?? u.id}</b>: {u.reason}</li>)}</ul></section>}
      </div>
    </div>
  );
}

function Settings() {
  const [msg, setMsg] = useState('');
  const [slot, setSlot] = useState('manual');
  return (
    <div className="settings">
      <section className="paper">
        <h2>Ajustes</h2>
        <h3>Guardar</h3>
        <p className="small">La partida se guarda sola después de cada turno. También puedes guardarla en una ranura con nombre.</p>
        <div className="row">
          <input aria-label="Nombre de la ranura" value={slot} maxLength={24} onChange={e => setSlot(e.target.value.replace(/[^\p{L}\p{N} _-]/gu, ''))} />
          <button onClick={async () => { await saveGame(slot.trim() || 'manual'); setMsg(`Guardado en «${slot.trim() || 'manual'}».`); }}>Guardar</button>
          <button className="ghost" onClick={async () => { const f = exportFile(); if (f) setMsg(await download(f.name, f.text)); }}>Exportar JSON</button>
        </div>
        <p className="small muted" role="status">{msg}</p>
        <h3>Salir</h3>
        <button className="ghost" onClick={() => setApp({ view: 'titulo' })}>Volver al menú principal</button>
      </section>
    </div>
  );
}
