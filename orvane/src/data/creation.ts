// Datos de creación del personaje. Fuente: docs/CREACION.md (aprobado).
// Solo datos: las reglas que los usan están en src/engine/character.ts.

export type AttrId = 'fuerza' | 'agilidad' | 'aguante' | 'ingenio' | 'sentidos' | 'temple';
export type TonoId = 'ceniza' | 'cefiro' | 'roca' | 'trueno' | 'marea' | 'vacio' | 'alba';
export type SkillId =
  | 'combate' | 'atletismo' | 'acrobacias' | 'sigilo' | 'reflejos' | 'punteria'
  | 'artificio' | 'trazado' | 'historia' | 'medicina' | 'naturaleza' | 'deduccion'
  | 'percepcion' | 'rastreo' | 'intuicion' | 'supervivencia'
  | 'persuasion' | 'engano' | 'intimidacion' | 'liderazgo' | 'interpretar';
export type OriginId = 'kirasame' | 'hjaldmark' | 'ceniza' | 'velas' | 'vael' | 'mirr';

export const ATTR_MIN = 1;
export const ATTR_MAX_CREATION = 4;
export const ATTR_POINTS = 10;
export const FREE_SKILLS = 3;
export const AGE_MIN = 15;
export const AGE_MAX = 17;

export const ATTRIBUTES: { id: AttrId; name: string; measures: string; uses: string }[] = [
  { id: 'fuerza', name: 'Fuerza', measures: 'Potencia física', uses: 'Golpes cuerpo a cuerpo, cargar, romper, agarrar' },
  { id: 'agilidad', name: 'Agilidad', measures: 'Velocidad y precisión', uses: 'Esquivar, armas a distancia, sigilo, iniciativa. Suma a tu Defensa.' },
  { id: 'aguante', name: 'Aguante', measures: 'Resistencia del cuerpo', uses: 'Vida y Aliento; resistir venenos, frío y heridas' },
  { id: 'ingenio', name: 'Ingenio', measures: 'Razonar, saber, inventar', uses: 'Preparativos antes de cada desafío, Artificio, Trazado, deducción, analizar enemigos' },
  { id: 'sentidos', name: 'Sentidos', measures: 'Percibir y leer a otros', uses: 'Encontrar pistas, rastrear, notar mentiras, reaccionar' },
  { id: 'temple', name: 'Temple', measures: 'Voluntad y presencia', uses: 'Sostener Juramentos, resistir Fracturas, convencer, liderar, no quebrarse' },
];

export const SKILLS: { id: SkillId; name: string; attr: AttrId; group: 'Cuerpo' | 'Mente' | 'Sentidos' | 'Temple' }[] = [
  { id: 'combate', name: 'Combate', attr: 'fuerza', group: 'Cuerpo' },
  { id: 'atletismo', name: 'Atletismo', attr: 'fuerza', group: 'Cuerpo' },
  { id: 'acrobacias', name: 'Acrobacias', attr: 'agilidad', group: 'Cuerpo' },
  { id: 'sigilo', name: 'Sigilo', attr: 'agilidad', group: 'Cuerpo' },
  { id: 'reflejos', name: 'Reflejos', attr: 'agilidad', group: 'Cuerpo' },
  { id: 'punteria', name: 'Puntería', attr: 'agilidad', group: 'Cuerpo' },
  { id: 'artificio', name: 'Artificio', attr: 'ingenio', group: 'Mente' },
  { id: 'trazado', name: 'Trazado', attr: 'ingenio', group: 'Mente' },
  { id: 'historia', name: 'Historia', attr: 'ingenio', group: 'Mente' },
  { id: 'medicina', name: 'Medicina', attr: 'ingenio', group: 'Mente' },
  { id: 'naturaleza', name: 'Naturaleza', attr: 'ingenio', group: 'Mente' },
  { id: 'deduccion', name: 'Deducción', attr: 'ingenio', group: 'Mente' },
  { id: 'percepcion', name: 'Percepción', attr: 'sentidos', group: 'Sentidos' },
  { id: 'rastreo', name: 'Rastreo', attr: 'sentidos', group: 'Sentidos' },
  { id: 'intuicion', name: 'Intuición', attr: 'sentidos', group: 'Sentidos' },
  { id: 'supervivencia', name: 'Supervivencia', attr: 'sentidos', group: 'Sentidos' },
  { id: 'persuasion', name: 'Persuasión', attr: 'temple', group: 'Temple' },
  { id: 'engano', name: 'Engaño', attr: 'temple', group: 'Temple' },
  { id: 'intimidacion', name: 'Intimidación', attr: 'temple', group: 'Temple' },
  { id: 'liderazgo', name: 'Liderazgo', attr: 'temple', group: 'Temple' },
  { id: 'interpretar', name: 'Interpretar', attr: 'temple', group: 'Temple' },
];
export const skillById = (id: string) => SKILLS.find(s => s.id === id);

