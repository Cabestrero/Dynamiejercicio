import type { Background, CharacterClass, SkillDef, StatusDef } from './types';

export const SKILLS: SkillDef[] = [
  { id: 'atletismo', name: 'Atletismo', ability: 'FUE' },
  { id: 'acrobacias', name: 'Acrobacias', ability: 'DES' },
  { id: 'sigilo', name: 'Sigilo', ability: 'DES' },
  { id: 'juegoDeManos', name: 'Juego de manos', ability: 'DES' },
  { id: 'arcanos', name: 'Arcanos', ability: 'INT' },
  { id: 'historia', name: 'Historia', ability: 'INT' },
  { id: 'investigacion', name: 'Investigación', ability: 'INT' },
  { id: 'naturaleza', name: 'Naturaleza', ability: 'INT' },
  { id: 'religion', name: 'Religión', ability: 'INT' },
  { id: 'percepcion', name: 'Percepción', ability: 'SAB' },
  { id: 'perspicacia', name: 'Perspicacia', ability: 'SAB' },
  { id: 'supervivencia', name: 'Supervivencia', ability: 'SAB' },
  { id: 'medicina', name: 'Medicina', ability: 'SAB' },
  { id: 'tratoAnimales', name: 'Trato con animales', ability: 'SAB' },
  { id: 'persuasion', name: 'Persuasión', ability: 'CAR' },
  { id: 'engano', name: 'Engaño', ability: 'CAR' },
  { id: 'intimidacion', name: 'Intimidación', ability: 'CAR' },
  { id: 'interpretacion', name: 'Interpretación', ability: 'CAR' },
  { id: 'comercio', name: 'Comercio', ability: 'CAR' },
];
export const skillById = (id: string) => SKILLS.find(s => s.id === id);

export const STATUSES: StatusDef[] = [
  { id: 'envenenado', name: 'Envenenado', description: 'Desventaja en ataques y pruebas; 1d4 de daño por turno.', harmful: true },
  { id: 'aturdido', name: 'Aturdido', description: 'Pierde su turno.', harmful: true },
  { id: 'ardiendo', name: 'Ardiendo', description: '1d6 de fuego por turno.', harmful: true },
  { id: 'asustado', name: 'Asustado', description: 'Desventaja en ataques.', harmful: true },
  { id: 'derribado', name: 'Derribado', description: 'Ataques cuerpo a cuerpo contra él con ventaja; pierde su movimiento.', harmful: true },
  { id: 'cegado', name: 'Cegado', description: 'Desventaja en ataques; ataques contra él con ventaja.', harmful: true },
  { id: 'sangrando', name: 'Sangrando', description: '1d4 de daño por turno.', harmful: true },
  { id: 'agotado', name: 'Agotado', description: 'Desventaja en pruebas de atributo.', harmful: true },
  { id: 'hechizado', name: 'Hechizado', description: 'No puede atacar a quien lo hechizó; pierde su turno.', harmful: true },
  { id: 'congelado', name: 'Congelado', description: '-2 a la defensa.', harmful: true },
  { id: 'bendecido', name: 'Bendecido', description: '+2 a ataques y salvaciones.', harmful: false },
  { id: 'protegido', name: 'Protegido', description: '+3 a la defensa.', harmful: false },
  { id: 'oculto', name: 'Oculto', description: 'Ventaja en el siguiente ataque; ataques contra él con desventaja.', harmful: false },
];
export const statusName = (id: string) => STATUSES.find(s => s.id === id)?.name ?? id;

