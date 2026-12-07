import type { MagicDiscipline, Spell } from './types';

export const DISCIPLINES: MagicDiscipline[] = [
  {
    id: 'elemental', name: 'Elemental', source: 'Manipulación de fuego, agua, aire y tierra presentes en el entorno.',
    requirements: 'INT o CAR 13+. Entrenamiento en academia o tutor.', costs: 'Maná; los hechizos de fuego en lugares secos pueden propagarse.',
    specializations: ['Piromancia', 'Criomancia', 'Tempestad', 'Geomancia'],
    limitations: 'Necesita el elemento cerca para hechizos superiores (no hay hielo sin humedad).',
    progression: 'Nivel 1: chispas y ráfagas. Nivel 3: proyectiles. Nivel 5: áreas. Nivel 9+: tormentas (requiere ritual).',
    interactions: 'El agua anula fuego; la Ilusión puede ocultar el origen; la Natural se resiente con fuego.',
    perception: 'La más común y temida. Bien vista en el ejército.',
  },
  {
    id: 'arcana', name: 'Arcana', source: 'Estructuras abstractas del "eco" Vhal: fuerza pura, sellos y runas.',
    requirements: 'INT 14+. Estudio formal (Círculo Arcano o academias de Nyméria).', costs: 'Maná elevado; componentes de cristal para sellos.',
    specializations: ['Abjuración', 'Encantamiento de objetos', 'Runas', 'Transposición'],
    limitations: 'Lenta de aprender; casi inútil sin estudio previo del objetivo.',
    progression: 'Nivel 1: proyectil arcano, escudo. Nivel 3: sellos. Nivel 5: contrahechizo. Nivel 7+: portales (ritual, consecuencias).',
    interactions: 'Puede disipar cualquier otra disciplina; las ruinas Vhal la amplifican… o la devoran.',
    perception: 'Prestigiosa, elitista, regulada por el Círculo Arcano.',
  },
  {
    id: 'natural', name: 'Natural', source: 'La vida de Tharion: plantas, bestias, estaciones.',
    requirements: 'SAB 13+. Vínculo con un lugar o un círculo druídico.', costs: 'Maná; requiere naturaleza viva (penalizada en ciudades).',
    specializations: ['Druidismo', 'Herbalismo', 'Cambio de forma', 'Clima'],
    limitations: '-2 a pruebas de lanzamiento en ciudades o bajo tierra.',
    progression: 'Nivel 1: enredaderas, curación menor. Nivel 3: hablar con bestias. Nivel 5: forma animal.',
    interactions: 'Choca con Nigromancia; refuerza Divina de Tharion.',
    perception: 'Respetada en el campo, mirada con sospecha en la corte.',
  },
  {
    id: 'divina', name: 'Divina', source: 'Fe y favor de una divinidad.',
    requirements: 'Votos ante un dios; SAB 13+. El dios puede retirar su favor.', costs: 'Maná (fe); los milagros mayores exigen penitencia o servicio.',
    specializations: ['Sanación', 'Protección', 'Castigo', 'Augurio'],
    limitations: 'Actuar contra los preceptos del dios puede anular hechizos (decisión del motor por reputación con la iglesia).',
    progression: 'Nivel 1: curar, bendecir. Nivel 3: castigo radiante. Nivel 5: restauración. Nivel 9+: resurrección (coste enorme).',
    interactions: 'Radiante contra no muertos; la Nigromancia la contrarresta.',
    perception: 'Venerada, aunque cada iglesia desconfía de las demás.',
  },
  {
    id: 'nigromancia', name: 'Nigromancia', source: 'El tránsito entre vida y muerte (dominio de Morrath).',
    requirements: 'INT 13+. Prohibida o regulada en casi toda Eldoria.', costs: 'Maná y vida propia para hechizos mayores; corrupción.',
    specializations: ['Necrosis', 'Animación', 'Comunión con muertos', 'Drenaje'],
    limitations: 'Usarla en público afecta a la reputación con la Orden del Alba y el Imperio.',
    progression: 'Nivel 1: toque gélido. Nivel 3: levantar esqueleto. Nivel 5: drenaje de vida.',
    interactions: 'Débil ante lo Radiante; potencia en ruinas y cementerios.',
    perception: 'Temida. Los sacerdotes de Morrath la distinguen de la "profanación".',
  },
  {
    id: 'ilusion', name: 'Ilusión', source: 'Percepciones, sueños y luz (afín a Selendra).',
    requirements: 'INT o CAR 13+.', costs: 'Maná bajo, concentración alta.',
    specializations: ['Engaño', 'Sombras', 'Sueños', 'Glamour'],
    limitations: 'Una prueba de Investigación con éxito revela la ilusión. No causa daño real salvo psíquico.',
    progression: 'Nivel 1: luces, disfraz menor. Nivel 3: imagen mayor, invisibilidad breve. Nivel 5: terror ilusorio.',
    interactions: 'La Arcana la disipa; inútil contra constructos sin mente.',
    perception: 'Popular en teatros y entre espías; ilegal en juicios.',
  },
];

