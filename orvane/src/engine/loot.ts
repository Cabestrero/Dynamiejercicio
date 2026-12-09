// Botín con rareza y mazmorras. El motor decide qué cae y de qué rareza: el narrador solo lo cuenta.
import { BEASTS, beastById } from '../data/beasts';
import { DUNGEONS, dungeonAt, dungeonById, type Dungeon } from '../data/dungeons';
import { GEAR_FX, RARITIES, SLOT_BIAS, SLOT_NAME, gearName, rarityById, rarityOf, type GearSlot, type RarityId } from '../data/rarity';
import { Rng } from './rng';
import type { Character } from './character';
import type { EnemyDef, StoryEvent } from './storyTypes';
import type { CampaignState } from '../state/types';
import { FOES } from './open';
import { companionAllies, mainSenda } from './quests';
import { newFight } from './story';

type S = CampaignState;
export type LootSlot = GearSlot | 'invocable';

/** Tira una rareza entre min y max: lo más bajo es lo más probable (cada escalón, la mitad). */
export function rollTier(rng: Rng, min: RarityId, max: RarityId): number {
  const lo = rarityById(min).tier, hi = Math.max(lo, rarityById(max).tier);
  const w = Array.from({ length: hi - lo + 1 }, (_, i) => 2 ** (hi - lo - i));
  let x = rng.float() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < w.length; i++) { x -= w[i]; if (x < 0) return lo + i; }
  return hi;
}

const summonsOf = (c: Character) => c.summons ?? [];

/** Da un sello de invocación de una bestia (o de una de la rareza indicada). Muta `s`. */
export function grantSummon(s: S, tier: number, rng: Rng, beastId?: string): string {
  const c = s.character;
  const tierOf = (x: { rarity: RarityId }) => rarityById(x.rarity).tier;
  const avail = BEASTS.filter(x => x.summon && tierOf(x) <= tier);
  const top = Math.max(0, ...avail.map(tierOf));
  const best = avail.filter(x => tierOf(x) === top);
  const b = (beastId ? beastById(beastId) : undefined) ?? best[Math.floor(rng.float() * best.length)] ?? BEASTS[0];
  const t = rarityById(b.rarity).tier;
  const have = summonsOf(c).find(x => x.beast === b.id);
  if (have) {
    if (have.tier >= t) return `Sello de ${b.name}: ya lo tenías`;
    have.tier = t; have.rarity = b.rarity;
    return `Sello de ${b.name} (${rarityOf(t).name})`;
  }
  c.summons = [...summonsOf(c), { id: `inv${s.nextId++}`, beast: b.id, name: b.name, rarity: b.rarity, tier: t }];
  return `Sello de ${b.name} (${rarityOf(t).name})`;
}

/** Equipa una pieza si es mejor que la que llevas. Muta `s`. */
export function grantGear(s: S, slot: GearSlot, tier: number, rng: Rng): string {
  const c = s.character; const cur = c.gear?.[slot];
  const name = gearName(slot, tier, Math.floor(rng.float() * 10), c.weapon.family);
  const r = rarityOf(tier);
  if (cur && cur.tier >= tier) return `${name} (${r.name}): te quedas con lo que llevas, que es mejor`;
  if (slot === 'foco') { const d = GEAR_FX.foco.breath[tier] - GEAR_FX.foco.breath[cur?.tier ?? 0]; c.maxBreath += d; c.breath = Math.min(c.maxBreath, c.breath + Math.max(0, d)); }
  c.gear = { ...(c.gear ?? {}), [slot]: { name, rarity: r.id, tier } };
  return `${name} (${r.name})`;
}

/** Botín: una pieza de equipo o un sello, de una rareza entre min y max. Muta `s` y guarda la tirada. */
export function grantLoot(s: S, min: RarityId, max: RarityId, events: StoryEvent[], slot?: LootSlot, beastId?: string): string {
  const rng = new Rng(s.rng);
  const tier = rollTier(rng, min, max);
  const bias = SLOT_BIAS[mainSenda(s)];
  const sl: LootSlot = slot ?? bias[Math.floor(rng.float() * bias.length) % bias.length];
  const text = sl === 'invocable' ? grantSummon(s, tier, rng, beastId) : grantGear(s, sl, tier, rng);
  s.rng = rng.state();
  events.push({ kind: 'item', text: `${SLOT_NAME[sl]}: ${text}`, good: true });
  return text;
}

// ------------------------------------------------------------------ Invocar

export { invocables, type Invocable } from './summons';

// ------------------------------------------------------------------ Mazmorras

/** Cualquier enemigo por id: bestias salvajes y enemigos del mundo. */
export function foeDef(id: string): EnemyDef | undefined {
  const b = beastById(id); if (b) return { id: b.id, name: b.name, hp: b.hp, def: b.def, atk: b.atk, dmg: b.dmg };
  return Object.values(FOES).flat().find(f => f.id === id);
}

