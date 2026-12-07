// Acto I de Vael: «El Torneo de las Casas». Primera ronda del torneo, una deuda y un diario que habla de Fracturas.
import type { Bible } from '../../engine/bibleTypes';
import { TONE, f, happened, pf, vivo0 } from './common';

const DUELISTA = { hp: 8, def: 12, atk: 4, dmg: '1d6' };
const CENTINELA = { hp: 10, def: 13, atk: 4, dmg: '1d8' };
/** Puntos del equipo en la primera ronda: duelo, círculo y misión. */
export const puntos = (l: Parameters<Bible['canEnd']>[1]) => [f(l, 'duelo_ganado'), f(l, 'circulo_torneo'), f(l, 'nucleo')].filter(Boolean).length;
/** Pell fue expulsado si entrasteis en la sección y nadie demostró nada ni cargó con la culpa. */
const pellFuera = (s: Parameters<Bible['canEnd']>[0]) => !!s.past?.[0] && (pf(s, 'en_la_seccion') || !pf(s, 'pell_disuadido')) && !pf(s, 'prueba_tercero') && !pf(s, 'confesar');

export const VAEL_ACTO1: Bible = {
  origin: 'vael',
  title: 'El Torneo de las Casas',
  tone: TONE,
  world: `Orvane, Era del Anillo Roto. La Academia de Vael es un castillo-universidad construido sobre los restos de un dios caído, en una isla. Se estudian Trazado (círculos de poder dibujados), Formas, historia y teoría de Pactos. Cada curso, las cuatro Casas compiten en el Torneo de las Casas: equipos de tres, tres pruebas por ronda (un duelo, un círculo de Trazado y una misión en la isla). La Casa ganadora consigue acceso a la biblioteca prohibida.
El protagonista es becado de la Casa Cardo, la más pobre. Tiene una Fractura de nacimiento (una grieta en el Aliento que le da poder y le cuesta caro) y estudia por qué murió su madre, que tenía otra.

VERDAD OCULTA (solo para ti):
- La Maestra Ilvane Corso, mentora del protagonista, tiene una Fractura escondida bajo guantes. Cree que las Fracturas son marcas de los Ecos que «despiertan» y que pueden cerrarse con un círculo de Trazado que escribió Tobías Rell, un alumno expulsado hace veinte años. El diario de Rell lo explica a medias.
- La misión de la primera ronda es recuperar un núcleo de estelita de las ruinas del faro norte. Las ruinas tienen un centinela de estelita de la Era de las Órdenes que se despierta con el Aliento fuerte. Se le puede apagar con un círculo inverso en su base (prueba de Trazado).
- Fenwick Rhode, prestamista, ha apostado contra la Casa Cardo y quiere que pierda: si el protagonista le debe dinero, le pedirá que se deje ganar el duelo a cambio de perdonarle la deuda.
- Ysolde Varn, la mejor del curso, es de la Casa Varn (nobleza). Su padre quiere que gane; ella quiere ganarse el respeto de alguien que no sea su padre. Su hermano pequeño tiene una Fractura y lo esconden.`,
  start: {
    day: 1, franja: 'mañana', place: 'patio',
    opening: s => [
      'El patio de las Casas amanece con banderas: el azul de Varn, el negro de Halloway, el verde de Esk y el gris pobre de Cardo. Hoy se forman los equipos del Torneo.',
      vivo0(s, 'pell') && !pellFuera(s) ? 'Pell está a tu lado, con las manos llenas de tiza, haciendo como que no está nervioso.' : 'El sitio de Pell en la fila de Cardo está vacío. Nadie lo menciona.',
      `La Maestra Corso lee los equipos. El tercer nombre del tuyo hace que medio patio se gire: Ysolde Varn, cedida a Cardo «por equilibrio». Ysolde no te mira. ${pf(s, 'prestamo_fenwick') ? 'Desde la galería, Fenwick Rhode te saluda con dos dedos: le debes dinero.' : ''}`,
      'La primera ronda empieza mañana. ¿Qué haces?',
    ],
    suggestions: ['Hablo con Ysolde', 'Busco a la Maestra Corso', 'Voy a la biblioteca a preparar el círculo', 'Pregunto por la misión de la ronda'],
  },
  places: [
    { id: 'patio', name: 'El patio de las Casas', desc: 'Banderas, el tablón del Torneo y la arena de duelos al fondo.' },
    { id: 'biblioteca', name: 'La biblioteca', desc: 'Siete pisos de estanterías. Tamsin, la archivera, y el búho de la cúpula.' },
    { id: 'cardo', name: 'La torre de Cardo', desc: 'La Casa pobre: escaleras que crujen, una chimenea, vuestros cuartos.' },
    { id: 'despacho', name: 'El despacho de Corso', desc: 'Papeles, círculos a medio dibujar en las paredes, guantes en un cajón.' },
    { id: 'arena', name: 'La arena de duelos', desc: 'Un círculo de arena con gradas de piedra y un juez.' },
    { id: 'faro', name: 'Las ruinas del faro norte', desc: 'Al otro lado de la isla: piedra rota, estelita en las grietas y algo que respira.', away: true },
  ],
  npcs: [
    { id: 'pell', name: 'Pell Danner', role: 'el otro becado, tu amigo', bond: 'Pell Danner', where: 'patio', startWhere: s => (pellFuera(s) ? 'faro' : 'patio'),
      desc: 'Hijo de minero, manos grandes.', personality: 'Torpe con el Trazado, brillante con las manos, leal.',
      wants: 'Que Cardo no quede última otra vez.', fears: 'Que lo expulsen.', secret: 'Si lo expulsaron, malvive escondido en las ruinas del faro y conoce al centinela.' },
    { id: 'ysolde', name: 'Ysolde Varn', role: 'la mejor del curso, ahora en tu equipo', bond: 'Ysolde Varn', where: 'patio',
      desc: 'Pelo recogido, uniforme perfecto, mirada de hielo.', personality: 'Orgullosa, exigente, justa.',
      wants: 'Ganar por mérito propio.', fears: 'Que se sepa lo de su hermano.', secret: 'Su hermano pequeño tiene una Fractura y la familia lo esconde. Por eso quiere saber qué son.' },
    { id: 'corso', name: 'Maestra Ilvane Corso', role: 'tu mentora', bond: 'Maestra Ilvane Corso', where: 'despacho',
      desc: 'Cincuenta años, guantes siempre puestos.', personality: 'Exigente, irónica, cálida a escondidas.',
      wants: 'Cerrar las Fracturas.', fears: 'Que la Academia la descubra.', secret: 'Tiene una Fractura en la mano izquierda. Cree que el círculo de Tobías Rell puede cerrarlas, pero le falta la última página.' },
    { id: 'fenwick', name: 'Fenwick Rhode', role: 'prestamista de último curso', where: 'patio',
      desc: 'Sonrisa de dientes perfectos, libreta de cuero.', personality: 'Amable en apariencia, cruel en los números.',
      wants: 'Que Cardo pierda el duelo.', fears: 'Que se sepa que apuesta.', secret: 'Ha apostado contra Cardo. Ofrecerá perdonar una deuda a cambio de perder el duelo.' },
    { id: 'tamsin', name: 'Tamsin Oake', role: 'archivera', where: 'biblioteca',
      desc: 'Gafas de media luna.', personality: 'Seca, curiosa.', wants: 'Que nadie toque sus libros sin permiso.', fears: 'La sección prohibida.',
      secret: 'Guarda la última página del diario de Rell, arrancada hace veinte años.' },
    { id: 'aldric', name: 'Aldric Halloway', role: 'duelista de la Casa Halloway', where: 'arena',
      desc: 'Alto, rubio, estoque.', personality: 'Arrogante y valiente.', wants: 'Ganar.', fears: 'Perder ante un becado.', secret: 'Fenwick le ha prometido una parte de la apuesta.' },
  ],
  flags: [
    { id: 'ysolde_equipo', text: 'Ysolde acepta trabajar contigo de igual a igual.' },
    { id: 'circulo_torneo', text: 'Habéis completado el círculo de Trazado de la ronda.', needs: 14, after: 'ronda' },
    { id: 'nucleo', text: 'Habéis traído el núcleo de estelita de las ruinas del faro.', after: 'ronda' },
    { id: 'centinela_apagado', text: 'Has apagado al centinela con un círculo inverso.', needs: 15 },
    { id: 'trato_fenwick', text: 'Has aceptado perder el duelo a cambio de la deuda.', until: 'duelo' },
    { id: 'fenwick_expuesto', text: 'Has demostrado que Fenwick amaña apuestas.', needs: 14 },
    { id: 'pagina_rell', text: 'Tienes la última página del diario de Tobías Rell.', needs: 15 },
    { id: 'fractura_corso', text: 'Sabes que Corso tiene una Fractura.' },
    { id: 'hermano_ysolde', text: 'Ysolde te ha contado lo de su hermano.' },
    { id: 'corso_formas', text: 'Corso te enseña a inventar Formas.' },
    { id: 'rito_llamada', text: 'Conoces el Rito de Llamada (lo has encontrado escrito en la biblioteca).', needs: 13 },
    { id: 'buho_confia', text: 'El búho de la cúpula confía en ti.', needs: 12 },
    { id: 'lejos', text: 'El protagonista está en las ruinas del faro.' },
  ],
  events: [
    { id: 'oferta', day: 1, franja: 'noche',
      text: () => 'Fenwick Rhode espera al protagonista en la escalera de Cardo. Habla de números, de becas y de lo fácil que es perder un duelo con dignidad.' },
    { id: 'ronda', day: 2, franja: 'mañana',
      text: () => 'Empieza la primera ronda. En el tablón: un círculo de Trazado que hay que completar antes del anochecer del día 4, y una misión: traer un núcleo de estelita de las ruinas del faro norte antes del día 5. El duelo es el día 3 por la tarde.' },
    { id: 'duelo', day: 3, franja: 'tarde',
      text: s => f(s.libre!, 'trato_fenwick') ? 'El duelo contra Aldric Halloway. El protagonista ha prometido perder. Fenwick mira desde la grada.' : 'El duelo de la primera ronda: el protagonista contra Aldric Halloway, en la arena, con media Academia mirando.',
      fight: s => {
        const l = s.libre!;
        if (f(l, 'trato_fenwick') || l.place !== 'arena') return null;
        return { enemies: [{ id: 'aldric', name: 'Aldric Halloway', ...DUELISTA }], ally: null, advantage: f(l, 'fenwick_expuesto') ? 'Aldric sabe que se ha descubierto la apuesta: duda. Ventaja en la primera ronda.' : null, reason: 'duelo' };
      } },
    { id: 'centinela', day: 4, franja: 'noche',
      text: s => f(s.libre!, 'nucleo') ? 'En las ruinas del faro, el centinela de estelita se mueve en su sueño. Ya no tenéis nada que hacer allí.' : 'En las ruinas del faro norte, el centinela de estelita se despierta: un caballero de cristal y bronce, sin cara, con una espada que zumba.',
      fight: s => {
        const l = s.libre!;
        if (f(l, 'nucleo') || f(l, 'centinela_apagado') || l.place !== 'faro') return null;
        return { enemies: [{ id: 'centinela', name: 'Centinela de estelita', ...CENTINELA }], ally: f(l, 'ysolde_equipo') && l.npcs.ysolde.where === 'faro' ? { name: 'Ysolde Varn', dmg: '1d6', from: 1 } : null, advantage: null, reason: 'centinela' };
      } },
    { id: 'ranking', day: 5, franja: 'anochecer',
      text: s => `El tablón del Torneo: ${puntos(s.libre!)} de 3 pruebas para la Casa Cardo en la primera ronda. ${puntos(s.libre!) >= 2 ? 'Por primera vez en diez años, Cardo no es última.' : 'Cardo, última, como siempre.'}` },
    { id: 'baile', day: 6, franja: 'noche',
      text: () => 'El baile de la primera ronda, en el gran salón. Velas de estelita, música, los maestros en la galería. La Maestra Corso no está.' },
  ],
  hitos: [
    { id: 'infusion', text: 'La Infusión: el Aliento llega al arma en el duelo o contra el centinela.', ok: (s, l) => s.unlocks.includes('rito') && (f(l, 'duelo_ganado') || f(l, 'centinela_ganado')), reason: 'El Aliento llegó al arma en el Torneo de las Casas.' },
    { id: 'tecnicas', text: 'Técnicas propias: Corso te enseña que las Formas se pueden inventar.', ok: (s, l) => s.unlocks.includes('rito') && f(l, 'corso_formas'), reason: 'La Maestra Corso te enseñó a inventar tus propias Formas.' },
    { id: 'lazos', text: 'Lazos: encontrar el Rito de Llamada escrito.', ok: (_s, l) => f(l, 'rito_llamada'), reason: 'Encontraste el Rito de Llamada en la biblioteca de Vael.' },
  ],
  enemies: [
    { id: 'centinela', name: 'Centinela de estelita', ...CENTINELA, where: 'en las ruinas del faro', max: 1, ok: l => l.place === 'faro' },
    { id: 'duelista', name: 'Duelista', ...DUELISTA, where: 'en la arena', max: 1, ok: l => l.place === 'arena' },
  ],
  lazos: [
    { creature: 'buho-biblioteca', ok: (s, l) => s.unlocks.includes('lazos') && f(l, 'buho_confia'), needs: 11, text: 'El búho de la cúpula.' },
  ],
  canDie: () => false,
  codex: ['vael', 'vael-biblioteca', 'fracturas', 'abandono', 'estelita', 'ecos'],
  study: ['buho-biblioteca'],
  canEnd: (_s, l) => happened(l, 'baile'),
  met: ['fenwick', 'tamsin'],
  allies: [{ npc: 'pell', dmg: '1d4' }, { npc: 'ysolde', dmg: '1d6' }],
  home: 'la Academia',
  dieRule: 'Nadie muere en este acto por decisión del narrador.',
  defeat: 'Caes en la arena o en la piedra. El juez, o el frío, te despierta.',
  outcome: (_s, l) => ({
    title: puntos(l) >= 2 ? 'Cardo no es última.' : 'Cardo, última otra vez.',
    lines: [
      f(l, 'ysolde_equipo') ? 'Ysolde Varn te trata de igual a igual.' : 'Ysolde Varn sigue sin mirarte.',
      f(l, 'pagina_rell') ? 'Tienes la última página del diario de Tobías Rell.' : 'Al diario de Rell le falta una página.',
      f(l, 'trato_fenwick') ? 'Perdiste el duelo a propósito. Fenwick está contento.' : f(l, 'fenwick_expuesto') ? 'Expusiste a Fenwick.' : 'Fenwick sigue apostando.',
      'Acto II: el resto del Torneo y la biblioteca prohibida. ¿Puede cerrarse una Fractura?',
    ],
  }),
};
