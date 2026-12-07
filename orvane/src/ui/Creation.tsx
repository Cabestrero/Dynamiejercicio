// Asistente de creación del personaje: 7 pasos (docs/CREACION.md). Las reglas viven en engine/character.ts;
// aquí solo se recogen decisiones y se muestran sus consecuencias.
import { useMemo, useState } from 'react';
import {
  AGE_MAX, AGE_MIN, ATTR_MAX_CREATION, ATTR_MIN, ATTR_POINTS, ATTRIBUTES, EYE_COLORS, FREE_SKILLS, HAIR_COLORS, HAIR_STYLES,
  IDEALS, MARKS, ORIGINS, SKILLS, SKIN_TONES, originById, skillById, tonoById, type OriginId, type SkillId, type TonoId,
} from '../data/creation';
import {
  allowedTonos, baseAttributes, defenseFor, grantedSkills, maxBreathFor, maxHpFor, pointsSpent, preparationsFor, validateCreation,
  type Appearance, type Attributes, type CreationInput,
} from '../engine/character';
import { setApp, startGame } from '../state/store';
import { Candle } from './Candle';
import { WeaponIcon } from './WeaponIcon';
import { RANGE_NAME, WEAPONS, infusionFor, weaponById, type WeaponFamily } from '../data/combat';
import { STARTING_WEAPONS, STARTING_WEAPON_NAME } from '../data/unlocks';
import { Portrait } from './Portrait';
import { OriginScene, SealMark } from './OriginScene';

const STEPS = ['Origen', 'Nombre y aspecto', 'Atributos', 'Tono', 'Arma', 'Entrenamientos', 'Ideal', 'Resumen'] as const;

