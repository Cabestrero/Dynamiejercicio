// Acto I de la Ceniza: «La lista». Tu nombre verdadero aparece entre los tributos de los Juegos.
import type { Bible } from '../../engine/bibleTypes';
import { TONE, f, happened, pf, vivo0 } from './common';

const GUARDIA = { hp: 7, def: 12, atk: 3, dmg: '1d6' };
/** El protagonista escapa a la leva si se esconde bien, si cambia la lista o si alguien con poder lo protege. */
export const libreDeLeva = (l: Parameters<Bible['canEnd']>[1]) => f(l, 'lista_cambiada') || f(l, 'escondite') || f(l, 'proteccion_sabine');

export const CENIZA_ACTO1: Bible = {
  origin: 'ceniza',
  title: 'La lista',
  tone: TONE,
  world: `Orvane, Era del Anillo Roto. Los Bajos de Aurelia son los barrios sin sol bajo la capital, llenos de refugiados de Ishmer, la provincia arrasada en la Purga de Ceniza. El Tono Vacío está prohibido y se castiga con la muerte. Cada siete años se celebran los Juegos de la Ascensión: dos tributos de 15 a 19 años por región, retransmitidos; solo queda uno.
Ha pasado un mes desde el Rito. Hoy se pregona en los pozos la lista de tributos de Aurelia. En ella aparece un nombre de Ishmer que nadie debería conocer: el nombre verdadero del protagonista, con la nota «de Ishmer, sin papeles». La leva pasa a recoger a los tributos el día 5 por la tarde.

VERDAD OCULTA (solo para ti):
- Puso el nombre Kaeda, «la Viuda Gris», líder de la Hermandad de la Ceniza, por medio de Corvo: quiere un portador de Vacío dentro del Cráter de Estelita, porque cree que allí se puede herir al Emperador. Corvo sobornó al registrador Abel Wint con oro de la Hermandad.
- Las pruebas: el registro de inscripciones de la oficina de tributos (Aurelia de arriba) tiene la entrada de puño de Wint, con fecha de un día en que la oficina estaba cerrada; Wint gasta de pronto en la taberna del Candil Ciego.
- El nombre verdadero del protagonista solo podía conocerlo alguien con el expediente de la Purga (Sabine Holt lo tiene) o alguien que estuvo en Ishmer: Kaeda estuvo. Fue ella quien soltó la mano del protagonista en Ishmer para salvarse; no lo dirá salvo acorralada.
- Sabine Holt odia los Juegos más de lo que deja ver. Si el protagonista le demuestra que la lista fue comprada, puede tachar el nombre o protegerle, a un precio.
- Salir de la lista: (1) cambiar el registro antes de la leva (prueba difícil, de noche); (2) esconderse en los túneles con ayuda; (3) la protección de Sabine; (4) aceptar ser tributo.`,
  start: {
    day: 1, franja: 'mañana', place: 'pozos',
    opening: s => [
      'El pregonero sube al brocal del pozo grande con un rollo de papel y una campanilla. En los Bajos todos se callan cuando suena: suele ser una leva, una multa o un muerto.',
      'Lee los tributos de Aurelia para los Juegos de la Ascensión. Dos nombres. El primero es el hijo de un panadero de arriba. El segundo no lo había dicho nadie en voz alta desde Ishmer: es tu nombre verdadero, el que creías olvidado, seguido de «de Ishmer, sin papeles».',
      vivo0(s, 'teodor') && !pf(s, 'huir_con_lia') ? 'A tu lado, Teodor se queda blanco. Lía tira de tu manga: «¿Ese eres tú?».' : 'A tu lado no hay nadie que sepa qué significa ese nombre. Solo tú.',
      'La leva pasa a recoger a los tributos dentro de cinco días. ¿Qué haces?',
    ],
    suggestions: ['Pido ver el papel al pregonero', 'Vuelvo a casa sin decir nada', 'Busco a Corvo en el Candil Ciego', 'Me escondo en los túneles'],
  },
  places: [
    { id: 'pozos', name: 'La plaza de los Pozos', desc: 'El pozo grande, los tablones de avisos, la luz que cae como agua sucia.' },
    { id: 'casa', name: 'La casa de Teodor', desc: 'Dos habitaciones bajo una escalera, la mesa de copias y la cama de Lía.' },
    { id: 'taberna', name: 'El Candil Ciego', desc: 'La taberna sin ventanas donde Corvo tiene su mesa y donde beben los que cobran de más.' },
    { id: 'oficina', name: 'La oficina de tributos', desc: 'En Aurelia de arriba, junto a la plaza de los Anillos: mostrador, archivo de registros y un guardia de noche.' },
    { id: 'inquisicion', name: 'La oficina de la inquisición', desc: 'Calle de los Pozos. El despacho de Sabine Holt.' },
    { id: 'refugio', name: 'El refugio de la Hermandad', desc: 'Un aljibe seco bajo los Bajos, con camastros, armas y un mapa del Cráter en la pared.' },
    { id: 'tuneles', name: 'Los túneles', desc: 'Antiguos desagües. Por aquí se esconden los que no quieren ser encontrados.', away: true },
  ],
  npcs: [
    { id: 'teodor', name: 'Teodor Orlen', role: 'tu padre adoptivo, escribano', bond: 'Teodor Orlen', where: 'pozos',
      desc: 'Gafas remendadas, dedos de tinta.', personality: 'Meticuloso, tierno, culpable.',
      wants: 'Sacarte de esa lista, cueste lo que cueste.', fears: 'Haber sido él quien dejó una pista de tu nombre.',
      secret: 'Sabe falsificar el sello de la oficina de tributos si alguien le trae una muestra.' },
    { id: 'lia', name: 'Lía', role: 'tu hermana adoptiva', bond: 'Lía', where: 'pozos',
      desc: 'Nueve años, rodillas peladas.', personality: 'Curiosa, valiente a destiempo.', wants: 'Que no te vayas.', fears: 'Quedarse sola.',
      secret: 'Conoce un paso de los túneles que sale al patio trasero de la oficina de tributos: lo usan los niños para robar fruta del mercado de arriba.' },
    { id: 'corvo', name: 'Corvo', role: 'contacto de la Hermandad', where: 'taberna',
      desc: 'Guantes de piel, voz suave.', personality: 'Encantador, paciente, nunca miente del todo.',
      wants: 'Que aceptes ser tributo, con la Hermandad detrás.', fears: 'Que Kaeda le culpe si fallas.',
      secret: 'Sobornó al registrador Abel Wint para inscribir el nombre. Lo hizo por orden de Kaeda.' },
    { id: 'kaeda', name: 'Kaeda, la Viuda Gris', role: 'líder de la Hermandad de la Ceniza', where: 'refugio',
      desc: 'Sesenta años, pelo blanco, la mitad de la cara quemada.', personality: 'Serena, justa en lo que quiere, terrible en lo que hace.',
      wants: 'Un portador de Vacío dentro del Cráter para herir al Emperador.', fears: 'Morir sin que nadie pague por Ishmer.',
      secret: 'Estuvo en Ishmer. Fue ella quien soltó la mano del protagonista para salvarse. Por eso sabe su nombre. Solo lo confesará acorralada.' },
    { id: 'sabine', name: 'Sabine Holt', role: 'inquisidora', bond: 'Sabine Holt', where: 'inquisicion',
      desc: 'Uniforme gris, ojos que no parpadean.', personality: 'Justa a su manera, implacable.',
      wants: 'Que ningún niño muera por un juego del Imperio.', fears: 'Deberle algo a la Hermandad.',
      secret: 'Odia los Juegos: su hija habría sido tributo. Si le demuestran que la lista fue comprada, puede tachar el nombre o proteger al protagonista, pero querrá saber su Tono.' },
    { id: 'wint', name: 'Abel Wint', role: 'registrador de tributos', where: 'taberna',
      desc: 'Calvo, sudoroso, anillo nuevo.', personality: 'Cobarde, vanidoso.', wants: 'Gastar tranquilo.', fears: 'Que se sepa.',
      secret: 'Inscribió el nombre por oro de Corvo, con una fecha falsa (un día en que la oficina estaba cerrada).' },
  ],
  flags: [
    { id: 'pista_wint', text: 'Sabes que el registrador Abel Wint gasta oro de pronto.' },
    { id: 'pista_fecha', text: 'Has visto la entrada del registro: tiene fecha de un día en que la oficina estaba cerrada.', needs: 14 },
    { id: 'wint_confiesa', text: 'Wint ha confesado que le pagó Corvo.', needs: 13, requires: ['pista_wint'] },
    { id: 'kaeda_sabida', text: 'Sabes que la orden vino de Kaeda.' },
    { id: 'mano_soltada', text: 'Kaeda ha confesado que soltó tu mano en Ishmer.', needs: 16, requires: ['kaeda_sabida'] },
    { id: 'paso_lia', text: 'Lía te ha enseñado el paso de los túneles al patio de la oficina.' },
    { id: 'lista_cambiada', text: 'Has cambiado el registro: tu nombre ya no está en la lista.', needs: 16, until: 'leva' },
    { id: 'escondite', text: 'Tienes un escondite seguro en los túneles para cuando pase la leva.', needs: 12, until: 'leva' },
    { id: 'proteccion_sabine', text: 'Sabine te protege: tacha tu nombre a cambio de saber tu Tono.', requires: ['wint_confiesa'], until: 'leva' },
    { id: 'aceptar', text: 'Aceptas ser tributo.' },
    { id: 'pacto_hermandad', text: 'Has aceptado la ayuda de la Hermandad en los Juegos.' },
    { id: 'rito_llamada', text: 'Conoces el Rito de Llamada (Nils el cerero te lo enseña).', needs: 12 },
    { id: 'rata_confia', text: 'Una rata farolera confía en ti.', needs: 10 },
    { id: 'lejos', text: 'El protagonista está escondido en los túneles.' },
  ],
  events: [
    { id: 'corvo_cita', day: 2, franja: 'tarde',
      text: () => 'Un niño trae un mensaje: Corvo espera al protagonista en el Candil Ciego, «para hablar de tu nombre». Si no va, Corvo vendrá a la casa al anochecer.' },
    { id: 'citacion', day: 3, franja: 'mañana',
      text: () => 'Dos guardias de la inquisición dejan una citación: Sabine Holt quiere ver al tributo «de Ishmer, sin papeles» en su despacho. No es una detención. Todavía.' },
    { id: 'kaeda', day: 3, franja: 'noche',
      text: s => f(s.libre!, 'pacto_hermandad') || s.libre!.place === 'refugio' ? 'Kaeda, la Viuda Gris, recibe al protagonista en el aljibe de la Hermandad. Le habla del Cráter, del Emperador y de Ishmer.' : 'Esa noche alguien deja en la puerta de la casa una flor de ceniza, el signo de la Hermandad, y un mapa del aljibe.' },
    { id: 'guardia', day: 4, franja: 'noche',
      text: () => 'Esta noche cambia la guardia de la oficina de tributos: durante una hora, el archivo de registros solo lo vigila un viejo que se duerme. Es la última noche antes de la leva.' },
    { id: 'leva', day: 5, franja: 'tarde',
      text: s => libreDeLeva(s.libre!) ? 'La leva baja a los Bajos con tambores. Buscan el nombre de Ishmer. No lo encuentran.' : 'La leva baja a los Bajos con tambores y cuatro guardias. Vienen a la casa de Teodor a por el tributo de Ishmer.',
      fight: s => {
        const l = s.libre!;
        if (libreDeLeva(l) || f(l, 'aceptar') || f(l, 'lejos') || l.place !== 'casa') return null;
        return { enemies: [1, 2].map(i => ({ id: `guardia-${i}`, name: `Guardia de la leva ${i}`, ...GUARDIA })), ally: null, advantage: null, reason: 'leva' };
      },
      resolve: (_s, l) => (libreDeLeva(l) || f(l, 'aceptar') || l.place === 'casa' ? [] : (l.flags.teodor_detenido = true, ['Como no te encuentran, se llevan a Teodor para que hables.'])) },
    { id: 'despues', day: 6, franja: 'mañana',
      text: s => libreDeLeva(s.libre!) ? 'Amanece en los Bajos. Tu nombre ya no está en la lista, pero alguien lo puso ahí, y lo sabe.' : f(s.libre!, 'aceptar') || s.libre!.flags.leva_ganado === false ? 'Amanece en la residencia de tributos de Aurelia de arriba. Hay sábanas limpias y un espejo-eco en la pared.' : 'Amanece en los Bajos. La ciudad te busca.' },
  ],
  hitos: [
    { id: 'infusion', text: 'La Infusión: el Aliento llega al arma en un momento límite (la leva) o enseñado por la Hermandad.', ok: (s, l) => s.unlocks.includes('rito') && (happened(l, 'leva') || f(l, 'pacto_hermandad')), reason: 'El Aliento llegó al acero la semana de la lista.' },
    { id: 'lazos', text: 'Lazos: conocer el Rito de Llamada.', ok: (_s, l) => f(l, 'rito_llamada'), reason: 'Nils el cerero te enseñó el Rito de Llamada.' },
  ],
  enemies: [
    { id: 'guardia', name: 'Guardia', ...GUARDIA, where: 'en Aurelia de arriba o la oficina', max: 2, ok: l => ['oficina', 'inquisicion', 'pozos'].includes(l.place) },
  ],
  lazos: [
    { creature: 'rata-farolera', ok: (s, l) => s.unlocks.includes('lazos') && f(l, 'rata_confia'), needs: 10, text: 'Una rata farolera de los túneles.' },
  ],
  canDie: (_s, _l, npc) => npc === 'wint' || npc === 'corvo',
  codex: ['juegos', 'juegos-verdad', 'hermandad', 'hermandad-precio', 'purga', 'los-bajos', 'aurelia'],
  study: ['rata-farolera'],
  canEnd: (_s, l) => happened(l, 'despues'),
  met: ['corvo', 'sabine'],
  allies: [{ npc: 'corvo', dmg: '1d6' }],
  home: 'los Bajos',
  dieRule: 'Solo Wint y Corvo pueden morir por la historia. Teodor, Lía, Sabine y Kaeda no mueren en este acto.',
  defeat: 'Un golpe de porra y el suelo de piedra. Cuando abres los ojos, tienes grilletes.',
  outcome: (_s, l) => ({
    title: libreDeLeva(l) ? 'Borraste tu nombre de la lista.' : f(l, 'aceptar') ? 'Aceptaste ser tributo.' : f(l, 'leva_ganado') ? 'Rompiste la leva a golpes. Ahora te buscan.' : 'Te llevó la leva.',
    lines: [
      f(l, 'mano_soltada') ? 'Sabes que Kaeda soltó tu mano en Ishmer.' : f(l, 'kaeda_sabida') ? 'Sabes que Kaeda puso tu nombre en la lista.' : 'No sabes quién conocía tu nombre verdadero.',
      f(l, 'teodor_detenido') ? 'Teodor está preso por tu culpa.' : 'Teodor sigue en casa, copiando.',
      f(l, 'proteccion_sabine') ? 'Sabine Holt sabe tu Tono, y te protege.' : 'Sabine Holt no sabe lo que eres.',
      'Acto II: los Juegos de la Ascensión te esperan, dentro o fuera de la arena.',
    ],
  }),
};
