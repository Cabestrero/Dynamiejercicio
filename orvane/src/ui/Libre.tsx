// Modo narrador libre: una crónica que se escribe entre el jugador y Claude, con el motor como árbitro.
import { useEffect, useRef, useState } from 'react';
import { checkLabel } from '../engine/dice';
import { libreAvailable, nextActAvailable, placeName, timeLabel } from '../engine/libre';
import type { ChronicleEntry } from '../engine/libreTypes';
import { getSample } from '../narrative/director';
import { actOf, bibleFor, bibleOf } from '../story/libres';
import { hasStory } from '../story';
import type { CampaignState } from '../state/types';
import { chooseMode, continueAct, libreEnd, libreFightAct, libreFightFree, libreKeepPlaying, librePlay, libreRetry, useApp, useLibreStatus } from '../state/store';
import { DiceTray } from './DiceTray';
import { OriginScene } from './OriginScene';
import { Fight, UnlockMoment } from './Story';

let aiReady: boolean | null = null;
function useAi() {
  const [ai, setAi] = useState(aiReady);
  useEffect(() => { if (ai === null) getSample().then(f => { aiReady = !!f; setAi(aiReady); }); }, [ai]);
  return ai;
}

/** Antes del prólogo: se juega con el narrador libre. Sin Claude, Kirasame conserva su versión con escenas escritas. */
export function ModeChoice() {
  const { game: s } = useApp();
  const ai = useAi();
  const started = useRef(false);
  useEffect(() => {
    if (s && ai === true && libreAvailable(s) && !started.current) { started.current = true; void chooseMode('libre'); }
  }, [s, ai]);
  if (!s) return null;
  if (ai !== false) return <div className="sheet story-view"><div className="mode-choice"><p className="muted" role="status">Preparando al narrador…</p></div></div>;
  const guided = hasStory(s.character.origin);
  return (
    <div className="sheet story-view">
      <div className="mode-choice">
        <h2>El narrador no está disponible</h2>
        <p>Orvane se juega escribiendo lo que haces, y lo narra Claude. Esta página no puede hablar con Claude ahora mismo: prueba a recargarla más tarde.</p>
        {guided && <>
          <p className="small muted">Mientras tanto, el prólogo de Kirasame tiene una versión con escenas escritas que funciona sin conexión.</p>
          <button className="ghost" onClick={() => chooseMode('guiado')}>Jugar el prólogo con escenas escritas</button>
        </>}
      </div>
    </div>
  );
}

const MOOD: Record<string, string> = { mañana: 'dia', tarde: 'dia', anochecer: 'alba', noche: 'noche' };

export function Libre() {
  const { game: s } = useApp();
  if (!s?.libre) return null;
  const l = s.libre;
  const bible = bibleOf(s)!;
  const chapter = actOf(s) ? 'el Acto I' : 'el prólogo';
  const canEnd = !l.ended && bible.canEnd(s, l);
  return (
    <div className="sheet story-view libre-view">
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
              <p className="small muted">{actOf(s) ? 'El Acto I' : 'El prólogo'} puede terminar aquí, o puedes seguir un poco más.</p>
              <button className="primary" onClick={() => libreEnd()}>Cerrar {chapter}</button>
            </div>}
          </article>
        </main>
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
          placeholder={fight ? 'Aprovecho el terreno: le tiro tierra a los ojos al más cercano' : bibleOf(s)?.start.suggestions[0] ?? 'Escribe lo que haces'}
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
  const o = bibleOf(s)!.outcome(s, l);
  const next = nextActAvailable(s);
  return (
    <section className="ending">
      <h3>{o.title}</h3>
      {l.ended!.text && <p>{l.ended!.text}</p>}
      {o.lines.map((x, i) => <p key={i}>{x}</p>)}
      {s.chapter.id === 'mundo' ? <>
        <p className="small muted">La Llamada ha terminado, pero el mundo no. Lo que persigues sigue ahí.</p>
        <button className="primary" onClick={() => libreKeepPlaying()}>Seguir en el mundo</button>
      </> : next ? <>
        <p className="small muted">El prólogo ha terminado. Tu ficha guarda lo aprendido, los vínculos y las pérdidas, y el Acto I parte de aquí.</p>
        <button className="primary" onClick={() => continueAct()}>Empezar el Acto I: «{bibleFor(s.character.origin, 1)!.title}»</button>
      </> : <p className="small muted">{actOf(s) ? 'Fin del Acto I. El Acto II todavía no está escrito: tu partida queda guardada para cuando lo esté.' : 'El prólogo ha terminado. Tu ficha guarda lo aprendido, los vínculos y las pérdidas.'}</p>}
    </section>
  );
}