export function Creation() {
  const [step, setStepRaw] = useState(0);
  const [dir, setDir] = useState<'fwd' | 'back'>('fwd');
  const setStep = (n: number) => { setDir(n >= step ? 'fwd' : 'back'); setStepRaw(n); };
  const [origin, setOrigin] = useState<OriginId>('kirasame');
  const [name, setName] = useState('');
  const [age, setAge] = useState(15);
  const [look, setLook] = useState<Appearance>({ hair: 'corto', hairColor: HAIR_COLORS[0], eyes: EYE_COLORS[0], skin: SKIN_TONES[1], mark: 'ninguna' });
  const [attrs, setAttrs] = useState<Attributes>(baseAttributes());
  const [tono, setTono] = useState<TonoId | null>(null);
  const [weapon, setWeapon] = useState<WeaponFamily | null>(null);
  const [free, setFree] = useState<SkillId[]>([]);
  const [ideal, setIdeal] = useState('');
  const [busy, setBusy] = useState(false);

  const o = originById(origin)!;
  const granted = tono ? grantedSkills(origin, tono) : [...o.skills];
  const left = ATTR_POINTS - pointsSpent(attrs);
  const input: CreationInput = { origin, name, age, appearance: look, attributes: attrs, tono: tono ?? 'ceniza', weapon: weapon ?? 'espada', freeSkills: free, ideal };
  const errors = useMemo(() => (!tono ? ['Elige tu Tono.'] : !weapon ? ['Elige tu arma.'] : validateCreation(input)), [JSON.stringify(input), tono, weapon]); // eslint-disable-line

  // Cada paso solo deja avanzar cuando está completo.
  const stepOk = [
    o.playable,
    name.trim().length >= 2 && name.trim().length <= 24,
    left === 0,
    tono !== null,
    weapon !== null,
    free.length === FREE_SKILLS,
    ideal.trim().length >= 4,
    errors.length === 0,
  ];
  const stepHint = [
    'Elige un origen.',
    'Escribe un nombre (2–24 letras).',
    left > 0 ? `Te quedan ${left} puntos por repartir.` : 'Has repartido de más.',
    'Elige tu Tono.',
    'Elige tu arma.',
    `Elige ${FREE_SKILLS - free.length} entrenamiento${FREE_SKILLS - free.length === 1 ? '' : 's'} más.`,
    'Elige o escribe un Ideal.',
    errors[0] ?? '',
  ];

  const pickOrigin = (id: OriginId) => { if (id === origin) return; setOrigin(id); setTono(null); setFree([]); setWeapon(null); };
  const pickTono = (t: TonoId) => { setTono(t); setFree(f => f.filter(s => !grantedSkills(origin, t).includes(s))); };
  const toggleSkill = (s: SkillId) => setFree(f => f.includes(s) ? f.filter(x => x !== s) : f.length < FREE_SKILLS ? [...f, s] : f);
  const bump = (id: keyof Attributes, d: number) => setAttrs(a => {
    const v = a[id] + d;
    if (v < ATTR_MIN || v > ATTR_MAX_CREATION || (d > 0 && left <= 0)) return a;
    return { ...a, [id]: v };
  });
  const begin = async () => { if (!tono || !weapon || errors.length) return; setBusy(true); await startGame({ ...input, tono, weapon }); };

  return (
    <div className="creation">
      <header className="creation-head">
        <button className="link" onClick={() => setApp({ view: 'titulo' })}>Volver</button>
        <ol className="steps" aria-label="Pasos de la creación">
          {STEPS.map((s, i) => (
            <li key={s} className={i === step ? 'now' : i < step ? 'done' : ''}>
              <button className="step-btn" disabled={i > step && !stepOk.slice(0, i).every(Boolean)} onClick={() => setStep(i)} aria-current={i === step ? 'step' : undefined}>
                <span className="step-n">{i + 1}</span><span className="step-name">{s}</span>
              </button>
            </li>
          ))}
        </ol>
        <div className="steps-rail" aria-hidden="true"><i style={{ transform: `scaleX(${step / (STEPS.length - 1)})` }} /></div>
      </header>

      <div className="creation-body">
        <main className={`creation-main dir-${dir}`} key={step}>
          {step === 0 && <section>
            <h2>¿De dónde vienes?</h2>
            <p className="lede">El origen decide dónde empieza tu historia, quién es tu gente y qué herida llevas. El nombre y el aspecto los eliges tú después.</p>
            <div className="origin-stage">
              <OriginScene key={origin} origin={origin} ambient label={`Paisaje: ${o.place}`} className="stage-art" />
              <div className="stage-text" key={`t-${origin}`}>
                <span className="stage-title">«{o.title}»</span>
                <span className="stage-name">{o.name} · {o.place}</span>
                <p className="stage-pitch">{o.pitch}</p>
              </div>
            </div>
            <div className="origin-strip" role="radiogroup" aria-label="Orígenes"
              onKeyDown={e => {
                const i = ORIGINS.findIndex(x => x.id === origin); const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
                if (!d) return; e.preventDefault(); const n = ORIGINS[(i + d + ORIGINS.length) % ORIGINS.length];
                pickOrigin(n.id); (e.currentTarget.querySelector(`[data-o="${n.id}"]`) as HTMLElement | null)?.focus();
              }}>
              {ORIGINS.map(or => (
                <button key={or.id} data-o={or.id} role="radio" aria-checked={origin === or.id} tabIndex={origin === or.id ? 0 : -1}
                  className={`origin-thumb ${origin === or.id ? 'sel' : ''}`} onClick={() => pickOrigin(or.id)}>
                  <OriginScene origin={or.id} />
                  <span className="thumb-title">{or.title}</span>
                </button>
              ))}
            </div>
            <OriginDetail id={origin} />
          </section>}

          {step === 1 && <section>
            <h2>Quién eres</h2>
            <label htmlFor="cname">Nombre</label>
            <input id="cname" value={name} maxLength={24} onChange={e => setName(e.target.value)} placeholder="Por ejemplo, Aya" autoComplete="off" />
            <div className="field"><span className="field-label">Edad</span>
              <div className="seg">{Array.from({ length: AGE_MAX - AGE_MIN + 1 }, (_, i) => AGE_MIN + i).map(n =>
                <button key={n} className={age === n ? 'on' : ''} aria-pressed={age === n} onClick={() => setAge(n)}>{n} años</button>)}</div></div>
            <div className="field"><span className="field-label">Peinado</span>
              <div className="seg wrap">{HAIR_STYLES.map(h => <button key={h.id} className={look.hair === h.id ? 'on' : ''} aria-pressed={look.hair === h.id} onClick={() => setLook({ ...look, hair: h.id })}>{h.name}</button>)}</div></div>
            <Swatches label="Color de pelo" list={HAIR_COLORS} value={look.hairColor} onPick={v => setLook({ ...look, hairColor: v })} />
            <Swatches label="Ojos" list={EYE_COLORS} value={look.eyes} onPick={v => setLook({ ...look, eyes: v })} />
            <Swatches label="Piel" list={SKIN_TONES} value={look.skin} onPick={v => setLook({ ...look, skin: v })} />
            <div className="field"><span className="field-label">Marca</span>
              <div className="seg wrap">{MARKS.map(m => <button key={m.id} className={look.mark === m.id ? 'on' : ''} aria-pressed={look.mark === m.id} onClick={() => setLook({ ...look, mark: m.id })}>{m.name}</button>)}</div></div>
          </section>}

          {step === 2 && <section>
            <h2>Atributos</h2>
            <p className="lede">Todos empiezan en 1. Reparte <b>{ATTR_POINTS} puntos</b>, sin pasar de {ATTR_MAX_CREATION}. El Ingenio vale tanto como la Fuerza: cada atributo es un camino para ganar.</p>
            <p className={`points ${left === 0 ? 'ok' : ''}`} aria-live="polite">{left === 0 ? 'Todos los puntos repartidos' : `Te quedan ${left} puntos`}</p>
            <div className="attrs">
              {ATTRIBUTES.map(a => (
                <div key={a.id} className="attr">
                  <div className="attr-text"><b>{a.name}</b> <span className="muted">· {a.measures}</span><div className="small muted">{a.uses}</div></div>
                  <div className="stepper">
                    <button aria-label={`Bajar ${a.name}`} disabled={attrs[a.id] <= ATTR_MIN} onClick={() => bump(a.id, -1)}>−</button>
                    <span className="pips" aria-label={`${a.name}: ${attrs[a.id]}`}>{Array.from({ length: ATTR_MAX_CREATION }, (_, i) => <i key={i} className={i < attrs[a.id] ? 'on' : ''} />)}</span>
                    <button aria-label={`Subir ${a.name}`} disabled={attrs[a.id] >= ATTR_MAX_CREATION || left <= 0} onClick={() => bump(a.id, 1)}>+</button>
                  </div>
                </div>
              ))}
            </div>
          </section>}

          {step === 3 && <section className="rite">
            <h2>El Rito de la Vela</h2>
            <p className="lede">A los quince años, una vela de estelita sobre la palma revela la naturaleza de tu Aliento. Elige qué revelará tu llama: el Rito llegará en el prólogo, y solo entonces aprenderás su primer Movimiento. Cada Tono domina al siguiente: Ceniza → Céfiro → Roca → Trueno → Marea → Ceniza.</p>
            <div className="rite-stage">
              <Candle tono={tono} size={330} />
              <div className="rite-read" aria-live="polite">
                {tono ? <>
                  <p className="rite-flame">La llama {tonoById(tono)!.flame}.</p>
                  <p className="rite-tono" style={{ color: tonoById(tono)!.color }}>{tonoById(tono)!.name}</p>
                  <p className="small">{tonoById(tono)!.style}.</p>
                  <p className="small"><b>{tonoById(tono)!.movement.name}</b> (lo aprenderás en el Rito): {tonoById(tono)!.movement.text}</p>
                  <p className="small muted">Entrenamiento que aporta: {skillById(tonoById(tono)!.skill)!.name}.</p>
                </> : <p className="rite-flame">Sostén la vela. Elige qué revela la llama.</p>}
              </div>
            </div>
            <div className="tonos">
              {allowedTonos(origin).map(id => { const t = tonoById(id)!; return (
                <button key={id} className={`tono ${tono === id ? 'on' : ''}`} style={{ ['--tc' as string]: t.color }} aria-pressed={tono === id} onClick={() => pickTono(id)}>
                  <span className="tono-dot" />{t.name}<span className="tono-el">{t.element}</span>
                </button>); })}
            </div>
            <p className="small muted">Vacío solo existe en el origen «Hijo de la Ceniza». Alba no se elige: se descubre.</p>
          </section>}

          {step === 4 && <section>
            <h2>Tu arma</h2>
            <p className="lede">Empiezas con un arma de las que tu vida te ha dado, de acero o madera común, y ya entrenada (Maestría 1). Las demás armas <b>se desbloquean en la historia</b>: hay que conseguirlas y aprender a usarlas. Lo mismo pasa con la Infusión, que te permitirá cargar el arma con tu Tono.</p>
            <div className="weapons">
              {[...WEAPONS].sort((a, b) => Number(STARTING_WEAPONS[origin].includes(b.id)) - Number(STARTING_WEAPONS[origin].includes(a.id))).map(w => {
                const inf = tono ? infusionFor(tono, w.id) : null; const open = STARTING_WEAPONS[origin].includes(w.id); return (
                <button key={w.id} className={`weapon ${weapon === w.id ? 'on' : ''} ${open ? '' : 'sealed'}`} disabled={!open} aria-pressed={weapon === w.id} onClick={() => setWeapon(w.id)}>
                  <WeaponIcon family={w.id} />
                  <span className="weapon-text">
                    <span className="weapon-name">{(open && STARTING_WEAPON_NAME[origin]?.[w.id]) || w.name}</span>
                    {!open && <span className="seal-note"><SealMark size={16} /> Se desbloquea en la historia</span>}
                    <span className="weapon-meta">{w.damage} · {RANGE_NAME[w.range]} · {w.attack.map(a => ATTRIBUTES.find(x => x.id === a)!.name).join(' o ')}</span>
                    <span className="weapon-trait">{w.trait}</span>
                    {inf && open && <span className="weapon-inf" style={{ ['--tc' as string]: tonoById(tono!)!.color }}><b>Infusión (sellada): {inf.name}.</b> {inf.text}</span>}
                  </span>
                </button>); })}
            </div>
            {weapon && <p className="small muted">Maniobras con {weaponById(weapon)!.name.toLowerCase()}: {weaponById(weapon)!.maneuvers.filter(Boolean).join(' · ')}. La primera ya la sabes; el resto llega usándola en combates reales.{weapon === 'arco' ? ' Empiezas con 20 flechas.' : ''}</p>}
          </section>}

          {step === 5 && <section>
            <h2>Entrenamientos</h2>
            <p className="lede">Cada entrenamiento suma <b>+2</b> (Iniciado). Tu origen y tu Tono ya te dan algunos; elige <b>{FREE_SKILLS} más</b>.</p>
            <p className={`points ${free.length === FREE_SKILLS ? 'ok' : ''}`} aria-live="polite">{free.length} de {FREE_SKILLS} elegidos</p>
            <div className="skill-groups">
              {(['Cuerpo', 'Mente', 'Sentidos', 'Temple'] as const).map(g => (
                <div key={g} className="skill-group"><h3>{g}</h3>
                  {SKILLS.filter(s => s.group === g).map(s => {
                    const isGranted = granted.includes(s.id); const on = isGranted || free.includes(s.id);
                    const why = isGranted ? (o.skills.includes(s.id) ? 'por tu origen' : 'por tu Tono') : '';
                    return <button key={s.id} className={`skill ${on ? 'on' : ''} ${isGranted ? 'granted' : ''}`} disabled={isGranted || (!on && free.length >= FREE_SKILLS)}
                      aria-pressed={on} onClick={() => toggleSkill(s.id)}>
                      <span>{s.name}</span><span className="skill-meta">{why || ATTRIBUTES.find(a => a.id === s.attr)!.name}</span></button>;
                  })}
                </div>
              ))}
            </div>
          </section>}

          {step === 6 && <section>
            <h2>Tu Ideal</h2>
            <p className="lede">Lo que crees. No da números: es la semilla de tu primer Juramento, y la historia lo pondrá a prueba.</p>
            <div className="ideals" role="radiogroup" aria-label="Ideales">
              {IDEALS.map(i => <button key={i} role="radio" aria-checked={ideal === i} className={`ideal ${ideal === i ? 'on' : ''}`} onClick={() => setIdeal(i)}>«{i}»</button>)}
            </div>
            <label htmlFor="ideal">O escríbelo con tus palabras</label>
            <input id="ideal" value={IDEALS.includes(ideal) ? '' : ideal} maxLength={120} onChange={e => setIdeal(e.target.value)} placeholder="Una frase que defienda lo que crees" />
          </section>}

          {step === 7 && <section>
            <h2>Así empieza tu historia</h2>
            <SheetPreview input={input} />
            {errors.length > 0 && <ul className="errors">{errors.map(e => <li key={e}>{e}</li>)}</ul>}
          </section>}

          <nav className="step-nav">
            {step > 0 && <button className="ghost" onClick={() => setStep(step - 1)}>Atrás</button>}
            <span className="spacer" />
            {!stepOk[step] && <span className="hint" aria-live="polite">{stepHint[step]}</span>}
            {step < STEPS.length - 1
              ? <button className="primary" disabled={!stepOk[step]} onClick={() => setStep(step + 1)}>Siguiente: {STEPS[step + 1]}</button>
              : <button className="primary seal" disabled={!stepOk[step] || busy} onClick={begin}>{busy ? 'Creando…' : 'Comenzar el prólogo'}</button>}
          </nav>
        </main>

        <aside className="creation-card" aria-label="Vista previa del personaje">
          <Portrait a={look} tono={tono} size={200} title={name ? `Retrato de ${name}` : undefined} />
          <div className="card-name">{name.trim() || 'Sin nombre'}</div>
          <div className="card-sub">{age} años · {o.name}{tono ? ` · ${tonoById(tono)!.name}` : ''}{weapon ? ` · ${weaponById(weapon)!.name}` : ''}</div>
          <dl className="derived">
            <div><dt>Vida</dt><dd>{maxHpFor(attrs)}</dd></div>
            <div><dt>Aliento</dt><dd>{maxBreathFor(attrs)}</dd></div>
            <div><dt>Defensa</dt><dd>{defenseFor(attrs)}</dd></div>
            <div><dt>Preparativos</dt><dd>{preparationsFor(attrs)}</dd></div>
          </dl>
        </aside>
      </div>
    </div>
  );
}

