// Desbloqueos y descubrimientos. ÚNICA vía para abrir poderes, armas, entradas del Códice o regiones.
// Cada desbloqueo queda registrado con su motivo; la IA podrá proponerlos, pero los valida este módulo.
import { tonoById } from '../data/creation';
import { codexById, CODEX, creatureById, regionById } from '../data/world';
import { unlockById } from '../data/unlocks';
import type { CampaignState } from '../state/types';

export const has = (s: CampaignState, id: string) => s.unlocks.includes(id);
export const hasWeapon = (s: CampaignState, family: string) => has(s, `arma:${family}`);

/** Comprueba si un desbloqueo es posible ahora. Devuelve el motivo si no lo es. */
export function canUnlock(s: CampaignState, id: string): string | null {
  const u = unlockById(id);
  if (!u) return 'Desbloqueo desconocido.';
  if (has(s, id)) return 'Ya lo tienes.';
  const missing = (u.requires ?? []).filter(r => !has(s, r));
  if (missing.length) return `Antes necesitas: ${missing.map(m => unlockById(m)!.name).join(', ')}.`;
  if (id === 'fusion') {
    if (s.character.attributes.temple < 16) return 'Necesitas Temple 16.';
    if (s.character.lazos.filter(l => l.alive).length < 2) return 'Necesitas dos Lazos vivos.';
  }
  return null;
}

/** Aplica un desbloqueo (devuelve un estado nuevo). Lanza un error si no es posible. */
export function unlock(s: CampaignState, id: string, reason: string): CampaignState {
  const why = canUnlock(s, id);
  if (why) throw new Error(why);
  const n: CampaignState = structuredClone(s);
  n.unlocks.push(id);
  n.unlockLog.push({ id, reason: reason.slice(0, 200), at: new Date().toISOString() });
  if (id === 'rito') {
    // El Rito revela el Tono: se aprende su primer Movimiento.
    const mv = tonoById(n.character.tono)!.movement;
    if (!n.character.movements.some(m => m.id === mv.id)) n.character.movements.unshift(mv);
  }
  return n;
}

/** Descubre una entrada o una capa del Códice. */
export function discover(s: CampaignState, codexId: string): CampaignState {
  const isEntry = !!codexById(codexId);
  const isLayer = CODEX.some(c => c.layers?.some(l => l.id === codexId));
  if (!isEntry && !isLayer) throw new Error('Entrada del Códice desconocida.');
  if (s.codex.includes(codexId)) return s;
  return { ...s, codex: [...s.codex, codexId] };
}

export function visitRegion(s: CampaignState, regionId: string): CampaignState {
  if (!regionById(regionId)) throw new Error('Región desconocida.');
  return s.visited.includes(regionId) ? s : { ...s, visited: [...s.visited, regionId] };
}

/** Estudiar una criatura sube su nivel de conocimiento (máximo 3). */
export function study(s: CampaignState, creatureId: string, level: 1 | 2 | 3): CampaignState {
  if (!creatureById(creatureId)) throw new Error('Criatura desconocida.');
  const cur = s.bestiary[creatureId] ?? 0;
  return level <= cur ? s : { ...s, bestiary: { ...s.bestiary, [creatureId]: level } };
}
