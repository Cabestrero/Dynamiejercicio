// Creación por trasfondo: cuentas quién eres, el narrador propone la ficha y una pregunta, y lo afináis entre los dos.
import { useState } from 'react';
import { ATTRIBUTES, originById, skillById, tonoById, type AttrId, type OriginId } from '../data/creation';
import { weaponById } from '../data/combat';
import { locationById } from '../data/map';
import { sendaById } from '../data/sendas';
import { BACKSTORY_AGE_MAX, BACKSTORY_AGE_MIN, PRIMARY_XP, SECONDARY_XP, START_CHOICES, appearanceFor, poorRoll, rollScores, swapAttributes, validateBackstoryInput, type Draft } from '../engine/backstory';
import { newSeed } from '../engine/rng';
import { draftBackstory, reviseBackstory } from '../narrative/backstory';
import { setApp, startFromDraft } from '../state/store';
import { Portrait } from './Portrait';
import { modText } from '../engine/character';

const AGES = Array.from({ length: BACKSTORY_AGE_MAX - BACKSTORY_AGE_MIN + 1 }, (_, i) => BACKSTORY_AGE_MIN + i);
const PLACEHOLDER = 'Por ejemplo: «Crecí en los muelles de Brecha remendando redes con mi tío, que me enseñó a callar y a robar sin que se note. Tengo un perro tuerto que me sigue a todas partes. Quiero saber quién era mi madre.»';

