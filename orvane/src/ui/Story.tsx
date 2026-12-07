// La historia: escena, decisiones, combate y diario. Muestra lo que el motor decide; nunca tira ni cambia nada.
import { useEffect, useRef, useState } from 'react';
import { tonoById, type Tono } from '../data/creation';
import { CODEX } from '../data/world';
import { unlockById } from '../data/unlocks';
import { checkModifier } from '../engine/character';
import { checkLabel, difficultyName, type CheckSpec } from '../engine/dice';
import { choicesFor, currentNode, fightActions } from '../engine/story';
import type { Choice, FightState, LogEntry, Story as StoryDef, StoryEvent, StoryNode } from '../engine/storyTypes';
import { desenlace } from '../story/kirasame';
import { storyFor } from '../story';
import type { CampaignState } from '../state/types';
import { setApp, storyChoose, storyFight, storyFree, useApp } from '../state/store';
import { freeContext } from '../engine/free';
import { getSample } from '../narrative/director';
import { Candle } from './Candle';
import { DiceTray } from './DiceTray';
import { OriginScene, SealMark } from './OriginScene';
import { GameNav } from './Sheet';
import { Libre, ModeChoice } from './Libre';

const SCENES = ['La vida de antes', 'El Rito de la Vela', 'La grieta', 'La noche', 'La decisión'];

function codexTitle(id: string) {
  for (const e of CODEX) { if (e.id === id) return e.title; const l = e.layers?.find(x => x.id === id); if (l) return `${e.title}: ${l.title}`; }
  return id;
}
function eventText(e: StoryEvent): string {
  switch (e.kind) {
    case 'roll': { const r = e.roll!; return `${r.purpose}: ${r.kept}${r.modifier >= 0 ? '+' : '−'}${Math.abs(r.modifier)} = ${r.total} contra ${r.target} · ${r.success ? 'éxito' : 'fallo'}`; }
    case 'unlock': return `Desbloqueado: ${e.text}`;
    case 'bond': return `Vínculo: ${e.text}`;
    case 'know': return `Sabes: ${e.text}`;
    case 'item': return `Llevas: ${e.text}`;
    case 'drop': return `Pierdes: ${e.text}`;
    case 'codex': return `Códice: ${codexTitle(e.text)}`;
    case 'study': return `Bestiario: ${e.text}`;
    case 'hp': return e.text;
    case 'lazo': return `Lazo: ${e.text}`;
    case 'wound': return `Herida: ${e.text}`;
    case 'fallen': return `${e.text} ha muerto`;
  }
}

function CheckHint({ s, spec }: { s: CampaignState; spec: CheckSpec }) {
  const m = checkModifier(s.character, spec.attr, spec.skill);
  return <span className="check-hint">Prueba de {checkLabel(spec)} ({m >= 0 ? '+' : ''}{m}) contra {spec.dc}, {difficultyName(spec.dc)}{spec.advantage ? ', con ventaja' : ''}</span>;
}

/** El momento de romper un sello: aparece cuando el motor registra un desbloqueo nuevo. */
export function UnlockMoment({ s }: { s: CampaignState }) {
  const seen = useRef<number | null>(null);
  const [show, setShow] = useState<{ name: string; reason: string } | null>(null);
  useEffect(() => {
    const n = s.unlockLog.length;
    if (seen.current === null) { seen.current = n; return; }
    if (n > seen.current) {
      const u = s.unlockLog[n - 1]; seen.current = n;
      setShow({ name: unlockById(u.id)?.name ?? u.id, reason: u.reason });
      const t = window.setTimeout(() => setShow(null), 4200); return () => clearTimeout(t);
    }
  }, [s.unlockLog]);
  if (!show) return null;
  return (
    <div className="unlock-moment" role="status" onClick={() => setShow(null)}>
      <div className="unlock-card">
        <div className="unlock-seal" aria-hidden="true"><span className="half l"><SealMark size={64} /></span><span className="half r"><SealMark size={64} /></span></div>
        <p className="unlock-kicker">Se rompe un sello</p>
        <p className="unlock-name">{show.name}</p>
        <p className="unlock-reason">{show.reason}</p>
      </div>
    </div>
  );
}

