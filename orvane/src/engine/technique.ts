import { attrMod } from './character';
// Técnicas propias: el jugador las diseña con piezas; el motor calcula coste, dificultad y si son posibles.
import { EFFECTS, FORMS, MAX_POTENCY, POTENCY_STEP, RESTRICTIONS, weaponById, type EffectId, type FormId, type RestrictionLevel, type WeaponFamily } from '../data/combat';
import type { Character } from './character';

export interface TechniqueDesign {
  name: string;
  weapon: WeaponFamily | null;
  effects: EffectId[];          // uno o dos
  potency: number;              // niveles extra (0–3)
  form: FormId;
  restriction: RestrictionLevel;
  restrictionText: string;      // la condición, con palabras del jugador
}

export interface TechniqueState extends TechniqueDesign { id: number; learned: boolean; uses: number }

export function techniqueCost(d: TechniqueDesign): number {
  const eff = d.effects.reduce((n, e) => n + (EFFECTS.find(x => x.id === e)?.cost ?? 0), 0);
  const form = FORMS.find(f => f.id === d.form)?.cost ?? 0;
  const disc = RESTRICTIONS.find(r => r.level === d.restriction)?.discount ?? 0;
  return Math.max(1, eff + d.potency * POTENCY_STEP + form - disc);
}

/** Dificultad para aprenderla entrenando (tirada de Ingenio o Temple). */
export const techniqueDifficulty = (d: TechniqueDesign) => 10 + techniqueCost(d);

/** Cuántas Técnicas propias puede sostener: 1 + la media de los modificadores de Ingenio y Temple (mínimo 1). */
export const techniqueSlots = (c: Character) => Math.max(1, 1 + Math.ceil((attrMod(c.attributes.ingenio) + attrMod(c.attributes.temple)) / 2));

/** Cuántos Lazos puede sostener: 1 + el modificador de Temple (mínimo 1). */
export const bondSlots = (c: Character) => Math.max(1, 1 + attrMod(c.attributes.temple));

export function validateTechnique(c: Character, d: TechniqueDesign, existing = 0): string[] {
  const errs: string[] = [];
  if (d.name.trim().length < 2 || d.name.trim().length > 40) errs.push('Ponle un nombre (2–40 letras).');
  if (d.effects.length < 1 || d.effects.length > 2) errs.push('Elige uno o dos efectos.');
  if (new Set(d.effects).size !== d.effects.length) errs.push('No repitas el mismo efecto: usa la Potencia.');
  if (!Number.isInteger(d.potency) || d.potency < 0 || d.potency > MAX_POTENCY) errs.push(`La Potencia va de 0 a ${MAX_POTENCY}.`);
  if (d.restriction > 0 && d.restrictionText.trim().length < 4) errs.push('Escribe tu restricción con tus palabras.');
  if (d.weapon) {
    const w = weaponById(d.weapon);
    if (!w) errs.push('Arma desconocida.');
    else if (c.weapon.family !== d.weapon) errs.push(`No llevas un arma de la familia «${w.name}».`);
    else if (c.weapon.mastery < 1) errs.push(`Necesitas Maestría 1 con «${w.name}».`);
  }
  const cost = techniqueCost(d);
  if (cost > c.maxBreath) errs.push(`Cuesta ${cost} de Aliento y tu máximo es ${c.maxBreath}.`);
  if (existing >= techniqueSlots(c)) errs.push(`Ya sostienes ${existing} técnicas; tu límite es ${techniqueSlots(c)}.`);
  return errs;
}
