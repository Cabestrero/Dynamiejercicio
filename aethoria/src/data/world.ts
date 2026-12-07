import type { Continent, Era } from './types';

// ===================== CONTINENTES =====================
export const CONTINENTS: Continent[] = [
  {
    id: 'eldoria', name: 'Eldoria', climate: 'Templado, lluvioso en el oeste, seco tras las Montañas de Drakhar',
    summary: 'Centro político y comercial del mundo conocido. Reinos humanos, bosques élficos, ciudades libres, gremios y universidades de magia conviven en un equilibrio frágil heredado de la Guerra de las Coronas.',
    traits: ['Reinos humanos', 'Territorios élficos', 'Ciudades independientes', 'Bosques extensos', 'Castillos', 'Gremios', 'Universidades de magia'],
    knownPlaces: ['Valtherion', 'Arvandor', 'Ironhold', 'Liria', 'Bosque de Elarion', 'Montañas de Drakhar', 'Valdoria'],
    mapShape: 'M300,170 L380,130 L470,140 L520,190 L510,270 L470,330 L390,350 L320,320 L280,260 Z', mapLabel: [400, 240],
  },
  {
    id: 'drakmor', name: 'Drakmor', climate: 'Extremo: estepas ventosas, volcanes activos y bosques primigenios',
    summary: 'Continente de territorios salvajes al este. Clanes orcos confederados, llanuras inmensas, montañas volcánicas, ruinas de imperios caídos y los dominios de varios dragones antiguos.',
    traits: ['Clanes orcos', 'Montañas volcánicas', 'Llanuras', 'Bosques primitivos', 'Ruinas antiguas', 'Territorios de dragones'],
    knownPlaces: ['Gharak-Tor', 'Estepa de Ulmog', 'Cumbres Ígneas', 'Bosque de los Colmillos'],
    secret: 'La dragona Ysvarith la Cenicienta mantiene un pacto secreto con tres clanes: protege sus pastos a cambio de tributo y de que nadie excave en las Cumbres Ígneas, donde duerme algo que ella teme.',
    mapShape: 'M600,120 L700,90 L800,120 L840,200 L810,290 L720,320 L640,280 L590,200 Z', mapLabel: [715, 205],
  },
  {
    id: 'nymeria', name: 'Nyméria', climate: 'Insular y brumoso; auroras arcanas sobre los cristales',
    summary: 'Archipiélago-continente al norte, hogar del conocimiento mágico. Academias, torres de hechiceros, bibliotecas milenarias y campos de cristales que amplifican la magia.',
    traits: ['Academias arcanas', 'Torres de hechiceros', 'Bibliotecas milenarias', 'Cristales mágicos', 'Lugares de poder'],
    knownPlaces: ['Sareth Vael (Academia Mayor)', 'Biblioteca de los Mil Ecos', 'Campos de Cristal de Ithen'],
    secret: 'Las bibliotecas guardan un índice incompleto: varios volúmenes sobre el Primer Silencio fueron retirados hace tres siglos por orden del Consejo de Torres, que teme lo que la magia pueda despertar en Vhal\'Tharen.',
    mapShape: 'M380,40 L450,25 L540,40 L560,80 L500,100 L420,95 L370,75 Z M580,55 L620,50 L630,75 L595,85 Z', mapLabel: [465, 65],
  },
  {
    id: 'kharzun', name: 'Kharzun', climate: 'Desértico, con oasis y estaciones de tormentas de arena',
    summary: 'Continente meridional de desiertos. Imperios desérticos, ciudades caravaneras ricas, oasis sagrados y templos enterrados por la arena.',
    traits: ['Imperios desérticos', 'Ciudades comerciales', 'Oasis', 'Caravanas', 'Templos enterrados', 'Criaturas del desierto'],
    knownPlaces: ['Qar-Ashen', 'Oasis de Lumeh', 'Mar de Dunas Rojas'],
    mapShape: 'M330,410 L450,390 L560,410 L600,470 L540,540 L420,560 L340,520 L310,460 Z', mapLabel: [455, 475],
  },
  {
    id: 'vhaltharen', name: "Vhal'Tharen", climate: 'Desconocido. Los marineros hablan de nieblas que no se mueven con el viento',
    summary: 'El continente olvidado, al oeste del mar Callado. Ruinas gigantescas de una cultura anterior a todas las razas actuales. Casi nadie ha vuelto de sus costas para contarlo.',
    traits: ['Civilizaciones desaparecidas', 'Ruinas gigantescas', 'Lugares desconocidos', 'Misterios históricos', 'Restos de una cultura anterior'],
    knownPlaces: [],
    secret: 'Allí vivieron los Vhal, constructores anteriores a las razas actuales. El "Primer Silencio" fue el momento en que su civilización entera dejó de existir en una sola noche. El DM NO debe revelar la causa: el canon la deja abierta deliberadamente. Pistas permitidas: los Vhal no murieron como mueren los mortales; sus ruinas "escuchan"; Thar-Ven en Valdoria es una de sus avanzadas.',
    mapShape: 'M40,200 L130,160 L200,190 L210,290 L170,380 L80,400 L30,320 Z', mapLabel: [120, 280],
  },
];

