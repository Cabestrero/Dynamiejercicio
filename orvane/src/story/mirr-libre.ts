// Prólogo libre de Mirr: «Cien años».
// Despiertas tras un siglo de piedra. Sin nada: solo tu mente, la ciencia y una ciudad de estatuas.
import { tonoById } from '../data/creation';
import type { Bible } from '../engine/bibleTypes';
import type { LibreState } from '../engine/libreTypes';
const f = (l: LibreState, id: string) => !!l.flags[id];
const happened = (l: LibreState, id: string) => l.events.includes(id);

/** ¿Se lleva Kestrel la estatua de Elin? */
export const elinRobada = (l: LibreState) => !f(l, 'kestrel_ganado') && !f(l, 'kestrel_aliado') && !f(l, 'elin_escondida');

export const MIRR_LIBRE: Bible = {
  origin: 'mirr',
  title: 'Cien años',
  tone: 'Serio y humano, como Vinland Saga: la soledad, el hambre y la culpa pesan; incluso el carroñero tiene razones. Pensar bien se premia, y aquí más que nunca, como en Dr. Stone: sobrevivir desde cero y descubrir la química de la piedra razonando. Cada experimento fallido enseña algo. Nada de épica fácil.',
  world: `Orvane vive la Era del Anillo Roto. A los quince años cada persona pasa el Rito de la Vela: una vela de estelita revela su Tono. Hace cien años, una mañana, el cielo de Mirr se volvió blanco, el sonido desapareció y toda la región se convirtió en piedra: el Silencio de Mirr. Nadie ha vuelto a vivir allí.
El protagonista tenía dieciséis años y era aprendiz del Maestro Corwin Ashe, artífice y erudito de la ciudad de Valdren. No perdió la conciencia: para no volverse loco contó los segundos, 3.155.760.000. Ahora un fragmento del Anillo ha caído cerca, su estelita resonó con la piedra y una grieta le recorre el pecho: se mueve, se cae, respira. Está desnudo, solo, en una ciudad de estatuas cubierta de hiedra. Es otoño; las noches hielan. Su hermana Elin, de diez años, es una estatua en la plaza, con la mano levantada hacia un pájaro de piedra.

REGLAS FIJAS DE LA PIEDRA (no las cambies nunca; el protagonista las descubre experimentando o razonando, y cada fallo enseña algo):
- Sal: no hace nada. Savia: no hace nada. Agua: no hace nada.
- Vinagre (ácido; se obtiene de fruta fermentada del huerto del hospital): la piedra burbujea y la superficie se deshace. DAÑA a la estatua. Probarlo en una estatua de persona es herirla.
- Lejía de ceniza (agua filtrada por ceniza de madera, una base): la piedra se ablanda un poco y se vuelve tibia. No despierta, pero prepara (pista_ceniza).
- Estelita en polvo (del fragmento del cráter, molida): sobre piedra ablandada, brilla débilmente (pista_estelita).
- Resonancia: el despertar necesita una vibración; la campana o el diapasón de la torre del reloj hace vibrar la estelita aplicada y la grieta se abre (pista_resonancia). Así despertó el protagonista: el impacto del fragmento.
- Fórmula: lejía de ceniza + estelita molida + resonancia = una dosis. Con lo que hay, solo da para UNA dosis antes del día 5.
- Supervivencia: fuego por fricción (arco de cuerda y madera seca) o pedernal y acero del taller; agua del río filtrada con arena y carbón (si no se filtra, enferma); refugio: el taller de Corwin tiene techo; comida: el huerto del hospital (manzanas, nabos asilvestrados), trampas de cuerda de fibra de hiedra.

VERDAD OCULTA (solo para ti):
- Fue el Maestro Corwin quien intentó pronunciar el Nombre del Anillo aquella mañana: Mirr está en piedra por su culpa. Sus notas cifradas de ese día están en un cajón con doble fondo del taller (cifrado de sustitución con la fecha del día como clave).
- Kestrel, un carroñero de veinte años, entra en Mirr cada pocas semanas a robar estatuas pequeñas para venderlas a coleccionistas de Aurelia (una orden de compra imperial firmada por la inquisidora Sabine Holt). Llegará el día 3 por la tarde con un carro y dos estatuas atadas. La noche del día 4 vendrá a por la estatua de Elin, porque es pequeña y bonita. Lleva cuchillo y tiene hambre. Se le puede ganar enseñándole algo que valga más que las estatuas (fuego, agua limpia, la idea de despertar gente que pague).
- La Doctora Hanne Ruiz, de piedra en la puerta del hospital, podría hacer más dosis y mejores si despertara.
- Un lagarto de piedra vive en el cráter; el Rito de Llamada está en un libro del taller de Corwin.`,
  start: {
    day: 1, franja: 'mañana', place: 'plaza',
    opening: s => [
      'Tres mil ciento cincuenta y cinco millones setecientos sesenta mil.',
      `El número sigue en tu cabeza cuando te caes de rodillas. La piedra se te desprende de la piel en escamas grises. Respiras, y el aire duele. ${s.character.name}. Te acuerdas de tu nombre.`,
      'La plaza de Valdren está cubierta de hiedra. Hay estatuas por todas partes: gente que caminaba, que hablaba, que miraba al cielo. A tres pasos, Elin, con la mano levantada hacia un pájaro de piedra.',
      'Estás desnudo. Hace frío. No se oye nada: ni un perro, ni una voz, ni una campana. Al este, una columna de humo sube de un cráter nuevo.',
      '¿Qué haces?',
    ],
    suggestions: ['Busco algo con lo que taparme y protegerme del frío', 'Me acerco a Elin', 'Voy al taller de Corwin', 'Camino hacia el humo del cráter'],
  },
  places: [
    { id: 'plaza', name: 'La plaza de Valdren', desc: 'Hiedra, estatuas, una fuente seca. Elin y el pájaro de piedra.' },
    { id: 'taller', name: 'El taller de Corwin', desc: 'Techo entero, herramientas oxidadas, libros que se deshacen, pedernal y acero, una vela de estelita en un cajón. Corwin, de piedra, junto al banco.' },
    { id: 'hospital', name: 'El hospital', desc: 'La Doctora Ruiz, de piedra, en la puerta. Dentro, frascos, vendas podridas. Detrás, el huerto asilvestrado con manzanas y nabos.' },
    { id: 'rio', name: 'El río', desc: 'Agua fría y turbia. Arena, guijarros y cañas.' },
    { id: 'torre', name: 'La torre del reloj', desc: 'Un reloj parado a las nueve y doce. Arriba, la campana y un diapasón de afinar de bronce.' },
    { id: 'crater', name: 'El cráter', desc: 'Al este de la ciudad. Tierra quemada y, en el centro, un fragmento del Anillo que todavía brilla. Lagartos grises entre las rocas.' },
    { id: 'mercado', name: 'El mercado de piedra', desc: 'Puestos con frutas de piedra, gente de piedra regateando. Telas que el tiempo no se llevó del todo.' },
    { id: 'bosque', name: 'El bosque de hiedra', desc: 'Al norte. Árboles vivos entre casas muertas. Jabalíes.' },
    { id: 'puerta', name: 'La puerta de la ciudad', desc: 'Por aquí se sale hacia el camino. Hay huellas de rueda recientes.' },
    { id: 'camino', name: 'El camino fuera de Mirr', desc: 'Lejos de Valdren y de sus estatuas.', away: true },
  ],
  npcs: [
    { id: 'elin', name: 'Elin', role: 'tu hermana pequeña, de piedra', bond: 'Elin', where: 'plaza',
      desc: 'Diez años, de piedra, con la mano levantada hacia un pájaro.', personality: '(Era) risueña, mandona, valiente.',
      wants: '(Quería) que le enseñaras a silbar.', fears: '(Temía) la oscuridad.',
      secret: 'Es una estatua: no habla ni se mueve hasta que alguien la despierte. Si Kestrel se la lleva, acabará en una colección de Aurelia.' },
    { id: 'corwin', name: 'Maestro Corwin Ashe', role: 'tu maestro, de piedra', bond: 'Maestro Corwin Ashe', where: 'taller',
      desc: 'De piedra, inclinado sobre un libro, con los dedos manchados de algo que la piedra conservó.', personality: '(Era) curioso, distraído, amable; nunca culpable de nada.',
      wants: '(Quería) entender el Nombre del mundo, no mandar sobre él.', fears: '(Temía) el Imperio, y que su saber acabara en un arma.',
      secret: 'Fue él quien intentó pronunciar el Nombre del Anillo aquella mañana. Sus notas cifradas están en el cajón de doble fondo del taller. Su mujer murió en un accidente de Trazado que él pudo prever.' },
    { id: 'ruiz', name: 'Doctora Hanne Ruiz', role: 'la médica de Valdren, de piedra', where: 'hospital',
      desc: 'De piedra en la puerta del hospital, con un maletín en la mano.', personality: '(Era) seca, rápida, incansable.',
      wants: '(Quería) que nadie muriera por no saber.', fears: '(Temía) no llegar a tiempo.',
      secret: 'Si despierta, entenderá la fórmula y podrá hacer más dosis, más seguras.' },
    { id: 'kestrel', name: 'Kestrel', role: 'carroñero', bond: 'Kestrel', where: 'camino',
      desc: 'Veinte años, flaco, capa remendada, cuchillo largo, un carro tirado por una mula vieja.', personality: 'Desconfiado, rápido, gracioso cuando no tiene miedo.',
      wants: 'Sobrevivir.', fears: 'Volver a pasar hambre.',
      secret: 'Sus padres lo vendieron. Ha vendido decenas de estatuas pequeñas de Mirr para una colección imperial; una era un niño. Se dice que las estatuas no son personas. Llega a Valdren el día 3 por la tarde.' },
  ],
  flags: [
    { id: 'abrigo', text: 'Te has vestido y abrigado con lo que encontraste.' },
    { id: 'fuego', text: 'Sabes hacer fuego.', needs: 10 },
    { id: 'agua_limpia', text: 'Tienes agua filtrada que no enferma.', needs: 10 },
    { id: 'refugio', text: 'Tienes un refugio para las noches.' },
    { id: 'comida', text: 'Tienes comida para unos días.', needs: 9 },
    { id: 'estelita', text: 'Has sacado y molido estelita del fragmento del cráter.', needs: 12 },
    { id: 'pista_ceniza', text: 'Has descubierto que la lejía de ceniza ablanda la piedra.' },
    { id: 'pista_estelita', text: 'Has descubierto que la estelita brilla sobre la piedra ablandada.', requires: ['estelita'] },
    { id: 'pista_resonancia', text: 'Has descubierto que hace falta una vibración (la campana o el diapasón de la torre).' },
    { id: 'pista_vinagre', text: 'Sabes que el vinagre deshace la piedra y daña a las estatuas.' },
    { id: 'dosis', text: 'Has preparado una dosis: puedes despertar a una persona.', needs: 14, requires: ['pista_ceniza', 'pista_estelita', 'pista_resonancia'] },
    { id: 'notas_corwin', text: 'Has encontrado y descifrado las notas de Corwin de aquella mañana.', needs: 15 },
    { id: 'elin_escondida', text: 'Has escondido la estatua de Elin donde Kestrel no la encontrará.', needs: 13, until: 'kestrel' },
    { id: 'kestrel_aliado', text: 'Te has ganado a Kestrel: no robará a Elin y te ayudará.', needs: 14, until: 'kestrel' },
    { id: 'despertar_elin', text: 'Has usado la dosis para despertar a Elin.', requires: ['dosis'], after: 'decision' },
    { id: 'despertar_corwin', text: 'Has usado la dosis para despertar al Maestro Corwin.', requires: ['dosis'], after: 'decision' },
    { id: 'despertar_ruiz', text: 'Has usado la dosis para despertar a la Doctora Ruiz.', requires: ['dosis'], after: 'decision' },
    { id: 'rito_llamada', text: 'Has encontrado el Rito de Llamada en un libro del taller de Corwin.', needs: 12 },
    { id: 'lagarto_confia', text: 'El lagarto de piedra del cráter confía en ti.', needs: 10 },
    { id: 'lejos', text: 'El protagonista se ha ido de Mirr.' },
  ],
  events: [
    { id: 'frio', day: 1, franja: 'noche',
      text: s => f(s.libre!, 'fuego') || f(s.libre!, 'refugio')
        ? 'La primera noche hiela. El protagonista la pasa a cubierto, despierto, contando sin querer.'
        : 'La primera noche hiela. Sin fuego ni refugio, el frío entra en los huesos recién despiertos. Amanece temblando.',
      effects: s => f(s.libre!, 'fuego') || f(s.libre!, 'refugio') ? [] : [{ t: 'hp', delta: -3 }] },
    { id: 'rito', day: 2, franja: 'mañana',
      text: s => `En el taller de Corwin hay una vela de estelita. No hay inquisidor ni templo: el protagonista puede encenderla solo cuando quiera (si no va al taller, la encuentra hoy por casualidad). Al acercar la mano, la llama ${tonoById(s.character.tono)!.flame}: su Tono es ${tonoById(s.character.tono)!.name}. Nadie le dice qué significa. Cuando ocurra, propón {"type":"hito","id":"rito"}.` },
    { id: 'llega_kestrel', day: 3, franja: 'tarde',
      text: () => 'Se oye algo por primera vez en cien años que no es el viento: ruedas. Por la puerta de la ciudad entra un carro tirado por una mula vieja, con dos estatuas pequeñas atadas con cuerda. Lo lleva un chico flaco con un cuchillo largo: Kestrel. Monta un campamento en el mercado de piedra.',
      resolve: (_s, l) => { l.npcs.kestrel.where = 'mercado'; return []; } },
    { id: 'kestrel', day: 4, franja: 'noche',
      text: s => {
        const l = s.libre!;
        if (f(l, 'kestrel_aliado')) return 'Kestrel pasa la noche junto al fuego del protagonista, contando historias de Aurelia. El carro sigue en el mercado, con dos estatuas. No toca a Elin.';
        if (f(l, 'elin_escondida')) return 'Kestrel recorre la plaza con un farol buscando la estatua pequeña que vio ayer. No la encuentra. Maldice y se lleva otra.';
        return 'De noche, Kestrel se acerca a la plaza con una palanca y una cuerda: viene a por la estatua de Elin. Si el protagonista está cerca, lo ve; si no, mañana Elin no estará.';
      },
      fight: s => {
        const l = s.libre!;
        if (f(l, 'kestrel_aliado') || f(l, 'elin_escondida') || f(l, 'lejos') || l.place !== 'plaza') return null;
        return { enemies: [{ id: 'kestrel', name: 'Kestrel', hp: 9, def: 12, atk: 3, dmg: '1d6' }], ally: null,
          advantage: f(l, 'fuego') ? 'Tienes una antorcha: Kestrel no ve bien fuera de su farol. Ventaja en la primera ronda.' : null, reason: 'kestrel' };
      } },
    { id: 'decision', day: 5, franja: 'mañana',
      text: s => f(s.libre!, 'dosis')
        ? 'Amanece. La dosis está lista, en un cuenco del taller, brillando débil. Solo alcanza para una persona. Elin, el Maestro Corwin, la Doctora Ruiz. Decide el jugador (propón la marca despertar_… que corresponda cuando la use).'
        : 'Amanece. La fórmula no está completa. Hay que seguir probando: cada fallo enseña algo.' },
    { id: 'despues', day: 6, franja: 'mañana',
      text: () => 'Pasa otro día en Valdren. Es la hora de mirar lo que queda: quién respira, quién sigue de piedra, qué hay que hacer ahora.',
      effects: () => [{ t: 'heal' }, { t: 'codex', id: 'mirr' }, { t: 'know', text: 'Para producir más dosis hacen falta estelita, un laboratorio y saber: el Gremio de Artífices o la Academia de Vael.' }],
      resolve: (_s, l) => elinRobada(l) && !f(l, 'despertar_elin') ? ['Kestrel se llevó la estatua de Elin camino de Aurelia.'] : [] },
  ],
  hitos: [
    { id: 'rito', text: 'El Rito de la Vela (solo, en el taller).', ok: (_s, l) => happened(l, 'rito'), reason: 'Rito de la Vela a solas en el taller de Corwin, cien años tarde.' },
    { id: 'infusion', text: 'La Infusión: el Aliento llega al arma en un momento límite.', ok: (s, l) => s.unlocks.includes('rito') && happened(l, 'kestrel'), reason: 'En la plaza de Valdren, tu Aliento llegó al arma por primera vez.' },
    { id: 'lazos', text: 'Los Lazos: requiere el Rito de Llamada (taller) y una criatura que confíe en ti.', ok: (_s, l) => f(l, 'rito_llamada') && f(l, 'lagarto_confia'), reason: 'Encontraste el Rito de Llamada en los libros de Corwin y un lagarto de piedra confió en ti.' },
  ],
  enemies: [
    { id: 'jabali-hiedra', name: 'Jabalí de la hiedra', hp: 8, def: 11, atk: 3, dmg: '1d6', where: 'el bosque de hiedra o el huerto del hospital', max: 1, ok: l => ['bosque', 'hospital'].includes(l.place) },
  ],
  lazos: [
    { creature: 'lagarto-piedra', ok: (s, l) => s.unlocks.includes('lazos') && f(l, 'lagarto_confia'), needs: 10, text: 'El lagarto de piedra del cráter, si confía en ti y conoces el Rito de Llamada.' },
  ],
  canDie: (_s, l, npc) => npc === 'kestrel' && happened(l, 'llega_kestrel'),
  codex: ['mirr', 'mirr-nombre', 'valdren', 'estelita', 'rito', 'anillo'],
  study: ['lagarto-piedra'],
  canEnd: (_s, l) => happened(l, 'despues'),
  met: [],
  allies: [{ npc: 'kestrel', dmg: '1d6' }],
  home: 'Mirr',
  dieRule: 'Solo Kestrel puede morir por la historia, y solo desde que llega. Las estatuas no mueren: si se dañan con vinagre, quedan heridas.',
  defeat: 'Caes contra el pedestal de una estatua. Te cuesta respirar. Sigues vivo.',
  outcome: (_s, l) => {
    const quien = f(l, 'despertar_elin') ? 'Despertaste a Elin. Te abraza sin entender nada.' : f(l, 'despertar_corwin') ? 'Despertaste al Maestro Corwin. No te mira a los ojos.'
      : f(l, 'despertar_ruiz') ? 'Despertaste a la Doctora Ruiz. Lo primero que pide es papel.' : 'No despertaste a nadie todavía.';
    return { title: f(l, 'dosis') ? 'Descubriste cómo despertar a la piedra.' : 'Sobreviviste a Valdren.', lines: [
      quien,
      elinRobada(l) && !f(l, 'despertar_elin') ? 'Kestrel se llevó a Elin.' : 'Elin sigue en Valdren.',
      !l.npcs.kestrel.alive ? 'Kestrel está muerto.' : f(l, 'kestrel_aliado') ? 'Kestrel se queda contigo, de momento.' : 'Kestrel sigue robando estatuas.',
      f(l, 'notas_corwin') ? 'Has leído las notas de Corwin. Ya sabes quién tuvo la culpa.' : 'Las notas de Corwin siguen en su cajón.',
      'Devolver la vida a Mirr necesita estelita, un laboratorio y saber.',
    ] };
  },
};
