import type { Location, NPC, Route, WorldEvent } from './types';

// ===================== REGIÓN INICIAL: VALDORIA (Eldoria) =====================
// Coordenadas de mapa en un lienzo 0..100 x 0..70. 1 unidad ≈ 2,5 km.
export const REGION = {
  id: 'valdoria', name: 'Reino de Valdoria', continent: 'eldoria',
  summary: 'Reino del oeste de Eldoria nacido del Tratado de Aldoria. Valles fértiles entre el mar Callado y las Montañas de Drakhar. Su rey está enfermo, sus pozos se vuelven amargos y las potencias vecinas esperan.',
  geography: 'Al oeste la costa y el Puerto de Meridia; al centro los valles agrícolas de Ravenbrook y la capital Aldoria junto al río Valdre; al norte el Bosque de Silvaran; al este las estribaciones de Drakhar con Kar-Dum; al sur, en un páramo, las Ruinas de Thar-Ven.',
};

export const LOCATIONS: Location[] = [
  {
    id: 'ravenbrook', name: 'Ravenbrook', region: 'valdoria', type: 'aldea', map: [46, 38], startDiscovered: true, danger: 1,
    description: 'Villa agrícola y comercial de casas de piedra y tejados de pizarra junto al arroyo de los Cuervos. Molinos, un mercado semanal y la posada "El Cuervo Tuerto". Desde hace tres años, los pozos se han vuelto amargos.',
    population: '≈1.200 (humanos y medianos, algunos enanos)', resources: ['Grano', 'Lana', 'Sidra'],
    conflicts: ['Pozos amargos', 'La Liga Mercantil compra cosechas a bajo precio', 'Bandidos en el Camino Real'],
    services: ['posada', 'mercado', 'templo menor de Tharion', 'herrería'], npcs: ['nessa', 'alcalde-pib', 'hermana-ilse', 'garrick'],
    priceMod: { consumible: 0.9, material: 0.9, arma: 1.15 },
    secrets: [
      { id: 'rb-pozo', text: 'En el fondo del pozo mayor hay una grieta con piedra Vhal que "zumba": el agua amarga viene de Thar-Ven por un río subterráneo.', findDc: 15, skill: 'investigacion', reward: 'cristal-eco' },
      { id: 'rb-velo', text: 'Bajo la bodega de El Cuervo Tuerto hay un túnel de contrabandistas.', findDc: 16, skill: 'percepcion' },
    ],
    encounters: ['bandido', 'lobo'],
  },
  {
    id: 'aldoria', name: 'Aldoria', region: 'valdoria', type: 'ciudad', map: [62, 30], danger: 1,
    description: 'Capital del reino, amurallada sobre una colina junto al río Valdre. Castillo de los Valdor, Capilla Mayor de Aurelion, Academia del Círculo Arcano y la Casa del Gremio de Aventureros. Las calles hierven de rumores sobre la salud del rey.',
    population: '≈28.000 (mayoría humana; barrios enano, mediano y un pequeño barrio tiefling)', resources: ['Artesanía', 'Administración', 'Moneda'],
    conflicts: ['Sucesión del rey Edric', 'Agentes imperiales en la corte', 'La Orden del Alba presiona para intervenir en Silvaran'],
    services: ['gremio', 'templo', 'academia', 'mercado', 'herrería', 'alquimista', 'posada'], npcs: ['maestre-odo', 'archimaga-sefa', 'comendador-hal', 'aelis', 'mercader-tobin'],
    priceMod: { arma: 1.0, armadura: 1.0, consumible: 1.1, herramienta: 1.0 },
    secrets: [
      { id: 'al-jardinero', text: '"El jardinero" es el consejero real Lord Fennick: un agente de la canciller imperial Moss.', findDc: 18, skill: 'investigacion' },
      { id: 'al-catacumbas', text: 'Las catacumbas bajo la Capilla Mayor conectan con un osario de Morrath sellado.', findDc: 16, skill: 'historia' },
    ],
    encounters: [],
  },
  {
    id: 'kar-dum', name: 'Fortaleza de Kar-Dum', region: 'valdoria', type: 'fortaleza', map: [84, 22], danger: 2,
    description: 'Enclave enano tallado en la ladera de Drakhar, federado con Ironhold pero vasallo de Valdoria por tratado. Puertas de bronce, forjas que nunca se apagan, y una galería profunda sellada desde hace un siglo.',
    population: '≈3.500 (enanos y gnomos)', resources: ['Hierro', 'Carbón', 'Armas', 'Cerveza negra'],
    conflicts: ['La Galería Sellada', 'Disputa con la Liga por el precio del hierro', 'Trasgos en los pasos'],
    services: ['herrería', 'mercado', 'templo de Dhoram', 'posada'], npcs: ['thane-brunna', 'forjador-kell'],
    priceMod: { arma: 0.8, armadura: 0.8, metal: 0.7, consumible: 1.3 },
    secrets: [
      { id: 'kd-runa', text: 'La runa de paso de la Galería Sellada está grabada al revés en el altar de Dhoram: hay que leerla en un espejo.', findDc: 15, skill: 'religion', reward: 'runa-paso' },
    ],
    encounters: ['trasgo', 'ogro', 'guardian-runico'],
  },
  {
    id: 'silvaran', name: 'Bosque de Silvaran', region: 'valdoria', type: 'bosque', map: [40, 12], danger: 3,
    description: 'Antiguo territorio élfico abandonado tras la Guerra de las Coronas. Árboles enormes cubren ruinas élficas de mármol verde. Las cortes feéricas lo reclaman. Valdoria y Arvandor se lo disputan en papel.',
    population: 'Unos pocos elfos, feéricos y leñadores furtivos', resources: ['Madera noble', 'Hierba de plata', 'Caza'],
    conflicts: ['Tala ilegal financiada por la Liga', 'La Orden del Alba quiere "limpiar" el bosque', 'La Semilla del Árbol Madre fue robada'],
    services: ['campamento'], npcs: ['leñador-bram'],
    priceMod: {},
    secrets: [
      { id: 'sv-claro', text: 'Un sendero de setas blancas lleva al Claro del Árbol Madre, donde habita Nimhael.', findDc: 14, skill: 'supervivencia' },
    ],
    encounters: ['lobo', 'oso', 'fuego-fatuo'],
  },
  {
    id: 'meridia', name: 'Puerto de Meridia', region: 'valdoria', type: 'costa', map: [14, 40], danger: 2,
    description: 'Centro marítimo del reino: muelles de piedra, la Lonja de la Liga Mercantil, barrios de marineros de todas las razas y un faro con un santuario oculto de Selendra. De aquí salen barcos a Liria, Kharzun… y, dicen, a la niebla de Vhal\'Tharen.',
    population: '≈9.000 (humanos, medianos, orcos, tieflings)', resources: ['Pesca', 'Comercio exterior', 'Vidrio liriano', 'Especias de Kharzun'],
    conflicts: ['Monopolio de la Liga', 'Contrabando del Velo', 'Marineros orcos de Drakmor buscan un puerto franco'],
    services: ['puerto', 'mercado', 'lonja', 'posada', 'santuario de Selendra'], npcs: ['factor-orsolya', 'capitan-grosh'],
    priceMod: { consumible: 1.0, material: 0.85, tesoro: 1.2, arma: 1.1 },
    secrets: [
      { id: 'me-almacen', text: 'El almacén 7 de la Liga está lleno de grano de Ravenbrook acaparado.', findDc: 14, skill: 'investigacion' },
      { id: 'me-faro', text: 'Bajo el faro, las sacerdotisas de Selendra conservan un mapa de la costa de Vhal\'Tharen.', findDc: 17, skill: 'perspicacia' },
    ],
    encounters: ['contrabandista'],
  },
  {
    id: 'thar-ven', name: 'Ruinas de Thar-Ven', region: 'valdoria', type: 'ruinas', map: [58, 58], danger: 4,
    description: 'En un páramo de brezo gris se alzan columnas de piedra negra sin juntas, más altas que cualquier torre humana. Es una avanzada Vhal. Desde hace tres años, las piedras emiten un zumbido grave y la tierra tiembla.',
    population: 'Ninguna', resources: ['Cristales de eco', 'Conocimiento Vhal'],
    conflicts: ['El despertar de las ruinas', 'El Círculo Arcano quiere la exclusiva', 'Saqueadores'],
    services: [], npcs: [],
    priceMod: {},
    secrets: [
      { id: 'tv-camara', text: 'Una escalera en espiral, oculta tras una columna caída, desciende a la Cámara de la Frase Inacabada.', findDc: 16, skill: 'percepcion' },
      { id: 'tv-inscripcion', text: 'La inscripción central dice, traducida a medias: "Cuando la última voz calle, escucharemos…". La frase sigue, pero está borrada.', findDc: 18, skill: 'historia' },
    ],
    encounters: ['arana-gigante', 'esqueleto', 'espectro'],
  },
  // --- Lugares secretos (no aparecen en el mapa hasta descubrirlos) ---
  {
    id: 'guarida-hoz', name: 'Guarida de la Hoz', region: 'valdoria', type: 'camino', map: [55, 42], danger: 3,
    description: 'Una antigua cantera abandonada junto al Camino Real convertida en campamento de bandidos. Hay niños y ancianos: no todos son guerreros.',
    resources: ['Botín robado'], conflicts: ['Los bandidos roban a la Liga… y a veces a campesinos'], services: [], npcs: [],
    priceMod: {}, secrets: [], encounters: ['bandido', 'capitan-bandido'],
  },
  {
    id: 'claro-madre', name: 'Claro del Árbol Madre', region: 'valdoria', type: 'bosque', map: [34, 6], danger: 4,
    description: 'Un árbol colosal de corteza plateada, herido por un hacha. A su alrededor el aire canta. Aquí habita Nimhael.',
    resources: ['Hierba de plata abundante'], conflicts: ['La Semilla robada'], services: [], npcs: [],
    priceMod: {}, secrets: [], encounters: ['sylvaran-dryad'],
  },
  {
    id: 'galeria-sellada', name: 'Galería Sellada de Kar-Dum', region: 'valdoria', type: 'subterraneo', map: [90, 14], danger: 4,
    description: 'Túneles enanos cerrados hace un siglo tras "el Derrumbe". En realidad, los mineros abrieron una pared de piedra Vhal.',
    resources: ['Mithral', 'Cristales de eco'], conflicts: ['Lo que oyeron los mineros'], services: [], npcs: [],
    priceMod: {}, secrets: [], encounters: ['guardian-runico', 'espectro'],
  },
];