export function Fight({ s, f, onAct, free }: { s: CampaignState; f: FightState; onAct: (id: string) => void; free?: React.ReactNode }) {
  const c = s.character;
  const lastRound = f.lines.lastIndexOf(`Ronda ${f.round - 1}`);
  const lines = lastRound >= 0 ? f.lines.slice(lastRound + 1) : f.lines;
  return (
    <div className="fight">
      <div className="fight-board">
        <div className="fighter you">
          <b>{c.name}</b>
          <Bar label="Vida" v={c.hp} max={c.maxHp} kind="hp" />
          <Bar label="Aliento" v={c.breath} max={c.maxBreath} kind="br" />
          <span className="small muted">Defensa {c.defenseBase}{f.ally ? ` · con ${f.ally.name}` : ''}</span>
        </div>
        <div className="foes">{f.enemies.map(e => (
          <div key={e.id} className={`foe ${e.hp === 0 ? 'down' : ''}`}>
            <span className="foe-name">{e.name}</span>
            <span className="foe-hp" key={e.hp} aria-label={`${e.hp} de ${e.max}`}>{Array.from({ length: e.max }, (_, i) => <i key={i} className={i < e.hp ? 'on' : ''} />)}</span>
          </div>))}</div>
      </div>
      <p className="fight-round">Ronda {f.round}</p>
      {lines.length > 0 && <ul className="fight-lines" aria-live="polite">{lines.map((l, i) => <li key={`${f.round}-${i}`}>{l}</li>)}</ul>}
      <div className="choices">{fightActions(s, f).map(a => (
        <button key={a.id} className="choice" disabled={!!a.disabled} onClick={() => onAct(a.id)}>
          <span className="choice-text">{a.label}</span><span className="choice-detail">{a.disabled ?? a.detail}</span>
        </button>))}</div>
      {free}
    </div>
  );
}

let draft = '';
let aiAvailable: boolean | null = null;

/** Escribir lo que haces. Claude lo interpreta; el motor decide qué se puede y tira los dados. */
function FreeAction({ s }: { s: CampaignState }) {
  const ctx = freeContext(s);
  const [text, setText] = useState(draft);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [ai, setAi] = useState(aiAvailable);
  const abort = useRef<AbortController | null>(null);
  useEffect(() => { if (ai === null) getSample().then(f => { aiAvailable = !!f; setAi(aiAvailable); }); }, [ai]);
  useEffect(() => () => abort.current?.abort(), []);
  if (!ctx.mode) return null;
  const submit = async () => {
    const t = text.trim(); if (!t || busy) return;
    setBusy(true); setMsg(null); draft = t;
    abort.current = new AbortController();
    const r = await storyFree(t, abort.current.signal);
    if (r.ok) { draft = ''; setText(''); }
    setBusy(false); if (r.message) setMsg(r.message);
  };
  const note = ctx.mode === 'combate' ? 'Describe una maniobra (usar el barro, el farol, el terreno…) o di cómo atacas. Ocupa tu turno.'
    : ctx.mustAdvance ? 'Haz lo que quieras: tu acción decidirá cómo sigue la historia desde aquí.'
    : `${ctx.hint ?? 'Haz lo que quieras, aunque no esté en la lista.'} Si tu acción cierra la escena, la historia avanza.`;
  return (
    <form className={`free ${busy ? 'busy' : ''}`} onSubmit={e => { e.preventDefault(); submit(); }}>
      <label htmlFor="free-text" className="free-label">O escribe lo que haces</label>
      <p className="free-note">{note}</p>
      <div className="free-row">
        <textarea id="free-text" rows={2} maxLength={280} value={text} readOnly={busy}
          placeholder={ctx.mode === 'combate' ? 'Le tiro barro a los ojos al más cercano' : 'Voy a casa de Tobei con una jarra de sake…'}
          onChange={e => { setText(e.target.value); draft = e.target.value; }}
          onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit(); } }} />
        <button type="submit" className="primary" disabled={busy || !text.trim()}>{busy ? 'Pensando…' : 'Hacerlo'}</button>
      </div>
      <p className="free-status" aria-live="polite">
        {busy ? (ai ? 'Claude está decidiendo cómo se resuelve. Los dados los tira el juego.' : 'Buscando la opción que más se parece…')
          : msg ?? (ai === false ? 'Sin conexión con Claude: solo se reconocen acciones parecidas a las opciones.' : ai ? 'Claude interpreta lo que escribas; el juego decide qué es posible y tira los dados.' : '')}
      </p>
    </form>
  );
}