function Swatches({ label, list, value, onPick }: { label: string; list: string[]; value: string; onPick: (v: string) => void }) {
  return <div className="field"><span className="field-label">{label}</span>
    <div className="swatches">{list.map(c => <button key={c} className={`swatch ${value === c ? 'on' : ''}`} style={{ background: c }} aria-label={`${label} ${c}`} aria-pressed={value === c} onClick={() => onPick(c)} />)}</div></div>;
}

function OriginDetail({ id }: { id: OriginId }) {
  const o = originById(id)!;
  const weapons = STARTING_WEAPONS[id].map(w => STARTING_WEAPON_NAME[id]?.[w] ?? weaponById(w)!.name);
  return (
    <div className="paper origin-detail" key={id}>
      <div>
        <h3>Tu gente</h3>
        <ul className="people">{o.bonds.map(b => <li key={b.npc}>
          <span className="person-name">{b.npc}</span><span className="person-role">{b.role}</span>
          <span className="person-about">{b.about}</span></li>)}</ul>
        <div className="od-wound">
          <p><span className="said-label">Herida del pasado</span><b>{o.wound.name}.</b> {o.wound.text}</p>
          <p><span className="said-label">Tu hilo</span>{o.thread}</p>
        </div>
      </div>
      <div>
        <h3>El prólogo</h3>
        <ol className="prologue">{o.prologue.map(p => <li key={p}>{p}</li>)}</ol>
        <p className="ingenio"><b>Dónde pesa el ingenio.</b> {o.ingenio}</p>
        <h3>Empiezas con</h3>
        <dl className="gives">
          <dt>Entrenamientos</dt><dd>{o.skills.map(s => skillById(s)!.name).join(' y ')}</dd>
          <dt>Arma</dt><dd>{weapons.join(' o ')}</dd>
          <dt>Objeto</dt><dd>{o.item}</dd>
          {o.extraMovement && <><dt>Movimiento</dt><dd><b>{o.extraMovement.name.split(':')[1]?.trim() ?? o.extraMovement.name}.</b> {o.extraMovement.text}</dd></>}
          <dt>Sabes</dt><dd>{o.knowledge.join(' · ')}</dd>
          {o.forcedTono && <><dt>Tono</dt><dd>Tu llama será <b>{tonoById(o.forcedTono)!.name}</b>. Está prohibido.</dd></>}
        </dl>
      </div>
    </div>
  );
}

