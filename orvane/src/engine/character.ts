// Reglas de creación del personaje (docs/CREACION.md). Todo número de la ficha sale de aquí.
import {
  AGE_MAX, AGE_MIN, ATTR_MAX_CREATION, ATTR_MIN, ATTRIBUTES, COMMON_TONOS, FREE_SKILLS,
  originById, skillById, tonoById,
  type AttrId, type HairStyle, type Mark, type Movement, type OriginId, type SkillId, type TonoId,
} from '../data/creation';
import { STARTING_ARROWS, weaponById, type WeaponFamily } from '../data/combat';
import { STARTING_WEAPONS } from '../data/unlocks';
import type { TechniqueState } from './technique';
import { RANK_XP, SENDAS, type SendaId } from '../data/sendas';
import { GEAR_FX, type GearSlot, type RarityId } from '../data/rarity';

export type Attributes = Record<AttrId, number>;

export interface Appearance { hair: HairStyle; hairColor: string; eyes: string; skin: string; mark: Mark }

export interface CreationInput {
  origin: OriginId;
  name: string;
  age: number;
  appearance: Appearance;
  attributes: Attributes;
  tono: TonoId;
  weapon: WeaponFamily;
  freeSkills: SkillId[];
  ideal: string;
}

export type Training = 2 | 4 | 6; // Iniciado, Experto, Maestro

/** Arma que se lleva. El acero común se agrieta con la Infusión; la estelita no. */
export interface Weapon { family: WeaponFamily; material: 'comun' | 'estelita'; mastery: number; cracks: number }

/** Contrato con una criatura (Lazo). Si muere, se pierde para siempre (alive=false, la marca queda gris). */
export interface Lazo { id: number; creature: string; name: string; size: 'pequena' | 'mediana' | 'grande' | 'colosal'; alive: boolean; level: number; inherited: string[] }

export interface GearItem { name: string; rarity: RarityId; tier: number }
export interface Summon { id: string; beast: string; name: string; rarity: RarityId; tier: number }

export interface Wound { id: string; name: string; text: string; permanent: boolean }

export interface Character {
  name: string; age: number; origin: OriginId; appearance: Appearance;
  attributes: Attributes; tono: TonoId; ideal: string;
  skills: Partial<Record<SkillId, Training>>;
  movements: Movement[];
  weapon: Weapon; arrows: number;
  techniques: TechniqueState[];
  lazos: Lazo[];
  /** Equipo con rareza (arma, foco, botiquín) y bestias que se pueden invocar en combate. */
  gear?: Partial<Record<GearSlot, GearItem>>;
  summons?: Summon[];
  hp: number; maxHp: number; breath: number; maxBreath: number;
  defenseBase: number; preparations: number;
  wounds: Wound[];
  pastWound: { name: string; text: string };
  /** Experiencia en cada senda (mundo abierto). Ver data/sendas.ts. */
  sendas?: Partial<Record<SendaId, number>>;
  /** Ventajas de senda ya aplicadas («armas:1»…). */
  perks?: string[];
}

export interface Bond { npc: string; role: string; value: number; about?: string; fallen?: boolean }
export interface Knowledge { id: number; text: string; source: string }

export const baseAttributes = (): Attributes => ({ fuerza: 10, agilidad: 10, aguante: 10, ingenio: 10, sentidos: 10, temple: 10 });
/** Modificador clásico: 3 → −4, 10–11 → 0, 18 → +4. Es lo que se suma a las tiradas. */
export const attrMod = (score: number) => Math.floor((score - 10) / 2);
export const modText = (score: number) => { const m = attrMod(score); return m >= 0 ? `+${m}` : `−${-m}`; };
/** Partidas guardadas con la escala antigua (1–4): cada valor v pasa a 10 + 2v, que conserva el mismo modificador. */
export function upgradeAttributes(a: Attributes): Attributes | null {
  if (!ATTRIBUTES.every(x => a[x.id] <= 4)) return null;
  return Object.fromEntries(ATTRIBUTES.map(x => [x.id, 10 + 2 * a[x.id]])) as Attributes;
}

// Recursos derivados (tabla de CREACION.md §2)
export const maxHpFor = (a: Attributes) => 4 + a.aguante;
export const maxBreathFor = (a: Attributes) => Math.max(4, 6 + attrMod(a.aguante) + attrMod(a.temple));
export const defenseFor = (a: Attributes, armor = 0) => 10 + attrMod(a.agilidad) + armor;
export const preparationsFor = (a: Attributes) => Math.max(1, 1 + attrMod(a.ingenio));

/** Tono que se puede elegir con un origen: si el origen fuerza uno, solo ese. */
export function allowedTonos(origin: OriginId): TonoId[] {
  const o = originById(origin);
  return o?.forcedTono ? [o.forcedTono] : COMMON_TONOS;
}

/** Entrenamientos que el personaje recibe sin elegir (origen + Tono). */
export function grantedSkills(origin: OriginId, tono: TonoId): SkillId[] {
  const o = originById(origin); const t = tonoById(tono);
  return [...new Set([...(o?.skills ?? []), ...(t ? [t.skill] : [])])];
}

