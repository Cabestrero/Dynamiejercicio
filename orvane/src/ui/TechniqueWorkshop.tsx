// Taller de técnicas: el jugador combina piezas; el motor (engine/technique.ts) calcula coste, dificultad y límites.
import { useState } from 'react';
import { EFFECTS, FORMS, MAX_POTENCY, RESTRICTIONS, weaponById, type EffectId, type FormId, type RestrictionLevel } from '../data/combat';
import { tonoById } from '../data/creation';
import type { Character } from '../engine/character';
import { techniqueCost, techniqueDifficulty, techniqueSlots, validateTechnique, type TechniqueDesign } from '../engine/technique';
import { addTechniqueDesign, removeTechnique } from '../state/store';

const blank = (): TechniqueDesign => ({ name: '', weapon: null, effects: [], potency: 0, form: 'personal', restriction: 0, restrictionText: '' });

export function TechniqueWorkshop({ c }: { c: Character }) {
  const [d, setD] = useState<TechniqueDesign>(blank());
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState('');
  const t = tonoById(c.tono)!; const w = weaponById(c.weapon.family)!;
  const errs = validateTechnique(c, d, c.techniques.length);
  const toggleEffect = (e: EffectId) => setD(x => ({ ...x, effects: x.effects.includes(e) ? x.effects.filter(y => y !== e) : x.effects.length < 2 ? [...x.effects, e] : x.effects }));
  const save = async () => { const r = await addTechniqueDesign(d); if (r.length) setMsg(r[0]); else { setMsg(`«${d.name.trim()}» anotada en tu cuaderno de técnicas.`); setD(blank()); setOpen(false); } };

  return (
    <div className="workshop">
      <p className="small">Técnicas propias: <b>{c.techniques.length} de {techniqueSlots(c)}</b> (tu límite es (Ingenio + Temple) ÷ 2). Diseñarlas es libre; para <b>aprenderlas</b> tendrás que entrenarlas en la historia, con una tirada contra su dificultad.</p>
      {c.techniques.length > 0 && <ul className="tech-list">{c.techniques.map(x => (
        <li key={x.id}>
          <div><b>{x.name}</b> <span className="tag">{x.learned ? 'Aprendida' : 'Por entrenar'}</span>
            <div className="small">{[x.weapon ? weaponById(x.weapon)!.name : 'Sin arma', ...x.effects.map(e => EFFECTS.find(y => y.id === e)!.name), x.potency ? `Potencia +${x.potency}` : '', FORMS.find(f => f.id === x.form)!.name].filter(Boolean).join(' · ')}
              {x.restriction > 0 && <> · <i>{x.restrictionText}</i></>}</div>
            <div className="small muted">Coste {techniqueCost(x)} Aliento · dificultad para aprenderla {techniqueDifficulty(x)}</div></div>
          <button className="small ghost" onClick={() => { if (confirm(`¿Borrar «${x.name}» del cuaderno?`)) removeTechnique(x.id); }}>Borrar</button>
        </li>))}</ul>}
      {msg && <p className="small" role="status">{msg}</p>}
      {!open ? <button className="small" disabled={c.techniques.length >= techniqueSlots(c)} onClick={() => { setOpen(true); setMsg(''); }}>Diseñar una técnica</button> : (
        <div className="builder">
          <label htmlFor="tname">Nombre</label>
          <input id="tname" value={d.name} maxLength={40} onChange={e => setD({ ...d, name: e.target.value })} placeholder="Por ejemplo, Relámpago bajo el aguacero" />
          <span className="field-label">Base</span>
          <div className="seg wrap">
            <button className={d.weapon === null ? 'on' : ''} aria-pressed={d.weapon === null} onClick={() => setD({ ...d, weapon: null })}>{t.name} sin arma</button>
            <button className={d.weapon ? 'on' : ''} aria-pressed={!!d.weapon} onClick={() => setD({ ...d, weapon: c.weapon.family })}>{t.name} con {w.name.toLowerCase()}</button>
          </div>
          <span className="field-label">Efectos (uno o dos)</span>
          <div className="chips">{EFFECTS.map(e => <button key={e.id} className={`chip-btn ${d.effects.includes(e.id) ? 'on' : ''}`} aria-pressed={d.effects.includes(e.id)} onClick={() => toggleEffect(e.id)}>
            <b>{e.name}</b> <span className="muted">({e.cost})</span><span className="chip-text">{e.text}</span></button>)}</div>
          <span className="field-label">Potencia extra</span>
          <div className="seg">{Array.from({ length: MAX_POTENCY + 1 }, (_, i) => <button key={i} className={d.potency === i ? 'on' : ''} aria-pressed={d.potency === i} onClick={() => setD({ ...d, potency: i })}>{i === 0 ? 'Ninguna' : `+${i} (${i * 2})`}</button>)}</div>
          <span className="field-label">Forma</span>
          <div className="seg wrap">{FORMS.map(f => <button key={f.id} className={d.form === f.id ? 'on' : ''} aria-pressed={d.form === f.id} onClick={() => setD({ ...d, form: f.id as FormId })}>{f.name}{f.cost ? ` (+${f.cost})` : ''}</button>)}</div>
          <span className="field-label">Restricción (rebaja el coste)</span>
          <div className="seg wrap">{RESTRICTIONS.map(r => <button key={r.level} className={d.restriction === r.level ? 'on' : ''} aria-pressed={d.restriction === r.level} onClick={() => setD({ ...d, restriction: r.level as RestrictionLevel })}>{r.name}{r.discount ? ` (−${r.discount})` : ''}</button>)}</div>
          {d.restriction > 0 && <input aria-label="Tu restricción" value={d.restrictionText} maxLength={100} onChange={e => setD({ ...d, restrictionText: e.target.value })} placeholder={RESTRICTIONS.find(r => r.level === d.restriction)!.example} />}
          <div className="tech-total" aria-live="polite">
            <span>Coste <b>{techniqueCost(d)}</b> Aliento <span className="muted">(máx. {c.maxBreath})</span></span>
            <span>Dificultad para aprenderla <b>{techniqueDifficulty(d)}</b></span>
          </div>
          {errs.length > 0 && <p className="small warn">{errs[0]}</p>}
          <div className="row"><button className="small ghost" onClick={() => setOpen(false)}>Cancelar</button>
            <button className="small primary" disabled={errs.length > 0} onClick={save}>Anotar en el cuaderno</button></div>
        </div>)}
    </div>
  );
}
