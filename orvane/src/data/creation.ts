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

/** Atributos a la manera clásica: puntuaciones de 3 a 18; el modificador es (puntuación − 10) / 2, hacia abajo. */
export const ATTR_MIN = 3;
export const ATTR_MAX_CREATION = 18;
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
  { id: 'vacio', name: 'Vacío', element: 'anulación', flame: 'se apaga, pero la vela sigue caliente', style: 'Absorción, gravedad, anulación', skill: 'sigilo', color: '#c3cad6', hidden: true,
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
  bonds: { npc: string; role: string; value: number; about: string }[];
  wound: { name: string; text: string };
  forcedTono?: TonoId;
  extraMovement?: Movement;
  /** Títulos de las cinco escenas del prólogo (sin destripar nada). */
  prologue: string[];
  /** Dónde pesa el ingenio en este prólogo. */
  ingenio: string;
  thread: string;
}

export const ORIGINS: Origin[] = [
  { id: 'kirasame', name: 'Superviviente de Kirasame', title: 'El farol apagado', place: 'Tsuyuno, aldea de té bajo la lluvia eterna', playable: true,
    pitch: 'Tu hermano se fue al Examen de Vigía hace tres años y no volvió. Tu abuelo te entrena a escondidas. Y esta semana alguien araña los faroles de la aldea.',
    skills: ['supervivencia', 'combate'], item: 'Farol de estelita de tu casa',
    knowledge: ['La Forma de Genzō (un Movimiento extra)', 'Cómo se comportan los Huecos menores', 'Las sendas de la montaña de Tsuyuno'],
    bonds: [{ npc: 'Sayo', role: 'tu madre, herbolaria', value: 60, about: 'Te quiere lejos de las armas. Perdió a un hijo por ellas y no piensa perder otro.' },
      { npc: 'Genzō', role: 'tu abuelo, antiguo Vigía', value: 50, about: 'Manco y callado. Te enseña la Forma de su escuela aunque tu madre se lo ha prohibido.' },
      { npc: 'Mio', role: 'tu mejor amiga', value: 70, about: 'La hija del alfarero. Quiere estudiar en Vael y ve los detalles que a todos se les escapan.' }],
    wound: { name: 'El plato vacío', text: 'La ausencia de Kenji. Su plato sigue en la mesa.' },
    extraMovement: { id: 'forma-genzo', name: 'Forma de Genzō: Lluvia quieta', text: 'Esperas inmóvil; el primer enemigo que se acerque recibe tu golpe antes de que actúe.' },
    prologue: ['Cosecha bajo la lluvia', 'El Rito de la Vela', 'Garras en los faroles', 'La voz de Kenji', 'La decisión'],
    ingenio: 'Las marcas de los faroles siguen un patrón. Si lo descubres a tiempo, puedes salvar a quien de otro modo moriría.',
    thread: '¿Se puede salvar a alguien que se ha convertido en Hueco?' },
  { id: 'hjaldmark', name: 'Siervo de Hjaldmark', title: 'La deuda de sangre', place: 'Campamento de la Compañía del Cuervo, en el Norte', playable: true,
    pitch: 'Vives con el capitán mercenario que mató a tu padre. Te enseña a luchar, a leer y a pensar. Y tú esperas el momento.',
    skills: ['combate', 'intimidacion'], item: 'El hacha de tu padre, que nunca usó',
    knowledge: ['Tácticas de asedio', 'Costumbres de los Jarls', 'Leer y escribir'],
    bonds: [{ npc: 'Hrafn el Tuerto', role: 'capitán, asesino de tu padre', value: -80, about: 'Te corrige la guardia igual que lo hacía tu padre. Te trata casi como a un hijo. Lo odias.' },
      { npc: 'Thora', role: 'cocinera de la Compañía', value: 60, about: 'Anciana, sin dientes y sin miedo. La única que te habla de tu padre como persona, no como leyenda.' },
      { npc: 'Eskil', role: 'siervo recién comprado', value: 20, about: 'Tiene tu edad. Te recuerda a ti hace seis años, y eso duele.' }],
    wound: { name: 'El duelo', text: 'Viste morir a tu padre en un duelo justo. Nadie te dejó apartar la mirada.' },
    extraMovement: { id: 'leccion-hrafn', name: 'Lección de Hrafn: Leer la guardia', text: 'Pasas un turno estudiando a un rival; tu siguiente ataque contra él gana +2 y no puede pararlo con su arma.' },
    prologue: ['Campamento de invierno', 'El santuario del Norte', 'El fuerte del grano', 'El asalto', 'El cuchillo al alcance'],
    ingenio: 'El fuerte se puede tomar a sangre o con un plan. Un buen plan abre las puertas sin que muera un solo siervo de dentro.',
    thread: 'Venganza o romper el ciclo. ¿Qué habría querido tu padre de ti?' },
  { id: 'ceniza', name: 'Hijo de la Ceniza', title: 'El nombre prestado', place: 'Los Bajos de Aurelia, bajo la capital', playable: true,
    pitch: 'Escapaste de la Purga con cinco años. Tu Tono es Vacío, y está prohibido. Tienes tres días para engañar a la llama del Rito.',
    skills: ['engano', 'sigilo'], item: 'Papeles falsos y una pluma de Teodor', forcedTono: 'vacio',
    knowledge: ['La burocracia imperial', 'Los túneles de los Bajos', 'Química de tintas'],
    bonds: [{ npc: 'Teodor Orlen', role: 'tu padre adoptivo, escribano', value: 80, about: 'Copió con su pluma las órdenes de la Purga. Desde entonces falsifica papeles para salvar a quien puede.' },
      { npc: 'Lía', role: 'tu hermana adoptiva, nueve años', value: 90, about: 'Te adora, lo pregunta todo y no sabe guardar un secreto.' },
      { npc: 'Sabine Holt', role: 'inquisidora, «la Cazadora de Velas»', value: -10, about: 'Supervisa los Ritos de los Bajos. Perdió a su familia por culpa de un Vacío.' }],
    wound: { name: 'El humo', text: 'Una mano soltó la tuya entre el humo. Desde entonces el fuego te paraliza.' },
    extraMovement: { id: 'sombra-prestada', name: 'Truco de los Bajos: Sombra prestada', text: 'En penumbra, desapareces de la vista hasta que actúes; tu primer golpe desde ahí tiene ventaja.' },
    prologue: ['Copias a la luz de una vela', 'Tres días para engañar a la llama', 'Lo que dijo Lía', 'El arresto', 'Entregarte, huir o deber'],
    ingenio: 'Engañar a la llama es un problema de verdad: calor, química y horarios. Ninguna tirada te lo resuelve del todo.',
    thread: 'Tu verdadero nombre, y quién soltó tu mano en Ishmer.' },
  { id: 'velas', name: 'Grumete de las Mil Velas', title: 'El mapa a medias', place: 'La Garza Terca, bergantín del archipiélago libre', playable: true,
    pitch: 'Tu capitana entró en la Niebla y no volvió. Te dejó medio mapa cifrado. Y la tripulación está a punto de vender el barco.',
    skills: ['acrobacias', 'naturaleza'], item: 'Medio mapa cifrado de Mara',
    knowledge: ['Leer mareas y estrellas', 'Nudos y aparejos', 'El Código de la Vela'],
    bonds: [{ npc: 'Bo Tellen', role: 'cocinero, tu mejor amigo', value: 80, about: 'Hace reír a todos. Fue el único superviviente de su tripulación anterior y no soporta los silencios.' },
      { npc: 'Iskra Vey', role: 'primera oficial, ahora al mando', value: 20, about: 'Dura, eficaz y cansada. Quiere que la tripulación coma este invierno, cueste lo que cueste.' },
      { npc: 'Anselm', role: 'navegante casi ciego', value: 60, about: 'Lee las estrellas de memoria y el mar con las manos en el agua. Sabe más de Mara de lo que dice.' }],
    wound: { name: 'La espera', text: 'Un año mirando el horizonte por si vuelve el bote de Mara.' },
    extraMovement: { id: 'paso-cubierta', name: 'Código de la Vela: Paso de cubierta', text: 'Nunca pierdes el equilibrio en superficies que se mueven, y tras esquivar un ataque puedes moverte gratis.' },
    prologue: ['Tormenta cerca de la isla', 'La vela en el agua', 'Costas que no son costas', 'El motín', 'Barco, mapa o tercera vía'],
    ingenio: 'El mapa de Mara es un acertijo: mareas, lunas y días de corriente. Si lo descifras, quizá no haga falta un motín.',
    thread: 'Cruzar la Niebla. ¿Qué vio Mara al otro lado, y por qué no volvió?' },
  { id: 'vael', name: 'Becado de Vael', title: 'La beca', place: 'Academia de Vael, la isla de los libros', playable: true,
    pitch: 'Pobre, brillante y orgulloso. Tu madre murió de una Fractura para pagarte los libros. Y la biblioteca dice tu nombre.',
    skills: ['trazado', 'historia'], item: 'El cuaderno de cálculos de tu madre',
    knowledge: ['Teoría básica de Pactos', 'Plano parcial de la Academia', 'Matemáticas avanzadas'],
    bonds: [{ npc: 'Pell Danner', role: 'el otro becado, tu único amigo', value: 70, about: 'Hijo de un minero. Torpe con el Trazado y brillante con las manos.' },
      { npc: 'Maestra Ilvane Corso', role: 'tu mentora', value: 40, about: 'Te concedió la beca. Enseña Teoría de Pactos y mide cada palabra que publica.' },
      { npc: 'Ysolde Varn', role: 'la mejor de tu curso', value: -30, about: 'De una de las familias más poderosas del Imperio. Te desprecia, de momento.' }],
    wound: { name: 'La deuda', text: 'Tu madre rompió su Juramento para pagarte los estudios, y el Eco se cobró lo suyo.' },
    extraMovement: { id: 'circulo-corso', name: 'Cálculo de Corso: Círculo de anclaje', text: 'Trazas un círculo en un turno; quien esté dentro gana +2 para resistir Movimientos, Dones y Fracturas.' },
    prologue: ['La carta con condición', 'Un Rito delante de todos', 'La voz de la biblioteca', 'La sección prohibida', 'Quién carga con la culpa'],
    ingenio: 'Aquí el ingenio es el origen: un examen de problemas, un círculo de Trazado incompleto y registros que alguien quiso ocultar.',
    thread: '¿Qué es una Fractura, y puede curarse? Si se puede, tu madre murió por nada.' },
  { id: 'mirr', name: 'El Despertado de Mirr', title: 'Cien años', place: 'Valdren, ciudad de piedra en el Silencio de Mirr', playable: true,
    pitch: 'Despiertas tras cien años de piedra, contando cada segundo. Sin nada. Solo tu mente y la ciencia.',
    skills: ['artificio', 'medicina'], item: 'Nada. Te despiertas desnudo.',
    knowledge: ['Ciencia de hace un siglo', 'Química básica', 'Mapa de Valdren'],
    bonds: [{ npc: 'Elin', role: 'tu hermana pequeña, de piedra', value: 90, about: 'Tenía diez años. Sigue en la plaza, con la mano levantada hacia un pájaro de piedra.' },
      { npc: 'Maestro Corwin Ashe', role: 'tu maestro, de piedra', value: 60, about: 'Artífice y erudito. Quería escuchar el Nombre del mundo, no mandar sobre él.' },
      { npc: 'Kestrel', role: 'carroñero', value: -20, about: 'Entra en Mirr a robar estatuas pequeñas para venderlas en Aurelia. Es lo primero vivo que ves.' }],
    wound: { name: 'El silencio', text: '3.155.760.000 segundos contados, uno a uno, para no volverte loco.' },
    extraMovement: { id: 'cuenta-exacta', name: 'Cien años contando: Cuenta exacta', text: 'Sabes siempre el tiempo exacto. Una vez por escena, tras ver actuar a un enemigo, prevés su próximo golpe: +2 de Defensa contra él.' },
    prologue: ['El despertar', 'Una vela sin testigos', 'La grieta en el pecho', 'El carro de Kestrel', 'Una sola dosis'],
    ingenio: 'Fuego, agua, refugio y la química de la piedra. Cada experimento fallido enseña algo, y las reglas no cambian.',
    thread: 'Devolver la vida a Mirr, y descubrir quién tuvo la culpa.' },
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
