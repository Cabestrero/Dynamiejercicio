import type { CompanionDef, Quest } from './types';

// Las misiones tienen etapas con transiciones permitidas. El DM sólo puede proponer avanzar a una etapa
// listada en `next` de la etapa actual: el motor rechaza cualquier otro salto.
export const QUESTS: Quest[] = [
  {
    id: 'q-pozos', name: 'El agua amarga', giver: 'alcalde-pib', locationId: 'ravenbrook',
    summary: 'Los pozos de Ravenbrook se vuelven amargos. El alcalde busca a alguien que averigüe la causa.',
    stages: [
      { id: 'inicio', text: 'Averigua por qué el agua de Ravenbrook se vuelve amarga.', next: ['pozo-investigado', 'ilse-habla'] },
      { id: 'ilse-habla', text: 'La hermana Ilse sospecha de Thar-Ven, pero alguien la ha amenazado.', next: ['pozo-investigado', 'thar-ven-pista'] },
      { id: 'pozo-investigado', text: 'Hay piedra Vhal en el fondo del pozo mayor. El agua viene de Thar-Ven.', next: ['thar-ven-pista'], xp: 100 },
      { id: 'thar-ven-pista', text: 'Explora las Ruinas de Thar-Ven para hallar el origen.', next: ['camara-hallada', 'informe-alcalde'] },
      { id: 'informe-alcalde', text: 'Has informado al alcalde. Ravenbrook decide cómo actuar.', end: 'alternativo', xp: 150 },
      { id: 'camara-hallada', text: 'Has encontrado la Cámara de la Frase Inacabada.', next: ['resuelto', 'empeorado'], xp: 200 },
      { id: 'resuelto', text: 'El zumbido se calma y el agua mejora… por ahora.', end: 'exito', xp: 400 },
      { id: 'empeorado', text: 'Algo en la cámara respondió. El agua empeora y el temblor crece.', end: 'fracaso', xp: 150 },
    ],
    dmNotes: 'Múltiples soluciones: investigar el pozo, hablar con Ilse, presionar al Círculo Arcano, o bajar a la cámara. La causa última (el despertar Vhal) NO se resuelve aquí: sólo se calma o empeora. Fracasar abre la misión del Círculo y el interés imperial.',
  },
  {
    id: 'q-hoz', name: 'La Hoz del Camino Real', giver: 'maestre-odo', locationId: 'aldoria',
    summary: 'El Gremio paga 50 oros por acabar con la banda de Mara Hoz, que asalta caravanas de la Liga.',
    stages: [
      { id: 'inicio', text: 'Encuentra la guarida de la banda de Mara Hoz.', next: ['guarida-hallada'] },
      { id: 'guarida-hallada', text: 'Has encontrado la guarida. Hay familias, no sólo guerreros.', next: ['mara-muerta', 'mara-pacto', 'mara-entregada', 'almacen-revelado'], xp: 100 },
      { id: 'almacen-revelado', text: 'La banda roba grano que la Liga acapara en Meridia.', next: ['mara-pacto', 'mara-entregada', 'mara-muerta'], xp: 100 },
      { id: 'mara-muerta', text: 'Mara Hoz ha muerto. El Gremio paga; Ravenbrook guarda silencio.', end: 'exito', xp: 300 },
      { id: 'mara-entregada', text: 'Entregaste a Mara viva a la justicia real.', end: 'exito', xp: 350 },
      { id: 'mara-pacto', text: 'Pactaste con Mara. El Gremio no cobra… y la Liga se entera.', end: 'alternativo', xp: 350 },
    ],
    dmNotes: 'Mara puede pactar si se le ofrece algo contra la Liga (pruebas del almacén 7). Matarla enfada a Nessa y al Velo; pactar enfada al Gremio y la Liga. El hijo de Garrick está en la banda.',
  },
  {
    id: 'q-semilla', name: 'La Semilla del Árbol Madre', locationId: 'silvaran',
    summary: 'Alguien hirió el Árbol Madre de Silvaran y robó su Semilla. El bosque enferma.',
    stages: [
      { id: 'inicio', text: 'Descubre quién hirió el Árbol Madre.', next: ['bram-confiesa', 'nimhael'] },
      { id: 'nimhael', text: 'Nimhael exige la Semilla de vuelta antes de la luna llena (día 18).', next: ['bram-confiesa', 'semilla-recuperada'] },
      { id: 'bram-confiesa', text: 'Bram confiesa: lo contrató la factor Orsolya, de la Liga.', next: ['semilla-recuperada', 'semilla-vendida'], xp: 100 },
      { id: 'semilla-recuperada', text: 'Tienes la Semilla.', next: ['semilla-devuelta', 'semilla-vendida'], xp: 150 },
      { id: 'semilla-devuelta', text: 'Devolviste la Semilla. Silvaran te reconoce como amigo.', end: 'exito', xp: 500 },
      { id: 'semilla-vendida', text: 'La Semilla fue vendida. El bosque se vuelve hostil.', end: 'fracaso', xp: 100 },
    ],
    dmNotes: 'La Semilla está en la caja fuerte de Orsolya en Meridia (robo, engaño, compra o chantaje con el almacén 7). Si pasa el día 18 sin devolverla, Nimhael ataca la Orden del Alba que llega el día 12.',
  },
  {
    id: 'q-galeria', name: 'La Galería Sellada', giver: 'thane-brunna', locationId: 'kar-dum',
    summary: 'La thane Brunna quiere saber qué ocurrió en la galería sellada hace un siglo.',
    stages: [
      { id: 'inicio', text: 'Consigue acceso a la Galería Sellada.', next: ['dentro'] },
      { id: 'dentro', text: 'Estás dentro. Hay huesos enanos… y piedra Vhal.', next: ['verdad', 'huida'], xp: 150 },
      { id: 'verdad', text: 'Descubriste la verdad: sellaron la galería con mineros vivos al oír "la voz".', end: 'exito', xp: 400 },
      { id: 'huida', text: 'Saliste huyendo. Algo despertó.', end: 'fracaso', xp: 100 },
    ],
    dmNotes: 'Conecta con Thar-Ven: la misma frase inacabada. La verdad avergüenza a Brunna; revelarla públicamente cambia la política de Kar-Dum.',
  },
  {
    id: 'q-dagna', name: 'Deuda de piedra', locationId: 'kar-dum', personal: 'dagna',
    summary: 'Dagna busca el nombre de su abuelo, uno de los mineros de la Galería Sellada.',
    stages: [
      { id: 'inicio', text: 'Ayuda a Dagna a encontrar a su abuelo en la Galería.', next: ['hallado'] },
      { id: 'hallado', text: 'Encontrasteis su placa de minero.', end: 'exito', xp: 250 },
    ],
    dmNotes: 'Si Brunna oculta la verdad, Dagna puede romper con su clan.',
  },
  {
    id: 'q-ilwen', name: 'Hojas caídas', locationId: 'silvaran', personal: 'ilwen',
    summary: 'Ilwen quiere impedir que la Orden del Alba entre en Silvaran.',
    stages: [
      { id: 'inicio', text: 'Detén o desvía la marcha de la Orden del Alba.', next: ['hecho', 'fallado'] },
      { id: 'hecho', text: 'La Orden no entró en Silvaran.', end: 'exito', xp: 300 },
      { id: 'fallado', text: 'La Orden entró en Silvaran.', end: 'fracaso', xp: 50 },
    ],
    dmNotes: 'Soluciones: convencer a Hal Dorne, desenmascarar a Ser Vance, pacto con Nimhael, o resolver la Semilla antes.',
  },
  {
    id: 'q-mirela', name: 'El precio de un nombre', locationId: 'meridia', personal: 'mirela',
    summary: 'Mirela debe un favor a la Hermandad del Velo y quiere saldarlo sin traicionar a nadie.',
    stages: [
      { id: 'inicio', text: 'Ayuda a Mirela a saldar su deuda con el Velo.', next: ['saldada', 'traicion'] },
      { id: 'saldada', text: 'La deuda de Mirela está saldada.', end: 'exito', xp: 250 },
      { id: 'traicion', text: 'Mirela traicionó al Velo para salvarte.', end: 'alternativo', xp: 250 },
    ],
    dmNotes: 'El Velo quiere los libros de cuentas de Orsolya. Conecta con la Semilla y el grano.',
  },
  {
    id: 'q-corvin', name: 'El aprendiz desaparecido', locationId: 'aldoria', personal: 'corvin',
    summary: 'Corvin busca a su compañera de academia, desaparecida en Thar-Ven.',
    stages: [
      { id: 'inicio', text: 'Averigua qué le ocurrió a Liane, aprendiz del Círculo.', next: ['rastro', 'sefa-confiesa'] },
      { id: 'sefa-confiesa', text: 'La archimaga Sefa admite que envió a Liane a Thar-Ven.', next: ['rastro'], xp: 100 },
      { id: 'rastro', text: 'Hallasteis el diario de Liane en Thar-Ven.', end: 'exito', xp: 300 },
    ],
    dmNotes: 'Liane no está muerta "del todo": su voz es uno de los Ecos Vhal. Mantener el misterio.',
  },
];