function SheetPreview({ input }: { input: CreationInput }) {
  const o = originById(input.origin)!; const t = tonoById(input.tono)!;
  const skills = [...grantedSkills(input.origin, input.tono), ...input.freeSkills];
  return (
    <div className="paper summary">
      <p className="summary-lead"><b>{input.name.trim() || 'Sin nombre'}</b>, {input.age} años. {o.name}. Tono <b style={{ color: t.color, textShadow: '0 0 1px #1c1b20' }}>{t.name}</b>.</p>
      <p className="ideal-quote">«{input.ideal.trim() || '…'}»</p>
      <div className="detail-grid">
        <div><h4>Atributos</h4><ul className="attr-list">{ATTRIBUTES.map(a => <li key={a.id}><span>{a.name}</span><b>{input.attributes[a.id]}</b></li>)}</ul></div>
        <div><h4>Entrenamientos (+2)</h4><p>{skills.map(s => skillById(s)!.name).join(', ')}</p>
          <h4>Movimientos</h4><ul>{o.extraMovement && <li><b>{o.extraMovement.name}</b>: {o.extraMovement.text}</li>}<li className="sealed-li"><b>{t.movement.name}</b>: se aprende en el Rito de la Vela.</li></ul></div>
        <div><h4>Arma</h4><p>{STARTING_WEAPON_NAME[input.origin]?.[input.weapon] ?? weaponById(input.weapon)!.name}{input.weapon === 'arco' ? ' y 20 flechas' : ''}. Su Infusión, <b>{infusionFor(input.tono, input.weapon).name}</b>, está sellada.</p><h4>Llevas</h4><p>{o.item}</p><h4>Sabes</h4><ul>{o.knowledge.map(k => <li key={k}>{k}</li>)}</ul></div>
      </div>
    </div>
  );
}
