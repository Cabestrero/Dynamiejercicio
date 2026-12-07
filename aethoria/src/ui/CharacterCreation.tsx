import { useMemo, useState } from 'react';
import { BACKGROUNDS, CLASSES, SKILLS } from '../data/classes';
import { RACES } from '../data/races';
import { DEITIES } from '../data/religion';
import { ABILITIES, ABILITY_NAMES, type Ability, type SkillId } from '../data/types';
import { finalScores, mod, pointCost, POINT_BUY_BUDGET, validateCreation, CreationInput } from '../engine/character';
import { formatCoins } from '../engine/economy';
import { itemById } from '../data/items';
import { newCampaign } from '../state/game';
import { setGame } from '../state/store';
import { Portrait } from './art';
import { sign } from './common';

const STEPS = ['Origen', 'Clase', 'Atributos', 'Trasfondo', 'Apariencia', 'Resumen'];
const SKINS = ['#f1d2b6', '#e0b48f', '#c98d6b', '#8d5a3b', '#5a3a28', '#7d9a6a', '#a5485a', '#8aa0b8', '#c9a24a'];
const HAIRS = ['#1b1410', '#4a2f1a', '#8a3b1e', '#c9a25a', '#e8e0d0', '#2c3b2a', '#5a2a6a', '#9b2c22'];
const ACCENTS = ['#7a3b12', '#2f4f7a', '#3f6b3a', '#6a2a5a', '#7a7f8a', '#9b2c22', '#c19a4b'];

