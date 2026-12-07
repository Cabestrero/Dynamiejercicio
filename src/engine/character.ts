import { ABILITIES, type Ability, type SkillId } from '../data/types';
import { classById, backgroundById, skillById } from '../data/classes';
import { raceById } from '../data/races';
import { itemById } from '../data/items';
import type { Appearance, Character, InventoryEntry } from '../state/types';

export const mod = (score: number) => Math.floor((score - 10) / 2);
export const proficiency = (level: number) => 2 + Math.floor((level - 1) / 4);
export const XP_TABLE = [0, 300, 900, 2700, 6500, 14000, 23000, 34000, 48000, 64000, 85000, 100000];
export const xpForNext = (level: number) => XP_TABLE[level] ?? Infinity;
export const MAX_LEVEL = 12;

// ---------- Compra de puntos ----------
export const POINT_BUY_BUDGET = 27;
const COST: Record<number, number> = { 8: 0, 9: 1, 10: 2, 11: 3, 12: 4, 13: 5, 14: 7, 15: 9 };
export const pointCost = (scores: Record<Ability, number>) =>
  ABILITIES.reduce((sum, a) => sum + (COST[scores[a]] ?? 999), 0);
export function validatePointBuy(scores: Record<Ability, number>): string | null {
  for (const a of ABILITIES) if (scores[a] < 8 || scores[a] > 15) return `${a} debe estar entre 8 y 15 antes de bonos raciales.`;
  const c = pointCost(scores);
  return c > POINT_BUY_BUDGET ? `Has gastado ${c} de ${POINT_BUY_BUDGET} puntos.` : null;
}

export interface CreationInput {
  name: string; raceId: string; classId: string; backgroundId: string; appearance: Appearance;
  baseScores: Record<Ability, number>; skills: SkillId[]; deity?: string;
}

export function validateCreation(c: CreationInput): string[] {
  const errs: string[] = [];
  if (!c.name.trim() || c.name.trim().length > 40) errs.push('El nombre debe tener entre 1 y 40 caracteres.');
  const race = raceById(c.raceId), cls = classById(c.classId), bg = backgroundById(c.backgroundId);
  if (!race) errs.push('Raza no válida.');
  if (!cls) errs.push('Clase no válida.');
  if (!bg) errs.push('Trasfondo no válido.');
  const pb = validatePointBuy(c.baseScores); if (pb) errs.push(pb);
  if (cls) {
    if (c.skills.length !== cls.skillCount) errs.push(`Elige exactamente ${cls.skillCount} competencias de clase.`);
    if (c.skills.some(s => !cls.skillChoices.includes(s))) errs.push('Competencia no disponible para la clase.');
  }
  return errs;
}

export function finalScores(base: Record<Ability, number>, raceId: string): Record<Ability, number> {
  const race = raceById(raceId);
  const out = { ...base };
  if (race) for (const [k, v] of Object.entries(race.bonuses)) out[k as Ability] += v ?? 0;
  return out;
}

export function createCharacter(c: CreationInput): { character: Character; inventory: InventoryEntry[]; coins: number } {
  const errs = validateCreation(c);
  if (errs.length) throw new Error(errs.join(' '));
  const cls = classById(c.classId)!, bg = backgroundById(c.backgroundId)!;
  const abilities = finalScores(c.baseScores, c.raceId);
  const conMod = mod(abilities.CON);
  const maxHp = cls.hitDie + conMod;
  const skills = Array.from(new Set<SkillId>([...c.skills, ...bg.skills,
    ...(c.raceId === 'orco' ? ['intimidacion' as SkillId] : []),
    ...(c.raceId === 'mediano' ? ['sigilo' as SkillId] : []),
    ...(c.raceId === 'humano' ? ['comercio' as SkillId] : [])]));
  const maxStamina = cls.baseStamina + Math.max(0, conMod);
  const castMod = Math.max(mod(abilities.INT), mod(abilities.SAB), mod(abilities.CAR));
  const maxMana = cls.baseMana ? cls.baseMana + Math.max(0, castMod) * 2 : 0;

  const inventory: InventoryEntry[] = [];
  for (const id of [...cls.startingItems, bg.item]) addItem(inventory, id, 1);
  const character: Character = {
    name: c.name.trim(), raceId: c.raceId, classId: c.classId, backgroundId: c.backgroundId, appearance: c.appearance,
    level: 1, xp: 0, abilities, hp: Math.max(1, maxHp), maxHp: Math.max(1, maxHp), stamina: maxStamina, maxStamina,
    mana: maxMana, maxMana, skills, saves: cls.saves, statuses: [], equipment: {},
    spells: cls.spells.filter(id => id !== 'bola-fuego' && id !== 'castigo' && id !== 'esqueleto'), deity: c.deity,
  };
  // Equipar automáticamente lo mejor del equipo inicial
  for (const e of inventory) autoEquip(character, e.itemId);
  return { character, inventory, coins: cls.startingCoins };
}

function autoEquip(ch: Character, itemId: string) {
  const it = itemById(itemId); if (!it) return;
  if (it.weapon && !ch.equipment.weapon) ch.equipment.weapon = it.id;
  if (it.armor && !ch.equipment.armor) ch.equipment.armor = it.id;
  if (it.shield && !ch.equipment.shield && !(ch.equipment.weapon && itemById(ch.equipment.weapon)?.weapon?.twoHanded)) ch.equipment.shield = it.id;
}

