// Desbloqueo progresivo (docs/CREACION.md §8). Nada de esto se tiene al empezar, salvo el arma inicial.
import { WEAPONS, type WeaponFamily } from './combat';
import type { OriginId } from './creation';

export interface UnlockDef { id: string; name: string; kind: 'poder' | 'arma'; how: string; requires?: string[] }

export const UNLOCKS: UnlockDef[] = [
  { id: 'rito', name: 'El Rito de la Vela', kind: 'poder', how: 'Se celebra en el prólogo. La llama revela tu Tono y aprendes su primer Movimiento.' },
  { id: 'infusion', name: 'La Infusión', kind: 'poder', requires: ['rito'], how: 'Alguien debe enseñarte a llevar el Aliento al acero, o lo descubres en un momento límite.' },
  { id: 'tecnicas', name: 'Técnicas propias', kind: 'poder', requires: ['rito'], how: 'Domina tu primer Movimiento y que alguien te muestre que las Formas se pueden inventar.' },
  { id: 'lazos', name: 'Lazos', kind: 'poder', how: 'Aprende el Rito de Llamada (que te lo enseñen o encontrarlo escrito) y gánate a tu primera criatura.' },
  { id: 'fusion', name: 'Fusión de Lazos', kind: 'poder', requires: ['lazos'], how: 'Temple 16 y al menos dos Lazos vivos.' },
  ...WEAPONS.map(w => ({ id: `arma:${w.id}`, name: w.name, kind: 'arma' as const, how: 'Consigue el arma y aprende a usarla: un maestro o un combate real.' })),
];
export const unlockById = (id: string) => UNLOCKS.find(u => u.id === id);

/** Armas con las que puede empezar cada origen (CREACION.md §8). */
export const STARTING_WEAPONS: Record<OriginId, WeaponFamily[]> = {
  kirasame: ['baston', 'arco'], hjaldmark: ['lanza', 'guanteletes'], ceniza: ['dagas'], velas: ['dagas', 'arco'], vael: ['baston'], mirr: ['baston'],
};
/** Nombre del arma inicial según el origen (es la misma familia, con sabor local). */
export const STARTING_WEAPON_NAME: Partial<Record<OriginId, Partial<Record<WeaponFamily, string>>>> = {
  kirasame: { baston: 'Bastón de bambú', arco: 'Arco de caza' },
  hjaldmark: { lanza: 'Lanza de la Compañía', guanteletes: 'Guanteletes tachonados' },
  ceniza: { dagas: 'Cuchillas de los Bajos' },
  velas: { dagas: 'Cuchillos de aparejo', arco: 'Arco corto de cubierta' },
  vael: { baston: 'Vara de Trazado' },
  mirr: { baston: 'Bastón improvisado' },
};