export function CharacterCreation({ onCancel }: { onCancel: () => void }) {
  const [step, setStep] = useState(0);
  const [c, setC] = useState<CreationInput>({
    name: '', raceId: 'humano', classId: 'guerrero', backgroundId: 'soldado',
    appearance: { description: '', skin: SKINS[1], hair: HAIRS[1], accent: ACCENTS[0] },
    baseScores: { FUE: 15, DES: 14, CON: 13, INT: 12, SAB: 10, CAR: 8 }, skills: [], deity: 'aurelion',
  });
  const cls = CLASSES.find(x => x.id === c.classId)!;
  const race = RACES.find(x => x.id === c.raceId)!;
  const bg = BACKGROUNDS.find(x => x.id === c.backgroundId)!;
  const spent = pointCost(c.baseScores);
  const scores = finalScores(c.baseScores, c.raceId);
  const errors = useMemo(() => validateCreation(c), [c]);
  const set = (p: Partial<CreationInput>) => setC(prev => ({ ...prev, ...p }));

  const adj = (a: Ability, d: number) => {
    const v = c.baseScores[a] + d; if (v < 8 || v > 15) return;
    const next = { ...c.baseScores, [a]: v };
    if (pointCost(next) > POINT_BUY_BUDGET) return;
    set({ baseScores: next });
  };
  const toggleSkill = (s: SkillId) => {
    const has = c.skills.includes(s);
    if (!has && c.skills.length >= cls.skillCount) return;
    set({ skills: has ? c.skills.filter(x => x !== s) : [...c.skills, s] });
  };
  const start = () => { if (errors.length) return; setGame(newCampaign(c)); };
  const stepOk = [c.name.trim().length > 0, true, spent <= POINT_BUY_BUDGET, c.skills.length === cls.skillCount, true, errors.length === 0];

  return (
    <div className="wizard">
      <div className="parch stack-page">
        <div className="row"><h2 style={{ margin: 0 }}>Crear personaje</h2><span className="spacer" /><button className="ghost small" style={{ color: '#6a3412' }} onClick={onCancel}>Volver</button></div>
        <div className="tabs" role="tablist" style={{ marginTop: 10 }}>
          {STEPS.map((s, i) => <button key={s} role="tab" aria-selected={i === step} className={`small ${i === step ? '' : 'dark'}`} onClick={() => setStep(i)} disabled={i > step && !stepOk.slice(0, i).every(Boolean)}>{i + 1}. {s}</button>)}
        </div>

        {step === 0 && <>
          <label htmlFor="cname">Nombre</label>
          <input id="cname" value={c.name} maxLength={40} onChange={e => set({ name: e.target.value })} placeholder="¿Cómo te llamarán las crónicas?" />
          <h3 style={{ marginTop: 16 }}>Raza</h3>
          <div className="choice-grid">
            {RACES.map(r => <button key={r.id} className={`choice ${c.raceId === r.id ? 'on' : ''}`} onClick={() => set({ raceId: r.id })}>
              <b>{r.name}</b><span className="small">{Object.entries(r.bonuses).map(([k, v]) => `${k} ${sign(v!)}`).join(', ')} · {r.lifespan}</span></button>)}
          </div>
          <div className="card" style={{ marginTop: 12 }}>
            <h3>{race.name}</h3><p className="small">{race.physical} {race.cultures}</p>
            <p className="small"><b>Tradiciones:</b> {race.traditions} <b>Lenguas:</b> {race.languages.join(', ')}. <b>Política:</b> {race.politics}</p>
            <p className="small"><b>Relaciones:</b> {race.relations}</p>
            <p className="small"><b>Rasgos:</b> {race.traits.map(t => `${t.name}: ${t.text}`).join(' · ')}</p>
            <p className="small"><i>{race.diversity}</i></p>
          </div>
        </>}

        {step === 1 && <>
          <div className="choice-grid">
            {CLASSES.map(k => <button key={k.id} className={`choice ${c.classId === k.id ? 'on' : ''}`} onClick={() => set({ classId: k.id, skills: [] })}>
              <b>{k.name}</b><span className="small">{k.description}</span></button>)}
          </div>
          <div className="card" style={{ marginTop: 12 }}>
            <h3>{cls.name}</h3>
            <p className="small">Dado de golpe d{cls.hitDie} · Resistencia {cls.baseStamina} · Maná {cls.baseMana} · Salvaciones: {cls.saves.join(', ')}</p>
            <p className="small"><b>Habilidades:</b> {cls.abilities.map(a => `${a.name} (nv ${a.level})`).join(', ') || '—'}</p>
            {cls.disciplines.length > 0 && <p className="small"><b>Magia:</b> {cls.disciplines.join(', ')}</p>}
            <p className="small"><b>Especializaciones (nivel 3):</b> {cls.specializations.map(s => s.name).join(', ')}</p>
            <p className="small"><b>Equipo inicial:</b> {cls.startingItems.map(i => itemById(i)?.name).join(', ')} · {formatCoins(cls.startingCoins)}</p>
          </div>
          {c.classId === 'clerigo' && <><label htmlFor="deity">Divinidad</label>
            <select id="deity" value={c.deity} onChange={e => set({ deity: e.target.value })}>{DEITIES.map(d => <option key={d.id} value={d.id}>{d.name} — {d.domain}</option>)}</select></>}
        </>}

        {step === 2 && <>
          <p>Compra de puntos: <b>{spent} / {POINT_BUY_BUDGET}</b> gastados. Valores base 8–15; luego se aplican los bonos raciales.</p>
          <div className="pb">
            {ABILITIES.map(a => <div key={a} className="attr">
              <b>{ABILITY_NAMES[a]}</b>
              <div className="row" style={{ justifyContent: 'center' }}>
                <button className="small dark" aria-label={`Bajar ${a}`} onClick={() => adj(a, -1)}>−</button>
                <span style={{ fontSize: 22, fontWeight: 700, width: 30 }}>{c.baseScores[a]}</span>
                <button className="small" aria-label={`Subir ${a}`} onClick={() => adj(a, 1)}>+</button>
              </div>
              <em>Final {scores[a]} ({sign(mod(scores[a]))})</em>
            </div>)}
          </div>
          <p className="small muted">Primarios de {cls.name}: {cls.primary.join(', ')}.</p>
        </>}

        {step === 3 && <>
          <h3>Trasfondo</h3>
          <div className="choice-grid">
            {BACKGROUNDS.map(b => <button key={b.id} className={`choice ${c.backgroundId === b.id ? 'on' : ''}`} onClick={() => set({ backgroundId: b.id })}>
              <b>{b.name}</b><span className="small">{b.description}</span></button>)}
          </div>
          <p className="small" style={{ marginTop: 8 }}><b>Gancho:</b> {bg.hook} <b>Competencias:</b> {bg.skills.join(', ')}. <b>Objeto:</b> {itemById(bg.item)?.name}.</p>
          <h3 style={{ marginTop: 14 }}>Competencias de clase ({c.skills.length}/{cls.skillCount})</h3>
          <div className="row">
            {cls.skillChoices.map(s => <button key={s} className={`small ${c.skills.includes(s) ? '' : 'dark'}`} aria-pressed={c.skills.includes(s)} onClick={() => toggleSkill(s)}>{SKILLS.find(x => x.id === s)!.name}</button>)}
          </div>
        </>}

        {step === 4 && <div className="grid2">
          <div><Portrait raceId={c.raceId} appearance={c.appearance} /></div>
          <div>
            <label>Piel / escamas</label><div className="row">{SKINS.map(x => <button key={x} aria-label={`Color ${x}`} className={`small ${c.appearance.skin === x ? 'active' : ''}`} style={{ background: x, width: 36 }} onClick={() => set({ appearance: { ...c.appearance, skin: x } })} />)}</div>
            <label>Cabello</label><div className="row">{HAIRS.map(x => <button key={x} aria-label={`Cabello ${x}`} className={`small ${c.appearance.hair === x ? 'active' : ''}`} style={{ background: x, width: 36 }} onClick={() => set({ appearance: { ...c.appearance, hair: x } })} />)}</div>
            <label>Capa</label><div className="row">{ACCENTS.map(x => <button key={x} aria-label={`Capa ${x}`} className={`small ${c.appearance.accent === x ? 'active' : ''}`} style={{ background: x, width: 36 }} onClick={() => set({ appearance: { ...c.appearance, accent: x } })} />)}</div>
            <label htmlFor="adesc">Descripción (la usará el Dungeon Master)</label>
            <textarea id="adesc" rows={4} maxLength={400} value={c.appearance.description} onChange={e => set({ appearance: { ...c.appearance, description: e.target.value } })} placeholder="Cicatriz en la ceja, voz grave, siempre huele a humo de forja…" />
          </div>
        </div>}

        {step === 5 && <div className="grid2">
          <div><Portrait raceId={c.raceId} appearance={c.appearance} /></div>
          <div>
            <h3>{c.name || 'Sin nombre'}</h3>
            <p>{race.name} · {cls.name} · {bg.name}</p>
            <p className="small">{ABILITIES.map(a => `${a} ${scores[a]}`).join(' · ')}</p>
            <p className="small">Competencias: {[...new Set([...c.skills, ...bg.skills])].map(s => SKILLS.find(x => x.id === s)?.name).join(', ')}</p>
            {errors.length > 0 ? <ul className="small" style={{ color: '#9b2c22' }}>{errors.map(e => <li key={e}>{e}</li>)}</ul>
              : <p className="small">Comenzarás en Ravenbrook, en el reino de Valdoria. Lo que ocurra después depende de ti.</p>}
          </div>
        </div>}

        <div className="row" style={{ marginTop: 16 }}>
          <button className="dark" disabled={step === 0} onClick={() => setStep(step - 1)}>Anterior</button>
          <span className="spacer" />
          {step < STEPS.length - 1
            ? <button disabled={!stepOk[step]} onClick={() => setStep(step + 1)}>Siguiente</button>
            : <button disabled={errors.length > 0} onClick={start}>Comenzar la aventura</button>}
        </div>
      </div>
    </div>
  );
}