export const SECRET_LOCATION_UNLOCKS: Record<string, { from: string; how: string }> = {
  'guarida-hoz': { from: 'ravenbrook', how: 'Seguir el rastro de los bandidos, interrogar a uno o recibir la información de Nessa.' },
  'claro-madre': { from: 'silvaran', how: 'Secreto sv-claro, o ser guiado por Ilwen.' },
  'galeria-sellada': { from: 'kar-dum', how: 'Permiso de la thane Brunna o la runa de paso.' },
};

export const ROUTES: Route[] = [
  { from: 'ravenbrook', to: 'aldoria', km: 24, road: 'calzada', danger: 1, note: 'Camino Real; bandidos ocasionales.' },
  { from: 'ravenbrook', to: 'meridia', km: 70, road: 'camino', danger: 2, note: 'Camino de la Sal, entre colinas.' },
  { from: 'ravenbrook', to: 'silvaran', km: 45, road: 'sendero', danger: 2, note: 'Sendero de los leñadores.' },
  { from: 'ravenbrook', to: 'thar-ven', km: 55, road: 'sendero', danger: 3, note: 'Páramo de brezo; sin refugio.' },
  { from: 'ravenbrook', to: 'guarida-hoz', km: 15, road: 'sendero', danger: 3, note: 'Atajo por la cantera vieja.' },
  { from: 'aldoria', to: 'kar-dum', km: 60, road: 'calzada', danger: 2, note: 'Calzada del Hierro, con postas.' },
  { from: 'aldoria', to: 'silvaran', km: 50, road: 'camino', danger: 2, note: 'Camino del Norte.' },
  { from: 'aldoria', to: 'thar-ven', km: 70, road: 'sendero', danger: 3, note: 'Sendero del Páramo.' },
  { from: 'aldoria', to: 'meridia', km: 120, road: 'calzada', danger: 1, note: 'Gran Calzada costera.' },
  { from: 'silvaran', to: 'claro-madre', km: 15, road: 'sendero', danger: 4, note: 'Sendero de setas blancas.' },
  { from: 'kar-dum', to: 'galeria-sellada', km: 3, road: 'sendero', danger: 4, note: 'Bajo la montaña.' },
  { from: 'kar-dum', to: 'silvaran', km: 90, road: 'sendero', danger: 3, note: 'Faldas de Drakhar.' },
];