/** Valida la entrada completa. Devuelve la lista de problemas (vacía si es válida). */
export function validateCreation(i: CreationInput): string[] {
  const errs: string[] = [];
  const o = originById(i.origin);
  if (!o) errs.push('Origen desconocido.');
  else if (!o.playable) errs.push('Ese origen todavía no es jugable.');
  const name = i.name.trim();
  if (name.length < 2 || name.length > 24) errs.push('El nombre debe tener entre 2 y 24 caracteres.');
  if (!Number.isInteger(i.age) || i.age < AGE_MIN || i.age > AGE_MAX) errs.push(`La edad debe estar entre ${AGE_MIN} y ${AGE_MAX}.`);
  for (const a of ATTRIBUTES) {
    const v = i.attributes[a.id];
    if (!Number.isInteger(v) || v < ATTR_MIN || v > ATTR_MAX_CREATION) errs.push(`${a.name} debe estar entre ${ATTR_MIN} y ${ATTR_MAX_CREATION}.`);
  }
  if (!allowedTonos(i.origin).includes(i.tono)) errs.push('Ese Tono no está disponible para este origen.');
  if (!weaponById(i.weapon)) errs.push('Elige un arma.');
  else if (o && !STARTING_WEAPONS[o.id].includes(i.weapon)) errs.push('Esa arma no está al alcance de tu origen: se desbloquea en la historia.');
  const granted = grantedSkills(i.origin, i.tono);
  const free = [...new Set(i.freeSkills)];
  if (free.length !== FREE_SKILLS) errs.push(`Elige ${FREE_SKILLS} entrenamientos libres.`);
  if (free.some(s => !skillById(s))) errs.push('Entrenamiento desconocido.');
  if (free.some(s => granted.includes(s))) errs.push('Un entrenamiento libre repite uno que ya te da el origen o el Tono.');
  const ideal = i.ideal.trim();
  if (ideal.length < 4 || ideal.length > 120) errs.push('Escribe o elige un Ideal (de 4 a 120 caracteres).');
  return errs;
}

export function createCharacter(i: CreationInput): { character: Character; bonds: Bond[]; knowledge: string[]; item: string } {
  const errs = validateCreation(i);
  if (errs.length) throw new Error(errs.join(' '));
  const o = originById(i.origin)!;
  const skills: Partial<Record<SkillId, Training>> = {};
  for (const s of [...grantedSkills(i.origin, i.tono), ...i.freeSkills]) skills[s] = 2;
  const a = { ...i.attributes };
  const character: Character = {
    name: i.name.trim(), age: i.age, origin: i.origin, appearance: { ...i.appearance },
    attributes: a, tono: i.tono, ideal: i.ideal.trim(), skills,
    // El Movimiento del Tono se aprende en el Rito de la Vela (desbloqueo «rito»), no al crear.
    movements: o.extraMovement ? [o.extraMovement] : [],
    // El arma inicial es de acero común y empieza con Maestría 1: la has entrenado.
    weapon: { family: i.weapon, material: 'comun', mastery: 1, cracks: 0 }, arrows: i.weapon === 'arco' ? STARTING_ARROWS : 0,
    techniques: [], lazos: [],
    hp: maxHpFor(a), maxHp: maxHpFor(a), breath: maxBreathFor(a), maxBreath: maxBreathFor(a),
    defenseBase: defenseFor(a), preparations: preparationsFor(a),
    wounds: [], pastWound: { ...o.wound },
  };
  return { character, bonds: o.bonds.map(b => ({ ...b })), knowledge: [...o.knowledge], item: o.item };
}

/** Modificador de una prueba: atributo + entrenamiento (si lo tiene). */
export function checkModifier(c: Character, attr: AttrId, skill?: SkillId): number {
  return attrMod(c.attributes[attr]) + (skill ? c.skills[skill] ?? 0 : 0) + sendaBonus(c, skill) + gearCheckBonus(c, skill);
}

/** El foco ayuda en Aliento y Trazado; el botiquín, en Medicina. */
export function gearCheckBonus(c: Character, skill?: SkillId): number {
  if (!skill || !c.gear) return 0;
  const s = SENDAS.find(x => x.skills.includes(skill))?.id;
  if ((s === 'aliento' || s === 'trazado') && c.gear.foco) return GEAR_FX.foco.check[c.gear.foco.tier];
  if (s === 'medicina' && c.gear.botiquin) return GEAR_FX.botiquin.check[c.gear.botiquin.tier];
  return 0;
}
export const gearTier = (c: Character, slot: GearSlot) => c.gear?.[slot]?.tier ?? 0;

/** Rango (0–5) de una senda según su experiencia. */
export function sendaRank(c: Character, id: SendaId): number {
  const xp = c.sendas?.[id] ?? 0; let r = 0;
  RANK_XP.forEach((need, i) => { if (xp >= need) r = i; });
  return r;
}
/** Una senda dominada ayuda en sus pruebas: +1 desde Iniciado, +2 desde Maestro. */
export function sendaBonus(c: Character, skill?: SkillId): number {
  if (!skill || !c.sendas) return 0;
  const s = SENDAS.find(x => x.skills.includes(skill)); if (!s) return 0;
  const r = sendaRank(c, s.id);
  return r >= 4 ? 2 : r >= 2 ? 1 : 0;
}

export const trainingName = (t: Training) => (t === 2 ? 'Iniciado' : t === 4 ? 'Experto' : 'Maestro');
