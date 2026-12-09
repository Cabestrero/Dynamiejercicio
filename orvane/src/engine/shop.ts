// Tiendas y dinero. Las existencias cambian cada semana y dependen del lugar; los precios, del sitio.
// Comprar y vender lo hace el motor directamente: no pasa por el narrador (no gasta nada).
import { BEASTS, beastById } from '../data/beasts';
import { locationById } from '../data/map';
import { GEAR_FX, RARITIES, SLOT_NAME, describeGear, gearName, rarityOf, type GearSlot } from '../data/rarity';
import { COIN, GEAR_PRICE, GOODS, PLACE_MARKUP, SERVICES, SERVICE_SHOPS, SPECIAL_SHOPS, SUMMON_PRICE, TROPHY_PRICE, type ShopDef } from '../data/shops';
import { Rng, splitmix32 } from './rng';
import { FRANJAS } from './libreTypes';
import { grantSummon } from './loot';
import type { CampaignState } from '../state/types';
import type { StoryEvent } from './storyTypes';

type S = CampaignState;

export interface Offer {
  id: string; kind: 'good' | 'gear' | 'sello' | 'service'; name: string; price: number; text: string;
  slot?: GearSlot; tier?: number; beast?: string; arrows?: number;
  /** Por qué no se puede comprar ahora (aparte del dinero). */
  disabled?: string;
}
export interface Shop extends ShopDef { offers: Offer[] }

export const money = (s: S) => s.money ?? 0;
export const coins = (n: number) => `${n} ${n === 1 ? 'corona' : COIN}`;
const week = (s: S) => Math.floor(((s.libre?.day ?? 1) - 1) / 7);
const hash = (t: string) => [...t].reduce((h, ch) => (Math.imul(h, 31) + ch.charCodeAt(0)) >>> 0, 17);
const soldKey = (s: S, shop: string, offer: string) => `compra:${week(s)}:${shop}:${offer}`;

/** Una rareza para la estantería: lo bajo abunda, lo alto escasea (como el botín). */
function stockTier(r: number, max: number): number {
  const w = Array.from({ length: max + 1 }, (_, i) => 2 ** (max - i));
  let x = r * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i <= max; i++) { x -= w[i]; if (x < 0) return i; }
  return max;
}

/** Las tiendas de un lugar, con lo que venden esta semana. */
export function shopsAt(s: S, place = s.libre?.place ?? ''): Shop[] {
  const loc = locationById(place); if (!loc) return [];
  const defs: ShopDef[] = [
    ...Object.keys(SERVICE_SHOPS).filter(x => (loc.services as string[]).includes(x)).map(x => ({ id: `${place}-${x}`, ...SERVICE_SHOPS[x] })),
    ...(SPECIAL_SHOPS[place] ?? []),
  ];
  const c = s.character;
  return defs.map(d => {
    const mk = (d.markup ?? 1) * (PLACE_MARKUP[place] ?? 1);
    const price = (n: number) => Math.max(1, Math.round(n * mk));
    const seed = hash(`${d.id}:${week(s)}`);
    let k = 0; const roll = () => splitmix32(seed, k++);
    const offers: Offer[] = [];
    for (const g of GOODS.filter(x => x.kinds.includes(d.kind)))
      offers.push({ id: g.id, kind: 'good', name: g.name, price: price(g.price), text: g.text, arrows: g.arrows,
        disabled: g.arrows && c.weapon.family !== 'arco' ? 'No llevas arco.' : undefined });
    for (const sv of SERVICES.filter(x => x.kinds.includes(d.kind)))
      offers.push({ id: sv.id, kind: 'service', name: sv.name, price: price(sv.price), text: sv.text,
        disabled: sv.id === 'curar' && c.hp >= c.maxHp ? 'No estás herido.' : sv.id === 'reparar' && !c.weapon.cracks ? 'Tu arma no tiene grietas.' : undefined });
    // Equipo y sellos: una o dos piezas por hueco, distintas cada semana.
    for (const slot of d.slots ?? []) {
      const n = d.maxTier >= 2 ? 2 : 1;
      for (let i = 0; i < n; i++) {
        const tier = stockTier(roll(), d.maxTier);
        const id = `${slot}-${i}`;
        if (slot === 'invocable') {
          const pool = BEASTS.filter(b => b.summon && b.regions.length && RARITIES.findIndex(r => r.id === b.rarity) === tier);
          const b = pool[Math.floor(roll() * pool.length)]; if (!b) continue;
          const have = c.summons?.find(x => x.beast === b.id);
          offers.push({ id, kind: 'sello', name: `Sello de ${b.name}`, price: price(SUMMON_PRICE[tier]), text: `${rarityOf(tier).name}. Bestia invocable.`, tier, beast: b.id,
            disabled: have && have.tier >= tier ? 'Ya tienes ese sello.' : undefined });
        } else {
          const cur = c.gear?.[slot]?.tier ?? -1;
          offers.push({ id, kind: 'gear', slot, tier, name: gearName(slot, tier, Math.floor(roll() * 10), c.weapon.family), price: price(GEAR_PRICE[tier]),
            text: `${SLOT_NAME[slot]} ${rarityOf(tier).name.toLowerCase()}: ${describeGear(slot, tier)}.`, disabled: cur >= tier ? 'Ya llevas algo igual o mejor.' : undefined });
        }
      }
    }
    for (const o of offers) if ((o.kind === 'gear' || o.kind === 'sello') && s.libre?.flags[soldKey(s, d.id, o.id)]) o.disabled = 'Vendido esta semana.';
    return { ...d, offers };
  });
}