export const NPCS: NPC[] = [
  { id: 'nessa', name: 'Nessa Tallow', race: 'mediano', role: 'Posadera de El Cuervo Tuerto', locationId: 'ravenbrook', faction: 'velo',
    publicDesc: 'Mediana de sonrisa fácil y ojos que nunca dejan de contar a los clientes.', personality: 'Cálida, astuta, protectora de su pueblo.',
    wants: 'Que la Liga deje de estrangular Ravenbrook.', secret: 'Es "el Silencio" de la Hermandad del Velo en Valdoria. Sabe dónde está la Guarida de la Hoz y que Mara roba grano a la Liga para el pueblo.',
    startingAttitude: 10, merchant: { shopType: 'general', stock: ['racion', 'vendas', 'antorcha', 'cuerda', 'frasco'] } },
  { id: 'alcalde-pib', name: 'Alcalde Pib Hojarrubia', race: 'mediano', role: 'Alcalde de Ravenbrook', locationId: 'ravenbrook', faction: 'valdoria',
    publicDesc: 'Mediano mayor, nervioso, con la cadena del cargo siempre torcida.', personality: 'Bienintencionado, débil ante la presión.',
    wants: 'Que alguien resuelva lo de los pozos y los bandidos sin gastar.', secret: 'Firmó un contrato con la Liga vendiendo la cosecha futura a precio fijo, a cambio de un préstamo.',
    startingAttitude: 20 },
  { id: 'hermana-ilse', name: 'Hermana Ilse', race: 'humano', role: 'Druida del templo de Tharion', locationId: 'ravenbrook',
    publicDesc: 'Mujer de pelo gris con las manos manchadas de tierra.', personality: 'Directa, desconfía de la magia arcana.',
    wants: 'Saber por qué el agua enferma.', secret: 'Sospecha de Thar-Ven pero el Círculo Arcano la amenazó para que callara.',
    startingAttitude: 0, merchant: { shopType: 'alquimia', stock: ['hierba-plata', 'raiz-amarga', 'antidoto', 'vendas', 'kit-herborista', 'frasco'] } },
  { id: 'garrick', name: 'Garrick Pellar', race: 'humano', role: 'Herrero', locationId: 'ravenbrook',
    publicDesc: 'Grandullón con un brazo quemado.', personality: 'Parco, honrado.', wants: 'Hierro barato de Kar-Dum.', secret: 'Su hijo se unió a los bandidos de Mara.',
    startingAttitude: 0, merchant: { shopType: 'armas', stock: ['daga', 'espada-corta', 'maza', 'escudo', 'cuero', 'baculo'] } },
  { id: 'maestre-odo', name: 'Maestre Odo Brask', race: 'humano', role: 'Maestre del Gremio de Aventureros', locationId: 'aldoria', faction: 'gremio',
    publicDesc: 'Antiguo aventurero tuerto con una pierna de madera.', personality: 'Campechano, codicioso.', wants: 'Contratos lucrativos en Thar-Ven.',
    secret: 'Vende mapas de ruinas a la Liga Mercantil.', startingAttitude: 10 },
  { id: 'archimaga-sefa', name: 'Archimaga Sefa Ornell', race: 'gnomo', role: 'Rectora de la Academia del Círculo Arcano', locationId: 'aldoria', faction: 'circulo',
    publicDesc: 'Gnoma diminuta de pelo azul eléctrico y anteojos de cristal de eco.', personality: 'Brillante, fría, obsesionada con Thar-Ven.',
    wants: 'Estudiar Thar-Ven antes que nadie.', secret: 'Sabe que Thar-Ven absorbe magia arcana y ocultó al rey que un aprendiz desapareció allí.',
    startingAttitude: -5, merchant: { shopType: 'magia', stock: ['pocion-mana', 'grimorio', 'frasco', 'cristal-eco'] } },
  { id: 'comendador-hal', name: 'Comendador Hal Dorne', race: 'humano', role: 'Comendador de la Orden del Alba', locationId: 'aldoria', faction: 'alba',
    publicDesc: 'Caballero canoso de armadura blanca impecable.', personality: 'Íntegro pero inflexible.', wants: 'Limpiar Silvaran de "brujería".',
    secret: 'Su segundo, Ser Vance, pertenece a los Ardientes.', startingAttitude: 5,
    merchant: { shopType: 'general', stock: ['agua-bendita', 'pocion-curacion', 'vendas', 'simbolo-sagrado'] } },
  { id: 'aelis', name: 'Princesa Aelis Valdor', race: 'humano', role: 'Heredera de Valdoria', locationId: 'aldoria', faction: 'valdoria',
    publicDesc: 'Joven de 17 años con mirada inteligente y ojeras de no dormir.', personality: 'Curiosa, desconfiada de la corte.', wants: 'Gobernar sin ser un títere.',
    secret: 'Sospecha que alguien envenena lentamente a su padre.', startingAttitude: 0 },
  { id: 'mercader-tobin', name: 'Tobin Arcilla', race: 'enano', role: 'Mercader de armas y armaduras', locationId: 'aldoria',
    publicDesc: 'Enano elegante con barba perfumada.', personality: 'Charlatán, justo en los tratos.', wants: 'Expandirse a Meridia.', secret: 'Paga protección a la Hermandad del Velo.',
    startingAttitude: 5, merchant: { shopType: 'armas', stock: ['espada-larga', 'hacha-guerra', 'arco-corto', 'arco-largo', 'cuero-tachonado', 'cota-malla', 'cota-escamas', 'escudo', 'daga'] } },
  { id: 'thane-brunna', name: 'Thane Brunna Martillo-Gris', race: 'enano', role: 'Señora de Kar-Dum', locationId: 'kar-dum', faction: 'ironhold',
    publicDesc: 'Enana de barba blanca trenzada con anillos de cobre.', personality: 'Severa, justa, cargada de culpa.', wants: 'Saber qué ocurrió en la Galería Sellada.',
    secret: 'Su padre ordenó sellar la galería con mineros aún dentro.', startingAttitude: 0 },
  { id: 'forjador-kell', name: 'Kell Ascuarroja', race: 'enano', role: 'Maestro forjador', locationId: 'kar-dum', faction: 'ironhold',
    publicDesc: 'Enano sin cejas (quemadas) y risa estruendosa.', personality: 'Orgulloso de su trabajo.', wants: 'Mithral de la galería.', secret: 'Tiene un mapa parcial de la galería.',
    startingAttitude: 10, merchant: { shopType: 'armas', stock: ['hacha-guerra', 'espada-larga', 'maza', 'cota-malla', 'cota-escamas', 'escudo', 'lingote-hierro'] } },
  { id: 'leñador-bram', name: 'Bram el Tuerto', race: 'humano', role: 'Leñador furtivo', locationId: 'silvaran',
    publicDesc: 'Hombre rudo con un hacha nueva y cara.', personality: 'Asustado, pendenciero.', wants: 'Cobrar y salir del bosque.',
    secret: 'Fue él quien hirió el Árbol Madre y robó la Semilla por encargo de un factor de la Liga (Orsolya).', startingAttitude: -10 },
  { id: 'factor-orsolya', name: 'Factor Orsolya Venn', race: 'humano', role: 'Factor de la Liga Mercantil', locationId: 'meridia', faction: 'liga',
    publicDesc: 'Mujer elegante con guantes de terciopelo y libro de cuentas.', personality: 'Encantadora, despiadada en los negocios.', wants: 'Controlar el grano de Valdoria y la madera de Silvaran.',
    secret: 'Tiene la Semilla del Árbol Madre en su caja fuerte; quiere venderla a Nyméria.', startingAttitude: 5,
    merchant: { shopType: 'puerto', stock: ['pocion-curacion', 'antidoto', 'frasco', 'cuerda', 'racion', 'cuero', 'arco-corto'] } },
  { id: 'capitan-grosh', name: 'Capitán Grosh Media-Oreja', race: 'orco', role: 'Capitán del "Lanza de Estepa"', locationId: 'meridia', faction: 'drakmor',
    publicDesc: 'Orco enorme con pendientes de oro y gafas de lectura.', personality: 'Culto, irónico, harto de prejuicios.', wants: 'Un puerto franco para Drakmor.',
    secret: 'Es enviado secreto de la Gran Voz Mharga para negociar con Valdoria.', startingAttitude: 0 },
];