export const SPELLS: Spell[] = [
  // Elemental
  { id: 'chispa', name: 'Chispa Ígnea', discipline: 'elemental', tier: 0, manaCost: 2, minLevel: 1, range: 'larga', combat: true, effect: { kind: 'damage', dice: '1d10', type: 'fuego' }, description: 'Lanza una chispa ardiente (ataque mágico).' },
  { id: 'escarcha', name: 'Rayo de Escarcha', discipline: 'elemental', tier: 1, manaCost: 4, minLevel: 1, range: 'larga', combat: true, effect: { kind: 'damage', dice: '2d6', type: 'frio', save: 'CON', status: 'congelado' }, description: 'Rayo helado que puede ralentizar.' },
  { id: 'bola-fuego', name: 'Esfera de Llamas', discipline: 'elemental', tier: 3, manaCost: 12, minLevel: 5, range: 'larga', combat: true, effect: { kind: 'damage', dice: '6d6', type: 'fuego', save: 'DES', area: true }, description: 'Explosión que afecta a todos los enemigos.', consequence: 'En bosques o graneros puede provocar un incendio (el DM debe narrarlo).' },
  // Arcana
  { id: 'proyectil', name: 'Proyectil Arcano', discipline: 'arcana', tier: 1, manaCost: 3, minLevel: 1, range: 'larga', combat: true, effect: { kind: 'damage', dice: '2d4+2', type: 'arcano' }, description: 'Dardo de fuerza que nunca falla.' },
  { id: 'escudo-arcano', name: 'Escudo Arcano', discipline: 'arcana', tier: 1, manaCost: 3, minLevel: 1, range: 'cuerpo', combat: true, effect: { kind: 'status', status: 'protegido', turns: 2 }, description: '+3 a la defensa durante 2 turnos.' },
  { id: 'detectar-magia', name: 'Detectar Magia', discipline: 'arcana', tier: 1, manaCost: 2, minLevel: 1, range: 'corta', combat: false, effect: { kind: 'utility', note: 'Revela auras mágicas: ventaja en Arcanos/Investigación sobre objetos mágicos.' }, description: 'Percibe auras mágicas cercanas.' },
  // Natural
  { id: 'enredar', name: 'Raíces Atadoras', discipline: 'natural', tier: 1, manaCost: 4, minLevel: 1, range: 'corta', combat: true, effect: { kind: 'status', status: 'derribado', save: 'FUE', turns: 1 }, description: 'Raíces sujetan a un enemigo.' },
  { id: 'savia', name: 'Savia Curativa', discipline: 'natural', tier: 1, manaCost: 4, minLevel: 1, range: 'cuerpo', combat: true, effect: { kind: 'heal', dice: '1d8+2', ally: true }, description: 'Cura heridas con energía vital.' },
  // Divina
  { id: 'curar', name: 'Curar Heridas', discipline: 'divina', tier: 1, manaCost: 4, minLevel: 1, range: 'cuerpo', combat: true, effect: { kind: 'heal', dice: '1d8+3', ally: true }, description: 'Restaura salud a un aliado.' },
  { id: 'bendicion', name: 'Bendición', discipline: 'divina', tier: 1, manaCost: 3, minLevel: 1, range: 'corta', combat: true, effect: { kind: 'status', status: 'bendecido', turns: 3, ally: true }, description: '+2 a ataques y salvaciones durante 3 turnos.' },
  { id: 'llama-sagrada', name: 'Llama Sagrada', discipline: 'divina', tier: 0, manaCost: 2, minLevel: 1, range: 'larga', combat: true, effect: { kind: 'damage', dice: '1d8', type: 'radiante', save: 'DES' }, description: 'Fuego radiante desde el cielo.' },
  { id: 'castigo', name: 'Castigo Radiante', discipline: 'divina', tier: 2, manaCost: 6, minLevel: 3, range: 'larga', combat: true, effect: { kind: 'damage', dice: '3d8', type: 'radiante', save: 'SAB' }, description: 'Devastador contra no muertos.' },
  // Nigromancia
  { id: 'toque-gelido', name: 'Toque Gélido', discipline: 'nigromancia', tier: 0, manaCost: 2, minLevel: 1, range: 'larga', combat: true, effect: { kind: 'damage', dice: '1d8', type: 'necrotico' }, description: 'Mano espectral que hiela la vida.' },
  { id: 'drenaje', name: 'Drenaje Vital', discipline: 'nigromancia', tier: 1, manaCost: 5, minLevel: 1, range: 'corta', combat: true, effect: { kind: 'damage', dice: '2d6', type: 'necrotico', save: 'CON' }, description: 'Roba vida: el lanzador cura la mitad del daño.', consequence: 'Visible y escandaloso: la Orden del Alba lo considera profanación.' },
  { id: 'esqueleto', name: 'Alzar Esqueleto', discipline: 'nigromancia', tier: 2, manaCost: 8, minLevel: 3, requires: 'Un cadáver o huesos cerca', range: 'corta', combat: true, effect: { kind: 'utility', note: 'Invoca un esqueleto aliado durante el combate.' }, description: 'Anima restos como sirviente.', consequence: 'Ilegal en Valdoria. Testigos = pérdida de reputación.' },
  // Ilusión
  { id: 'luces', name: 'Luces Danzantes', discipline: 'ilusion', tier: 0, manaCost: 1, minLevel: 1, range: 'larga', combat: false, effect: { kind: 'utility', note: 'Distracción: ventaja en la siguiente prueba de Sigilo o Engaño.' }, description: 'Luces flotantes que distraen.' },
  { id: 'terror', name: 'Terror Fantasmal', discipline: 'ilusion', tier: 1, manaCost: 4, minLevel: 1, range: 'corta', combat: true, effect: { kind: 'damage', dice: '2d6', type: 'psiquico', save: 'SAB', status: 'asustado' }, description: 'Visión aterradora que asusta.' },
  { id: 'velo', name: 'Velo de Sombras', discipline: 'ilusion', tier: 1, manaCost: 4, minLevel: 1, range: 'cuerpo', combat: true, effect: { kind: 'status', status: 'oculto', turns: 2 }, description: 'Te vuelves casi invisible: ventaja en tu siguiente ataque.' },
];

export const spellById = (id: string) => SPELLS.find(s => s.id === id);
