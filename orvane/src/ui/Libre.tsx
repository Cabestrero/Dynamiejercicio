// Modo narrador libre: una crónica que se escribe entre el jugador y Claude, con el motor como árbitro.
import { useEffect, useRef, useState } from 'react';
import { tonoById } from '../data/creation';
import { checkLabel } from '../engine/dice';
import { libreAvailable, placeName, timeLabel } from '../engine/libre';
import type { ChronicleEntry } from '../engine/libreTypes';
import { getSample } from '../narrative/director';
import { bibleFor } from '../story/libres';
import type { CampaignState } from '../state/types';
import { chooseMode, libreEnd, libreFightAct, libreFightFree, librePlay, libreRetry, useApp, useLibreStatus } from '../state/store';
import { DiceTray } from './DiceTray';
import { OriginScene } from './OriginScene';
import { GameNav } from './Sheet';
import { Bar, Fight, UnlockMoment } from './Story';

let aiReady: boolean | null = null;
function useAi() {
  const [ai, setAi] = useState(aiReady);
  useEffect(() => { if (ai === null) getSample().then(f => { aiReady = !!f; setAi(aiReady); }); }, [ai]);
  return ai;
}

/** Antes del prólogo: elegir cómo se juega. */
export function ModeChoice() {
  const { game: s } = useApp();
  const ai = useAi();
  if (!s) return null;
  const libreOk = libreAvailable(s) && ai === true;
  const why = !libreAvailable(s) ? 'Este origen aún no tiene mundo libre escrito.'
    : ai === null ? 'Comprobando si Claude está disponible…'
    : ai === false ? 'Necesita a Claude, y esta página no puede hablar con él ahora.' : null;
  return (
    <div className="sheet story-view">
      <GameNav />
      <div className="mode-choice">
        <h2>¿Cómo quieres vivir el prólogo?</h2>
        <div className="mode-cards">
          <button className="mode-card lead" disabled={!libreOk} onClick={() => chooseMode('libre')}>
            <span className="mode-name">Narrador libre</span>
            <span className="mode-desc">Escribes lo que haces y Claude narra. La aldea vive su propio calendario: lo que prepares, a quién avises o si te marchas cambia cómo acaba la noche. El juego tira los dados y decide qué es posible.</span>
            {why && <span className="mode-why">{why}</span>}
          </button>
          <button className="mode-card" onClick={() => chooseMode('guiado')}>
            <span className="mode-name">Historia guiada</span>
            <span className="mode-desc">Seis escenas escritas con opciones y la posibilidad de escribir tus propias acciones. Funciona sin conexión.</span>
          </button>
        </div>
      </div>
    </div>
  );
}

const MOOD: Record<string, string> = { mañana: 'dia', tarde: 'dia', anochecer: 'alba', noche: 'noche' };

export function Libre() {
  const { game: s } = useApp();
  if (!s?.libre) return null;
  const l = s.libre;
  const bible = bibleFor(s.character.origin)!;
  const t = tonoById(s.character.tono)!;
  const canEnd = !l.ended && bible.canEnd(s, l);
  const open = l.threads.filter(x => x.open);
  return (
    <div className="sheet story-view libre-view">
      <GameNav />
      <header className="story-head libre-head">
        <p className="story-title">«{bible.title}»</p>
        <p className="libre-when"><b>{timeLabel(l)}</b> · {placeName(s, l.place)}</p>
      </header>
      <div className="story-layout">
        <main className="story-main">
          <div className={`story-art mood-${MOOD[l.franja]}`}><OriginScene origin={s.character.origin} ambient /></div>
          <article className="paper page chronicle">
            <Chronicle entries={l.chronicle} />
            {l.fight
              ? <Fight s={s} f={l.fight} onAct={id => libreFightAct(id)} free={<LibreInput s={s} fight />} />
              : l.ended ? <LibreEnding s={s} />
              : <LibreInput s={s} />}
            {canEnd && !l.fight && <div className="libre-close">
              <p className="small muted">El prólogo puede terminar aquí, o puedes seguir un poco más.</p>
              <button className="primary" onClick={() => libreEnd()}>Cerrar el prólogo</button>
            </div>}
          </article>
        </main>
        <aside className="story-side">
          <section className="side-status">
            <p className="side-name">{s.character.name}</p>
            <Bar label="Vida" v={s.character.hp} max={s.character.maxHp} kind="hp" />
            <Bar label="Aliento" v={s.character.breath} max={s.character.maxBreath} kind="br" />
            <p className="small muted">{s.unlocks.includes('rito') ? `Tono ${t.name}` : 'Tono por revelar'} · {s.inventory.length} objetos</p>
            <ul className="side-bonds">{s.bonds.map(b => <li key={b.npc} className={b.fallen ? 'fallen' : ''}>{b.npc}{b.fallen ? ' · murió' : ''}</li>)}</ul>
          </section>
          {(open.length > 0 || l.facts.length > 0) && <section className="paper side-note">
            {open.length > 0 && <><h3>Hilos abiertos</h3><ul>{open.map(x => <li key={x.id}>{x.text}</li>)}</ul></>}
            {l.facts.length > 0 && <><h3>Lo que sabes</h3><ul>{l.facts.slice(-6).map(x => <li key={x.id}>{x.text}</li>)}</ul></>}
          </section>}
        </aside>
      </div>
      <DiceTray rolls={l.rolls} compact={!!l.fight} />
      <UnlockMoment s={s} />
    </div>
  );
}