export const WORLD_EVENTS: WorldEvent[] = [
  { id: 'we-aranceles', day: 4, title: 'Aranceles imperiales', region: 'valdoria', public: true,
    text: 'El Imperio de Valtherion sube los aranceles al hierro. Los precios de las armas suben en Aldoria.',
    priceShift: { locationId: 'aldoria', key: 'arma', mult: 1.2 } },
  { id: 'we-temblor', day: 6, title: 'Temblor en Thar-Ven', region: 'valdoria', public: true,
    text: 'Un temblor sacude el sur del reino. En Ravenbrook dos pozos más se vuelven amargos.' },
  { id: 'we-rey', day: 9, title: 'El rey empeora', region: 'valdoria', public: true,
    text: 'Se rumorea que el rey Edric no se levanta de la cama. La corte se divide.' },
  { id: 'we-alba', day: 12, title: 'La Orden marcha', region: 'valdoria', public: true,
    text: 'Una columna de la Orden del Alba parte hacia Silvaran "para proteger a los leñadores".' },
  { id: 'we-grano', day: 15, title: 'Escasez de grano', region: 'valdoria', public: true,
    text: 'El pan duplica su precio en Ravenbrook. La Liga dice que la cosecha fue mala.',
    priceShift: { locationId: 'ravenbrook', key: 'consumible', mult: 1.6 } },
  { id: 'we-silencio', day: 20, title: 'El zumbido calla', region: 'valdoria', public: true,
    text: 'Durante una noche entera, el zumbido de Thar-Ven se detiene. Los perros de todo el reino aúllan.' },
];

export const locationById = (id: string) => LOCATIONS.find(l => l.id === id);
export const npcById = (id: string) => NPCS.find(n => n.id === id);
