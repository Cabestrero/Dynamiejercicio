// Acto I de Kirasame: «El camino de Amagiri». Del prólogo al puesto de los Vigías, con el Examen a la vista.
import type { Bible } from '../../engine/bibleTypes';
import { TONE, f, happened, pf, vivo0 } from './common';

const HUECO = { hp: 6, def: 11, atk: 3, dmg: '1d6' };
const BANDIDO = { hp: 7, def: 11, atk: 3, dmg: '1d6' };
/** Para presentarse al Examen hace falta una carta, un aval o ganarse el sitio en la prueba de entrada. */
export const inscrito = (l: Parameters<Bible['canEnd']>[1]) => f(l, 'carta_entregada') || f(l, 'aval_kanzaki') || f(l, 'prueba_ingreso');

export const KIRASAME_ACTO1: Bible = {
  origin: 'kirasame',
  title: 'El camino de Amagiri',
  tone: TONE,
  world: `Orvane, Era del Anillo Roto. Kirasame es la provincia de la lluvia eterna: montañas, bambú, té y faroles de estelita. Los Vigías son la orden que caza Huecos en la frontera; cada año celebran el Examen de Vigía, con fases mortales, y quien lo pasa recibe la licencia de Bronce. El puesto de reclutamiento de esta provincia está en Amagiri, una ciudad amurallada a cuatro días de camino de Tsuyuno.
Han pasado tres semanas desde la noche del ataque en Tsuyuno. El protagonista sale hacia Amagiri con la carta de los Vigías que Genzō guardaba (el aval que la familia recibió cuando Kenji se presentó). Faltan dieciocho días para el Examen.

VERDAD OCULTA (solo para ti):
- Kenji no murió en el Examen: falló la prueba moral secreta (se negó a abandonar a un compañero herido) y lo «trasladaron» a un puesto del Muro Este, donde el Imperio fuerza Pactos a los descartados. Así se convirtió en Hueco. El registro de su traslado está en el archivo sellado del puesto de Amagiri, firmado por el teniente Kanzaki.
- La carta que lleva el protagonista no es un aval: es la notificación sellada del traslado de Kenji, dirigida a Genzō, que nunca se atrevió a abrirla. Si se abre (antes o después), dice «trasladado al Muro Este por decisión del examinador».
- Kanzaki firmó el traslado sin saber qué pasaba en el Muro Este. Lo sospecha desde hace un año y bebe por eso. Si el protagonista le enseña la carta o las pruebas, puede ayudarle (aval) o intentar silenciarle.
- Natsu, la buhonera, pasa estelita de contrabando bajo el fondo falso de su carro. No es mala persona: la vende a aldeas que no pueden pagar faroles.
- Hoshi Arata, otro aspirante, viene de una familia de samuráis de Amagiri que vive de los Vigías. Su hermana mayor también fue «trasladada».
- Los Huecos que siguen el camino buscan algo: van tras el rastro de Kenji, que va hacia el Muro.`,
  start: {
    day: 1, franja: 'mañana', place: 'camino',
    opening: s => [
      'Tres semanas después de la noche del farol apagado, el camino de Amagiri baja de la montaña entre bambú y niebla. Llevas en el pecho la carta de los Vigías, envuelta en tela encerada. Genzō te la dio sin decir qué era.',
      vivo0(s, 'mio') ? 'Mio camina a tu lado con un hatillo y la barbilla alta. Dice que viene a acompañarte hasta Amagiri. No dice qué piensa hacer después.' : 'Caminas solo. En Tsuyuno nadie ha querido mirarte a los ojos al despedirte.',
      'Delante, en el cruce, una buhonera con un carro tirado por un buey intenta sacar una rueda del barro. Te mira, mira tu arma y sonríe: «¿Vais a Amagiri? Yo también. Cuatro días de camino se hacen mejor en compañía, y los Huecos lo saben».',
      `Faltan dieciocho días para el Examen. ${pf(s, 'kenji_recuerda') || pf(s, 'kenji_herido') ? 'Y en algún lugar de estas montañas, lo que queda de Kenji camina en la misma dirección.' : 'Y lo que le pasó a Kenji sigue sin respuesta.'}`,
      '¿Qué haces?',
    ].filter(Boolean),
    suggestions: ['Ayudo a la buhonera con la rueda', 'Abro la carta de Genzō', 'Sigo el camino sin detenerme', 'Pregunto a la buhonera por los Huecos'],
  },
  places: [
    { id: 'camino', name: 'El camino de Amagiri', desc: 'Una calzada de losas entre bambú, con santuarios de piedra cada pocas leguas.' },
    { id: 'posada', name: 'La posada de Kuroyama', desc: 'A medio camino: un pueblo de leñadores, una posada con baño caliente y un tablón de avisos.' },
    { id: 'paso', name: 'El paso de las Grullas', desc: 'Un desfiladero estrecho con un puente colgante sobre un río crecido.' },
    { id: 'bosque', name: 'El bosque de bambú', desc: 'Fuera del camino. Silencio, lluvia y huellas de zorro.', away: true },
    { id: 'amagiri', name: 'Amagiri', desc: 'Ciudad amurallada de tejados negros. Mercado, templos, la casa de los Arata.' },
    { id: 'puesto', name: 'El puesto de los Vigías', desc: 'Un fuerte de madera junto a la muralla: patio de entrenamiento, oficina de inscripción y un archivo con cerrojo.' },
  ],
  npcs: [
    { id: 'mio', name: 'Mio', role: 'tu mejor amiga', bond: 'Mio', where: 'camino', startWhere: s => (vivo0(s, 'mio') ? 'camino' : 'amagiri'),
      desc: 'Dieciséis años, manos de alfarera, una cicatriz nueva en la frente.', personality: 'Valiente, testaruda, se ríe cuando tiene miedo.',
      wants: 'Presentarse también al Examen, aunque no se lo ha dicho a nadie.', fears: 'Que la dejen atrás otra vez.',
      secret: 'Ha guardado el farol roto de su casa y piensa que los Vigías podrían haber evitado lo de Tsuyuno.' },
    { id: 'natsu', name: 'Natsu', role: 'buhonera', where: 'camino',
      desc: 'Veinte años, sombrero de paja enorme, un buey llamado Señor Lento.', personality: 'Charlatana, generosa, rápida con el cuchillo.',
      wants: 'Llegar a Amagiri con su carga.', fears: 'Que los aduaneros del puesto registren el carro.',
      secret: 'Lleva estelita de contrabando bajo el fondo falso del carro. Conoce un atajo por el bosque que evita el paso.' },
    { id: 'hoshi', name: 'Hoshi Arata', role: 'aspirante a Vigía', where: 'posada',
      desc: 'Diecisiete años, armadura heredada que le queda grande, katana impecable.', personality: 'Orgulloso, correcto, solitario; cumple su palabra.',
      wants: 'Pasar el Examen y limpiar el nombre de su familia.', fears: 'Acabar como su hermana.',
      secret: 'Su hermana Aiko fue «trasladada» tras el Examen hace dos años. Tiene una carta suya que habla del Muro Este.' },
    { id: 'kanzaki', name: 'Teniente Rui Kanzaki', role: 'Vigía de Plata, jefe del puesto', where: 'puesto',
      desc: 'Cuarenta años, una pierna rígida, olor a sake.', personality: 'Cansado, irónico, todavía decente bajo la culpa.',
      wants: 'No pensar en el Muro Este.', fears: 'Que se sepa lo que firmó.',
      secret: 'Firmó el traslado de Kenji y de Aiko Arata. Sospecha qué pasa en el Muro Este. Puede avalar a un aspirante sin carta.' },
    { id: 'genzo', name: 'Genzō', role: 'tu abuelo, antiguo Vigía', bond: 'Genzō', where: 'amagiri', startWhere: () => 'amagiri',
      desc: 'Viejo, apoyado en un bastón, ha venido en el carro del correo.', personality: 'Seco, orgulloso, roto por dentro.',
      wants: 'Que no cometas su error.', fears: 'Lo que dice la carta.',
      secret: 'Llevó a Kenji al Examen. Nunca abrió la carta. Llega a Amagiri el día 3 por la tarde, si sigue vivo.' },
  ],
  flags: [
    { id: 'carta_abierta', text: 'Has abierto la carta: Kenji fue «trasladado al Muro Este».' },
    { id: 'natsu_amiga', text: 'Natsu confía en ti.' },
    { id: 'contrabando_sabido', text: 'Sabes que Natsu lleva estelita escondida.' },
    { id: 'atajo', text: 'Vas por el atajo del bosque con Natsu y evitas el paso.', until: 'emboscada' },
    { id: 'hoshi_aliado', text: 'Hoshi viaja contigo y te cubre la espalda.' },
    { id: 'carta_aiko', text: 'Hoshi te ha enseñado la carta de su hermana Aiko.' },
    { id: 'carta_entregada', text: 'Has entregado la carta en el puesto y te han inscrito.', after: 'llegada' },
    { id: 'prueba_ingreso', text: 'Has superado la prueba de entrada del patio y te han inscrito.', needs: 14, after: 'llegada' },
    { id: 'aval_kanzaki', text: 'Kanzaki te avala para el Examen.', needs: 15, after: 'llegada' },
    { id: 'archivo', text: 'Has leído el registro sellado del archivo: Kanzaki firmó el traslado de Kenji.', needs: 15, after: 'llegada' },
    { id: 'kanzaki_confiesa', text: 'Kanzaki te ha contado lo que sospecha del Muro Este.', requires: ['carta_abierta'] },
    { id: 'mio_inscrita', text: 'Mio se inscribe también en el Examen.' },
    { id: 'rito_llamada', text: 'Conoces el Rito de Llamada (Genzō o el templo de Amagiri te lo enseñan).', needs: 12 },
    { id: 'zorro_confia', text: 'Un zorro de lluvia del bosque confía en ti.', needs: 11 },
    { id: 'genzo_perdona', text: 'Genzō y tú habéis hablado de Kenji sin gritar.', after: 'genzo_llega' },
    { id: 'lejos', text: 'El protagonista está fuera del camino.' },
  ],
  events: [
    { id: 'aviso', day: 1, franja: 'noche',
      text: () => 'En el tablón de la posada de Kuroyama alguien ha clavado un aviso de los Vigías: «Huecos en el paso de las Grullas. Viajad de día y en grupo». Debajo, con otra letra: «Uno de ellos habla».' },
    { id: 'emboscada', day: 2, franja: 'anochecer',
      text: s => f(s.libre!, 'atajo') ? 'Desde el atajo del bosque se oyen gritos en el paso de las Grullas: los Huecos han caído sobre unos viajeros. El protagonista y Natsu los esquivan.'
        : 'En el paso de las Grullas, con el puente a la vista, la niebla se espesa. Las sombras salen de entre las rocas: Huecos menores, tres, y una voz detrás que dice el nombre del protagonista con la voz de Kenji.',
      fight: s => {
        const l = s.libre!;
        if (f(l, 'atajo') || l.place !== 'paso') return null;
        const ally = f(l, 'hoshi_aliado') && l.npcs.hoshi.alive ? { name: 'Hoshi Arata', dmg: '1d8', from: 1 } : l.npcs.natsu.where === 'paso' ? { name: 'Natsu', dmg: '1d4', from: 2 } : null;
        return { enemies: [1, 2, 3].map(i => ({ id: `hueco-${i}`, name: `Hueco menor ${i}`, ...HUECO })), ally, advantage: f(l, 'natsu_amiga') ? 'Natsu enciende una lámpara de estelita: los Huecos dudan. Ventaja en la primera ronda.' : null, reason: 'emboscada' };
      } },
    { id: 'llegada', day: 3, franja: 'mañana',
      text: () => 'Amagiri aparece entre la lluvia: muralla negra, tejados curvos, el estandarte de los Vigías sobre el fuerte de madera. En la puerta, aduaneros registrando carros. La oficina de inscripción abre hasta el día 5.',
      resolve: (_s, l) => { for (const id of ['natsu', 'mio', 'hoshi']) if (l.npcs[id].alive && l.npcs[id].where !== 'bosque') l.npcs[id].where = 'amagiri'; return []; } },
    { id: 'genzo_llega', day: 3, franja: 'tarde',
      text: s => s.libre!.npcs.genzo.alive ? 'Genzō llega a Amagiri en el carro del correo, empapado y furioso por no haber podido venir antes. Pregunta por la carta.' : 'Llega el carro del correo de Tsuyuno. Trae una nota de Sayo, si vive, o de Ren el monje: «Que la carta no te pese más que a él».' },
    { id: 'registro', day: 4, franja: 'noche',
      text: s => f(s.libre!, 'contrabando_sabido') || f(s.libre!, 'natsu_amiga')
        ? 'Los aduaneros registran los carros del mercado. Natsu está pálida: si encuentran la estelita, la ahorcan. Busca al protagonista con la mirada.'
        : 'Los aduaneros registran los carros del mercado y encuentran estelita bajo el fondo falso del carro de una buhonera. Se la llevan al calabozo del puesto.',
      resolve: (_s, l) => (f(l, 'natsu_amiga') || f(l, 'contrabando_sabido') ? [] : (l.npcs.natsu.where = 'puesto', ['Natsu está presa en el puesto.'])) },
    { id: 'cierre', day: 5, franja: 'tarde',
      text: s => inscrito(s.libre!) ? 'La oficina de inscripción cierra. El nombre del protagonista está en la lista del Examen de este año.' : 'La oficina de inscripción cierra. El nombre del protagonista no está en la lista. Kanzaki sigue en su despacho, y queda una noche.' },
    { id: 'partida', day: 6, franja: 'mañana',
      text: () => 'Al alba, los aspirantes inscritos forman en el patio del puesto. Kanzaki lee la lista. En trece días saldrá la columna hacia el lugar del Examen, que nadie dice en voz alta.' },
  ],
  hitos: [
    { id: 'infusion', text: 'La Infusión: el Aliento llega al arma en un momento límite (en el paso o entrenando con Genzō o Kanzaki).', ok: (s, l) => s.unlocks.includes('rito') && (f(l, 'emboscada_ganado') || f(l, 'genzo_perdona') || f(l, 'aval_kanzaki')), reason: 'El Aliento llegó al acero por primera vez, camino de Amagiri.' },
    { id: 'lazos', text: 'Lazos: conocer el Rito de Llamada.', ok: (_s, l) => f(l, 'rito_llamada'), reason: 'Aprendiste el Rito de Llamada camino de Amagiri.' },
  ],
  enemies: [
    { id: 'hueco-menor', name: 'Hueco menor', ...HUECO, where: 'de noche, en el paso o el bosque', max: 3, ok: l => (l.place === 'paso' || l.place === 'bosque') && (l.franja === 'noche' || l.franja === 'anochecer') },
    { id: 'bandido', name: 'Bandido', ...BANDIDO, where: 'en el camino o el bosque', max: 3, ok: l => ['camino', 'bosque', 'paso'].includes(l.place) },
  ],
  lazos: [
    { creature: 'zorro-lluvia', ok: (s, l) => s.unlocks.includes('lazos') && f(l, 'zorro_confia'), needs: 11, text: 'Un zorro de lluvia del bosque que confíe en ti, si conoces el Rito de Llamada.' },
  ],
  canDie: (_s, _l, npc) => npc === 'natsu' || npc === 'hoshi',
  codex: ['vigias', 'huecos', 'huecos-personas', 'huecos-fabricados', 'kirasame', 'ecos', 'ley-precio'],
  study: ['hueco-menor', 'zorro-lluvia', 'lobo-ceniciento'],
  canEnd: (_s, l) => happened(l, 'partida'),
  met: ['mio', 'genzo'],
  allies: [{ npc: 'hoshi', dmg: '1d8' }, { npc: 'natsu', dmg: '1d4' }, { npc: 'mio', dmg: '1d4' }],
  home: 'el camino',
  dieRule: 'Solo Natsu y Hoshi pueden morir por la historia (en un combate perdido o por una mala decisión). Mio y Genzō no mueren en este acto.',
  defeat: 'Caes en las losas mojadas. Alguien te arrastra lejos de las sombras; despiertas con fiebre y el día ya ha cambiado.',
  outcome: (_s, l) => ({
    title: inscrito(l) ? 'Tu nombre está en la lista del Examen.' : 'Llegaste a Amagiri, pero no a la lista.',
    lines: [
      f(l, 'archivo') || f(l, 'kanzaki_confiesa') ? 'Sabes que Kenji fue «trasladado» al Muro Este, y quién lo firmó.' : f(l, 'carta_abierta') ? 'La carta dice «Muro Este». No sabes todavía qué significa.' : 'La carta sigue cerrada.',
      f(l, 'mio_inscrita') ? 'Mio se presenta contigo.' : 'Mio no se presenta al Examen.',
      !l.npcs.hoshi.alive ? 'Hoshi Arata murió en el camino.' : f(l, 'hoshi_aliado') ? 'Hoshi Arata te cubre la espalda.' : 'Hoshi Arata será un rival.',
      !l.npcs.natsu.alive ? 'Natsu murió.' : l.npcs.natsu.where === 'puesto' && !f(l, 'natsu_amiga') ? 'Natsu está presa por contrabando.' : 'Natsu sigue vendiendo luz a quien no puede pagarla.',
      'Acto II: el Examen de Vigía. ¿Qué es el Muro Este?',
    ],
  }),
};
