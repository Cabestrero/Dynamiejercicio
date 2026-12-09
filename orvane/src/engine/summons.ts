// Bestias que se pueden invocar en combate: los sellos ganados y los Lazos vivos.
import { SUMMON_FX } from '../data/rarity';
import type { Character, Lazo } from './character';

const summonsOf = (c: Character) => c.summons ?? [];
/** Rareza de un Lazo según su tamaño (un Lazo también se puede invocar). */
const LAZO_TIER = { pequena: 0, mediana: 1, grande: 2, colosal: 3 } as const;
export interface Invocable { id: string; name: string; tier: number; dmg: string; cost: number; rounds: number }
export function invocables(c: Character): Invocable[] {
  const fx = (t: number) => ({ dmg: SUMMON_FX.dmg[t], cost: SUMMON_FX.cost[t], rounds: SUMMON_FX.rounds[t] });
  return [
    ...summonsOf(c).map(x => ({ id: x.id, name: x.name, tier: x.tier, ...fx(x.tier) })),
    ...c.lazos.filter((z: Lazo) => z.alive).map(z => { const t = Math.min(4, LAZO_TIER[z.size] + (z.level >= 3 ? 1 : 0)); return { id: `lazo${z.id}`, name: z.name, tier: t, ...fx(t) }; }),
  ];
}