export const COMPANIONS: CompanionDef[] = [
  {
    id: 'dagna', name: 'Dagna Pedraluz', race: 'enano', classId: 'guerrero', level: 2, locationId: 'kar-dum',
    history: 'Guardia de las puertas de Kar-Dum. Su abuelo fue uno de los mineros "perdidos en el Derrumbe".',
    personality: 'Leal, terca, humor seco, cumple su palabra a rajatabla.', goals: 'Saber la verdad sobre su abuelo y honrar su nombre.',
    abilities: { FUE: 16, DES: 11, CON: 16, INT: 10, SAB: 12, CAR: 9 },
    likes: ['honestidad', 'valor', 'cumplir-promesa', 'proteger-debiles'], dislikes: ['mentira', 'traicion', 'cobardia', 'robo'],
    recruit: { skill: 'persuasion', dc: 12, condition: 'Prometer ayudarla con la Galería Sellada, o tener reputación ≥ 10 con Ironhold.' },
    leaveBelow: -40, personalQuest: 'q-dagna', relationships: { ilwen: 'Desconfianza ancestral que puede convertirse en respeto', mirela: 'No soporta a los ladrones', corvin: 'Le hace gracia su torpeza' },
    weapon: 'hacha-guerra', armor: 'cota-escamas', portrait: { skin: '#c98d6b', hair: '#8a3b1e', accent: '#7a7f8a' },
  },
  {
    id: 'ilwen', name: 'Ilwen Sauceoscuro', race: 'elfo', classId: 'explorador', level: 2, locationId: 'silvaran',
    history: 'Elfa de 190 años nacida en Silvaran tras su caída. Rechazó volver a Arvandor y vigila el bosque sola.',
    personality: 'Reservada, irónica, profundamente compasiva con los animales; impaciente con los humanos.', goals: 'Proteger Silvaran; que Arvandor deje de ignorarlo.',
    abilities: { FUE: 11, DES: 17, CON: 12, INT: 12, SAB: 15, CAR: 10 },
    likes: ['naturaleza', 'piedad', 'astucia', 'proteger-debiles'], dislikes: ['crueldad', 'tala', 'nigromancia', 'fanatismo'],
    recruit: { skill: 'naturaleza', dc: 13, condition: 'Demostrar respeto por el bosque o ayudar con la Semilla.' },
    leaveBelow: -35, personalQuest: 'q-ilwen', relationships: { dagna: 'Prejuicio mutuo', mirela: 'Simpatía de forasteras', corvin: 'Lo considera un niño' },
    weapon: 'arco-largo', armor: 'cuero', portrait: { skin: '#e8d2b8', hair: '#2c3b2a', accent: '#3f6b3a' },
  },
  {
    id: 'mirela', name: 'Mirela Tres-Inviernos', race: 'tiefling', classId: 'picaro', level: 2, locationId: 'meridia',
    history: 'Creció en los muelles de Meridia. Debe la vida (y un favor) a la Hermandad del Velo.',
    personality: 'Ingeniosa, cínica en apariencia, ferozmente leal a quien se gana su confianza.', goals: 'Ser libre de deudas y abrir una librería.',
    abilities: { FUE: 9, DES: 17, CON: 12, INT: 13, SAB: 11, CAR: 15 },
    likes: ['astucia', 'libertad', 'humor', 'desafiar-poderosos'], dislikes: ['fanatismo', 'crueldad', 'obediencia-ciega', 'prejuicio'],
    recruit: { skill: 'engano', dc: 12, condition: 'Impresionarla con astucia o pagar 20 oros.' },
    leaveBelow: -30, personalQuest: 'q-mirela', relationships: { dagna: 'Le encanta provocarla', ilwen: 'Afinidad', corvin: 'Coqueteo burlón' },
    weapon: 'espada-corta', armor: 'cuero', portrait: { skin: '#a5485a', hair: '#1b1420', accent: '#c9a227' },
  },
  {
    id: 'corvin', name: 'Corvin Ashby', race: 'humano', classId: 'hechicero', level: 1, locationId: 'aldoria',
    history: 'Aprendiz del Círculo Arcano, expulsado por preguntar demasiado sobre Thar-Ven.',
    personality: 'Entusiasta, torpe socialmente, valiente a destiempo.', goals: 'Encontrar a Liane y probar que el Círculo miente.',
    abilities: { FUE: 8, DES: 13, CON: 12, INT: 16, SAB: 11, CAR: 12 },
    likes: ['conocimiento', 'honestidad', 'desafiar-poderosos', 'piedad'], dislikes: ['crueldad', 'ignorancia', 'robo', 'mentira'],
    recruit: { skill: 'arcanos', dc: 10, condition: 'Mostrar interés por Thar-Ven.' },
    leaveBelow: -45, personalQuest: 'q-corvin', relationships: { dagna: 'La admira', ilwen: 'Intimidado', mirela: 'Nervioso' },
    weapon: 'baculo', armor: 'ropa-acolchada', portrait: { skin: '#e6c3a1', hair: '#6b4a2b', accent: '#3a4f8a' },
  },
];

export const DECISION_TAGS = [
  'honestidad', 'mentira', 'valor', 'cobardia', 'piedad', 'crueldad', 'robo', 'traicion', 'cumplir-promesa',
  'proteger-debiles', 'naturaleza', 'tala', 'nigromancia', 'fanatismo', 'astucia', 'libertad', 'humor',
  'desafiar-poderosos', 'obediencia-ciega', 'prejuicio', 'conocimiento', 'ignorancia',
] as const;

export const questById = (id: string) => QUESTS.find(q => q.id === id);
export const companionById = (id: string) => COMPANIONS.find(c => c.id === id);
