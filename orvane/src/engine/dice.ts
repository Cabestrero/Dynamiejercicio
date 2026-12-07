// Dados del motor. Toda tirada sale del Rng de la partida (determinista y verificable).
import type { AttrId, SkillId } from '../data/creation';
import { ATTRIBUTES, skillById } from '../data/creation';
import type { Character } from './character';
import { checkModifier } from './character';
import { Rng, type RollRecord } from './rng';

export interface ParsedDice { count: number; sides: number; mod: number }
export function parseDice(notation: string): ParsedDice {
  const m = notation.replace(/\s+/g, '').match(/^(\d*)d(\d+)([+-]\d+)?$/i);
  if (!m) throw new Error(`Notación de dados inválida: ${notation}`);
  return { count: m[1] ? Number(m[1]) : 1, sides: Number(m[2]), mod: m[3] ? Number(m[3]) : 0 };
}

/** Tira daño u otra cantidad (no d20). */
export function rollAmount(rng: Rng, notation: string, purpose: string): RollRecord {
  const p = parseDice(notation); const start = rng.counter;
  const dice = Array.from({ length: p.count }, () => rng.die(p.sides));
  const total = Math.max(0, dice.reduce((a, b) => a + b, 0) + p.mod);
  return rng.record({ id: start, notation, dice, modifier: p.mod, total, purpose });
}

export interface D20Opt { advantage?: boolean; disadvantage?: boolean; pc?: boolean }
/** d20 con ventaja o desventaja (se anulan). 20 natural acierta siempre; 1 natural falla siempre. */
export function rollD20(rng: Rng, modifier: number, purpose: string, target: number, opt: D20Opt = {}): RollRecord {
  const start = rng.counter;
  const adv = !!opt.advantage && !opt.disadvantage, dis = !!opt.disadvantage && !opt.advantage;
  const dice = [rng.die(20)]; if (adv || dis) dice.push(rng.die(20));
  const kept = adv ? Math.max(...dice) : dis ? Math.min(...dice) : dice[0];
  const crit = kept === 20 ? 'exito' : kept === 1 ? 'fracaso' : null;
  const success = crit === 'exito' ? true : crit === 'fracaso' ? false : kept + modifier >= target;
  return rng.record({
    id: start, notation: `1d20${adv ? ' (ventaja)' : dis ? ' (desventaja)' : ''}${modifier >= 0 ? '+' : ''}${modifier}`,
    dice, kept, modifier, total: kept + modifier, purpose, target, success, crit, ...(opt.pc ? { actor: 'pc' as const } : {}),
  });
}

export interface CheckSpec { attr: AttrId; skill?: SkillId; dc: number; advantage?: boolean }
export const checkLabel = (c: CheckSpec) => `${ATTRIBUTES.find(a => a.id === c.attr)!.name}${c.skill ? ` + ${skillById(c.skill)!.name}` : ''}`;
export const difficultyName = (dc: number) => dc <= 10 ? 'fácil' : dc <= 13 ? 'moderada' : dc <= 16 ? 'difícil' : 'muy difícil';

/** Prueba del protagonista: d20 + atributo + entrenamiento contra la dificultad. */
export function rollCheck(rng: Rng, c: Character, spec: CheckSpec): RollRecord {
  return rollD20(rng, checkModifier(c, spec.attr, spec.skill), `Prueba de ${checkLabel(spec)}`, spec.dc, { advantage: spec.advantage, pc: true });
}
