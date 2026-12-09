// Bestias salvajes: viven en sus regiones, salen en los caminos y en las mazmorras, y algunas se pueden invocar.
// Una bestia invocable se gana como «sello» (botín) o con un Lazo; su rareza decide su fuerza.
import type { RarityId } from './rarity';

export interface Beast {
  id: string; name: string; regions: string[]; rarity: RarityId;
  size: 'pequena' | 'mediana' | 'grande' | 'colosal';
  hp: number; def: number; atk: number; dmg: string;
  /** Lo que se aprende al estudiarla (1 = vista, 2 = estudiada, 3 = comprendida). */
  lore: [string, string, string];
  /** Se puede ganar como sello de invocación. */
  summon: boolean;
}

export const BEASTS: Beast[] = [
  { id: 'jabali-ferreo', name: 'Jabalí férreo', regions: ['vaskar', 'mirr', 'aurelia'], rarity: 'comun', size: 'mediana', hp: 9, def: 12, atk: 3, dmg: '1d6', summon: true,
    lore: ['Jabalí de cerdas duras como alambre; carga sin avisar.', 'Come hierro de las minas viejas: por eso su piel para las flechas.', 'Si le das la espalda, no ataca: le ofende que no le temas.'] },
  { id: 'cuervo-carronero', name: 'Bandada de cuervos carroñeros', regions: ['hjaldmark', 'ishmer', 'vaskar'], rarity: 'comun', size: 'pequena', hp: 6, def: 13, atk: 3, dmg: '1d4', summon: true,
    lore: ['Una nube negra que sigue a los ejércitos.', 'Picotean los ojos primero. Huyen del fuego.', 'Recuerdan caras durante años, para bien o para mal.'] },
  { id: 'oso-musgo', name: 'Oso de musgo', regions: ['kirasame', 'hjaldmark'], rarity: 'poco', size: 'grande', hp: 16, def: 12, atk: 5, dmg: '1d10', summon: true,
    lore: ['Un oso con el lomo cubierto de musgo vivo.', 'Duerme de pie, entre los árboles; parece una roca.', 'El musgo cura sus heridas; quien lo comparte con él, cura las suyas.'] },
  { id: 'garza-tormenta', name: 'Garza de tormenta', regions: ['vaskar', 'velas'], rarity: 'poco', size: 'mediana', hp: 8, def: 15, atk: 4, dmg: '1d8', summon: true,
    lore: ['Un ave zancuda que vuela dentro de las tormentas.', 'Su pico atrae los rayos: no estés cerca cuando baja.', 'Anida en los mástiles rotos y protege a quien los arregla.'] },
  { id: 'mantis-ceniza', name: 'Mantis de ceniza', regions: ['ishmer'], rarity: 'rara', size: 'mediana', hp: 12, def: 15, atk: 6, dmg: '1d10', summon: true,
    lore: ['Insecto del tamaño de un niño, gris como la ceniza.', 'Caza inmóvil durante días. El calor la delata.', 'Reza de verdad: se inclina ante los altares de Ishmer.'] },
  { id: 'lince-estelita', name: 'Lince de estelita', regions: ['mirr', 'vael'], rarity: 'rara', size: 'mediana', hp: 11, def: 16, atk: 5, dmg: '1d8', summon: true,
    lore: ['Un lince con los ojos llenos de luz azul.', 'Ve el Aliento de los demás y caza a los que lo usan.', 'Se deja acariciar por quien no tiene miedo a su propia luz.'] },
  { id: 'tiburon-bruma', name: 'Tiburón de bruma', regions: ['velas'], rarity: 'rara', size: 'grande', hp: 18, def: 13, atk: 6, dmg: '2d6', summon: true,
    lore: ['Nada en la niebla baja de los arrecifes, no en el agua.', 'Huele la sangre a una legua de bruma.', 'Las capitanas del Código lo llaman «el recaudador».'] },
  { id: 'toro-relampago', name: 'Toro de relámpago', regions: ['vaskar'], rarity: 'epica', size: 'grande', hp: 24, def: 15, atk: 7, dmg: '2d6', summon: true,
    lore: ['Un toro negro que nace de los rayos de la Gran Tormenta.', 'Embiste antes de que oigas el trueno.', 'Los Tormenteros lo cazan para ser dignos; los mejores, para montarlo.'] },
  { id: 'sierpe-fiordo', name: 'Sierpe del fiordo', regions: ['hjaldmark'], rarity: 'epica', size: 'colosal', hp: 30, def: 15, atk: 7, dmg: '2d8', summon: true,
    lore: ['Una serpiente de hielo tan larga como un barco.', 'Respira escarcha; los fiordos se congelan a su paso.', 'Duerme bajo el Borde Blanco y sueña con la Niebla.'] },
  { id: 'ciervo-alba', name: 'El Ciervo Blanco del Alba', regions: [], rarity: 'legendaria', size: 'grande', hp: 36, def: 17, atk: 8, dmg: '2d8', summon: true,
    lore: ['Un ciervo blanco con astas de luz, visto una vez por generación.', 'Guardaba a la Orden del Alba; cuando cayó, se quedó en la cripta.', 'Solo sigue a quien ha visto morir algo que amaba y no ha odiado al mundo por ello.'] },
];
export const beastById = (id: string) => BEASTS.find(b => b.id === id);