// ===================== HISTORIA: CINCO ERAS =====================
// Cronología: "A.F." = Antes de la Fragmentación; "D.F." = Después de la Fragmentación (año actual 412 D.F.)
export const CURRENT_YEAR = '412 D.F.';

export const ERAS: Era[] = [
  {
    id: 'primordial', order: 1, name: 'Era Primordial', span: '¿? — c. 6000 A.F.',
    summary: 'Antes de las razas actuales, los Vhal levantaron ciudades de piedra cantante en todos los continentes. Los dioses caminaban cerca del mundo. Termina con el Primer Silencio.',
    events: [
      { year: '¿?', text: 'Los Vhal construyen las ciudades de piedra cantante y las "Agujas" que unen los cinco continentes.' },
      { year: '¿?', text: 'Los dragones más antiguos despiertan en las montañas de Drakmor y Eldoria.' },
      { year: 'c. 6000 A.F.', text: 'El Primer Silencio: en una sola noche, todos los Vhal desaparecen. Sus ciudades quedan intactas y vacías.' },
    ],
    figures: [{ name: 'La Voz de las Agujas', role: 'Título que aparece grabado en ruinas Vhal; se desconoce si era persona, cargo o entidad' }],
    conflicts: ['Desconocidos. Las inscripciones Vhal no mencionan guerras.'],
    legacy: 'Las ruinas Vhal están en todas partes. Muchos magos creen que la magia actual es "el eco" de lo que los Vhal usaban. Su desaparición es el gran misterio del mundo.',
  },
  {
    id: 'primeros-reinos', order: 2, name: 'Era de los Primeros Reinos', span: 'c. 6000 — 3200 A.F.',
    summary: 'Elfos, enanos y los primeros clanes humanos y orcos ocupan el vacío. Nacen las primeras religiones organizadas y los pactos con los dragones.',
    events: [
      { year: 'c. 5800 A.F.', text: 'Los elfos fundan Arvandor en el Bosque de Elarion, sobre una ciudad Vhal cubierta por raíces.' },
      { year: 'c. 5100 A.F.', text: 'Los enanos tallan Ironhold y la primera fortaleza de Kar-Dum. Se consagra la primera forja a Dhoram.' },
      { year: 'c. 4400 A.F.', text: 'Pacto de Ceniza: los clanes orcos de Drakmor y la dragona Ysvarith acuerdan no invadirse.' },
      { year: 'c. 3600 A.F.', text: 'La Primera Academia de Nyméria se funda en Sareth Vael.' },
    ],
    figures: [
      { name: 'Aelindra Primera Hoja', role: 'Reina fundadora de Arvandor' },
      { name: 'Borin Mazalumbre', role: 'Primer Maestro Forjador de Ironhold' },
      { name: 'Ugrah la Que Habla con Fuego', role: 'Chamana orca del Pacto de Ceniza' },
    ],
    conflicts: ['Guerra de las Raíces (elfos contra enanos por la tala de Elarion)', 'Primeras cacerías de dragones'],
    legacy: 'La desconfianza entre Arvandor e Ironhold nace aquí. Los orcos de Drakmor recuerdan que fueron ellos, no los "civilizados", quienes hicieron la paz con los dragones.',
  },
  {
    id: 'grandes-imperios', order: 3, name: 'Era de los Grandes Imperios', span: '3200 — 640 A.F.',
    summary: 'Surgen imperios humanos y desérticos que dominan continentes enteros. La magia se institucionaliza. Kharzun y Valtherion se disputan el comercio del mundo.',
    events: [
      { year: '3200 A.F.', text: 'Fundación del Imperio de Valtherion por Aldric el Unificador.' },
      { year: '2700 A.F.', text: 'El Imperio Solar de Kharzun alcanza su cénit; se construyen los templos que hoy están enterrados.' },
      { year: '1900 A.F.', text: 'Valtherion conquista las costas de Liria; los medianos y humanos lirianos son súbditos durante siglos.' },
      { year: '1200 A.F.', text: 'Cisma de la Luna: el culto de Selendra se divide entre los que guardan secretos y los que los venden.' },
      { year: '800 A.F.', text: 'Los Tieflings aparecen en número tras el fallido Rito de las Mil Puertas en Nyméria.' },
    ],
    figures: [
      { name: 'Aldric el Unificador', role: 'Primer emperador de Valtherion' },
      { name: 'Sahira IV', role: 'Emperatriz Solar de Kharzun' },
      { name: 'Ezekar Vel', role: 'Archimago del Rito de las Mil Puertas' },
    ],
    conflicts: ['Guerras del Estrecho (Valtherion contra Kharzun)', 'Sometimiento de Liria', 'Persecución de los tieflings'],
    legacy: 'Liria nunca ha perdonado la ocupación. Los tieflings arrastran un estigma injusto. La institucionalización de la magia crea el Círculo Arcano.',
  },
  {
    id: 'guerra-coronas', order: 4, name: 'Guerra de las Coronas', span: '640 A.F. — 0',
    summary: 'A la muerte del emperador Corvan III sin heredero claro, cinco pretendientes reclaman la corona de Valtherion. La guerra arrastra a todas las potencias durante seis siglos de conflictos intermitentes.',
    events: [
      { year: '640 A.F.', text: 'Muere Corvan III. Cinco casas reclaman el trono.' },
      { year: '512 A.F.', text: 'Arvandor cierra sus fronteras y retira su apoyo a todas las casas.' },
      { year: '301 A.F.', text: 'Batalla del Vado Rojo: el Dragón Rojo Vharkas arrasa los dos ejércitos y desaparece en las Montañas de Drakhar.' },
      { year: '88 A.F.', text: 'Liria se subleva y proclama sus Ciudades Libres.' },
      { year: '0', text: 'Tratado de Aldoria: el Imperio reconoce la independencia de reinos y ciudades. Comienza la Fragmentación.' },
    ],
    figures: [
      { name: 'Corvan III', role: 'Último emperador indiscutido' },
      { name: 'Merel de Liria', role: 'Líder de la rebelión liriana' },
      { name: 'Vharkas', role: 'Dragón rojo que puso fin al Vado Rojo' },
      { name: 'Casa Valdor', role: 'Casa que obtuvo el reino de Valdoria en el tratado' },
    ],
    conflicts: ['Las cinco casas pretendientes', 'Rebelión de Liria', 'Intervención de Vharkas'],
    legacy: 'Del tratado nace el reino de Valdoria, vasallo nominal del Imperio pero celoso de su autonomía. El Imperio aún sueña con la reunificación.',
  },
  {
    id: 'reinos-fragmentados', order: 5, name: 'Era de los Reinos Fragmentados', span: '0 — 412 D.F. (actualidad)',
    summary: 'Un mundo de reinos, ciudades libres, clanes y gremios. El comercio crece, las organizaciones independientes ganan poder y las ruinas Vhal empiezan a "despertar".',
    events: [
      { year: '57 D.F.', text: 'Fundación del Gremio de Aventureros en Aldoria.' },
      { year: '203 D.F.', text: 'La Liga Mercantil obtiene el monopolio del puerto de Meridia.' },
      { year: '366 D.F.', text: 'Confederación de Drakmor: los clanes orcos se unen bajo un Consejo de Hogueras.' },
      { year: '409 D.F.', text: 'Primeros temblores en las Ruinas de Thar-Ven. Los pozos de Ravenbrook se vuelven amargos.' },
      { year: '412 D.F.', text: 'Presente. El rey Edric Valdor está enfermo y su heredera es joven. Varias potencias vigilan Valdoria.' },
    ],
    figures: [
      { name: 'Edric Valdor', role: 'Rey de Valdoria, enfermo' },
      { name: 'Princesa Aelis Valdor', role: 'Heredera, 17 años' },
      { name: 'Emperador Lucan VII', role: 'Emperador de Valtherion' },
    ],
    conflicts: ['Sucesión de Valdoria', 'Tensión Imperio–Liria', 'Despertar de ruinas Vhal'],
    legacy: 'Es el momento del jugador. Nada está decidido.',
  },
];

export const PRIMER_SILENCIO_PUBLIC =
  'El Primer Silencio es el nombre que los eruditos dan a la desaparición de los Vhal. Nadie sabe qué ocurrió.';
