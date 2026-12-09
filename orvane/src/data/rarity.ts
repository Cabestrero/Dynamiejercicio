// Rarezas: el equipo (arma, foco de Aliento, botiquín) y las bestias invocables tienen una.
// Lo común se compra o se hereda; lo raro se gana en mazmorras, misiones y contra bestias alfa.
import type { WeaponFamily } from './combat';
import type { SendaId } from './sendas';

export type RarityId = 'comun' | 'poco' | 'rara' | 'epica' | 'legendaria';
export interface Rarity { id: RarityId; name: string; tier: number; color: string }
export const RARITIES: Rarity[] = [
  { id: 'comun', name: 'Común', tier: 0, color: '#a8a294' },
  { id: 'poco', name: 'Poco común', tier: 1, color: '#6fbf73' },
  { id: 'rara', name: 'Rara', tier: 2, color: '#5aa7e0' },
  { id: 'epica', name: 'Épica', tier: 3, color: '#b07ce8' },
  { id: 'legendaria', name: 'Legendaria', tier: 4, color: '#e8b04a' },
];
export const rarityById = (id: RarityId) => RARITIES.find(r => r.id === id)!;
export const rarityOf = (tier: number) => RARITIES[Math.max(0, Math.min(4, tier))];

export type GearSlot = 'arma' | 'foco' | 'botiquin';
export const SLOT_NAME: Record<GearSlot | 'invocable', string> = { arma: 'Arma', foco: 'Foco de Aliento', botiquin: 'Botiquín', invocable: 'Bestia invocable' };

/** Lo que da cada rareza, por hueco. */
export const GEAR_FX = {
  arma: { hit: [0, 1, 1, 2, 3], dmg: [0, 0, 1, 2, 3] },
  /** Foco: pruebas de Aliento y Trazado, Aliento máximo y daño de los Movimientos. */
  foco: { check: [0, 1, 1, 2, 3], breath: [0, 0, 1, 2, 3], move: [0, 0, 1, 1, 2] },
  /** Botiquín: pruebas de Medicina y lo que curan tus primeros auxilios. */
  botiquin: { check: [0, 1, 1, 2, 3], heal: [0, 1, 2, 3, 4] },
} as const;

export const describeGear = (slot: GearSlot, tier: number): string => {
  if (slot === 'arma') { const f = GEAR_FX.arma; return tier ? `+${f.hit[tier]} al ataque${f.dmg[tier] ? `, +${f.dmg[tier]} de daño` : ''}` : 'Sin bonificación'; }
  if (slot === 'foco') { const f = GEAR_FX.foco; return tier ? `+${f.check[tier]} en Aliento y Trazado${f.breath[tier] ? `, +${f.breath[tier]} Aliento máximo` : ''}${f.move[tier] ? `, +${f.move[tier]} de daño con Movimientos` : ''}` : 'Sin bonificación'; }
  const f = GEAR_FX.botiquin; return tier ? `+${f.check[tier]} en Medicina, primeros auxilios curan +${f.heal[tier]}` : 'Sin bonificación';
};

const WEAPON_WORD: Record<WeaponFamily, string> = { espada: 'Espada', espadon: 'Espadón', lanza: 'Lanza', dagas: 'Dagas', arco: 'Arco', guanteletes: 'Guanteletes', baston: 'Bastón' };
/** Terminación de los adjetivos según el arma (las dagas templadas, el arco templado). */
const AGREE: Record<WeaponFamily, string> = { espada: 'a', espadon: 'o', lanza: 'a', dagas: 'as', arco: 'o', guanteletes: 'os', baston: 'o' };
/** Nombres por rareza; el arma toma la palabra de su familia. */
const NAMES: Record<GearSlot, string[][]> = {
  arma: [['{w} de hierro', '{w} de taller'], ['{w} templad{x}', '{w} de Brasaforja'], ['{w} de acero de fiordo', '{w} del Gremio'], ['{w} con vetas de estelita', '{w} de los Vigías antiguos'], ['{w} del Anillo Roto', '{w} que {bebio} de un Eco']],
  foco: [['Foco de cuarzo', 'Cuenta de río'], ['Foco de cristal de Vael', 'Campanilla de templo'], ['Foco de estelita tallada', 'Rosario del Alba'], ['Ojo de tormenta', 'Corazón de lámpara'], ['Lágrima de un dios', 'Vela del primer Rito']],
  botiquin: [['Bolsa de vendas', 'Zurrón de hierbas'], ['Botiquín de campaña', 'Estuche de agujas'], ['Botiquín del Cuenco', 'Maletín de cirujano'], ['Manos de Madre Ilse', 'Herbario de los Doce'], ['Cuenco de la primera sanadora', 'Agua que no se acaba']],
};
export function gearName(slot: GearSlot, tier: number, pick: number, family: WeaponFamily): string {
  const xs = NAMES[slot][Math.max(0, Math.min(4, tier))];
  const end = AGREE[family];
  return xs[pick % xs.length].replace('{w}', WEAPON_WORD[family]).replace('{x}', end).replace('{bebio}', end.endsWith('s') ? 'bebieron' : 'bebió');
}

/** Daño y coste de Aliento de una bestia invocada, por rareza. */
export const SUMMON_FX = { dmg: ['1d4', '1d6', '1d8', '2d6', '2d8'], cost: [1, 1, 1, 2, 2], rounds: [2, 2, 3, 3, 4] };

/** Qué hueco prefiere cada senda cuando el botín no lo fija. */
export const SLOT_BIAS: Record<SendaId, (GearSlot | 'invocable')[]> = {
  armas: ['arma', 'arma', 'botiquin', 'invocable'],
  aliento: ['foco', 'foco', 'arma', 'invocable'],
  trazado: ['foco', 'foco', 'botiquin', 'arma'],
  bestias: ['invocable', 'invocable', 'arma', 'botiquin'],
  medicina: ['botiquin', 'botiquin', 'foco', 'arma'],
  sombra: ['arma', 'arma', 'invocable', 'foco'],
};