export const canTrade = (s: S) => shopsAt(s).some(x => x.kind === 'mercado' || x.kind === 'negro');

/** Lo que te dan por algo de tu bolsa (los trofeos valen según la rareza de la bestia). */
export function sellValue(item: string): number {
  const t = /^Trofeo: (.+)$/.exec(item);
  if (t) { const b = BEASTS.find(x => x.name === t[1]); return TROPHY_PRICE[b ? RARITIES.findIndex(r => r.id === b.rarity) : 0]; }
  const g = GOODS.find(x => x.name === item);
  return g ? Math.max(1, Math.floor(g.price / 2)) : 2;
}

export function shopWhyNot(s: S): string | null {
  const l = s.libre; if (!l) return 'Solo en el mundo abierto.';
  if (l.fight) return 'Estás en combate.';
  if (l.pending || l.ended) return 'Ahora no.';
  return null;
}

/** Compra (muta `s`). `advance` es el reloj del motor libre, para dormir en la posada. */
export function buy(s: S, shopId: string, offerId: string, advance: (s: S, f: number, ev: StoryEvent[]) => S): { s: S; text: string } {
  const why = shopWhyNot(s); if (why) throw new Error(why);
  const shop = shopsAt(s).find(x => x.id === shopId); if (!shop) throw new Error('Esa tienda no está aquí.');
  const o = shop.offers.find(x => x.id === offerId); if (!o) throw new Error('Eso no está a la venta.');
  if (o.disabled) throw new Error(o.disabled);
  if (money(s) < o.price) throw new Error(`No te llega: cuesta ${coins(o.price)} y llevas ${coins(money(s))}.`);
  let n = s; const c = n.character;
  n.money = money(n) - o.price;
  let text = `Compras ${o.name.charAt(0).toLowerCase()}${o.name.slice(1)} por ${coins(o.price)}`;
  if (o.kind === 'good') { if (o.arrows) c.arrows += o.arrows; else n.inventory = [...n.inventory, o.name]; }
  else if (o.kind === 'gear') {
    const slot = o.slot!; const cur = c.gear?.[slot]?.tier ?? 0;
    if (slot === 'foco') { const d = GEAR_FX.foco.breath[o.tier!] - GEAR_FX.foco.breath[cur]; c.maxBreath += d; c.breath = Math.min(c.maxBreath, c.breath + Math.max(0, d)); }
    c.gear = { ...(c.gear ?? {}), [slot]: { name: o.name, rarity: rarityOf(o.tier!).id, tier: o.tier! } };
    n.libre!.flags[soldKey(n, shop.id, o.id)] = true;
  } else if (o.kind === 'sello') {
    const rng = new Rng(n.rng); grantSummon(n, o.tier!, rng, o.beast); n.rng = rng.state();
    n.libre!.flags[soldKey(n, shop.id, o.id)] = true;
  } else if (o.id === 'dormir') {
    const l = n.libre!;
    const steps = FRANJAS.length - FRANJAS.indexOf(l.franja); // hasta la mañana siguiente
    const ev: StoryEvent[] = []; n = advance(n, steps, ev);
    n.character.hp = n.character.maxHp; n.character.breath = n.character.maxBreath;
    text = `Duermes en la posada (${coins(o.price)}): despiertas descansado`;
  } else if (o.id === 'curar') { c.hp = c.maxHp; text = `Te curan las heridas (${coins(o.price)})`; }
  else if (o.id === 'reparar') { c.weapon.cracks = 0; text = `El herrero repara tu arma (${coins(o.price)})`; }
  return { s: n, text };
}

/** Vende algo de tu bolsa en un mercado (muta `s`). */
export function sell(s: S, item: string): { s: S; text: string } {
  const why = shopWhyNot(s); if (why) throw new Error(why);
  if (!canTrade(s)) throw new Error('Aquí no hay mercado donde vender.');
  const i = s.inventory.indexOf(item); if (i < 0) throw new Error(`No llevas «${item}».`);
  const v = sellValue(item);
  s.inventory = s.inventory.filter((_, j) => j !== i);
  s.money = money(s) + v;
  return { s, text: `Vendes ${item.charAt(0).toLowerCase()}${item.slice(1)} por ${coins(v)}` };
}

/** Lugares cercanos con mercado, para quien no tiene dónde comprar. */
export const isTrophy = (item: string) => item.startsWith('Trofeo: ');
export const trophyFor = (beastId: string) => { const b = beastById(beastId); return b ? `Trofeo: ${b.name}` : null; };
