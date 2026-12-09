// Mazmorras: lugares del mapa con varios pisos de combate y un guardián al fondo.
// Quien llega al fondo se lleva botín de la rareza que guarda la mazmorra.
import type { EnemyDef } from '../engine/storyTypes';
import type { GearSlot, RarityId } from './rarity';

export interface Dungeon {
  id: string; name: string; place: string; text: string;
  /** Enemigos de cada piso (ids de bestias o de enemigos del mundo); el último piso es el guardián. */
  floors: string[][];
  boss: EnemyDef;
  loot: { min: RarityId; max: RarityId; slot?: GearSlot | 'invocable' };
  /** Bestia que puede soltar como sello el guardián. */
  seal?: string;
}

export const DUNGEONS: Dungeon[] = [
  { id: 'pozos', name: 'Los pozos cerrados', place: 'los-bajos', text: 'El Imperio tapió los pozos de los Bajos. Debajo, algo se ha quedado a vivir.',
    floors: [['bandido'], ['jabali-ferreo', 'bandido']], boss: { id: 'pocero', name: 'El Pocero', hp: 16, def: 12, atk: 4, dmg: '1d8' },
    loot: { min: 'comun', max: 'rara', slot: 'botiquin' } },
  { id: 'galerias', name: 'Las galerías inundadas', place: 'cantera-lagrimas', text: 'Galerías de la cantera que se inundaron con las lágrimas de la piedra.',
    floors: [['hueco-menor'], ['centinela']], boss: { id: 'capataz', name: 'Capataz de piedra', hp: 20, def: 14, atk: 5, dmg: '1d8' },
    loot: { min: 'comun', max: 'rara' } },
  { id: 'cueva-zorro', name: 'La Cueva del Zorro Blanco', place: 'kuroyama', text: 'Una cueva tras una cascada, donde los zorros llevan a sus muertos.',
    floors: [['lobo-ceniciento'], ['oso-musgo']], boss: { id: 'oso-anciano', name: 'Oso de musgo anciano', hp: 24, def: 13, atk: 6, dmg: '1d10' },
    loot: { min: 'poco', max: 'rara', slot: 'invocable' }, seal: 'oso-musgo' },
  { id: 'cripta-alba', name: 'La Cripta del Alba', place: 'ruinas-alba', text: 'Bajo las ruinas, la cripta de la Orden del Alba. Sus guardianes siguen de servicio.',
    floors: [['hueco-menor', 'hueco-menor'], ['centinela'], ['lince-estelita']], boss: { id: 'ciervo-alba', name: 'El Ciervo Blanco del Alba', hp: 36, def: 17, atk: 8, dmg: '2d8' },
    loot: { min: 'rara', max: 'legendaria', slot: 'foco' }, seal: 'ciervo-alba' },
  { id: 'sotanos', name: 'Los sótanos de Ishmer', place: 'ishmer-vieja', text: 'Bajo la ciudad muerta, los almacenes del rey que quemó su propio reino.',
    floors: [['hueco-menor'], ['mantis-ceniza'], ['mantis-ceniza', 'hueco-menor']], boss: { id: 'hueco-mayor', name: 'Hueco mayor', hp: 28, def: 15, atk: 7, dmg: '2d6' },
    loot: { min: 'rara', max: 'epica', slot: 'arma' }, seal: 'mantis-ceniza' },
  { id: 'escalera-faro', name: 'La escalera del Faro', place: 'faro-fin', text: 'Trescientos escalones hasta la luz que nadie enciende y nunca se apaga.',
    floors: [['pirata', 'pirata'], ['garza-tormenta'], ['tiburon-bruma']], boss: { id: 'guardiana', name: 'La Guardiana de la Luz', hp: 30, def: 16, atk: 7, dmg: '2d6' },
    loot: { min: 'rara', max: 'epica' }, seal: 'tiburon-bruma' },
  { id: 'hielo', name: 'El Hielo que Respira', place: 'borde-niebla-norte', text: 'Cuevas de hielo en el borde de la Niebla. El hielo respira, y lo que vive en él también.',
    floors: [['serpiente-niebla'], ['oso-musgo', 'cuervo-carronero'], ['toro-relampago'], ['serpiente-niebla', 'serpiente-niebla']], boss: { id: 'sierpe', name: 'Sierpe del fiordo', hp: 34, def: 15, atk: 8, dmg: '2d8' },
    loot: { min: 'epica', max: 'legendaria' }, seal: 'sierpe-fiordo' },
  { id: 'galeria-sellada', name: 'La galería sellada', place: 'crater', text: 'Bajo la arena de los Juegos, la galería donde bajan los campeones. Nadie ha subido.',
    floors: [['bestia-llamada'], ['bestia-llamada', 'bestia-llamada'], ['centinela', 'bestia-llamada']], boss: { id: 'heraldo', name: 'Heraldo del Pastor', hp: 34, def: 15, atk: 6, dmg: '2d6' },
    loot: { min: 'epica', max: 'legendaria', slot: 'arma' } },
];
export const dungeonById = (id: string) => DUNGEONS.find(d => d.id === id);
export const dungeonAt = (place: string) => DUNGEONS.find(d => d.place === place);