export interface Movement { id: string; name: string; text: string }
export interface Tono {
  id: TonoId; name: string; element: string; flame: string; style: string;
  skill: SkillId; movement: Movement; color: string; hidden?: boolean;
}
export const TONOS: Tono[] = [
  { id: 'ceniza', name: 'Ceniza', element: 'fuego', flame: 'arde roja y crece', style: 'Ofensiva, presión, explosiones', skill: 'combate', color: '#e0663a',
    movement: { id: 'chispa', name: 'Primer Movimiento: Chispa', text: 'Un golpe que añade daño de fuego.' } },
  { id: 'cefiro', name: 'Céfiro', element: 'viento', flame: 'se inclina sin viento', style: 'Velocidad, cortes a distancia, evasión', skill: 'acrobacias', color: '#9fd8a8',
    movement: { id: 'paso-de-viento', name: 'Primer Movimiento: Paso de viento', text: 'Te desplazas y atacas en la misma acción.' } },
  { id: 'roca', name: 'Roca', element: 'tierra', flame: 'se vuelve sólida como cristal', style: 'Defensa, fuerza, terreno', skill: 'atletismo', color: '#c9a46a',
    movement: { id: 'raiz', name: 'Primer Movimiento: Raíz', text: 'No pueden derribarte y ganas +2 de Defensa durante un turno.' } },
  { id: 'trueno', name: 'Trueno', element: 'rayo', flame: 'chisporrotea y salta', style: 'Reflejos, perforación, parálisis', skill: 'reflejos', color: '#f2d65c',
    movement: { id: 'destello', name: 'Primer Movimiento: Destello', text: 'Un ataque que siempre actúa primero.' } },
  { id: 'marea', name: 'Marea', element: 'agua', flame: 'gotea hacia arriba', style: 'Fluidez, curación, control', skill: 'medicina', color: '#6fb4e8',
    movement: { id: 'corriente', name: 'Primer Movimiento: Corriente', text: 'Desvías un ataque o curas una herida leve.' } },
  { id: 'vacio', name: 'Vacío', element: 'anulación', flame: 'se apaga, pero la vela sigue caliente', style: 'Absorción, gravedad, anulación', skill: 'sigilo', color: '#a59ad6', hidden: true,
    movement: { id: 'hueco-de-aire', name: 'Primer Movimiento: Bocanada', text: 'Absorbes el calor o el impulso de un ataque cercano.' } },
];
export const COMMON_TONOS: TonoId[] = ['ceniza', 'cefiro', 'roca', 'trueno', 'marea'];
export const tonoById = (id: string) => TONOS.find(t => t.id === id);
/** Ciclo: cada Tono domina al siguiente. */
export const TONO_CYCLE: TonoId[] = ['ceniza', 'cefiro', 'roca', 'trueno', 'marea'];
export function tonoMatchup(attacker: TonoId, defender: TonoId): 'ventaja' | 'desventaja' | null {
  const a = TONO_CYCLE.indexOf(attacker), d = TONO_CYCLE.indexOf(defender);
  if (a < 0 || d < 0) return null;
  if ((a + 1) % 5 === d) return 'ventaja';
  if ((d + 1) % 5 === a) return 'desventaja';
  return null;
}