export function Bar({ label, v, max, kind }: { label: string; v: number; max: number; kind: 'hp' | 'br' }) {
  return <div className={`bar ${kind}`}><span>{label} {v}/{max}</span><i><b style={{ transform: `scaleX(${max ? v / max : 0})` }} /></i></div>;
}

function Ending({ s }: { s: CampaignState }) {
  const d = desenlace(s);
  const gained = s.unlockLog.filter(u => !u.id.startsWith('arma:') || u.reason !== 'Arma inicial de tu origen');
  return (
    <div className="ending">
      <p className="ending-kicker">Fin del prólogo</p>
      <dl className="gives">
        <dt>Desenlace</dt><dd>{d.nivel === 'completo' ? 'Salvaste a todos los que podías salvar.' : d.nivel === 'mitigado' ? 'Salvaste a una parte. La otra pesa.' : 'Esa noche no salvaste a nadie.'}</dd>
        <dt>Sayo</dt><dd>{d.sayo ? 'Vive.' : 'Murió esa noche.'}</dd>
        <dt>Los Oda</dt><dd>{d.oda ? 'Viven. Mio no está sola.' : 'Murieron. Mio está sola.'}</dd>
        <dt>Desbloqueado</dt><dd>{gained.map(u => unlockById(u.id)?.name ?? u.id).join(' · ')}</dd>
        {s.character.lazos[0] && <><dt>Tu primer Lazo</dt><dd>{s.character.lazos[0].name}, zorro de lluvia</dd></>}
      </dl>
      <p className="small muted">El Acto I (el camino a Amagiri y el Examen de Vigía) es la siguiente pieza.</p>
      <div className="row"><button className="primary" onClick={() => setApp({ view: 'ficha' })}>Ver tu ficha</button>
        <button className="ghost" onClick={() => setApp({ view: 'mundo' })}>Ver el mundo</button></div>
    </div>
  );
}

export function Story() {
  const { game: s } = useApp();
  if (!s) return null;
  if (s.storyMode === 'libre' && s.libre) return <Libre />;
  if (!s.story) return <ModeChoice />;
  const node = currentNode(s);
  if (!node) return <div className="sheet"><GameNav /><p>No se encuentra la escena guardada.</p></div>;
  const story = storyFor(s.character.origin);
  const log = s.story.log; const last = log[log.length - 1];
  const showLast = !!last && (last.result.length > 0 || last.events.length > 0);
  const text = typeof node.text === 'function' ? node.text(s) : node.text;
  const aside = node.aside?.(s);
  const choices = choicesFor(s);
  const t = tonoById(s.character.tono)!;
  return <StoryBody s={s} node={node} story={story} last={last} showLast={showLast} text={text} aside={aside} choices={choices} t={t} />;
}

/** Al pasar de escena, si la página quedó arriba fuera de la vista, se vuelve a su comienzo. */
function useScrollToPage(key: string) {
  const ref = useRef<HTMLElement>(null);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    const el = ref.current; if (!el) return;
    if (el.getBoundingClientRect().top < 0) el.scrollIntoView({ block: 'start', behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }, [key]);
  return ref;
}

type BodyProps = { s: CampaignState; node: StoryNode; story: StoryDef; last: LogEntry | undefined; showLast: boolean; text: string[];
  aside: ReturnType<NonNullable<StoryNode['aside']>> | undefined; choices: Choice[]; t: Tono };

