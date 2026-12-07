// Acto I de Mirr: «Brasaforja». Para despertar a Mirr hace falta un laboratorio, y el Gremio tiene uno.
import type { Bible } from '../../engine/bibleTypes';
import { TONE, f, happened, pf } from './common';

const AGENTE = { hp: 8, def: 12, atk: 4, dmg: '1d6' };
const elinDespierta = (s: Parameters<Bible['canEnd']>[0]) => pf(s, 'despertar_elin');
/** En el prólogo, Kestrel se llevó a Elin si nadie lo impidió y no la despertaste. */
const elinVendida = (s: Parameters<Bible['canEnd']>[0]) => !!s.past?.[0] && !elinDespierta(s) && !pf(s, 'kestrel_ganado') && !pf(s, 'kestrel_aliado') && !pf(s, 'elin_escondida');

export const MIRR_ACTO1: Bible = {
  origin: 'mirr',
  title: 'Brasaforja',
  tone: TONE,
  world: `Orvane, Era del Anillo Roto. El Silencio de Mirr es una región donde, hace cien años, todo el mundo se convirtió en piedra en un instante. El protagonista despertó hace poco. Ha descubierto cómo despertar a la piedra: una dosis de lejía de ceniza, estelita y resonancia (reglas fijas: sin las tres, no funciona; el vinagre daña la piedra).
Para hacer dosis suficientes hace falta estelita, un laboratorio y saber. Brasaforja es la ciudad del Gremio de Artífices, en el borde entre Mirr y las Llanuras de la Tormenta (Vaskar): hornos, talleres, contratos. El Imperio busca al «superviviente de Mirr».

VERDAD OCULTA (solo para ti):
- La Maestra Odalys Venn, del Gremio, quiere la fórmula para venderla al Imperio a precio de oro; pero si el protagonista le demuestra que funciona con su propia mano, empezará a dudar: su abuela está en Mirr, de piedra.
- El Capitán Ferro Lask, agente imperial, tiene orden de llevar al superviviente a Aurelia «para estudio». Llega el día 3 y hará una redada en el taller de Odalys el día 5 por la noche si sabe que el protagonista está allí.
- Una caravana del coleccionista imperial Duque Aurel Sabran pasa por Brasaforja el día 4 con estatuas de Mirr: si Kestrel vendió a Elin, va en ella.
- La Gran Tormenta del día 2 por la noche barre la llanura: quien esté a la intemperie sin refugio sufre.
- El Maestro Corwin (si se le despertó o se leyeron sus notas) fue quien intentó pronunciar el Nombre del Anillo hace cien años; la piedra es culpa suya.`,
  start: {
    day: 1, franja: 'mañana', place: 'llanura',
    opening: s => [
      'La llanura de Vaskar se abre al salir del Silencio como una herida: hierba gris, rocas con formas de animales y un cielo que nunca termina de decidirse. A lo lejos, el humo de los hornos de Brasaforja.',
      elinDespierta(s) ? 'Elin camina a tu lado, preguntándolo todo. Cada pocos pasos se mira las manos, como si temiera que volvieran a ser de piedra.'
        : elinVendida(s) ? 'Elin no está. Kestrel se la llevó a Aurelia, y tú vas en la misma dirección.' : 'Elin viaja en un carro, envuelta en mantas, de piedra, con la mano levantada hacia un pájaro que ya no está.',
      `${pf(s, 'kestrel_aliado') ? 'Kestrel lleva las riendas de la mula y silba.' : 'Vas solo, con lo que cabe en un zurrón y una dosis envuelta en tela.'} En el bolsillo llevas una carta de recomendación falsificada para el Gremio de Artífices.`,
      'Dos días hasta Brasaforja, y el cielo se oscurece al oeste. ¿Qué haces?',
    ],
    suggestions: ['Busco refugio antes de que llegue la tormenta', 'Sigo hacia Brasaforja sin parar', 'Estudio las rocas con forma de animal', 'Reviso cuánta estelita me queda'],
  },
  places: [
    { id: 'llanura', name: 'La llanura de Vaskar', desc: 'Hierba gris, rocas raras, ningún árbol. El viento no para.' },
    { id: 'cueva', name: 'La cueva de las Astas', desc: 'Una cueva en un cerro, con pinturas antiguas y una veta de estelita. Refugio.' },
    { id: 'puerta', name: 'La puerta de Brasaforja', desc: 'Muralla de ladrillo negro, aduana del Gremio, guardias con máscaras de cuero.' },
    { id: 'taller', name: 'El taller de Odalys Venn', desc: 'Hornos, alambiques, una mesa de piedra y un cuaderno con cerradura.' },
    { id: 'mercado', name: 'El mercado de las chispas', desc: 'Puestos de piezas, estelita de contrabando y la caravana del coleccionista cuando pasa.' },
    { id: 'ruinas', name: 'Las ruinas del santuario', desc: 'Fuera de la ciudad: un santuario de las Órdenes, medio enterrado. Lagartos de piedra.', away: true },
  ],
  npcs: [
    { id: 'elin', name: 'Elin', role: 'tu hermana pequeña', bond: 'Elin', where: 'llanura', startWhere: s => (elinVendida(s) ? 'ruinas' : 'llanura'),
      desc: 'Diez años.', personality: 'Risueña, mandona, valiente (si está despierta).', wants: 'Que le enseñes a silbar.', fears: 'La oscuridad.',
      secret: 'Si está de piedra y viaja contigo, Lask la quiere como prueba. Si Kestrel la vendió, va en la caravana del coleccionista que pasa el día 4 por el mercado.' },
    { id: 'kestrel', name: 'Kestrel', role: 'carroñero', bond: 'Kestrel', where: 'llanura', startWhere: s => (pf(s, 'kestrel_aliado') ? 'llanura' : 'mercado'),
      desc: 'Capa remendada, cuchillo largo, una mula vieja.', personality: 'Desconfiado, rápido, gracioso cuando no tiene miedo.',
      wants: 'Sobrevivir y, quizá, compensar algo.', fears: 'Volver a pasar hambre.',
      secret: 'Conoce al capataz de la caravana del coleccionista. Puede abrir sus carros si quiere.' },
    { id: 'odalys', name: 'Maestra Odalys Venn', role: 'artífice del Gremio', where: 'taller',
      desc: 'Cincuenta años, gafas de soldador en la frente, manos quemadas.', personality: 'Brillante, codiciosa, honesta con los datos.',
      wants: 'La fórmula para venderla.', fears: 'Que el Imperio se la quite.',
      secret: 'Su abuela está en Mirr, de piedra. Si ve la dosis funcionar, empezará a dudar de vender la fórmula.' },
    { id: 'lask', name: 'Capitán Ferro Lask', role: 'agente imperial', where: 'puerta',
      desc: 'Uniforme negro, guantes, una libreta con tu descripción.', personality: 'Educado, metódico, implacable.',
      wants: 'Llevar al superviviente de Mirr a Aurelia.', fears: 'Fallar al Ministerio.',
      secret: 'Llega el día 3. Si sabe que el protagonista está en el taller, hará una redada el día 5 por la noche.' },
    { id: 'pim', name: 'Pim', role: 'aprendiz de Odalys', where: 'taller',
      desc: 'Catorce años, hollín hasta las cejas.', personality: 'Charlatán, curioso, leal a quien le trata bien.',
      wants: 'Ser artífice de verdad.', fears: 'A Odalys cuando se enfada.', secret: 'Sabe dónde guarda Odalys la llave del cuaderno y los contratos con el Imperio.' },
  ],
  flags: [
    { id: 'refugio', text: 'Tienes refugio para la Gran Tormenta.', until: 'tormenta' },
    { id: 'estelita_cueva', text: 'Has sacado estelita de la veta de la cueva.', needs: 12 },
    { id: 'gremio_acepta', text: 'El Gremio te deja trabajar en el taller de Odalys.', after: 'llegada' },
    { id: 'dosis_demostrada', text: 'Has demostrado ante Odalys que la dosis funciona.', requires: ['gremio_acepta'] },
    { id: 'contratos', text: 'Has visto los contratos de Odalys con el Imperio.', needs: 14 },
    { id: 'odalys_duda', text: 'Odalys ya no quiere vender la fórmula.', requires: ['dosis_demostrada'] },
    { id: 'lask_despistado', text: 'Lask cree que el superviviente se ha ido de Brasaforja.', needs: 14, until: 'redada' },
    { id: 'elin_rescatada', text: 'Has sacado a Elin de la caravana del coleccionista.', needs: 15, after: 'caravana' },
    { id: 'kestrel_aliado', text: 'Kestrel está de tu parte.' },
    { id: 'rito_llamada', text: 'Conoces el Rito de Llamada (pinturas de la cueva o las ruinas).', needs: 12 },
    { id: 'lagarto_confia', text: 'Un lagarto de piedra de las ruinas confía en ti.', needs: 10 },
    { id: 'lejos', text: 'El protagonista está fuera de la ciudad.' },
  ],
  events: [
    { id: 'tormenta', day: 2, franja: 'noche',
      text: s => f(s.libre!, 'refugio') ? 'La Gran Tormenta cae sobre la llanura: rayos verdes, piedras que cantan. El protagonista la pasa a cubierto.' : 'La Gran Tormenta cae sobre la llanura: rayos verdes, granizo, viento que arranca la hierba. El protagonista está a la intemperie.',
      effects: s => (f(s.libre!, 'refugio') || !['llanura'].includes(s.libre!.place) ? [] : [{ t: 'hp', delta: -3 }]) },
    { id: 'llegada', day: 3, franja: 'mañana',
      text: () => 'Brasaforja: muralla negra, humo, el estruendo de cien martillos. En la aduana del Gremio piden papeles. Un hombre de uniforme negro pregunta por «alguien que viene de Mirr».',
      resolve: (_s, l) => { if (l.npcs.lask.alive) l.npcs.lask.where = 'puerta'; return []; } },
    { id: 'caravana', day: 4, franja: 'tarde',
      text: s => elinVendida(s) ? 'La caravana del coleccionista imperial entra en el mercado de las chispas: seis carros cubiertos con lona. En uno de ellos, entre paja, hay una niña de piedra con la mano levantada.' : 'La caravana del coleccionista imperial entra en el mercado: seis carros de estatuas de Mirr con destino a Aurelia. Ninguna conocida. Todas, personas.',
      resolve: (s, l) => (elinVendida(s) && l.npcs.elin.alive ? (l.npcs.elin.where = 'mercado', []) : []) },
    { id: 'redada', day: 5, franja: 'noche',
      text: s => f(s.libre!, 'lask_despistado') ? 'Lask y sus hombres registran las posadas del otro extremo de la ciudad. No miran el taller.' : 'Lask y cuatro soldados derriban la puerta del taller de Odalys.',
      fight: s => {
        const l = s.libre!;
        if (f(l, 'lask_despistado') || l.place !== 'taller' || !l.npcs.lask.alive) return null;
        return { enemies: [{ id: 'lask', name: 'Capitán Ferro Lask', ...AGENTE, hp: 10 }, { id: 'soldado', name: 'Soldado imperial', ...AGENTE }], ally: f(l, 'kestrel_aliado') && l.npcs.kestrel.where === 'taller' ? { name: 'Kestrel', dmg: '1d6', from: 1 } : null, advantage: f(l, 'odalys_duda') ? 'Odalys apaga los hornos de golpe: humo negro. Ventaja en la primera ronda.' : null, reason: 'redada' };
      } },
    { id: 'salida', day: 6, franja: 'mañana',
      text: () => 'Amanece sobre Brasaforja. Del puerto de caravanas salen dos caminos: al sur, hacia la costa y el barco a la isla de Vael, donde están los libros; al este, hacia Aurelia.' },
  ],
  hitos: [
    { id: 'infusion', text: 'La Infusión: el Aliento llega al arma en un momento límite (la redada) o enseñado por Odalys.', ok: (s, l) => s.unlocks.includes('rito') && (happened(l, 'redada') || f(l, 'odalys_duda')), reason: 'El Aliento llegó al arma en Brasaforja.' },
    { id: 'lazos', text: 'Lazos: conocer el Rito de Llamada.', ok: (_s, l) => f(l, 'rito_llamada'), reason: 'Aprendiste el Rito de Llamada de las pinturas de las Órdenes.' },
  ],
  enemies: [
    { id: 'soldado', name: 'Soldado imperial', ...AGENTE, where: 'en Brasaforja', max: 3, ok: l => ['puerta', 'taller', 'mercado'].includes(l.place) },
  ],
  lazos: [
    { creature: 'lagarto-piedra', ok: (s, l) => s.unlocks.includes('lazos') && f(l, 'lagarto_confia'), needs: 10, text: 'Un lagarto de piedra de las ruinas.' },
    { creature: 'ciervo-estelita', ok: (s, l) => s.unlocks.includes('lazos') && happened(l, 'tormenta') && f(l, 'estelita_cueva'), needs: 15, text: 'El ciervo de estelita que aparece tras la tormenta, solo para quien ha perdido algo.' },
  ],
  canDie: (_s, _l, npc) => npc === 'lask' || npc === 'kestrel',
  codex: ['mirr', 'mirr-nombre', 'estelita', 'imperio', 'ley-precio', 'anillo'],
  study: ['lagarto-piedra', 'ciervo-estelita'],
  canEnd: (_s, l) => happened(l, 'salida'),
  met: ['odalys', 'pim'],
  allies: [{ npc: 'kestrel', dmg: '1d6' }],
  home: 'Brasaforja',
  dieRule: 'Solo Lask y Kestrel pueden morir por la historia. Elin no muere en este acto.',
  defeat: 'Un golpe y el olor a hollín. Despiertas atado, o tirado en un callejón, con la cabeza abierta.',
  outcome: (s, l) => ({
    title: f(l, 'odalys_duda') ? 'Convenciste al Gremio de que Mirr no se vende.' : f(l, 'gremio_acepta') ? 'Tienes un laboratorio, y un socio que quiere venderte.' : 'Brasaforja no te abrió sus hornos.',
    lines: [
      elinVendida(s) ? (f(l, 'elin_rescatada') ? 'Has recuperado a Elin de la caravana.' : 'Elin sigue camino de una colección de Aurelia.') : elinDespierta(s) ? 'Elin está contigo, despierta.' : 'Elin viaja contigo, de piedra.',
      !l.npcs.lask.alive ? 'Lask está muerto, y el Imperio enviará a otro.' : f(l, 'lask_despistado') ? 'Lask te busca en el sitio equivocado.' : 'Lask sabe dónde estás.',
      'Acto II: Vael y sus libros, o Aurelia y sus colecciones. ¿Quién pronunció el Nombre del Anillo?',
    ],
  }),
};