function Chronicle({ entries }: { entries: ChronicleEntry[] }) {
  const end = useRef<HTMLDivElement>(null);
  const n = entries.length;
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    end.current?.scrollIntoView({ block: 'nearest', behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }, [n]);
  let lastDay = 0;
  return (
    <div className="chron" aria-live="polite">
      {entries.map(e => {
        const day = e.day !== lastDay ? (lastDay = e.day) : 0;
        return (
          <div key={e.id} className={`chron-e chron-${e.role}`}>
            {day > 0 && <p className="chron-day">Día {day}</p>}
            {e.role === 'jugador' ? <p className="chron-player">{e.text}</p>
              : e.role === 'tirada' ? <p className="chron-roll">{e.text}</p>
              : e.role === 'narrador' ? <>
                {e.text.split(/\n+/).filter(Boolean).map((p, i) => <p key={i}>{p}</p>)}
                {e.speaker && <p className="chron-speaker">— {e.speaker}</p>}
              </>
              : <p className={`chron-note`}>{e.text}</p>}
            {(e.applied?.length || 0) > 0 && <ul className="events">{e.applied!.map((a, i) => <li key={i} className="ev good">{a}</li>)}</ul>}
          </div>
        );
      })}
      <div ref={end} />
    </div>
  );
}

const drafts = { libre: '', fight: '' };
function LibreInput({ s, fight = false }: { s: CampaignState; fight?: boolean }) {
  const { busy, error, canRetry } = useLibreStatus();
  const key = fight ? 'fight' : 'libre';
  const [text, setText] = useState(drafts[key]);
  const [msg, setMsg] = useState<string | null>(null);
  const l = s.libre!;
  const submit = async (value = text) => {
    const v = value.trim(); if (!v || busy) return;
    setMsg(null); drafts[key] = v;
    if (fight) {
      const r = await libreFightFree(v);
      if (r) setMsg(r); else { drafts[key] = ''; setText(''); }
    } else if (await librePlay(v)) { drafts[key] = ''; setText(''); }
  };
  const status = busy === 'narrador' ? 'El narrador está pensando…'
    : busy === 'dado' ? `Tirada: ${l.pending ? checkLabel(l.pending.spec) : 'el dado rueda'}…`
    : busy === 'mundo' ? 'El mundo se mueve…'
    : busy === 'resumen' ? 'Ordenando la memoria del narrador…'
    : msg ?? error ?? (fight ? 'Describe cómo luchas: una maniobra con el terreno, el farol o lo que tengas.' : 'Escribe lo que haces, dices o intentas. El juego decide qué es posible y tira los dados.');
  return (
    <form className={`free libre-input ${busy ? 'busy' : ''}`} onSubmit={e => { e.preventDefault(); submit(); }}>
      <label htmlFor="libre-text" className="free-label">{fight ? 'O describe tu maniobra' : '¿Qué haces?'}</label>
      {!fight && l.suggestions.length > 0 && <div className="libre-sugs">{l.suggestions.slice(0, 4).map(x => (
        <button type="button" key={x} className="sug" disabled={!!busy} onClick={() => { setText(x); drafts[key] = x; submit(x); }}>{x}</button>))}</div>}
      <div className="free-row">
        <textarea id="libre-text" rows={2} maxLength={400} value={text} readOnly={!!busy}
          placeholder={fight ? 'Le tiro barro a los ojos al más cercano' : 'Voy a buscar a Genzō al bambú y le pregunto por la grieta del farol'}
          onChange={e => { setText(e.target.value); drafts[key] = e.target.value; }}
          onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit(); } }} />
        <button type="submit" className="primary" disabled={!!busy || !text.trim()}>{busy ? 'Espera…' : 'Hacerlo'}</button>
      </div>
      <p className={`free-status ${error && !busy ? 'err' : ''}`} aria-live="polite">{status}
        {canRetry && !busy && error && <> <button type="button" className="link" onClick={() => libreRetry()}>Reintentar</button></>}
      </p>
    </form>
  );
}

function LibreEnding({ s }: { s: CampaignState }) {
  const l = s.libre!;
  const o = bibleFor(s.character.origin)!.outcome(s, l);
  return (
    <section className="ending">
      <h3>{o.title}</h3>
      {l.ended!.text && <p>{l.ended!.text}</p>}
      {o.lines.map((x, i) => <p key={i}>{x}</p>)}
      <p className="small muted">El prólogo ha terminado. Tu ficha guarda lo aprendido, los vínculos y las pérdidas.</p>
    </section>
  );
}