export function Backstory() {
  const [name, setName] = useState('');
  const [age, setAge] = useState(16);
  const [origin, setOrigin] = useState<OriginId | null>(null);
  const [text, setText] = useState('');
  const [seed] = useState(newSeed);
  const [rollSeed, setRollSeed] = useState(newSeed);
  const rolls = rollScores(rollSeed);
  const [pick, setPick] = useState<AttrId | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [local, setLocal] = useState(false);
  const [reply, setReply] = useState('');
  const [busy, setBusy] = useState<'' | 'leer' | 'rehacer' | 'empezar'>('');
  const input = { name, age, origin, text, rolls };
  const errors = validateBackstoryInput(input);

  const write = async () => {
    if (errors.length || busy) return;
    setBusy('leer');
    const r = await draftBackstory(input);
    setDraft(r.draft); setLocal(r.local); setReply(''); setBusy('');
  };
  const revise = async () => {
    if (!draft || reply.trim().length < 2 || busy) return;
    setBusy('rehacer');
    const r = await reviseBackstory(input, draft, reply);
    setDraft(r.draft); setLocal(r.local); setReply(''); setBusy('');
  };
  const begin = async () => { if (!draft || busy) return; setBusy('empezar'); await startFromDraft(draft, seed); };

  return (
    <div className="creation backstory">
      <div className="creation-head">
        <button className="ghost small" onClick={() => setApp({ view: 'titulo' })}>← Volver</button>
        <h1 className="bs-title">{draft ? 'Vuestra historia' : '¿Quién eres?'}</h1>
      </div>

      {!draft ? (
        <div className="bs-write">
          <p className="lede">Cuéntale al narrador quién eres, con tus palabras: de dónde vienes, qué sabes hacer, a quién quieres, qué te falta. Él propondrá tu ficha y te hará una pregunta. Empiezas con poco: lo demás lo ganas jugando.</p>
          <label className="field"><span className="field-label">Nombre</span>
            <input value={name} maxLength={24} onChange={e => setName(e.target.value)} placeholder="Tu nombre" autoComplete="off" /></label>
          <div className="field"><span className="field-label">Edad</span>
            <div className="seg">{AGES.map(a => <button key={a} className={a === age ? 'on' : ''} aria-pressed={a === age} onClick={() => setAge(a)}>{a}</button>)}</div></div>
          <div className="field"><span className="field-label">Dónde naciste</span>
            <div className="seg wrap">
              <button className={origin === null ? 'on' : ''} aria-pressed={origin === null} onClick={() => setOrigin(null)}>Que lo decida el narrador</button>
              {START_CHOICES.map(c => <button key={c.origin} className={origin === c.origin ? 'on' : ''} aria-pressed={origin === c.origin} onClick={() => setOrigin(c.origin)}>{originById(c.origin)!.place.split(',')[0]}</button>)}
            </div></div>
          <div className="field"><span className="field-label">Atributos</span>
            <p className="bs-rolls"><span className="small muted">Seis tiradas de 4d6, quitando el dado más bajo. El narrador las colocará según tu historia; luego podrás intercambiarlas.</span>
              <span className="roll-set" aria-label={`Tiradas: ${rolls.join(', ')}`}>{rolls.map((r, i) => <b key={i}>{r}</b>)}</span>
              {poorRoll(rolls) && <button className="small ghost" onClick={() => setRollSeed(newSeed())}>Tirada pobre: volver a tirar</button>}</p></div>
          <label className="field"><span className="field-label">Tu historia</span>
            <textarea className="bs-text" rows={7} maxLength={2000} value={text} onChange={e => setText(e.target.value)} placeholder={PLACEHOLDER} /></label>
          <div className="row bs-actions">
            <button className="primary" disabled={!!errors.length || !!busy} onClick={write}>{busy === 'leer' ? 'El narrador lee tu historia…' : 'Escribirla juntos'}</button>
            {errors.length > 0 && (name || text) ? <span className="small muted">{errors[0]}</span> : null}
          </div>
        </div>
      ) : (
        <div className="creation-body">
          <div className="bs-story">
            {local && <p className="small muted">Sin narrador disponible: la ficha se ha leído de tu texto. Puedes corregirla igualmente.</p>}
            <div className="bs-prose">{draft.trasfondo.split(/\n+/).map((p, i) => <p key={i}>{p}</p>)}{draft.apariencia && <p className="muted">{draft.apariencia}</p>}</div>
            <section className="bs-ask" aria-live="polite">
              <p className="bs-q">{draft.pregunta ?? '¿Quieres cambiar algo?'}</p>
              <textarea rows={3} maxLength={600} value={reply} onChange={e => setReply(e.target.value)} placeholder="Responde, o corrige lo que no te encaje («no, mi tío murió el año pasado», «prefiero el arco»…)" />
              <div className="row">
                <button disabled={reply.trim().length < 2 || !!busy} onClick={revise}>{busy === 'rehacer' ? 'Reescribiendo…' : 'Responder'}</button>
                <button className="ghost" disabled={!!busy} onClick={() => setDraft(null)}>Empezar de cero</button>
              </div>
            </section>
            <dl className="bs-facts">
              <div><dt>Lo que te mueve</dt><dd>{draft.hilo}</dd></div>
              <div><dt>Ideal</dt><dd>{draft.ideal}</dd></div>
              <div><dt>Herida</dt><dd><b>{draft.wound.name}.</b> {draft.wound.text}</dd></div>
              {draft.bonds.length > 0 && <div><dt>Tu gente</dt><dd><ul>{draft.bonds.map(b => <li key={b.npc}><b>{b.npc}</b>, {b.role}{b.about ? `. ${b.about}` : ''}</li>)}</ul></dd></div>}
              <div><dt>Llevas</dt><dd>{draft.item}</dd></div>
              {draft.saberes.length > 0 && <div><dt>Sabes</dt><dd>{draft.saberes.join(' · ')}</dd></div>}
            </dl>
          </div>
          <aside className="creation-card">
            <Portrait a={appearanceFor(seed)} tono={draft.tono} size={180} title={draft.name} />
            <div className="card-name">{draft.name}</div>
            <div className="card-sub">{draft.age} años · {originById(draft.origin)!.name}<br />Empiezas en {locationById(draft.place)?.name}</div>
            <div className="derived bs-attrs" role="group" aria-label="Atributos: toca dos para intercambiarlos">{ATTRIBUTES.map(a => (
              <button key={a.id} className={`bs-attr ${pick === a.id ? 'on' : ''}`} aria-pressed={pick === a.id} disabled={!!busy}
                onClick={() => { if (!pick) setPick(a.id); else { if (pick !== a.id) setDraft({ ...draft, attributes: swapAttributes(draft.attributes, pick, a.id) }); setPick(null); } }}>
                <span className="bs-attr-name">{a.name}</span><span className="bs-attr-v">{draft.attributes[a.id]}</span><span className="bs-attr-m">{modText(draft.attributes[a.id])}</span></button>))}</div>
            <p className="small muted bs-swap">{pick ? `Ahora toca el atributo con el que cambiar ${ATTRIBUTES.find(x => x.id === pick)!.name}.` : 'Toca dos atributos para intercambiar sus puntuaciones.'}</p>
            <p className="small bs-line">Tono <b>{tonoById(draft.tono)!.name}</b> · {weaponById(draft.weapon)!.name}</p>
            <p className="small bs-line">Entrenado en {draft.skills.map(k => skillById(k)!.name).join(', ')}</p>
            <div className="bs-sendas">
              <span className="senda-pill" style={{ ['--c' as string]: sendaById(draft.primary)!.color }}>{sendaById(draft.primary)!.name} · Aprendiz ({PRIMARY_XP} xp)</span>
              {draft.secondary && <span className="senda-pill" style={{ ['--c' as string]: sendaById(draft.secondary)!.color }}>{sendaById(draft.secondary)!.name} ({SECONDARY_XP} xp)</span>}
            </div>
            <button className="primary bs-go" disabled={!!busy} onClick={begin}>{busy === 'empezar' ? 'Abriendo el mundo…' : 'Empezar la partida'}</button>
          </aside>
        </div>
      )}
    </div>
  );
}