export const CLASSES: CharacterClass[] = [
  {
    id: 'guerrero', name: 'Guerrero', hitDie: 10, primary: ['FUE', 'CON'], saves: ['FUE', 'CON'],
    description: 'Maestro de las armas y la armadura. Aguanta en primera línea.',
    skillChoices: ['atletismo', 'acrobacias', 'intimidacion', 'percepcion', 'supervivencia', 'historia'], skillCount: 2,
    baseStamina: 12, baseMana: 0, startingItems: ['espada-larga', 'escudo', 'cota-escamas', 'racion', 'racion', 'racion', 'vendas'], startingCoins: 1500,
    abilities: [
      { id: 'golpe-poderoso', name: 'Golpe poderoso', level: 1, cost: { stamina: 3 }, description: 'Ataque con +1d8 de daño.', effect: { kind: 'attack', bonusDamage: '1d8' } },
      { id: 'segundo-aliento', name: 'Segundo aliento', level: 1, cost: { stamina: 4 }, description: 'Recupera 1d10+nivel PV.', effect: { kind: 'heal', dice: '1d10', selfOnly: true } },
      { id: 'guardia', name: 'Postura de guardia', level: 2, cost: { stamina: 2 }, description: '+4 a la defensa hasta tu próximo turno.', effect: { kind: 'defend', defBonus: 4 } },
      { id: 'derribo', name: 'Embestida', level: 3, cost: { stamina: 4 }, description: 'Ataque que derriba al objetivo.', effect: { kind: 'attack', status: 'derribado', statusTurns: 1 } },
    ],
    spells: [], disciplines: [],
    specializations: [
      { id: 'campeon', name: 'Campeón', level: 3, text: 'Críticos con 19–20.' },
      { id: 'guardian', name: 'Guardián', level: 3, text: 'Protege aliados: +1 defensa al grupo.' },
      { id: 'maestro-batalla', name: 'Maestro de batalla', level: 3, text: 'Maniobras tácticas adicionales.' },
    ],
  },
  {
    id: 'picaro', name: 'Pícaro', hitDie: 8, primary: ['DES', 'CAR'], saves: ['DES', 'INT'],
    description: 'Sigilo, astucia y golpes precisos donde más duele.',
    skillChoices: ['sigilo', 'juegoDeManos', 'acrobacias', 'engano', 'perspicacia', 'investigacion', 'percepcion', 'persuasion'], skillCount: 4,
    baseStamina: 10, baseMana: 0, startingItems: ['espada-corta', 'daga', 'cuero', 'ganzuas', 'racion', 'racion', 'racion'], startingCoins: 2000,
    abilities: [
      { id: 'ataque-furtivo', name: 'Ataque furtivo', level: 1, cost: { stamina: 3 }, description: 'Ataque con ventaja y +2d6 de daño.', effect: { kind: 'attack', bonusDamage: '2d6', advantage: true } },
      { id: 'esconderse', name: 'Desvanecerse', level: 1, cost: { stamina: 2 }, description: 'Quedas oculto 1 turno.', effect: { kind: 'buff', status: 'oculto', turns: 1 } },
      { id: 'tajo-tendon', name: 'Tajo al tendón', level: 2, cost: { stamina: 3 }, description: 'El objetivo sangra.', effect: { kind: 'attack', status: 'sangrando', statusTurns: 3 } },
    ],
    spells: [], disciplines: [],
    specializations: [
      { id: 'ladron', name: 'Ladrón', level: 3, text: 'Uso rápido de objetos.' },
      { id: 'asesino', name: 'Asesino', level: 3, text: 'Críticos automáticos contra sorprendidos.' },
      { id: 'embaucador', name: 'Embaucador arcano', level: 3, text: 'Accede a la Ilusión.' },
    ],
  },
  {
    id: 'hechicero', name: 'Hechicero', hitDie: 6, primary: ['INT'], saves: ['INT', 'SAB'],
    description: 'Estudioso de la magia elemental y arcana.',
    skillChoices: ['arcanos', 'historia', 'investigacion', 'perspicacia', 'religion', 'naturaleza'], skillCount: 2,
    baseStamina: 6, baseMana: 16, startingItems: ['baculo', 'grimorio', 'ropa-acolchada', 'pocion-mana', 'racion', 'racion'], startingCoins: 1500,
    abilities: [
      { id: 'recuperacion-arcana', name: 'Recuperación arcana', level: 1, cost: { stamina: 3 }, description: 'Recupera 1d6+nivel maná (fuera de combate: descansa).', effect: { kind: 'heal', dice: '0', selfOnly: true } },
    ],
    spells: ['chispa', 'proyectil', 'escudo-arcano', 'escarcha', 'detectar-magia', 'luces', 'bola-fuego'], disciplines: ['elemental', 'arcana', 'ilusion'],
    specializations: [
      { id: 'piromante', name: 'Piromante', level: 3, text: '+1 por dado en hechizos de fuego.' },
      { id: 'abjurador', name: 'Abjurador', level: 3, text: 'Escudo arcano dura más.' },
      { id: 'ilusionista', name: 'Ilusionista', level: 3, text: 'Ilusiones más difíciles de detectar.' },
    ],
  },
  {
    id: 'clerigo', name: 'Clérigo', hitDie: 8, primary: ['SAB', 'CAR'], saves: ['SAB', 'CAR'],
    description: 'Canal del poder de una divinidad: sana, protege y castiga.',
    skillChoices: ['religion', 'medicina', 'perspicacia', 'persuasion', 'historia'], skillCount: 2,
    baseStamina: 8, baseMana: 12, startingItems: ['maza', 'escudo', 'cota-escamas', 'simbolo-sagrado', 'racion', 'racion', 'vendas'], startingCoins: 1500,
    abilities: [
      { id: 'canalizar', name: 'Canalizar divinidad', level: 2, cost: { mana: 4 }, description: 'Los no muertos cercanos quedan asustados.', effect: { kind: 'buff', status: 'bendecido', turns: 2, ally: true } },
    ],
    spells: ['curar', 'bendicion', 'llama-sagrada', 'castigo'], disciplines: ['divina'],
    specializations: [
      { id: 'vida', name: 'Dominio de la Vida', level: 3, text: 'Curación +2.' },
      { id: 'guerra', name: 'Dominio de la Guerra', level: 3, text: 'Ataque extra con bendición.' },
      { id: 'tumba', name: 'Dominio de la Tumba', level: 3, text: 'Daño radiante extra a no muertos.' },
    ],
  },
  {
    id: 'explorador', name: 'Explorador', hitDie: 10, primary: ['DES', 'SAB'], saves: ['FUE', 'DES'],
    description: 'Rastreador y arquero; experto en tierras salvajes.',
    skillChoices: ['supervivencia', 'naturaleza', 'percepcion', 'sigilo', 'tratoAnimales', 'atletismo'], skillCount: 3,
    baseStamina: 10, baseMana: 6, startingItems: ['arco-corto', 'espada-corta', 'cuero', 'cuerda', 'racion', 'racion', 'racion', 'racion'], startingCoins: 1200,
    abilities: [
      { id: 'disparo-certero', name: 'Disparo certero', level: 1, cost: { stamina: 3 }, description: 'Ataque con ventaja y +1d6.', effect: { kind: 'attack', advantage: true, bonusDamage: '1d6' } },
      { id: 'marca-presa', name: 'Marcar presa', level: 2, cost: { stamina: 2 }, description: '+1d6 al próximo ataque (acumulado en el disparo).', effect: { kind: 'attack', bonusDamage: '1d6' } },
    ],
    spells: ['savia', 'enredar'], disciplines: ['natural'],
    specializations: [
      { id: 'cazador', name: 'Cazador', level: 3, text: '+1d8 contra criaturas heridas.' },
      { id: 'senor-bestias', name: 'Señor de las bestias', level: 3, text: 'Compañero animal.' },
    ],
  },
  {
    id: 'nigromante', name: 'Nigromante', hitDie: 6, primary: ['INT', 'CON'], saves: ['INT', 'CON'],
    description: 'Estudia el tránsito entre la vida y la muerte. Poderoso y perseguido.',
    skillChoices: ['arcanos', 'religion', 'medicina', 'intimidacion', 'historia', 'investigacion'], skillCount: 2,
    baseStamina: 6, baseMana: 16, startingItems: ['hoz-ritual', 'grimorio', 'ropa-acolchada', 'racion', 'racion', 'pocion-mana'], startingCoins: 1200,
    abilities: [
      { id: 'pacto-sangre', name: 'Pacto de sangre', level: 1, cost: { stamina: 2 }, description: 'Sacrifica 1d6 PV para ganar el doble de maná.', effect: { kind: 'heal', dice: '0', selfOnly: true } },
    ],
    spells: ['toque-gelido', 'drenaje', 'terror', 'esqueleto', 'velo'], disciplines: ['nigromancia', 'ilusion'],
    specializations: [
      { id: 'necrosis', name: 'Necrosis', level: 3, text: '+1 por dado necrótico.' },
      { id: 'comulgante', name: 'Comulgante', level: 3, text: 'Habla con los muertos (narrativo con prueba).' },
    ],
  },
];
export const classById = (id: string) => CLASSES.find(c => c.id === id);