export function addItem(inv: InventoryEntry[], itemId: string, qty: number) {
  const e = inv.find(x => x.itemId === itemId);
  if (e) e.qty += qty; else inv.push({ itemId, qty });
}
export function removeItem(inv: InventoryEntry[], itemId: string, qty: number): boolean {
  const e = inv.find(x => x.itemId === itemId);
  if (!e || e.qty < qty) return false;
  e.qty -= qty;
  if (e.qty === 0) inv.splice(inv.indexOf(e), 1);
  return true;
}
export const countItem = (inv: InventoryEntry[], itemId: string) => inv.find(x => x.itemId === itemId)?.qty ?? 0;

// ---------- Derivados ----------
export function skillBonus(ch: Character, skill: SkillId): number {
  const def = skillById(skill)!;
  return mod(ch.abilities[def.ability]) + (ch.skills.includes(skill) ? proficiency(ch.level) : 0);
}
export function saveBonus(ch: Character, ab: Ability): number {
  return mod(ch.abilities[ab]) + (ch.saves.includes(ab) ? proficiency(ch.level) : 0);
}

export function defense(ch: Character): number {
  const armor = ch.equipment.armor ? itemById(ch.equipment.armor)?.armor : undefined;
  const dex = mod(ch.abilities.DES);
  const dexPart = armor?.maxDex !== undefined ? Math.min(dex, armor.maxDex) : dex;
  const shield = ch.equipment.shield ? itemById(ch.equipment.shield)?.shield?.def ?? 0 : 0;
  // Base 10 + armadura (bonificador) + destreza + escudo. Las armaduras pesadas aportan más y limitan DES.
  return 10 + (armor?.def ?? 0) + dexPart + shield;
}

export function weaponOf(ch: Character) {
  const w = ch.equipment.weapon ? itemById(ch.equipment.weapon) : undefined;
  return w?.weapon ? { item: w, ...w.weapon } : { item: undefined, damage: '1d2', type: 'contundente' as const, ability: 'FUE' as const, range: 'cuerpo' as const };
}

export function attackAbilityMod(ch: Character): number {
  const w = weaponOf(ch);
  if (w.ability === 'FIN') return Math.max(mod(ch.abilities.FUE), mod(ch.abilities.DES));
  return mod(ch.abilities[w.ability]);
}
export const attackBonus = (ch: Character) => attackAbilityMod(ch) + proficiency(ch.level);

export function spellcastingMod(ch: Character): number {
  const cls = classById(ch.classId);
  if (cls?.id === 'clerigo') return mod(ch.abilities.SAB);
  if (cls?.id === 'explorador') return mod(ch.abilities.SAB);
  return mod(ch.abilities.INT);
}
export const spellAttack = (ch: Character) => spellcastingMod(ch) + proficiency(ch.level);
export const spellDc = (ch: Character) => 8 + spellcastingMod(ch) + proficiency(ch.level);
export const initiativeMod = (ch: Character) => mod(ch.abilities.DES);

// ---------- Progresión ----------
export interface LevelUpResult { levels: number; hpGained: number; newSpells: string[]; newAbilities: string[] }

/** Sube niveles usando HP medios (determinista, no requiere tirada). */
export function applyXp(ch: Character, amount: number): LevelUpResult {
  ch.xp += Math.max(0, Math.floor(amount));
  const res: LevelUpResult = { levels: 0, hpGained: 0, newSpells: [], newAbilities: [] };
  const cls = classById(ch.classId)!;
  while (ch.level < MAX_LEVEL && ch.xp >= xpForNext(ch.level)) {
    ch.level++;
    res.levels++;
    const gain = Math.max(1, Math.floor(cls.hitDie / 2) + 1 + mod(ch.abilities.CON));
    ch.maxHp += gain; ch.hp += gain; res.hpGained += gain;
    ch.maxStamina += 2; ch.stamina = ch.maxStamina;
    if (cls.baseMana) { ch.maxMana += 4; ch.mana = ch.maxMana; }
    for (const s of cls.spells) {
      if (!ch.spells.includes(s)) {
        const minLv = s === 'bola-fuego' ? 5 : (s === 'castigo' || s === 'esqueleto') ? 3 : 1;
        if (ch.level >= minLv) { ch.spells.push(s); res.newSpells.push(s); }
      }
    }
    for (const a of cls.abilities) if (a.level === ch.level) res.newAbilities.push(a.id);
  }
  return res;
}

export function availableAbilities(ch: Character) {
  return (classById(ch.classId)?.abilities ?? []).filter(a => a.level <= ch.level);
}

export function longRest(ch: Character) {
  ch.hp = ch.maxHp; ch.stamina = ch.maxStamina; ch.mana = ch.maxMana;
  ch.statuses = ch.statuses.filter(s => s.id === 'agotado' ? false : s.turns > 99);
}
export function shortRest(ch: Character) {
  ch.hp = Math.min(ch.maxHp, ch.hp + Math.ceil(ch.maxHp / 4));
  ch.stamina = Math.min(ch.maxStamina, ch.stamina + Math.ceil(ch.maxStamina / 2));
  ch.mana = Math.min(ch.maxMana, ch.mana + Math.ceil(ch.maxMana / 4));
}