export const IDEALS = [
  'Nadie se queda atrás.',
  'La verdad, aunque duela.',
  'Mi familia primero, siempre.',
  'No mataré si hay otra salida.',
  'El fuerte debe proteger al débil.',
  'Cumpliré lo que prometa, cueste lo que cueste.',
  'Nadie volverá a ser dueño de mí.',
  'Entender es el primer paso para salvar.',
];

export interface Origin {
  id: OriginId; name: string; title: string; place: string; pitch: string;
  playable: boolean;
  skills: [SkillId, SkillId];
  item: string;
  knowledge: string[];
  bonds: { npc: string; role: string; value: number }[];
  wound: { name: string; text: string };
  forcedTono?: TonoId;
  extraMovement?: Movement;
  thread: string;
}

export const ORIGINS: Origin[] = [
  { id: 'kirasame', name: 'Superviviente de Kirasame', title: 'El farol apagado', place: 'Tsuyuno, aldea de té bajo la lluvia eterna', playable: true,
    pitch: 'Tu hermano se fue al Examen de Vigía hace tres años y no volvió. Tu abuelo te entrena a escondidas. Y esta semana alguien araña los faroles de la aldea.',
    skills: ['supervivencia', 'combate'], item: 'Farol de estelita de tu casa',
    knowledge: ['La Forma de Genzō (un Movimiento extra)', 'Cómo se comportan los Huecos menores', 'Las sendas de la montaña de Tsuyuno'],
    bonds: [{ npc: 'Sayo', role: 'tu madre, herbolaria', value: 60 }, { npc: 'Genzō', role: 'tu abuelo, antiguo Vigía', value: 50 }, { npc: 'Mio', role: 'tu mejor amiga', value: 70 }],
    wound: { name: 'El plato vacío', text: 'La ausencia de Kenji. Su plato sigue en la mesa.' },
    extraMovement: { id: 'forma-genzo', name: 'Forma de Genzō: Lluvia quieta', text: 'Esperas inmóvil; el primer enemigo que se acerque recibe tu golpe antes de que actúe.' },
    thread: '¿Se puede salvar a alguien que se ha convertido en Hueco?' },
  { id: 'hjaldmark', name: 'Siervo de Hjaldmark', title: 'La deuda de sangre', place: 'Campamento de la Compañía del Cuervo, Norte', playable: false,
    pitch: 'Vives con el capitán mercenario que mató a tu padre. Te enseña a luchar, a leer y a pensar. Y tú esperas el momento.',
    skills: ['combate', 'intimidacion'], item: 'Hacha de tu padre',
    knowledge: ['Tácticas de asedio', 'Costumbres de los Jarls', 'Leer y escribir'],
    bonds: [{ npc: 'Hrafn', role: 'capitán, asesino de tu padre', value: -80 }, { npc: 'Thora', role: 'cocinera de la Compañía', value: 60 }, { npc: 'Eskil', role: 'siervo recién comprado', value: 20 }],
    wound: { name: 'El duelo', text: 'Viste morir a tu padre.' }, thread: 'Venganza o romper el ciclo.' },
  { id: 'ceniza', name: 'Hijo de la Ceniza', title: 'El nombre prestado', place: 'Los Bajos de Aurelia', playable: false,
    pitch: 'Escapaste de la Purga con cinco años. Tu Tono es Vacío, y está prohibido. Tienes tres días para falsear el Rito.',
    skills: ['engano', 'sigilo'], item: 'Papeles falsos y una pluma de Teodor', forcedTono: 'vacio',
    knowledge: ['La burocracia imperial', 'Los túneles de los Bajos', 'Química de tintas'],
    bonds: [{ npc: 'Teodor', role: 'tu padre adoptivo', value: 80 }, { npc: 'Lía', role: 'tu hermana adoptiva', value: 90 }, { npc: 'Sabine Holt', role: 'inquisidora', value: -10 }],
    wound: { name: 'El humo', text: 'El fuego te paraliza.' }, thread: 'Tu verdadero nombre.' },
  { id: 'velas', name: 'Grumete de las Mil Velas', title: 'El mapa a medias', place: 'La Garza Terca, archipiélago libre', playable: false,
    pitch: 'Tu capitana entró en la Niebla y no volvió. Te dejó medio mapa cifrado. Y la tripulación está a punto de vender el barco.',
    skills: ['acrobacias', 'naturaleza'], item: 'Medio mapa cifrado de Mara',
    knowledge: ['Leer mareas y estrellas', 'Nudos y aparejos', 'El Código de la Vela'],
    bonds: [{ npc: 'Bo', role: 'cocinero, tu amigo', value: 80 }, { npc: 'Iskra', role: 'primera oficial', value: 20 }, { npc: 'Anselm', role: 'navegante ciego', value: 60 }],
    wound: { name: 'La espera', text: 'La capitana que no volvió.' }, thread: 'Cruzar la Niebla.' },
  { id: 'vael', name: 'Becado de Vael', title: 'La beca', place: 'Academia de Vael', playable: false,
    pitch: 'Pobre, brillante y orgulloso. Tu madre murió de una Fractura para pagarte los libros. La biblioteca dice tu nombre.',
    skills: ['trazado', 'historia'], item: 'Cuaderno de cálculos de tu madre',
    knowledge: ['Teoría básica de Pactos', 'Plano parcial de la Academia', 'Matemáticas avanzadas'],
    bonds: [{ npc: 'Pell', role: 'tu único amigo', value: 70 }, { npc: 'Maestra Corso', role: 'tu mentora', value: 40 }, { npc: 'Ysolde', role: 'rival', value: -30 }],
    wound: { name: 'La deuda', text: 'Tu madre se rompió por ti.' }, thread: '¿Puede curarse una Fractura?' },
  { id: 'mirr', name: 'El Despertado de Mirr', title: 'Cien años', place: 'Valdren, en el Silencio de Mirr', playable: false,
    pitch: 'Despiertas tras cien años de piedra, contando cada segundo. Sin nada. Solo tu mente y la ciencia.',
    skills: ['artificio', 'medicina'], item: 'Nada. Te despiertas desnudo.',
    knowledge: ['Ciencia de hace un siglo', 'Química básica', 'Mapa de Valdren'],
    bonds: [{ npc: 'Elin', role: 'tu hermana (de piedra)', value: 90 }, { npc: 'Corwin', role: 'tu maestro (de piedra)', value: 60 }, { npc: 'Kestrel', role: 'carroñero', value: -20 }],
    wound: { name: 'El silencio', text: 'Cien años contando.' }, thread: 'Devolver la vida a Mirr.' },
];
export const originById = (id: string) => ORIGINS.find(o => o.id === id);

