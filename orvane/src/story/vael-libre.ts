// Prólogo libre de Vael: «La beca».
// Pobre, brillante y orgulloso. La biblioteca dice tu nombre, y alguien quiere que entres.
import { tonoById } from '../data/creation';
import type { Bible } from '../engine/bibleTypes';
import type { LibreState } from '../engine/libreTypes';
const f = (l: LibreState, id: string) => !!l.flags[id];
const happened = (l: LibreState, id: string) => l.events.includes(id);

const SOMBRA = { hp: 6, def: 12, atk: 3, dmg: '1d6' };
/** ¿Alguien entró en la sección prohibida la noche del día 4? */
export const entraron = (l: LibreState) => f(l, 'en_la_seccion') || !f(l, 'pell_disuadido');

export const VAEL_LIBRE: Bible = {
  origin: 'vael',
  title: 'La beca',
  tone: 'Serio y humano, como Vinland Saga: la pobreza humilla, la ambición tiene precio y los mentores no son santos. Pensar bien se premia, como en Dr. Stone: aquí el ingenio es el origen; resolver problemas, leer registros y deducir cambia lo que pasa. Nada de épica fácil.',
  world: `Orvane vive la Era del Anillo Roto. A los quince años cada persona pasa el Rito de la Vela: una vela de estelita revela su Tono. Los Pactos con los Ecos dan poder a cambio de un Juramento; romperlo produce una Fractura, y el Eco se cobra lo suyo. El Trazado es el arte de dibujar círculos que ordenan el Aliento. La Academia de Vael, en una isla, es la mejor escuela del Imperio; los alumnos se reparten en Casas.
El protagonista tiene dieciséis años, hijo de una fabricante de faroles del puerto de Aurelia. Su madre murió de una Fractura el año pasado: tenía un Pacto pequeño, rompió su Juramento para pagarle los libros. Tiene un talento casi insultante para los números y el Trazado. Acaba de llegar a Vael con una beca de la Maestra Ilvane Corso, con una condición: mantener la nota más alta de su Casa todo el curso. Su Rito se celebró de niño en Aurelia sin testigos importantes; en Vael se repite en público, delante del curso, el primer día.

EL CÍRCULO DE LA PUERTA (regla fija): la puerta de la sección prohibida se abre con un círculo de Trazado incompleto de siete puntos; falta el séptimo. Se completa de tres maneras: con tiza (deja marca), con Aliento (deja un eco que los Maestros pueden leer) o con el cálculo del centro exacto (no deja rastro, pero exige resolverlo: el centro está donde se cruzan las bisectrices de tres puntos opuestos). Premia que el jugador lo razone.

VERDAD OCULTA (solo para ti):
- La Maestra Corso está usando al protagonista: la sección prohibida solo responde a cierto tipo de mente, la que ve el círculo completo sin pensarlo. Su anterior alumno favorito, Tobías Rell, la abrió hace tres años y desapareció dentro. La «voz» que dice el nombre del protagonista en el pasillo sin plano es un Eco atrapado en los libros; Corso lo sabe.
- Corso guiará al protagonista hasta la puerta (pistas en sus clases, un libro olvidado en su pupitre). La noche del día 4, si el protagonista no ha disuadido a Pell, Pell entrará solo por curiosidad y para ayudar a su amigo; si el protagonista va, irán juntos. El celador Brann los descubrirá.
- Pruebas de que un tercero los guió: los registros de préstamos del archivo (Corso sacó y devolvió el plano de la sección la semana anterior; pista_registros), el diario de Tobías Rell escondido en la biblioteca (pista_diario) y las sombras de tiza bajo la puerta, hechas por otra mano antes (pista_sombras).
- Fenwick Rhode presta dinero a los becados con intereses abusivos y vende la información de sus deudas a quien la pague (Corso le paga).
- El búho de biblioteca vive en la cúpula; el Rito de Llamada está en un tratado de la sección de Historia.`,
  start: {
    day: 1, franja: 'mañana', place: 'patio',
    opening: s => [
      'Vael huele a papel mojado y a sal. La Academia ocupa la isla entera: torres de piedra clara, puentes cubiertos, una cúpula de cristal donde duermen los búhos.',
      `Llevas el abrigo de tu madre, que te queda grande, y su cuaderno de cálculos en el bolsillo. La carta de admisión dice tu nombre, ${s.character.name}, y una condición subrayada dos veces: la nota más alta de tu Casa, todo el curso.`,
      'En el patio, los alumnos de familia esperan con criados y baúles. Pell Danner, el otro becado, te saluda con la mano llena de grasa de algún mecanismo que ha desmontado. Ysolde Varn pasa sin mirarte.',
      'Dentro de una hora es la entrevista de ingreso: problemas de lógica, de Trazado y un dilema, delante de tres Maestros. Esta tarde, tu Rito, delante de todos.',
      '¿Qué haces?',
    ],
    suggestions: ['Repaso el cuaderno de mi madre antes de la entrevista', 'Me presento a Pell', 'Busco a la Maestra Corso', 'Doy una vuelta por la biblioteca'],
  },
  places: [
    { id: 'patio', name: 'El patio de llegada', desc: 'Losas claras, baúles, criados y alumnos nuevos.' },
    { id: 'aula', name: 'El aula de Teoría de Pactos', desc: 'Gradas de madera y una pizarra enorme llena de círculos de Trazado. Clase de la Maestra Corso.' },
    { id: 'salon-rito', name: 'El salón de los Ritos', desc: 'Una sala circular con gradas y una vela de estelita en el centro.' },
    { id: 'biblioteca', name: 'La biblioteca', desc: 'Siete pisos de estanterías alrededor de un pozo de luz. Silencio y polvo dorado.' },
    { id: 'pasillo', name: 'El pasillo sin plano', desc: 'Un pasillo del cuarto piso que no sale en ningún plano. Al fondo, una puerta con un círculo de siete puntos; falta el séptimo.' },
    { id: 'seccion', name: 'La sección prohibida', desc: 'Detrás de la puerta: estanterías que se pierden en la oscuridad y libros que susurran.' },
    { id: 'archivo', name: 'El archivo de préstamos', desc: 'Fichas, registros y la archivera Tamsin Oake, que lo recuerda todo.' },
    { id: 'dormitorio', name: 'El dormitorio de los becados', desc: 'Un ático con dos camas, goteras y los inventos a medias de Pell.' },
    { id: 'despacho', name: 'El despacho de Corso', desc: 'Libros, un herbario de Fracturas en frascos y una ventana al mar.' },
    { id: 'salon-fenwick', name: 'Los salones de último curso', desc: 'Sillones de cuero, licor y Fenwick Rhode con su libro de cuentas.' },
    { id: 'faro', name: 'El faro viejo', desc: 'En la punta de la isla. Nadie sube nunca. Buen sitio para pensar.' },
    { id: 'barco-correo', name: 'El barco correo', desc: 'Dejar Vael y volver a Aurelia.', away: true },
  ],
  npcs: [
    { id: 'pell', name: 'Pell Danner', role: 'el otro becado, tu único amigo', bond: 'Pell Danner', where: 'patio',
      desc: 'Ancho, pecoso, con las uñas negras de grasa.', personality: 'Leal, impulsivo, se ríe de sí mismo; torpe con el Trazado y brillante con las manos.',
      wants: 'Que su padre minero vea que lo ha conseguido.', fears: 'Que lo expulsen y tenga que volver a la mina.',
      secret: 'Ha oído él también la voz de la biblioteca, aunque no dice su nombre. Si su amigo no lo disuade, la noche del día 4 entrará en la sección para «ayudar».' },
    { id: 'corso', name: 'Maestra Ilvane Corso', role: 'tu mentora', bond: 'Maestra Ilvane Corso', where: 'aula',
      desc: 'Cincuenta años, gafas de cristal violeta, voz que no necesita volumen.', personality: 'Brillante, cálida en apariencia, calculadora.',
      wants: 'Un alumno que descubra lo que ella no se atreve a publicar.', fears: 'Lo que el Emperador hace con quien publica demasiado.',
      secret: 'Usa al protagonista para abrir la sección prohibida. Su alumno Tobías Rell desapareció dentro hace tres años. Sacó el plano de la sección del archivo la semana pasada. Se dice que solo le da una oportunidad al chico.' },
    { id: 'ysolde', name: 'Ysolde Varn', role: 'la mejor de tu curso', bond: 'Ysolde Varn', where: 'patio',
      desc: 'Pelo rubio trenzado, uniforme a medida, anillo con el sello de los Varn.', personality: 'Orgullosa, exigente consigo misma, sola.',
      wants: 'Ser la primera sin que nadie diga que es por su apellido.', fears: 'Que tengan razón.',
      secret: 'Su familia patrocina a un aspirante en los Juegos de la Ascensión. Respeta a quien resuelve algo que ella no puede.' },
    { id: 'fenwick', name: 'Fenwick Rhode', role: 'estudiante de último curso, prestamista', where: 'salon-fenwick',
      desc: 'Sonrisa perfecta, chaleco de seda, uñas cuidadas.', personality: 'Encantador, codicioso, nunca amenaza en voz alta.',
      wants: 'Dinero y deudores.', fears: 'Que su padre se entere de su negocio.',
      secret: 'Vende a Corso la información de las deudas de los becados.' },
    { id: 'tamsin', name: 'Tamsin Oake', role: 'archivera', where: 'archivo',
      desc: 'Bajita, con un lápiz en el moño.', personality: 'Puntillosa, amable con quien respeta las fichas.',
      wants: 'Que nadie desordene su archivo.', fears: 'Perder su puesto.',
      secret: 'Recuerda quién sacó el plano de la sección prohibida la semana pasada: la Maestra Corso.' },
    { id: 'brann', name: 'Brann', role: 'celador nocturno', where: 'biblioteca',
      desc: 'Grande, viejo, con una lámpara y un manojo de llaves.', personality: 'Gruñón, justo, supersticioso.',
      wants: 'Una noche tranquila.', fears: 'El cuarto piso.',
      secret: 'Hace tres años encontró la puerta abierta y no dijo nada. Ronda el cuarto piso a medianoche.' },
  ],
  flags: [
    { id: 'entrevista_brillante', text: 'Tu entrevista de ingreso fue brillante: los tres Maestros se fijan en ti.', needs: 15, until: 'rito' },
    { id: 'prestamo_fenwick', text: 'Has aceptado el préstamo de Fenwick.' },
    { id: 'dinero_propio', text: 'Has encontrado una forma honrada de ganar dinero en Vael.', needs: 12 },
    { id: 'ysolde_respeta', text: 'Ysolde te ha visto resolver algo que ella no podía.', needs: 14 },
    { id: 'pista_registros', text: 'Sabes que Corso sacó el plano de la sección la semana pasada.' },
    { id: 'pista_diario', text: 'Has encontrado el diario de Tobías Rell.', needs: 13 },
    { id: 'pista_sombras', text: 'Has visto que alguien empezó a trazar el séptimo punto antes que tú.' },
    { id: 'circulo_resuelto', text: 'Has calculado el centro exacto del círculo: puedes abrir la puerta sin dejar rastro.', needs: 14 },
    { id: 'pell_disuadido', text: 'Pell no entrará en la sección prohibida.', needs: 12, until: 'descubiertos' },
    { id: 'en_la_seccion', text: 'El protagonista ha entrado en la sección prohibida.' },
    { id: 'corso_formas', text: 'Corso te ha enseñado que las Formas se pueden inventar.', needs: 13 },
    { id: 'confesar', text: 'Has confesado ante el tribunal.', after: 'descubiertos' },
    { id: 'callar', text: 'Has callado ante el tribunal.', after: 'descubiertos' },
    { id: 'prueba_tercero', text: 'Has demostrado ante el tribunal que alguien os guió hasta la puerta.', needs: 14, requires: ['pista_registros', 'pista_diario'], after: 'descubiertos' },
    { id: 'rito_llamada', text: 'Has encontrado el Rito de Llamada en un tratado de la biblioteca.', needs: 13 },
    { id: 'buho_confia', text: 'El búho de biblioteca confía en ti.', needs: 11 },
    { id: 'lejos', text: 'El protagonista ha dejado Vael.' },
  ],
  events: [
    { id: 'rito', day: 1, franja: 'tarde',
      text: s => `El Rito de la Vela del protagonista se repite en público, en el salón de los Ritos, delante de todo el curso. Cuando abra la mano ante la vela, la llama arde un segundo con un color que no encaja con ningún Tono, y luego ${tonoById(s.character.tono)!.flame}: su Tono es ${tonoById(s.character.tono)!.name}. La Maestra Corso lo ve; Ysolde también. Narra el Rito y propón {"type":"hito","id":"rito"}.` },
    { id: 'deuda', day: 2, franja: 'tarde',
      text: () => 'El tesorero publica las cuotas de materiales: tinta de Trazado, estelita de prácticas, libros. El protagonista no puede pagarlas. Esa misma tarde, Fenwick Rhode le invita a su salón «para hablar de oportunidades».' },
    { id: 'voz', day: 2, franja: 'noche',
      text: () => 'Al pasar por el cuarto piso de la biblioteca, el protagonista oye una voz que dice su nombre desde un pasillo que no sale en los planos. Si está en otra parte, la voz le llega en sueños.' },
    { id: 'pista_corso', day: 3, franja: 'mañana',
      text: () => 'En clase, la Maestra Corso dibuja en la pizarra un círculo de siete puntos «como ejercicio» y deja el séptimo sin poner. Mira al protagonista al hacerlo. Pell lo nota.' },
    { id: 'descubiertos', day: 4, franja: 'noche',
      text: s => {
        const l = s.libre!;
        if (!entraron(l)) return 'Medianoche. El celador Brann ronda el cuarto piso con su lámpara. No hay nadie en el pasillo sin plano. La voz de la biblioteca calla, por esta noche.';
        return f(l, 'en_la_seccion')
          ? `Dentro de la sección prohibida, las estanterías se mueven. De los libros sale tinta que se levanta como sombras con una grieta de luz. Fuera, se oyen las llaves del celador Brann.${l.npcs.pell.where === l.place ? ' Pell está contigo.' : ''}`
          : 'Pell ha entrado solo en la sección prohibida. El celador Brann lo encuentra al salir, cubierto de tinta, y da la alarma. Mañana habrá tribunal.';
      },
      resolve: (_s, l) => { if (l.place === 'seccion') l.flags.en_la_seccion = true; return []; },
      fight: s => {
        const l = s.libre!;
        if (l.place !== 'seccion') return null;
        return { enemies: [1, 2].map(i => ({ id: `sombra-${i}`, name: `Sombra de tinta ${i}`, ...SOMBRA })),
          ally: l.npcs.pell.where === 'seccion' ? { name: 'Pell Danner', dmg: '1d4', from: 1 } : null,
          advantage: f(l, 'circulo_resuelto') ? 'Abriste la puerta sin rastro: las sombras tardan en notarte. Ventaja en la primera ronda.' : null, reason: 'seccion' };
      } },
    { id: 'tribunal', day: 5, franja: 'mañana',
      text: s => entraron(s.libre!)
        ? 'Tribunal en el despacho del Rector, con la Maestra Corso presente. Alguien entró en la sección prohibida; alguien tiene que cargar con la culpa. Corso no dice nada. El jugador decide: confesar, callar, demostrar que alguien os guió o cualquier otra cosa.'
        : 'El Rector anuncia el Torneo de las Casas. La Maestra Corso felicita al protagonista por sus notas y le dice, en voz baja, que «la biblioteca puede esperar».',
      effects: () => [{ t: 'codex', id: 'vael-biblioteca' }] },
    { id: 'torneo', day: 6, franja: 'mañana',
      text: () => 'El Torneo de las Casas está a punto de empezar. Es la hora de ver quién sigue en Vael.',
      effects: () => [{ t: 'heal' }, { t: 'codex', id: 'fracturas' }],
      resolve: (_s, l) => {
        if (!entraron(l)) return [];
        if (f(l, 'prueba_tercero')) return ['El tribunal no expulsa a nadie. La Maestra Corso queda en entredicho, y lo sabe.'];
        if (f(l, 'confesar')) return ['Pierdes la beca. Pell se queda en Vael. La Maestra Corso te ofrece seguir estudiando en secreto, a cambio de algo.'];
        return ['Pell carga con la culpa y es expulsado. Nadie sabe adónde van los expulsados de Vael sin dinero ni familia.'];
      } },
  ],
  hitos: [
    { id: 'rito', text: 'El Rito de la Vela (en público, el primer día).', ok: (_s, l) => happened(l, 'rito'), reason: 'Rito de la Vela en el salón de Vael, delante de todo el curso.' },
    { id: 'infusion', text: 'La Infusión: el Aliento llega al arma en un momento límite.', ok: (s, l) => s.unlocks.includes('rito') && (f(l, 'seccion_ganado') || happened(l, 'tribunal')), reason: 'En la sección prohibida de Vael, tu Aliento llegó al arma por primera vez.' },
    { id: 'tecnicas', text: 'Técnicas propias: Corso te muestra que las Formas se pueden inventar.', ok: (s, l) => s.unlocks.includes('rito') && f(l, 'corso_formas'), reason: 'La Maestra Corso te enseñó que las Formas se pueden inventar.' },
    { id: 'lazos', text: 'Los Lazos: requiere el Rito de Llamada (biblioteca) y una criatura que confíe en ti.', ok: (_s, l) => f(l, 'rito_llamada') && f(l, 'buho_confia'), reason: 'Encontraste el Rito de Llamada en un tratado y un búho de biblioteca confió en ti.' },
  ],
  enemies: [
    { id: 'sombra-tinta', name: 'Sombra de tinta', ...SOMBRA, where: 'la sección prohibida', max: 2, ok: l => l.place === 'seccion' },
  ],
  lazos: [
    { creature: 'buho-biblioteca', ok: (s, l) => s.unlocks.includes('lazos') && f(l, 'buho_confia'), needs: 11, text: 'El búho de la cúpula, si confía en ti y conoces el Rito de Llamada.' },
  ],
  canDie: () => false,
  codex: ['vael', 'vael-biblioteca', 'fracturas', 'ecos', 'ley-precio', 'rito', 'juegos'],
  study: ['buho-biblioteca'],
  canEnd: (_s, l) => happened(l, 'torneo'),
  met: ['fenwick', 'tamsin', 'brann'],
  allies: [{ npc: 'pell', dmg: '1d4' }, { npc: 'ysolde', dmg: '1d6' }],
  home: 'Vael',
  dieRule: 'Nadie muere en este prólogo por decisión del narrador.',
  defeat: 'La tinta te cubre la cara y caes entre estanterías. Te despiertas con la lámpara del celador encima.',
  outcome: (_s, l) => {
    const e = entraron(l);
    const pell = !e ? 'Pell sigue en Vael, contigo.' : f(l, 'prueba_tercero') ? 'Pell y tú seguís en Vael.' : f(l, 'confesar') ? 'Pell sigue en Vael. Tú no, al menos oficialmente.' : 'Pell fue expulsado por tu silencio.';
    return { title: f(l, 'prueba_tercero') ? 'Demostraste que alguien os usó.' : e ? 'Alguien cargó con la culpa.' : 'La biblioteca puede esperar.', lines: [
      pell,
      f(l, 'prestamo_fenwick') ? 'Le debes dinero a Fenwick Rhode.' : 'No le debes nada a nadie, de momento.',
      f(l, 'pista_diario') ? 'Tienes el diario de Tobías Rell.' : 'Tobías Rell sigue siendo solo un nombre.',
      'El Torneo de las Casas empieza. ¿Qué es una Fractura, y puede curarse?',
    ] };
  },
};