export function delveWhyNot(s: S): string | null {
  const l = s.libre; if (!l) return 'Solo en el mundo abierto.';
  if (l.fight || l.pending || l.ended) return 'Ahora no.';
  const d = dungeonAt(l.place); if (!d) return 'Aquí no hay ninguna mazmorra.';
  if (s.cleared?.includes(d.id)) return `${d.name} ya está vacía.`;
  if (s.character.hp <= Math.ceil(s.character.maxHp / 4)) return 'Estás demasiado herido para bajar.';
  return null;
}

/** Baja al siguiente piso: un combate con lo que vive allí (y en el último, el guardián). Muta `s`. */
export function delveFight(s: S): string {
  const why = delveWhyNot(s); if (why) throw new Error(why);
  const l = s.libre!; const d = dungeonAt(l.place)!;
  if (s.delve?.id !== d.id) s.delve = { id: d.id, floor: 0 };
  const f = s.delve.floor; const boss = f >= d.floors.length;
  const deeper = Math.floor(f / 2);
  const defs = boss ? [d.boss] : d.floors[f].map(id => foeDef(id)!).filter(Boolean);
  l.fight = newFight(defs.map((e, i) => ({ ...e, id: `${e.id}-${i + 1}`, name: defs.length > 1 && !boss ? `${e.name} ${i + 1}` : e.name, hp: e.hp + deeper * 2, atk: e.atk + deeper })), null, null);
  l.fight.allies = companionAllies(s);
  l.fightReason = `mazmorra:${d.id}:${f}`;
  return boss ? `${d.name}: el guardián, ${d.boss.name}` : `${d.name}, piso ${f + 1} de ${d.floors.length}`;
}

/** Tras un combate de mazmorra: bajar un piso, o salir con el botín, o salir huyendo. Muta `s`. */
export function afterDelve(s: S, reason: string, won: boolean, events: StoryEvent[]): string {
  const [, id] = reason.split(':'); const d = dungeonById(id); const l = s.libre!;
  if (!d || !s.delve) return '';
  if (!won) { s.delve = undefined; l.unnarrated.push(`mazmorra:${d.id}:huida`); return `Sales de ${d.name} como puedes`; }
  s.delve.floor++;
  if (s.delve.floor <= d.floors.length) { l.unnarrated.push(`mazmorra:${d.id}:${s.delve.floor}`); return s.delve.floor === d.floors.length ? `Al fondo de ${d.name} espera ${d.boss.name}` : `${d.name}: piso ${s.delve.floor} superado`; }
  s.delve = undefined; s.cleared = [...(s.cleared ?? []), d.id];
  const got = [grantLoot(s, d.loot.min, d.loot.max, events, d.loot.slot)];
  if (d.seal) { const rng = new Rng(s.rng); if (d.loot.slot !== 'invocable' && rng.float() < 0.5) { const t = rarityById(beastById(d.seal)!.rarity).tier; got.push(grantSummon(s, t, rng, d.seal)); events.push({ kind: 'item', text: `Bestia invocable: ${got[1]}`, good: true }); } s.rng = rng.state(); }
  l.unnarrated.push(`mazmorra:${d.id}:fin`);
  return `${d.name} vencida. Botín: ${got.join('; ')}`;
}

export const leaveDelve = (s: S) => { s.delve = undefined; };

/** Gente armada que lleva monedas encima. */
const PURSES: Record<string, string> = { bandido: '1d6', pirata: '1d8', soldado: '1d6+2', pocero: '3d6', capataz: '2d6', guardiana: '4d6', 'hueco-mayor': '3d6', heraldo: '6d6' };

/** Lo que se saca de un combate ganado: monedas de los que las llevan y, a veces, un trofeo de bestia. Muta `s`. */
export function fightSpoils(s: S, enemyIds: string[], reason: string, events: StoryEvent[]): string | null {
  const rng = new Rng(s.rng); const got: string[] = [];
  const ids = enemyIds.map(x => x.replace(/-\d+$/, ''));
  let gold = 0;
  for (const id of ids) { const p = PURSES[id]; if (p) { const [dice, plus] = p.split('+'); const [k, d] = dice.split('d').map(Number); for (let i = 0; i < k; i++) gold += rng.die(d); gold += Number(plus ?? 0); } }
  if (reason.startsWith('mazmorra:')) gold += rng.die(6) + 2 * Number(reason.split(':')[2] ?? 0);
  if (gold) { s.money = (s.money ?? 0) + gold; got.push(`${gold} coronas`); }
  const beast = ids.map(id => beastById(id)).find(Boolean);
  if (beast && (reason.startsWith('alfa:') || rng.float() < 0.5)) { const t = `Trofeo: ${beast.name}`; s.inventory = [...s.inventory, t]; got.push(t); }
  s.rng = rng.state();
  if (!got.length) return null;
  events.push({ kind: 'item', text: got.join(', '), good: true });
  return got.join(', ');
}

export { DUNGEONS, RARITIES };
export type { Dungeon };