export const BACKGROUNDS: Background[] = [
  { id: 'soldado', name: 'Exsoldado de la guardia real', skills: ['atletismo', 'intimidacion'], item: 'anillo-sello', description: 'Serviste al rey Edric hasta que licenciaron a tu compañía.', hook: 'Conociste a Mara Hoz cuando era tu sargento.' },
  { id: 'acolito', name: 'Acólito', skills: ['religion', 'perspicacia'], item: 'agua-bendita', description: 'Creciste en un templo.', hook: 'Tu antiguo maestro desapareció cerca de Thar-Ven.' },
  { id: 'criminal', name: 'Criminal', skills: ['engano', 'sigilo'], item: 'ganzuas', description: 'Trabajaste para la Hermandad del Velo… o contra ella.', hook: 'Debes un favor a alguien en Meridia.' },
  { id: 'erudito', name: 'Erudito', skills: ['historia', 'arcanos'], item: 'cristal-eco', description: 'Estudiaste las ruinas Vhal.', hook: 'Tu cristal de eco empezó a vibrar hace un mes.' },
  { id: 'campesino', name: 'Hijo de la tierra', skills: ['supervivencia', 'tratoAnimales'], item: 'racion', description: 'Familia de granjeros de Ravenbrook.', hook: 'El pozo de tu familia se volvió amargo.' },
  { id: 'mercader', name: 'Mercader', skills: ['comercio', 'persuasion'], item: 'anillo-sello', description: 'Comerciaste para una casa menor arruinada por la Liga.', hook: 'La Liga te debe dinero.' },
];
export const backgroundById = (id: string) => BACKGROUNDS.find(b => b.id === id);
