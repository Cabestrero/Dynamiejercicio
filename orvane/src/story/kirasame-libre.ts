// Prólogo libre de Kirasame: «El farol apagado» sin escenas fijas.
// El jugador hace lo que quiera; el mundo sigue su calendario y el motor decide las consecuencias que importan.
import { tonoById } from '../data/creation';
import type { Bible } from '../engine/bibleTypes';
import type { LibreState } from '../engine/libreTypes';
import type { Effect } from '../engine/storyTypes';
const f = (l: LibreState, id: string) => !!l.flags[id];
const happened = (l: LibreState, id: string) => l.events.includes(id);
const genzoVivo = (l: LibreState) => l.npcs.genzo?.alive !== false;

const HUECO = { hp: 6, def: 11, atk: 3, dmg: '1d6' };

/** Quién sobrevive a la noche del ataque. Lo decide el motor con lo que el jugador hizo antes y durante. */
export function sobrevivientes(l: LibreState) {
  const presente = !l.flags['lejos'];
  return {
    sayo: f(l, 'sayo_a_salvo') || (presente && f(l, 'ataque_ganado')),
    oda: f(l, 'oda_a_salvo'),
    genzo: f(l, 'genzo_lejos') || f(l, 'genzo_atendido'),
  };
}

export const KIRASAME_LIBRE: Bible = {
  origin: 'kirasame',
  title: 'El farol apagado',
  tone: 'Serio y humano, como Vinland Saga: la violencia pesa y las pérdidas duelen. Pensar bien se premia, como en Dr. Stone: una deducción correcta o un plan ingenioso cambian lo que pasa. Nada de épica fácil ni de chistes que rompan el tono.',
  world: `Orvane vive la Era del Anillo Roto: un anillo en el cielo se partió y sus fragmentos, la estelita, dan luz y poder. A los quince años cada persona pasa el Rito de la Vela: una vela de estelita revela su Tono y su primer Movimiento, y desde entonces usa el Aliento. Los Huecos son criaturas de sombra con una grieta de luz en el pecho; temen la luz de estelita. La Orden de los Vigías los caza; para entrar hay que superar el Examen de Vigía, del que muchos no vuelven. La ciudad más cercana, Amagiri, está a cuatro días a pie.
Tsuyuno es una aldea de té en la ladera de una montaña de Kirasame donde llueve trescientos días al año. Cada casa tiene un farol de estelita en la puerta y la ley más antigua del pueblo es que ningún farol se apaga de noche. El vigilante Tobei toca dos campanas cada noche: la primera al cerrar las casas, la segunda a medianoche.
Kenji, el hermano mayor del protagonista, se fue al Examen de Vigía hace tres años (lo llevó Genzō) y no volvió. Su plato sigue boca abajo en la mesa.

VERDAD OCULTA (solo para ti; el protagonista no la sabe y no debe saberla sin ganársela):
- Kenji rompió su Pacto en el Examen y se convirtió en un Hueco. Ha vuelto a casa sin saber bien por qué. Desde hace tres noches recorre las casas de las familias que perdieron un hijo en el Examen (los Oda, el molinero Ishikawa y la viuda Haru: los faroles arañados) y busca la suya. Elige los faroles con el cristal agrietado porque su luz débil no lo quema. El farol de la casa del protagonista también tiene el cristal agrietado (lo rompió Kenji de niño con una pelota).
- La noche del día 4, tras la segunda campana, vendrá a la casa del protagonista, y con él varios Huecos menores que lo siguen. Esto ocurrirá aunque el jugador no haga nada.
- El Hueco grande todavía recuerda: si oye su nombre verdadero dicho por alguien a quien quería, puede volver en sí un instante. Teme y desea la casa.
- Pistas que se pueden descubrir investigando: qué casas están marcadas; que sus faroles tienen el cristal agrietado; que las tres familias perdieron un hijo en el Examen (libro del templo, preguntando a la gente); que siempre llega justo después de la segunda campana (Tobei, o vigilando de noche); que los Huecos vuelven a los mismos sitios como si buscaran algo (Genzō); que murmura «casa» (vigilando de noche, peligroso); que Sota Oda y Kenji fueron juntos al Examen (Mio).
Daisuke, el jefe de la aldea, manda un corredor a Amagiri a pedir Vigías el día 2: no llegarán a tiempo.`,
  start: {
    day: 1, franja: 'tarde', place: 'terrazas',
    opening: s => [
      'En Tsuyuno llueve trescientos días al año, y el té lo sabe: crece despacio, amargo y verde oscuro en las terrazas de la montaña.',
      `Llevas desde el amanecer con el cesto a la espalda, detrás de tu madre. Sayo corta las hojas sin mirarlas, como si las contara. No habla de Kenji. Nadie habla de Kenji. Mañana cumples quince años, ${s.character.name}, y mañana es tu Rito de la Vela.`,
      'A mediodía la lluvia afloja y tienes la tarde para ti. Tu abuelo Genzō te ha hecho una seña desde la linde del bambú. Tu madre ha dicho que necesita manos para las hierbas. Mio te espera junto al río con esa cara de haber descubierto algo.',
      'La tarde es tuya. ¿Qué haces?',
    ],
    suggestions: ['Voy al claro de bambú a entrenar con Genzō', 'Ayudo a mi madre con las hierbas', 'Bajo al río a ver qué ha encontrado Mio'],
  },
  places: [
    { id: 'terrazas', name: 'Las terrazas de té', desc: 'Bancales de té en la ladera, entre muros de piedra cubiertos de musgo.' },
    { id: 'casa', name: 'Tu casa', desc: 'Casa de madera con tejado de paja, la cocina de hierbas de Sayo y un farol de estelita con el cristal agrietado en la puerta.' },
    { id: 'bambu', name: 'El claro de bambú', desc: 'Un claro escondido en el bosque de bambú, donde Genzō te entrena a escondidas.' },
    { id: 'rio', name: 'El río', desc: 'Río de agua fría y rápida, con cañas y lazos de cazador en la orilla.' },
    { id: 'plaza', name: 'La plaza', desc: 'El centro de la aldea, con el pozo y el tablón de avisos.' },
    { id: 'templo', name: 'El templo', desc: 'Templo pequeño de madera oscura donde el monje Ren celebra los Ritos y guarda el libro de la aldea.' },
    { id: 'horno', name: 'El horno de los Oda', desc: 'El taller del alfarero, la familia de Mio. Su farol está arañado.' },
    { id: 'garita', name: 'La garita y el campanario', desc: 'Donde vigila Tobei y desde donde toca las campanas. Se ve toda la aldea.' },
    { id: 'molino', name: 'El molino de Ishikawa', desc: 'Molino de agua del molinero Ishikawa. Su farol está arañado.' },
    { id: 'casa-haru', name: 'La casa de la viuda Haru', desc: 'Casa pequeña al final del camino. Su farol está arañado.' },
    { id: 'monte', name: 'El monte', desc: 'Sendas de montaña por encima de la aldea, con niebla y lobos.' },
    { id: 'camino', name: 'El camino a Amagiri', desc: 'Fuera de la aldea, camino de la ciudad, a cuatro días.', away: true },
  ],
  npcs: [
    { id: 'sayo', name: 'Sayo', role: 'tu madre, herbolaria', bond: 'Sayo', where: 'terrazas',
      desc: 'Herbolaria de la aldea. Manos ásperas, voz baja.', personality: 'Tierna y terca; esconde el dolor trabajando.',
      wants: 'Que su hijo no se marche nunca.', fears: 'Perder a otro hijo.',
      secret: 'Recibió una carta de los Vigías hace dos años y nunca la abrió. Se repite que Kenji está vivo y algún día escribirá.' },
    { id: 'genzo', name: 'Genzō', role: 'tu abuelo, antiguo Vigía', bond: 'Genzō', where: 'bambu',
      desc: 'Manco del brazo izquierdo, silencioso, con una espada vieja que no usa.', personality: 'Parco y duro; enseña con la caña, no con palabras.',
      wants: 'Que su nieto sepa defenderse.', fears: 'Haber criado otra generación para la muerte.',
      secret: 'Llevó a Kenji al Examen. Sabe qué les pasa a los Vigías que rompen su Pacto: se convierten en Huecos. Sospecha la verdad y no quiere creerla.' },
    { id: 'mio', name: 'Mio', role: 'tu mejor amiga, hija del alfarero', bond: 'Mio', where: 'rio',
      desc: 'Lista, observadora, siempre con barro en las manos.', personality: 'Curiosa, rápida, habla sin parar cuando tiene miedo.',
      wants: 'Estudiar en Vael.', fears: 'Que le pase algo a su familia.',
      secret: 'Su hermano Sota fue al Examen el mismo año que Kenji. Guarda un cuenco con los nombres de los dos.' },
    { id: 'tobei', name: 'Tobei', role: 'vigilante nocturno', where: 'garita',
      desc: 'Viejo, gruñón, con una capa de paja.', personality: 'Desconfiado; se ablanda con té caliente y con que le escuchen.',
      wants: 'Que le dejen en paz y que nadie le culpe.', fears: 'Que algo pase en su guardia.',
      secret: 'Las tres veces, el Hueco llegó justo después de la segunda campana, cuando él estaba en el otro extremo de la aldea. No se lo ha dicho a nadie por vergüenza.' },
    { id: 'ren', name: 'Ren', role: 'monje del templo', where: 'templo',
      desc: 'Joven, calvo, con dedos manchados de tinta.', personality: 'Amable, meticuloso, un poco asustadizo.',
      wants: 'Que el templo sea refugio.', fears: 'La violencia.',
      secret: 'Su libro registra cada Rito y cada partida al Examen: de seis jóvenes en veinte años, volvieron dos.' },
    { id: 'daisuke', name: 'Daisuke', role: 'jefe de la aldea', where: 'plaza',
      desc: 'Hombre grande y cansado.', personality: 'Prudente hasta la cobardía; quiere que otros resuelvan.',
      wants: 'Mandar a buscar Vigías a Amagiri y no tomar decisiones.', fears: 'El pánico en la aldea.',
      secret: 'Su sobrino es uno de los dos que volvieron del Examen; nunca habla de lo que vio.' },
    { id: 'oda', name: 'El señor Oda', role: 'alfarero, padre de Mio', where: 'horno',
      desc: 'Callado, manos enormes.', personality: 'Orgulloso; no quiere dejar su casa.', wants: 'Proteger a su familia.', fears: 'Que vuelva lo que se llevó a Sota.',
      secret: 'Ha oído algo rondar su casa de noche y no ha dicho nada.' },
    { id: 'haru', name: 'La viuda Haru', role: 'vecina', where: 'casa-haru',
      desc: 'Anciana, sola.', personality: 'Triste y lúcida.', wants: 'Que alguien recuerde a su hijo Tetsu.', fears: 'Morir sola.',
      secret: 'Su hijo Tetsu se fue al Examen hace seis años. Cree haber oído su voz fuera la segunda noche.' },
    { id: 'ishikawa', name: 'Ishikawa', role: 'molinero', where: 'molino',
      desc: 'Fuerte, malhumorado.', personality: 'Desconfiado con los jóvenes.', wants: 'Que le dejen trabajar.', fears: 'Parecer débil.',
      secret: 'Su hija Rin no volvió del Examen hace once años.' },
  ],
  flags: [
    { id: 'zorro_salvado', text: 'Salvaste al zorro de lluvia atrapado en un lazo junto al río.', needs: 9 },
    { id: 'zorro_confia', text: 'El zorro de lluvia confía en ti (le has cuidado más de una vez).', needs: 10 },
    { id: 'entreno_genzo', text: 'Entrenaste en serio con Genzō y lo hiciste bien: te enseñará la espada.', needs: 12, until: 'ataque' },
    { id: 'pista_casas', text: 'Sabes qué casas tienen los faroles arañados.' },
    { id: 'pista_cristal', text: 'Sabes que los faroles marcados tienen el cristal agrietado.' },
    { id: 'pista_vigias', text: 'Sabes que las familias marcadas perdieron un hijo en el Examen.' },
    { id: 'pista_hora', text: 'Sabes que llega justo después de la segunda campana.' },
    { id: 'pista_voz', text: 'Le oíste murmurar «casa».' },
    { id: 'deduccion', text: 'Has deducido que esta noche, o pronto, vendrá a tu casa.', after: 'garras' },
    { id: 'sayo_a_salvo', text: 'Sayo pasará la noche del ataque lejos de casa y protegida.', until: 'ataque' },
    { id: 'oda_a_salvo', text: 'Las familias marcadas (Oda, Ishikawa, Haru) pasarán la noche del ataque protegidas.', until: 'ataque' },
    { id: 'faroles_arreglados', text: 'Los cristales agrietados están cambiados: vendrá un Hueco menos.', until: 'ataque' },
    { id: 'genzo_avisado', text: 'Genzō sabe la hora y estará despierto y armado: pelea desde el primer momento.', until: 'ataque' },
    { id: 'genzo_lejos', text: 'Genzō no estará en casa la noche del ataque (convencido o engañado para que no luche).', until: 'ataque' },
    { id: 'aviso', text: 'Alguien vigila y dará el aviso a tiempo: ventaja al empezar la pelea.', until: 'ataque' },
    { id: 'trampa', text: 'Hay una trampa preparada en el patio: el primer Hueco llega herido.', until: 'ataque' },
    { id: 'lejos', text: 'El protagonista se ha ido de la aldea.' },
    { id: 'genzo_atendido', text: 'Tras el ataque, alguien atendió a tiempo las heridas de Genzō: sobrevivirá.', after: 'kenji', needs: 17 },
    { id: 'kenji_herido', text: 'Heriste al Hueco que habla con la voz de Kenji y huyó.', after: 'kenji' },
    { id: 'kenji_recuerda', text: 'El Hueco volvió en sí un instante y habló como Kenji.', after: 'kenji', needs: 12 },
    { id: 'kenji_huye', text: 'El Hueco se marchó sin pelear.', after: 'kenji' },
    { id: 'kenji_destruido', text: 'Destruiste al Hueco que era Kenji.', after: 'kenji', needs: 18 },
  ],
  events: [
    { id: 'cena', day: 1, franja: 'anochecer',
      text: () => 'Anochece. En casa, Sayo sirve la cena: arroz, encurtidos y caldo. Sois tres a la mesa y hay cuatro platos; el de Kenji, boca abajo. Si el protagonista no está, su madre lo busca o le deja la cena tapada.' },
    { id: 'rito', day: 2, franja: 'mañana',
      text: s => `Hoy el protagonista cumple quince años. Al mediodía, el monje Ren celebra su Rito de la Vela en el templo, con Sayo y Genzō delante. Cuando el protagonista abra la mano ante la vela, la mecha prenderá sola y la llama ${tonoById(s.character.tono)!.flame}: su Tono es ${tonoById(s.character.tono)!.name}, y aprenderá su primer Movimiento. Narra el Rito cuando el protagonista llegue al templo (si se niega o huye, Ren y su familia insisten; el Rito puede retrasarse, no cancelarse). Cuando ocurra, propón {"type":"hito","id":"rito"}.` },
    { id: 'garras', day: 2, franja: 'tarde',
      text: () => 'Tobei reúne a la aldea en la plaza: tres noches seguidas, tres faroles arañados (los Oda, el molinero Ishikawa y la viuda Haru). Garras largas, de arriba abajo. Daisuke manda un corredor a Amagiri a pedir Vigías: ocho días entre ida y vuelta. Alguien murmura que es un Hueco.',
      effects: () => [{ t: 'study', id: 'hueco-menor', level: 1 }] },
    { id: 'marcas', day: 3, franja: 'mañana',
      text: () => 'Al amanecer aparecen marcas nuevas en el farol de los Oda, más hondas. Mio no ha dormido. La aldea tiene miedo; algunos hablan de irse.' },
    { id: 'campana', day: 4, franja: 'anochecer',
      text: () => 'Cae la última tarde. Tobei toca la primera campana y las casas se cierran. Esta noche, tras la segunda campana, vendrán (el protagonista no lo sabe salvo que lo haya deducido).' },
    { id: 'ataque', day: 4, franja: 'noche',
      text: () => 'Suena la segunda campana. Salen del bambú como manchas de tinta, rápidos, con la grieta de luz latiendo en el pecho: Huecos menores, hacia la casa del protagonista.',
      fight: s => {
        const l = s.libre!;
        if (f(l, 'lejos')) return null;
        const n = f(l, 'faroles_arreglados') ? 2 : 3;
        return {
          enemies: Array.from({ length: n }, (_, i) => ({ id: `hueco-${i + 1}`, name: `Hueco ${['uno', 'dos', 'tres'][i]}`, ...HUECO, hp: i === 0 && f(l, 'trampa') ? 2 : 6 })),
          ally: genzoVivo(l) && !f(l, 'genzo_lejos') ? { name: 'Genzō', dmg: '1d6', from: f(l, 'genzo_avisado') ? 1 : 2 } : null,
          advantage: f(l, 'aviso') ? 'El aviso llega a tiempo: tienes ventaja en la primera ronda.'
            : f(l, 'zorro_confia') ? 'El zorro de lluvia gruñe en la oscuridad y te avisa: tienes ventaja en la primera ronda.' : null,
          reason: 'ataque',
        };
      },
      resolve: (_s, l) => f(l, 'lejos')
        ? ['Esa noche, lejos de Tsuyuno, no ves lo que pasa. Los Huecos entran en la aldea.']
        : [] },
    { id: 'kenji', day: 99, franja: 'noche',
      text: () => `Tras la pelea, otro Hueco sale del bambú: más alto, más despacio, camina hacia la casa como quien vuelve tarde a cenar. Si Genzō está allí, se lanza contra él y la cosa lo aparta de un golpe: Genzō choca contra el poste del farol y queda malherido en el suelo (morirá al alba si nadie lo atiende a tiempo: prueba de Medicina muy difícil). La cosa se detiene delante del protagonista, inclina la cabeza y dice su nombre con la voz de Kenji. Duda. Lo que pase ahora depende por completo del jugador: atacarlo, hablarle, huir, cualquier cosa. Al aflorar el Aliento en este momento límite, el arma del protagonista brilla con su Tono: propón {"type":"hito","id":"infusion"} cuando lo narres.` },
    { id: 'alba', day: 5, franja: 'mañana',
      text: () => 'Amanece. La lluvia lava el patio. Es la hora de contar a los muertos y a los vivos.',
      effects: () => [{ t: 'heal' }, { t: 'codex', id: 'huecos-personas' }, { t: 'item', text: 'Cuaderno de Genzō' }, { t: 'know', text: 'El Rito de Llamada, copiado a mano en el cuaderno de Genzō.' }, { t: 'item', text: 'Carta sin abrir de los Vigías' }],
      resolve: (s, l) => {
        const v = sobrevivientes(l); const out: string[] = [];
        if (!v.genzo && genzoVivo(l)) { l.npcs.genzo.alive = false; out.push('Genzō murió antes del alba.'); }
        if (!v.sayo) { l.npcs.sayo.alive = false; out.push('Sayo murió esa noche.'); }
        if (!v.oda) { l.npcs.oda.alive = false; out.push('Los Oda, el molinero Ishikawa y la viuda Haru murieron esa noche. Mio sobrevivió.'); l.npcs.ishikawa.alive = false; l.npcs.haru.alive = false; }
        void s;
        return out;
      } },
  ],
  hitos: [
    { id: 'rito', text: 'El Rito de la Vela (cuando se celebre en el templo).', ok: (_s, l) => happened(l, 'rito'), reason: 'Rito de la Vela en el templo de Tsuyuno, a los quince años.' },
    { id: 'infusion', text: 'La Infusión: el Aliento llega al arma en un momento límite.', ok: (s, l) => happened(l, 'kenji') && s.unlocks.includes('rito'), reason: 'La noche del ataque a Tsuyuno, tu Aliento llegó al arma por primera vez.' },
    { id: 'arma:espada', text: 'La espada, si Genzō te la enseñó.', ok: (_s, l) => f(l, 'entreno_genzo'), reason: 'Genzō te enseñó la espada de su escuela.' },
    { id: 'lazos', text: 'Los Lazos: requiere el Rito de Llamada (cuaderno de Genzō, tras el alba) y una criatura que confíe en ti.', ok: (s, l) => s.unlocks.includes('rito') && happened(l, 'alba') && f(l, 'zorro_confia'), reason: 'El Rito de Llamada del cuaderno de Genzō y un zorro de lluvia que confiaba en ti.' },
  ],
  enemies: [
    { id: 'hueco-menor', name: 'Hueco menor', ...HUECO, where: 'cualquier lugar de la aldea o el monte, solo de noche y después de que aparezcan las garras', max: 2,
      ok: l => l.franja === 'noche' && happened(l, 'garras') && !happened(l, 'alba') },
    { id: 'lobo-ceniciento', name: 'Lobo ceniciento', hp: 7, def: 12, atk: 3, dmg: '1d6', where: 'el monte o el bambú', max: 1,
      ok: l => ['monte', 'bambu'].includes(l.place) },
  ],
  lazos: [
    { creature: 'zorro-lluvia', ok: (s, l) => s.unlocks.includes('lazos') && f(l, 'zorro_confia'), needs: 10, text: 'El zorro de lluvia, si confía en ti y ya conoces el Rito de Llamada.' },
  ],
  canDie: (_s, l, npc) => ['tobei', 'daisuke', 'ren', 'ishikawa', 'haru', 'oda'].includes(npc) && happened(l, 'ataque'),
  codex: ['huecos', 'huecos-recuerdan', 'vigias', 'tsuyuno', 'kirasame', 'rito', 'estelita'],
  study: ['hueco-menor', 'zorro-lluvia', 'lobo-ceniciento'],
  canEnd: (_s, l) => happened(l, 'alba'),
  met: ['tobei', 'ren', 'daisuke', 'oda', 'haru', 'ishikawa'],
  allies: [{ npc: 'genzo', dmg: '1d6' }],
  afterFight: { ataque: 'kenji' },
  home: 'la aldea',
  dieRule: 'Pueden morir por la historia: solo personajes secundarios y solo tras el ataque.',
  defeat: 'Caes de rodillas en el barro. Ya no puedes levantar el arma, pero sigues vivo.',
  outcome: (_s, l) => {
    const v = { sayo: l.npcs.sayo.alive, oda: l.npcs.oda.alive, genzo: l.npcs.genzo.alive };
    const nivel = v.sayo && v.oda ? 'Salvaste a todos los que podías salvar.' : v.sayo || v.oda ? 'Salvaste a una parte. La otra pesa.' : 'Esa noche no salvaste a nadie.';
    const kenji = f(l, 'kenji_destruido') ? 'Destruiste lo que quedaba de Kenji.' : f(l, 'kenji_recuerda') ? 'Kenji volvió en sí un instante. Sigue ahí fuera.'
      : f(l, 'kenji_herido') ? 'Heriste al Hueco que habla con su voz. Sigue ahí fuera.' : 'El Hueco que habla con la voz de Kenji sigue ahí fuera.';
    return { title: nivel, lines: [
      `Sayo: ${v.sayo ? 'vive' : 'murió esa noche'}.`, `Genzō: ${v.genzo ? 'vive, contra todo pronóstico' : 'murió al alba'}.`,
      `Los Oda: ${v.oda ? 'viven; Mio no está sola' : 'murieron; Mio está sola'}.`, kenji,
      'El próximo Examen de Vigía empieza en cuarenta días. ¿Qué le pasó a Kenji en el Examen?',
    ] };
  },
};

/** Efectos de inicio del prólogo libre (los mismos que daría la creación del personaje). */
export const START_EFFECTS: Effect[] = [];
