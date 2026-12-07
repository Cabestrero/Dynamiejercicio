// Prólogo libre de las Mil Velas: «El mapa a medias».
// Tu capitana entró en la Niebla y no volvió. Te dejó medio mapa cifrado, y la tripulación está a punto de vender el barco.
import { tonoById } from '../data/creation';
import type { Bible } from '../engine/bibleTypes';
import type { LibreState } from '../engine/libreTypes';
const f = (l: LibreState, id: string) => !!l.flags[id];
const happened = (l: LibreState, id: string) => l.events.includes(id);

const MARINERO = { hp: 6, def: 11, atk: 2, dmg: '1d6' };
/** Sin deuda pagada ni tripulación calmada, hay motín. */
export const hayMotin = (l: LibreState) => !f(l, 'deuda_pagada') && !f(l, 'tripulacion_calmada');

export const VELAS_LIBRE: Bible = {
  origin: 'velas',
  title: 'El mapa a medias',
  tone: 'Serio y humano, como Vinland Saga: el hambre, la lealtad y el mar pesan; nadie es un villano de cartón. Pensar bien se premia, como en Dr. Stone: el mapa es un acertijo real y descifrarlo cambia lo que pasa. Nada de épica fácil.',
  world: `Orvane vive la Era del Anillo Roto. A los quince años cada persona pasa el Rito de la Vela: una vela de estelita revela su Tono. Las Mil Velas son un archipiélago libre al sur del Imperio, con su propio Código de la Vela. Más allá está la Niebla, que nadie cruza y de la que nadie vuelve.
El protagonista tiene dieciséis años y lleva ocho en la cubierta de La Garza Terca, un bergantín viejo y querido. Su capitana, Mara Dunne, lo sacó de un puerto donde lo vendían por un saco de sal. Hace un año Mara navegó sola hacia la Niebla en un bote y no volvió. Le dejó una caja con medio mapa y una nota: «Termina tú el resto». La Garza está fondeada en Puerto Sal tras una tormenta. La tripulación no ha cobrado en tres meses.

EL MAPA (reglas fijas; el jugador puede resolverlo escribiendo su razonamiento o con pruebas; premia el razonamiento correcto):
- Las «costas» del mapa no son costas: son mareas dibujadas como islas (pista_mareas). Se ve comparándolas con las tablas de mareas de Anselm.
- Los números del margen son fechas de luna, no distancias (pista_lunas). Se ve con el almanaque del templo flotante o preguntando a Anselm por las lunas.
- La escala no está en leguas sino en días de corriente (pista_corriente). Anselm sabe que Mara seguía un patrón de corrientes.
- Con las tres claves se lee: Mara entró en la Niebla por una «puerta» que se abre con ciertas mareas, en una fecha exacta. Y el mapa marca, a medio día de Puerto Sal, el arrecife del Diente, con un pecio cargado de estelita.

VERDAD OCULTA (solo para ti):
- Iskra ya ha firmado la venta del barco al usurero imperial Graydon: lo entregará el día 4 por la noche, con el mapa incluido (Graydon lo quiere; trabaja para alguien de Aurelia). No se lo ha dicho a la tripulación.
- La contramaestre Dagna está con Iskra; el marinero Rook, con los que no quieren vender. Si nadie lo evita, la noche del día 4 habrá un motín.
- La estelita del pecio vale más que la deuda. Si el protagonista la encuentra y la usa para pagar a Graydon (marca deuda_pagada), no hay motín.
- Bo intentará separar a los dos bandos en el motín y recibirá una cuchillada, salvo que alguien lo proteja.
- La sacerdotisa Oona, del templo flotante, conoce el Rito de Llamada. Una raya de niebla ronda el arrecife.`,
  start: {
    day: 1, franja: 'mañana', place: 'cubierta',
    opening: s => [
      'La tormenta se fue de madrugada y dejó el mar como una sábana arrugada. La Garza Terca cruje en el fondeadero de Puerto Sal, con una verga rota y la vela mayor llena de remiendos nuevos.',
      `Bo canta en la cocina mientras quema algo. Anselm está sentado en la borda con la mano en el agua, como si le tomara el pulso al mar. —Cambia la corriente, ${s.character.name}. ¿Lo notas?`,
      'Iskra Vey baja a tierra muy temprano, sola, con la mejor chaqueta de Mara. No ha dicho adónde va.',
      'En tu coy, bajo la manta, sigue la caja de Mara: medio mapa y una nota. «Termina tú el resto».',
      '¿Qué haces?',
    ],
    suggestions: ['Saco el mapa de Mara y lo estudio con calma', 'Me siento con Anselm a hablar del mar', 'Sigo a Iskra a tierra', 'Ayudo a Bo antes de que queme el barco'],
  },
  places: [
    { id: 'cubierta', name: 'La cubierta de la Garza', desc: 'Tablas gastadas, cabos, la verga rota y la tripulación remendando.' },
    { id: 'cocina', name: 'La cocina de Bo', desc: 'Un cuartucho con un fogón, ollas colgadas y olor a pescado quemado.' },
    { id: 'camarote', name: 'El camarote de Mara', desc: 'Cerrado desde que se fue. Iskra tiene la llave. Dentro: cartas, el diario de navegación, las tablas de mareas.' },
    { id: 'bodega', name: 'La bodega', desc: 'Casi vacía: barriles de agua, un saco de galleta, ratas.' },
    { id: 'cofa', name: 'La cofa', desc: 'Lo más alto del palo mayor. Se ve todo el puerto y, al sur, la línea gris de la Niebla.' },
    { id: 'templo', name: 'El templo flotante', desc: 'Una balsa enorme de madera con un santuario de las Velas. La sacerdotisa Oona celebra los Ritos en el agua.' },
    { id: 'puerto', name: 'Puerto Sal', desc: 'Muelles, tabernas, redes, gaviotas. Gente de todas las islas.' },
    { id: 'graydon', name: 'La oficina de Graydon', desc: 'Una casa de piedra junto al muelle, con libros de cuentas y un guardia en la puerta.' },
    { id: 'arrecife', name: 'El arrecife del Diente', desc: 'A medio día en bote. Aguas claras, corales afilados y, abajo, un pecio con algo que brilla.' },
    { id: 'otro-barco', name: 'Otro barco', desc: 'Enrolarte en otra tripulación y zarpar. Dejarlo todo atrás.', away: true },
  ],
  npcs: [
    { id: 'bo', name: 'Bo Tellen', role: 'cocinero, tu mejor amigo', bond: 'Bo Tellen', where: 'cocina',
      desc: 'Grandote, calvo, con un delantal lleno de quemaduras.', personality: 'Hace reír a todos; no soporta los silencios ni las peleas.',
      wants: 'Que nadie de esta tripulación muera.', fears: 'Volver a ser el único superviviente.',
      secret: 'Fue el único superviviente de su tripulación anterior; se escondió en un barril mientras mataban a los demás. Si hay motín, se meterá en medio.' },
    { id: 'iskra', name: 'Iskra Vey', role: 'primera oficial, ahora al mando', bond: 'Iskra Vey', where: 'puerto',
      desc: 'Cuarenta años, delgada, el pelo recogido con un cabo.', personality: 'Dura, eficaz, cansada; no pide perdón.',
      wants: 'Que la tripulación coma este invierno.', fears: 'Ser la que hunde lo que Mara construyó.',
      secret: 'Ya firmó la venta del barco a Graydon, con el mapa incluido; lo entrega el día 4 por la noche. Perdió a su hijo pequeño en un invierno de hambre. Se dice que Mara los abandonó por un sueño.' },
    { id: 'anselm', name: 'Anselm', role: 'navegante casi ciego', bond: 'Anselm', where: 'cubierta',
      desc: 'Viejísimo, ojos blancos, manos como cuerda.', personality: 'Paciente, enigmático, habla en mareas.',
      wants: 'Que alguien termine lo que empezó Mara.', fears: 'Morir en tierra.',
      secret: 'Sabe que Mara seguía un patrón de corrientes y que la escala del mapa son días de corriente. Tiene las tablas de mareas memorizadas.' },
    { id: 'dagna', name: 'Dagna', role: 'contramaestre', where: 'cubierta',
      desc: 'Brazos tatuados, voz de trueno.', personality: 'Leal a Iskra, práctica, impaciente.',
      wants: 'Cobrar.', fears: 'Morir de hambre en tierra.',
      secret: 'Sabe lo de la venta y está de acuerdo.' },
    { id: 'rook', name: 'Rook', role: 'marinero', where: 'cubierta',
      desc: 'Joven, guapo, con un cuchillo que acaricia demasiado.', personality: 'Exaltado, orgulloso, romántico.',
      wants: 'Seguir a Mara a la Niebla.', fears: 'Ser un don nadie.',
      secret: 'Sospecha la venta. Está reuniendo a los que no quieren vender para quedarse con el barco por la fuerza.' },
    { id: 'graydon', name: 'Maestro Graydon', role: 'usurero imperial', where: 'graydon',
      desc: 'Pulcro, gris, con anteojos de oro.', personality: 'Exacto, cortés, inflexible; no es cruel.',
      wants: 'Cobrar lo que se le debe, siempre a tiempo.', fears: 'Fallar a su cliente de Aurelia.',
      secret: 'Su cliente en Aurelia quiere el mapa de Mara. Aceptaría estelita por la deuda si el pago llega antes del día 4 por la noche.' },
    { id: 'oona', name: 'Oona', role: 'sacerdotisa del templo flotante', where: 'templo',
      desc: 'Pies descalzos, collar de conchas, ojos verdes.', personality: 'Serena, burlona, sabia.',
      wants: 'Que el mar se respete.', fears: 'La Niebla.',
      secret: 'Conoce el Rito de Llamada y el almanaque de lunas. Conoció a Mara.' },
  ],
  flags: [
    { id: 'pista_mareas', text: 'Las «costas» del mapa son mareas dibujadas como islas.' },
    { id: 'pista_lunas', text: 'Los números del margen son fechas de luna.' },
    { id: 'pista_corriente', text: 'La escala del mapa son días de corriente.' },
    { id: 'mapa_descifrado', text: 'Has descifrado el mapa: sabes dónde y cuándo entró Mara en la Niebla.', requires: ['pista_mareas', 'pista_lunas', 'pista_corriente'] },
    { id: 'pecio_localizado', text: 'Sabes dónde está el pecio de estelita del arrecife del Diente.', requires: ['pista_mareas', 'pista_corriente'] },
    { id: 'estelita', text: 'Has sacado estelita del pecio.', needs: 13, requires: ['pecio_localizado'], until: 'motin' },
    { id: 'deuda_pagada', text: 'Has pagado la deuda a Graydon con la estelita del pecio.', requires: ['estelita'], until: 'motin' },
    { id: 'venta_sabida', text: 'Sabes que Iskra ya ha vendido el barco a Graydon.' },
    { id: 'tripulacion_calmada', text: 'Has unido a la tripulación: no habrá motín.', needs: 16, requires: ['venta_sabida'], until: 'motin' },
    { id: 'bo_protegido', text: 'Bo no se meterá en medio de la pelea (lo convenciste o lo encerraste en la cocina).', until: 'motin' },
    { id: 'rito_llamada', text: 'Oona te enseñó el Rito de Llamada.', needs: 12 },
    { id: 'raya_confia', text: 'La raya de niebla del arrecife confía en ti.', needs: 12 },
    { id: 'con_iskra', text: 'Te has puesto del lado de Iskra: se vende el barco.', after: 'venta_sabida_evento' },
    { id: 'con_rook', text: 'Lideras a los que se quedan con el barco y el mapa.', after: 'venta_sabida_evento' },
    { id: 'lejos', text: 'El protagonista se ha enrolado en otro barco.' },
  ],
  events: [
    { id: 'rito', day: 2, franja: 'mañana',
      text: s => `Toca el Rito de la Vela del protagonista en el templo flotante: sin inquisidor, la vela se enciende sobre el agua. Oona lo celebra; la tripulación que no está en tierra va en el bote a mirar. Cuando el protagonista abra la mano, la llama ${tonoById(s.character.tono)!.flame}: su Tono es ${tonoById(s.character.tono)!.name}. Narra el Rito cuando llegue al templo y propón {"type":"hito","id":"rito"}.` },
    { id: 'graydon_llega', day: 2, franja: 'noche',
      text: () => 'Graydon sube a bordo con un farol y un guardia. Saluda a Iskra con una inclinación, mira el barco como quien cuenta monedas y se va sin decir nada a nadie más. La tripulación murmura.' },
    { id: 'venta_sabida_evento', day: 3, franja: 'anochecer',
      text: s => f(s.libre!, 'venta_sabida')
        ? 'Rook reúne en la bodega a los que no quieren vender. Ya saben lo de Graydon. Mañana por la noche, dicen, el barco será suyo o de nadie.'
        : 'Rook ha descubierto la venta y lo grita en la cubierta: Iskra ha vendido el barco y el mapa de Mara. Dagna saca el cuchillo. Iskra no lo niega. Mañana por la noche Graydon viene a por el barco.',
      resolve: (_s, l) => { l.flags.venta_sabida = true; return []; } },
    { id: 'motin', day: 4, franja: 'noche',
      text: s => hayMotin(s.libre!)
        ? 'Graydon sube a bordo a recoger el barco. Rook y los suyos sacan los cuchillos. Dagna se pone delante de Iskra. La sangre está a un paso, y el protagonista en medio.'
        : f(s.libre!, 'deuda_pagada')
          ? 'Graydon sube a bordo, cuenta la estelita con sus anteojos de oro y rompe el contrato delante de todos. La Garza Terca sigue siendo vuestra.'
          : 'Graydon sube a bordo. Nadie saca un cuchillo: la tripulación ha decidido junta qué hacer. Graydon escucha y toma nota.',
      fight: s => {
        const l = s.libre!;
        if (!hayMotin(l) || f(l, 'lejos')) return null;
        const n = f(l, 'con_iskra') || f(l, 'con_rook') ? 2 : 3;
        return {
          enemies: Array.from({ length: n }, (_, i) => ({ id: `marinero-${i + 1}`, name: i === 0 && !f(l, 'con_rook') ? 'Rook' : `Marinero ${i + 1}`, ...MARINERO, hp: i === 0 ? 8 : 6 })),
          ally: l.npcs.dagna.alive ? { name: 'Dagna', dmg: '1d6', from: 2 } : null,
          advantage: f(l, 'venta_sabida') && (f(l, 'con_iskra') || f(l, 'con_rook')) ? 'Sabías lo que iba a pasar: tienes ventaja en la primera ronda.' : null,
          reason: 'motin',
        };
      } },
    { id: 'amanecer', day: 5, franja: 'mañana',
      text: () => 'Amanece en Puerto Sal. Se cuentan los heridos. Se decide quién se queda en la Garza y quién se va.',
      effects: () => [{ t: 'heal' }, { t: 'codex', id: 'niebla' }, { t: 'know', text: 'La otra mitad del mapa de Mara está en la Torre del Desafío, como premio del piso cincuenta.' }],
      resolve: (_s, l) => {
        if (!hayMotin(l) || f(l, 'lejos')) return [];
        const out: string[] = [];
        if (!f(l, 'bo_protegido')) out.push('Bo se metió en medio y recibió una cuchillada: no podrá volver a usar bien la mano derecha.');
        if (!f(l, 'motin_ganado') && l.npcs.anselm.alive) { l.npcs.anselm.alive = false; out.push('El motín se fue de las manos. Anselm murió, y con él la mitad de lo que sabías del mar.'); }
        return out;
      } },
  ],
  hitos: [
    { id: 'rito', text: 'El Rito de la Vela (en el templo flotante).', ok: (_s, l) => happened(l, 'rito'), reason: 'Rito de la Vela en el templo flotante de Puerto Sal.' },
    { id: 'infusion', text: 'La Infusión: el Aliento llega al arma en un momento límite.', ok: (s, l) => s.unlocks.includes('rito') && (happened(l, 'motin') || happened(l, 'amanecer')), reason: 'En la cubierta de la Garza, tu Aliento llegó al arma por primera vez.' },
    { id: 'lazos', text: 'Los Lazos: requiere el Rito de Llamada (Oona) y una criatura que confíe en ti.', ok: (_s, l) => f(l, 'rito_llamada') && f(l, 'raya_confia'), reason: 'Oona te enseñó el Rito de Llamada y una raya de niebla confió en ti.' },
  ],
  enemies: [
    { id: 'matones-graydon', name: 'Matón de Graydon', hp: 7, def: 12, atk: 3, dmg: '1d6', where: 'la oficina de Graydon o el puerto, si hay problemas', max: 2,
      ok: l => ['graydon', 'puerto'].includes(l.place) },
    { id: 'tiburon-arrecife', name: 'Tiburón del arrecife', hp: 8, def: 11, atk: 3, dmg: '1d8', where: 'el arrecife del Diente, en el agua', max: 1, ok: l => l.place === 'arrecife' },
  ],
  lazos: [
    { creature: 'raya-niebla', ok: (s, l) => s.unlocks.includes('lazos') && f(l, 'raya_confia'), needs: 12, text: 'La raya de niebla del arrecife, si confía en ti y conoces el Rito de Llamada.' },
  ],
  canDie: (_s, l, npc) => ['rook', 'dagna', 'graydon'].includes(npc) && happened(l, 'venta_sabida_evento'),
  codex: ['velas', 'codigo-vela', 'niebla', 'estelita', 'rito', 'imperio'],
  study: ['raya-niebla'],
  canEnd: (_s, l) => happened(l, 'amanecer'),
  met: ['dagna', 'rook', 'graydon', 'oona'],
  allies: [{ npc: 'dagna', dmg: '1d6' }, { npc: 'bo', dmg: '1d4' }],
  home: 'la Garza Terca',
  dieRule: 'Pueden morir por la historia: Rook, Dagna y Graydon, solo desde que se sabe la venta. Bo, Iskra y Anselm no (el motor decide lo de Anselm).',
  defeat: 'Te derriban contra la borda. Alguien grita tu nombre. Sigues vivo, con la boca llena de sal.',
  outcome: (_s, l) => {
    const barco = f(l, 'deuda_pagada') ? 'Pagaste la deuda con lo que el mapa prometía. La Garza sigue siendo vuestra.'
      : f(l, 'con_iskra') ? 'Vendisteis el barco. La tripulación comerá este invierno, y el mapa está en manos del Imperio.'
      : f(l, 'con_rook') || f(l, 'motin_ganado') ? 'Os quedasteis con el barco y con el mapa, y con una tripulación partida en dos.'
      : f(l, 'tripulacion_calmada') ? 'Uniste a la tripulación sin sangre. Ahora hay que decidir juntos qué hacer.' : 'El barco ya no es vuestro.';
    return { title: f(l, 'mapa_descifrado') ? 'Descifraste el mapa de Mara.' : 'El mapa sigue a medias.', lines: [
      barco,
      `Bo: ${hayMotin(l) && !f(l, 'bo_protegido') ? 'vivo, con la mano derecha inútil' : 'entero, y sigue cantando'}.`,
      `Anselm: ${l.npcs.anselm.alive ? 'vivo, con la mano en el agua' : 'muerto'}.`,
      'La otra mitad del mapa está en la Torre del Desafío. ¿Qué vio Mara al otro lado de la Niebla?',
    ] };
  },
};
