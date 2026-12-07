import type { Ability, Creature } from './types';

const ab = (FUE: number, DES: number, CON: number, INT: number, SAB: number, CAR: number): Record<Ability, number> =>
  ({ FUE, DES, CON, INT, SAB, CAR });

export const BESTIARY: Creature[] = [
  // ---------- Bestias ----------
  {
    id: 'lobo', name: 'Lobo gris', category: 'bestia', level: 1, hp: 11, def: 13, speed: 12, abilities: ab(12, 15, 12, 3, 12, 6),
    attacks: [{ name: 'Mordisco', bonus: 4, damage: '2d4+2', type: 'perforante', range: 'cuerpo', status: { id: 'derribado', save: 'FUE', dc: 11, turns: 1 } }],
    behavior: 'tactico', morale: 0.35, canParley: false, xp: 50, description: 'Cazan en manada y rodean a la presa más débil.', habitat: 'Bosques y caminos de Valdoria',
    loot: [{ itemId: 'piel', chance: 0.7 }],
  },
  {
    id: 'oso', name: 'Oso pardo', category: 'bestia', level: 2, hp: 34, def: 11, speed: 9, abilities: ab(19, 10, 16, 2, 13, 7),
    attacks: [{ name: 'Zarpazo', bonus: 5, damage: '2d6+4', type: 'cortante', range: 'cuerpo' }],
    behavior: 'territorial', morale: 0.3, canParley: false, xp: 150, description: 'Sólo ataca si se invade su territorio o sus crías. Se le puede evitar.', habitat: 'Bosque de Silvaran',
    loot: [{ itemId: 'piel', chance: 1, qty: 2 }],
  },
  {
    id: 'arana-gigante', name: 'Araña de cripta', category: 'bestia', level: 2, hp: 22, def: 14, speed: 9, abilities: ab(14, 16, 12, 2, 11, 4),
    attacks: [{ name: 'Picadura', bonus: 5, damage: '1d8+3', type: 'perforante', range: 'cuerpo', status: { id: 'envenenado', save: 'CON', dc: 11, turns: 3 } }],
    resist: ['veneno'], behavior: 'cauto', morale: 0.4, canParley: false, xp: 100, description: 'Teje en ruinas oscuras y embosca desde el techo.', habitat: 'Ruinas de Thar-Ven',
    loot: [{ itemId: 'glandula-veneno', chance: 0.6 }],
  },
  // ---------- Humanoides ----------
  {
    id: 'bandido', name: 'Bandido', category: 'humanoide', level: 1, hp: 13, def: 12, speed: 9, abilities: ab(11, 13, 12, 10, 10, 10),
    attacks: [{ name: 'Cimitarra', bonus: 3, damage: '1d6+1', type: 'cortante', range: 'cuerpo' }, { name: 'Ballesta ligera', bonus: 3, damage: '1d8+1', type: 'perforante', range: 'larga' }],
    behavior: 'cobarde', morale: 0.5, canParley: true, xp: 40, coins: '2d10', description: 'Muchos son campesinos arruinados por la sequía de los pozos.', habitat: 'Caminos de Valdoria',
    loot: [{ itemId: 'daga', chance: 0.3 }, { itemId: 'racion', chance: 0.5 }],
  },
  {
    id: 'capitan-bandido', name: 'Capitana Mara Hoz', category: 'humanoide', level: 3, hp: 52, def: 15, speed: 9, abilities: ab(15, 16, 14, 13, 11, 14),
    attacks: [{ name: 'Sable', bonus: 5, damage: '1d8+3', type: 'cortante', range: 'cuerpo' }, { name: 'Daga arrojadiza', bonus: 5, damage: '1d4+3', type: 'perforante', range: 'corta' }],
    behavior: 'inteligente', morale: 0.3, canParley: true, xp: 300, coins: '4d20', personality: 'Pragmática, antigua sargento del rey, resentida.', motivation: 'Alimentar a la gente de su banda; odia a la Liga Mercantil.',
    description: 'Líder de los bandidos del Camino Real. Negocia si ve ventaja.', habitat: 'Camino entre Ravenbrook y Aldoria',
    phases: [{ atHpPct: 0.5, name: '¡A mí la banda!', text: 'Mara silba y se retira tras sus hombres, lanzando dagas.', defBonus: 2 }],
    loot: [{ itemId: 'llave-almacen', chance: 1 }, { itemId: 'sable', chance: 1 }],
  },
  {
    id: 'contrabandista', name: 'Contrabandista del Velo', category: 'humanoide', level: 2, hp: 18, def: 13, speed: 9, abilities: ab(10, 16, 12, 12, 11, 13),
    attacks: [{ name: 'Estoque', bonus: 5, damage: '1d8+3', type: 'perforante', range: 'cuerpo' }],
    behavior: 'cauto', morale: 0.6, canParley: true, xp: 80, coins: '3d10', description: 'Prefiere huir o pactar antes que morir.', habitat: 'Puerto de Meridia',
  },
  // ---------- Monstruos ----------
  {
    id: 'trasgo', name: 'Trasgo de las cuevas', category: 'monstruo', level: 1, hp: 8, def: 13, speed: 9, abilities: ab(8, 14, 10, 9, 8, 8),
    attacks: [{ name: 'Lanza corta', bonus: 4, damage: '1d6+2', type: 'perforante', range: 'cuerpo' }],
    behavior: 'cobarde', morale: 0.5, canParley: true, xp: 25, coins: '1d6', description: 'Pequeños carroñeros astutos; se les puede sobornar con comida.', habitat: 'Montañas cerca de Kar-Dum',
  },
  {
    id: 'ogro', name: 'Ogro de los riscos', category: 'monstruo', level: 4, hp: 59, def: 11, speed: 9, abilities: ab(19, 8, 16, 5, 7, 7),
    attacks: [{ name: 'Garrote', bonus: 6, damage: '2d8+4', type: 'contundente', range: 'cuerpo', status: { id: 'derribado', save: 'FUE', dc: 14, turns: 1 } }],
    behavior: 'agresivo', morale: 0.2, canParley: true, xp: 450, description: 'Estúpido pero no malvado; tiene hambre. Se le puede engañar.', habitat: 'Pasos de montaña',
  },
  // ---------- No muertos ----------
  {
    id: 'esqueleto', name: 'Esqueleto antiguo', category: 'no-muerto', level: 1, hp: 13, def: 13, speed: 9, abilities: ab(10, 14, 15, 6, 8, 5),
    attacks: [{ name: 'Espada oxidada', bonus: 4, damage: '1d6+2', type: 'cortante', range: 'cuerpo' }],
    vulnerable: ['contundente', 'radiante'], immune: ['veneno'], behavior: 'agresivo', morale: 0, canParley: false, xp: 50,
    description: 'Restos animados por magia residual. No sienten miedo.', habitat: 'Criptas y ruinas',
  },
  {
    id: 'espectro', name: 'Eco Vhal', category: 'no-muerto', level: 3, hp: 30, def: 12, speed: 12, abilities: ab(6, 14, 11, 14, 14, 16),
    attacks: [{ name: 'Toque del Silencio', bonus: 5, damage: '2d8+2', type: 'necrotico', range: 'cuerpo' }, { name: 'Lamento', bonus: 5, damage: '2d6', type: 'psiquico', range: 'corta', status: { id: 'asustado', save: 'SAB', dc: 13, turns: 2 } }],
    resist: ['cortante', 'perforante', 'contundente', 'arcano'], vulnerable: ['radiante'], immune: ['veneno', 'necrotico'], behavior: 'inteligente', morale: 0, canParley: true, xp: 250,
    description: 'Silueta translúcida que repite palabras en una lengua anterior a todas. No es exactamente un muerto.', habitat: 'Ruinas de Thar-Ven',
    personality: 'Confuso, melancólico; parece buscar algo.', motivation: 'Completar una frase que nunca termina.',
  },
  // ---------- Mágicas ----------
  {
    id: 'fuego-fatuo', name: 'Fuego fatuo', category: 'magica', level: 2, hp: 18, def: 17, speed: 15, abilities: ab(1, 24, 10, 13, 14, 11),
    attacks: [{ name: 'Descarga', bonus: 6, damage: '2d8', type: 'rayo', range: 'corta' }],
    immune: ['rayo', 'veneno'], resist: ['fuego', 'cortante', 'perforante'], behavior: 'cauto', morale: 0.5, canParley: false, xp: 150,
    description: 'Luz que guía a los viajeros hacia pantanos. Se alimenta del miedo.', habitat: 'Bosque de Silvaran de noche',
  },
  {
    id: 'guardian-runico', name: 'Guardián rúnico', category: 'magica', level: 4, hp: 60, def: 17, speed: 6, abilities: ab(18, 8, 18, 3, 10, 1),
    attacks: [{ name: 'Puño de piedra', bonus: 6, damage: '2d8+4', type: 'contundente', range: 'cuerpo' }],
    resist: ['cortante', 'perforante'], vulnerable: ['arcano'], immune: ['veneno', 'psiquico', 'necrotico'], behavior: 'territorial', morale: 0, canParley: false, xp: 500,
    description: 'Constructo enano que protege galerías selladas. Se detiene ante la runa de paso correcta.', habitat: 'Galerías de Kar-Dum',
  },
  // ---------- Legendarias ----------
  {
    id: 'sylvaran-dryad', name: 'Nimhael, Señora del Árbol Madre', category: 'legendaria', level: 6, hp: 90, def: 15, speed: 9, abilities: ab(12, 16, 14, 15, 20, 20),
    attacks: [{ name: 'Espinas', bonus: 7, damage: '3d6+3', type: 'perforante', range: 'corta' }, { name: 'Canto del bosque', bonus: 7, damage: '2d8', type: 'psiquico', range: 'larga', status: { id: 'hechizado', save: 'SAB', dc: 15, turns: 2 }, area: true }],
    behavior: 'inteligente', morale: 0.4, canParley: true, xp: 1200, description: 'Dríade antigua; guardiana de Silvaran. Recuerda la caída del reino élfico.',
    habitat: 'Corazón del Bosque de Silvaran', personality: 'Paciente, orgullosa, herida.', motivation: 'Que nadie vuelva a talar el Árbol Madre; recuperar la Semilla robada.',
    phases: [{ atHpPct: 0.5, name: 'Ira del bosque', text: 'Las raíces se alzan y el bosque entero responde a Nimhael.', addAttack: { name: 'Raíces', bonus: 7, damage: '2d10', type: 'contundente', range: 'corta', area: true, status: { id: 'derribado', save: 'FUE', dc: 15, turns: 1 } }, defBonus: 1 }],
  },
  {
    id: 'dragon-vharkas', name: 'Vharkas, el Rojo del Vado', category: 'legendaria', level: 15, hp: 256, def: 19, speed: 12, abilities: ab(27, 10, 25, 16, 13, 21),
    attacks: [
      { name: 'Mordisco', bonus: 14, damage: '2d10+8', type: 'perforante', range: 'cuerpo' },
      { name: 'Aliento de fuego', bonus: 14, damage: '12d6', type: 'fuego', range: 'larga', area: true },
    ],
    immune: ['fuego'], behavior: 'inteligente', morale: 0.3, canParley: true, xp: 13000,
    description: 'Dragón rojo antiguo que terminó la Batalla del Vado Rojo hace 713 años. Duerme en las Montañas de Drakhar.',
    habitat: 'Montañas de Drakhar', personality: 'Vanidoso, erudito, despectivo pero curioso. Colecciona historias más que oro.',
    motivation: 'Saber qué causó el Primer Silencio: es lo único que le inspira miedo.',
    phases: [
      { atHpPct: 0.66, name: 'El cielo arde', text: 'Vharkas alza el vuelo y el aire se vuelve irrespirable.', defBonus: 1 },
      { atHpPct: 0.33, name: 'Furia antigua', text: 'Las escamas brillan como brasas; ya no juega.', addAttack: { name: 'Coletazo', bonus: 14, damage: '2d8+8', type: 'contundente', range: 'cuerpo', area: true } },
    ],
  },
  {
    id: 'ysvarith', name: 'Ysvarith la Cenicienta', category: 'legendaria', level: 14, hp: 230, def: 18, speed: 12, abilities: ab(25, 10, 23, 18, 17, 19),
    attacks: [{ name: 'Garra', bonus: 13, damage: '2d8+7', type: 'cortante', range: 'cuerpo' }, { name: 'Aliento de ceniza', bonus: 13, damage: '10d6', type: 'necrotico', range: 'larga', area: true }],
    immune: ['necrotico', 'fuego'], behavior: 'inteligente', morale: 0.3, canParley: true, xp: 11500,
    description: 'Dragona negra-gris de Drakmor, garante del Pacto de Ceniza.', habitat: 'Drakmor',
    personality: 'Calculadora, leal a los pactos, protectora de "sus" clanes.', motivation: 'Que nadie despierte lo que duerme en las Cumbres Ígneas.',
  },
];

export const creatureById = (id: string) => BESTIARY.find(c => c.id === id);
export const CATEGORY_NAMES: Record<string, string> = {
  bestia: 'Bestias', monstruo: 'Monstruos', 'no-muerto': 'No muertos', magica: 'Criaturas mágicas', legendaria: 'Criaturas legendarias', humanoide: 'Humanoides',
};