function StoryBody({ s, node, story, last, showLast, text, aside, choices, t }: BodyProps) {
  const pageRef = useScrollToPage(`${node.id}-${s.story!.log.length}`);
  const log = s.story!.log;
  return (
    <div className="sheet story-view">
      <GameNav />
      <header className="story-head">
        <p className="story-title">«{story.title}»</p>
        {s.character.origin === 'kirasame' && <ol className="scene-track" aria-label="Escenas del prólogo">{SCENES.map((name, i) => (
          <li key={name} className={i + 1 === node.scene ? 'now' : i + 1 < node.scene ? 'done' : ''} aria-current={i + 1 === node.scene ? 'step' : undefined}>
            <span className="scene-n">{i + 1}</span><span className="scene-name">{name}</span></li>))}</ol>}
      </header>
      <div className="story-layout">
        <main className="story-main">
          <div className={`story-art mood-${node.mood ?? 'dia'}`}>
            {node.mood === 'rito'
              ? <div className="rito-art"><Candle tono={node.id === 'k2-llama' ? s.character.tono : null} size={240} />{node.id === 'k2-llama' && <p className="rite-tono" style={{ color: t.color }}>{t.name}</p>}</div>
              : <OriginScene origin={s.character.origin} ambient />}
          </div>
          <article className="paper page" ref={pageRef} key={`${node.id}-${log.length}`}>
            {showLast && last && <div className="outcome">
              {last.choice && !last.choice.startsWith('·') && <p className="chosen">{last.choice}</p>}
              {last.result.map((p, i) => <p key={i}>{p}</p>)}
              {last.events.length > 0 && <ul className="events">{last.events.map((e, i) => <li key={i} className={`ev ev-${e.kind} ${e.good === false ? 'bad' : e.good ? 'good' : ''}`}>{eventText(e)}</li>)}</ul>}
            </div>}
            <h2>{node.title}</h2>
            <div className="story-text">{text.map((p, i) => <p key={i} style={{ ['--i' as string]: i }}>{p}</p>)}</div>
            {node.fight && s.story!.fight ? <Fight s={s} f={s.story!.fight} onAct={id => storyFight(id)} free={<FreeAction s={s} />} />
              : <div className="choices">{choices.map(c => {
                const spec = typeof c.check === 'function' ? c.check(s) : c.check;
                const detail = typeof c.detail === 'function' ? c.detail(s) : c.detail;
                return (
                  <button key={c.id} className="choice" onClick={() => storyChoose(c.id)}>
                    <span className="choice-text">{c.text}</span>
                    {detail && <span className="choice-detail">{detail}</span>}
                    {spec && <CheckHint s={s} spec={spec} />}
                  </button>);
              })}</div>}
            {!node.fight && !node.end && <FreeAction s={s} />}
            {node.end && s.character.origin === 'kirasame' && <Ending s={s} />}
          </article>
        </main>
        <aside className="story-side">
          {aside && <section className="paper side-note"><h3>{aside.title}</h3><ul>{aside.items.map(x => <li key={x}>{x}</li>)}</ul>{aside.note && <p className="small muted">{aside.note}</p>}</section>}
          <section className="side-status">
            <p className="side-name">{s.character.name}</p>
            <Bar label="Vida" v={s.character.hp} max={s.character.maxHp} kind="hp" />
            <Bar label="Aliento" v={s.character.breath} max={s.character.maxBreath} kind="br" />
            <p className="small muted">{s.unlocks.includes('rito') ? `Tono ${t.name}` : 'Tono por revelar'} · {s.inventory.length} objetos</p>
            <ul className="side-bonds">{s.bonds.map(b => <li key={b.npc} className={b.fallen ? 'fallen' : ''}>{b.npc}{b.fallen ? ' · murió' : ''}</li>)}</ul>
          </section>
        </aside>
      </div>
      <DiceTray rolls={s.story!.rolls} compact={!!s.story!.fight} />
      <UnlockMoment s={s} />
    </div>
  );
}
