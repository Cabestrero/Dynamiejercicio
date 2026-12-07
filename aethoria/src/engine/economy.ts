import { itemById } from '../data/items';
import { locationById } from '../data/valdoria';
import type { CampaignState } from '../state/types';

export const COPPER_PER = { cobre: 1, plata: 100, oro: 10_000, platino: 1_000_000 } as const;

export function splitCoins(copper: number) {
  let c = Math.max(0, Math.floor(copper));
  const pt = Math.floor(c / 1_000_000); c -= pt * 1_000_000;
  const au = Math.floor(c / 10_000); c -= au * 10_000;
  const ag = Math.floor(c / 100); c -= ag * 100;
  return { platino: pt, oro: au, plata: ag, cobre: c };
}

export function formatCoins(copper: number): string {
  const s = splitCoins(copper);
  const parts: string[] = [];
  if (s.platino) parts.push(`${s.platino} pt`);
  if (s.oro) parts.push(`${s.oro} o`);
  if (s.plata) parts.push(`${s.plata} p`);
  if (s.cobre || !parts.length) parts.push(`${s.cobre} c`);
  return parts.join(' ');
}

/** Multiplicador regional (localización + eventos del mundo) para un objeto. */
export function regionalMult(state: CampaignState, locationId: string, itemId: string): number {
  const it = itemById(itemId); const loc = locationById(locationId);
  if (!it || !loc) return 1;
  let m = loc.priceMod[it.kind] ?? 1;
  for (const t of it.tags ?? []) if (loc.priceMod[t] !== undefined) m *= loc.priceMod[t];
  for (const s of state.world.priceShifts) if (s.locationId === locationId && (s.key === it.kind || it.tags?.includes(s.key))) m *= s.mult;
  return m;
}

/** Descuento por actitud del comerciante (-100..100) y competencia en Comercio. Máx ±20 %. */
export function attitudeFactor(attitude: number, hasTrade: boolean): number {
  const f = 1 - attitude / 500 - (hasTrade ? 0.05 : 0);
  return Math.min(1.2, Math.max(0.8, f));
}

export function buyPrice(state: CampaignState, npcId: string, itemId: string): number {
  const it = itemById(itemId)!;
  const att = state.npcs[npcId]?.attitude ?? 0;
  return Math.max(1, Math.round(it.price * regionalMult(state, state.locationId, itemId) * attitudeFactor(att, state.character.skills.includes('comercio'))));
}

export function sellPrice(state: CampaignState, npcId: string, itemId: string): number {
  const it = itemById(itemId)!;
  if (it.kind === 'clave' || it.price === 0) return 0;
  const att = state.npcs[npcId]?.attitude ?? 0;
  const base = it.price * 0.4 * regionalMult(state, state.locationId, itemId);
  return Math.max(1, Math.round(base * (2 - attitudeFactor(att, state.character.skills.includes('comercio')))));
}
