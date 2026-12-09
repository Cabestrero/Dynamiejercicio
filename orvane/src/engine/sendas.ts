// Progreso por sendas: la experiencia llega de lo que haces y el motor decide cuánto y hasta dónde.
import { MAX_ABOVE, RANK_XP, RANKS, SENDAS, sendaById, type PerkEffect, type SendaId } from '../data/sendas';
import type { CampaignState } from '../state/types';
import { sendaRank } from './character';
import { canUnlock, unlock } from './progress';
import { unlockById } from '../data/unlocks';
import type { StoryEvent } from './storyTypes';

type S = CampaignState;

/** Rango máximo que puede alcanzar una senda mientras las demás sigan donde están. */
export function sendaCap(s: S, id: SendaId): number {
  const others = SENDAS.filter(x => x.id !== id).map(x => sendaRank(s.character, x.id));
  let cap = 5;
  if (others.filter(r => r >= 4).length >= MAX_ABOVE.adepto) cap = 3;
  if (others.filter(r => r >= 3).length >= MAX_ABOVE.iniciado) cap = Math.min(cap, 2);
  return cap;
}

/** Suma experiencia a una senda (sin pasar de su tope) y aplica las ventajas de cada rango nuevo. Muta `s`. */
export function gainXp(s: S, id: SendaId, amount: number, events: StoryEvent[]): S {
  const c = s.character; if (!c.sendas || amount <= 0 || !sendaById(id)) return s;
  const before = sendaRank(c, id);
  const cap = sendaCap(s, id);
  const max = cap >= 5 ? Infinity : RANK_XP[cap + 1] - 1;
  const cur = c.sendas[id] ?? 0;
  const next = Math.min(max, cur + amount);
  if (next <= cur) return s;
  c.sendas[id] = next;
  const after = sendaRank(c, id);
  let n = s;
  for (let r = before + 1; r <= after; r++) {
    events.push({ kind: 'senda', text: `${sendaById(id)!.name}: ${RANKS[r]}`, good: true });
    n = applyPerks(n, events);
  }
  if (cur < max && next === max && cap < 5) events.push({ kind: 'senda', text: `${sendaById(id)!.name} no puede pasar de ${RANKS[cap]}: ya tienes otras sendas por delante.` });
  return n;
}

/** Aplica las ventajas de todos los rangos alcanzados que aún no se habían aplicado. Muta y devuelve el estado. */
export function applyPerks(s: S, events: StoryEvent[]): S {
  let n = s; const c = () => n.character;
  if (!c().sendas) return n;
  c().perks ??= [];
  for (const senda of SENDAS) {
    const r = sendaRank(c(), senda.id);
    for (let k = 1; k <= r; k++) {
      const key = `${senda.id}:${k}`;
      if (c().perks!.includes(key)) continue;
      const perk = senda.perks[k - 1];
      for (const fx of perk.fx) n = applyFx(n, fx, `${senda.name}: ${perk.name}`, events);
      c().perks!.push(key);
    }
  }
  return n;
}

function applyFx(n: S, fx: PerkEffect, reason: string, events: StoryEvent[]): S {
  const c = n.character;
  switch (fx.t) {
    case 'hp': c.maxHp += fx.n; c.hp += fx.n; return n;
    case 'breath': c.maxBreath += fx.n; c.breath += fx.n; return n;
    case 'def': c.defenseBase += fx.n; return n;
    case 'prep': c.preparations += fx.n; return n;
    case 'unlock': {
      if (canUnlock(n, fx.id)) return n; // ya lo tiene o le falta algo (la Fusión pide Temple 16 y dos Lazos)
      const out = unlock(n, fx.id, reason);
      events.push({ kind: 'unlock', text: unlockById(fx.id)!.name, good: true });
      return out;
    }
    default: return n;
  }
}

/** Experiencia que da una prueba resuelta. */
export const checkXp = (ok: boolean, dc: number, crit: 'exito' | 'fracaso' | null | undefined) => (ok ? (dc >= 15 ? 4 : 3) + (crit === 'exito' ? 2 : 0) : 1);

/** Tamaño de criatura con el que se puede forjar un Lazo según el rango en Bestias. */
export const LAZO_RANK = { pequena: 1, mediana: 2, grande: 3, colosal: 5 } as const;

/** La senda en la que más has avanzado (tu especialidad), si ya pasa de Aprendiz. */
export function specialty(s: S): SendaId | null {
  if (!s.character.sendas) return null;
  const best = [...SENDAS].sort((a, b) => (s.character.sendas![b.id] ?? 0) - (s.character.sendas![a.id] ?? 0))[0];
  return sendaRank(s.character, best.id) >= 2 ? best.id : null;
}
