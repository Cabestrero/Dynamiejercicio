import { Rng, RollRecord } from './rng';

export interface ParsedDice { count: number; sides: number; mod: number }

export function parseDice(notation: string): ParsedDice {
  const m = notation.replace(/\s+/g, '').match(/^(\d*)d(\d+)([+-]\d+)?$/i);
  if (!m) {
    const flat = Number(notation);
    if (Number.isFinite(flat)) return { count: 0, sides: 0, mod: flat };
    throw new Error(`Notación de dados inválida: ${notation}`);
  }
  return { count: m[1] ? Number(m[1]) : 1, sides: Number(m[2]), mod: m[3] ? Number(m[3]) : 0 };
}

/** Tira dados con la notación dada. `extraMod` se suma al total. `doubleDice` para críticos. */
export function roll(rng: Rng, notation: string, purpose: string, extraMod = 0, doubleDice = false): RollRecord {
  const p = parseDice(notation);
  const start = rng.counter;
  const n = doubleDice ? p.count * 2 : p.count;
  const dice: number[] = [];
  for (let i = 0; i < n; i++) dice.push(rng.die(p.sides));
  const modifier = p.mod + extraMod;
  const total = Math.max(0, dice.reduce((a, b) => a + b, 0) + modifier);
  const label = `${n}d${p.sides}${modifier ? (modifier > 0 ? '+' : '') + modifier : ''}`;
  return rng.record({ id: start, notation: p.count ? label : String(modifier), dice, modifier, total, purpose });
}

export function averageDice(notation: string): number {
  const p = parseDice(notation);
  return p.count * (p.sides + 1) / 2 + p.mod;
}