// Aspecto (retrato de estilo anime). Paletas cerradas: siempre combinan.
export const HAIR_STYLES = [
  { id: 'corto', name: 'Corto' }, { id: 'punta', name: 'De punta' }, { id: 'largo', name: 'Largo' },
  { id: 'coleta', name: 'Coleta' }, { id: 'flequillo', name: 'Flequillo' }, { id: 'rapado', name: 'Rapado' },
] as const;
export const HAIR_COLORS = ['#1c1a1f', '#4a3226', '#8a5a34', '#c9a463', '#e9e3d6', '#7d2f2b', '#3a4d7a', '#5c6b5a'];
export const EYE_COLORS = ['#4a3226', '#2f5f8a', '#3f7a4f', '#8a6a2a', '#6b3f7a', '#9a2f2f', '#6b7a86'];
export const SKIN_TONES = ['#f3d9c0', '#e8c39e', '#d6a77c', '#b67f56', '#8d5a3b', '#5f3b26'];
export const MARKS = [
  { id: 'ninguna', name: 'Ninguna' }, { id: 'cicatriz-ojo', name: 'Cicatriz en el ojo' },
  { id: 'cicatriz-mejilla', name: 'Cicatriz en la mejilla' }, { id: 'vendaje', name: 'Vendaje en la frente' }, { id: 'pecas', name: 'Pecas' },
] as const;
export type HairStyle = typeof HAIR_STYLES[number]['id'];
export type Mark = typeof MARKS[number]['id'];
