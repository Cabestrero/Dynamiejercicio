// Acto I de Hjaldmark: «El río hacia Aurelia». Con la Compañía, escoltando a una tributo de los Juegos.
import type { Bible } from '../../engine/bibleTypes';
import { TONE, f, happened, pf, vivo0 } from './common';

const SAQUEADOR = { hp: 8, def: 12, atk: 4, dmg: '1d8' };
/** Hrafn sigue al mando si sobrevivió al prólogo; si no, manda Sigrun. */
const jefe = (l: Parameters<Bible['canEnd']>[1]) => (l.npcs.hrafn.alive ? 'hrafn' : 'sigrun');

export const HJALDMARK_ACTO1: Bible = {
  origin: 'hjaldmark',
  title: 'El río hacia Aurelia',
  tone: TONE,
  world: `Orvane, Era del Anillo Roto. Hjaldmark son los fiordos del norte: clanes, jarls y compañías de mercenarios. La Compañía del Cuervo ha sido contratada para escoltar hasta Aurelia, la capital del Imperio, a la dama Ottilie Marrow, patrocinadora de los Juegos de la Ascensión, y a la tributo que Hjaldmark envía este año. Los Juegos se celebran cada siete años: dos tributos de 15 a 19 años por región, en el Cráter de Estelita; retransmitidos a todo el Imperio. Solo puede quedar uno.
Viajan en una barcaza por el río Hvit, seis días hasta Aurelia. El protagonista va con la Compañía.

VERDAD OCULTA (solo para ti):
- Hrafn mató al padre del protagonista porque este se lo pidió: era la única forma de que sus hijos no pagaran la deserción. Hrafn lleva veinte años preparando la caída del Emperador desde dentro; este contrato es parte del plan: quiere ver el Cráter.
- La tributo, Bryn, de dieciséis años, fue elegida por sorteo amañado: el jarl Ketil la vendió para pagar una deuda. Quiere huir en Aurelia.
- La dama Ottilie Marrow sabe que el ganador de los Juegos no recibe un Eco: es entregado a uno. Patrocina tributos porque el Imperio paga por cada uno. Le pesa, a su manera. Tiene en su camarote una carta del Ministerio que lo dice entre líneas.
- Unos saqueadores del río, los Hijos del Barro, saben que la barcaza lleva el oro de Ottilie; atacarán la noche del día 2 en el meandro de los Sauces.
- Sigrun quiere el mando de la Compañía y espía para Ottilie a cambio de dinero.`,
  start: {
    day: 1, franja: 'mañana', place: 'barcaza',
    opening: s => [
      'El río Hvit baja ancho y gris desde los fiordos. La barcaza de la dama Marrow cruje bajo el peso de los caballos, los cofres y veinte mercenarios del Cuervo.',
      vivo0(s, 'hrafn') ? `Hrafn el Tuerto está en la proa, con el ojo bueno puesto en la orilla. No te ha dicho una palabra desde que subisteis. ${pf(s, 'secreto_sabido') ? 'Ahora sabes por qué mató a tu padre, y eso lo hace todo más difícil.' : 'Tu padre sigue muerto, y él sigue vivo.'}` : 'Sigrun Mano Roja manda ahora la Compañía. En la proa, donde se ponía Hrafn, no se pone nadie.',
      'En la popa, bajo un toldo, una chica de tu edad con las muñecas atadas con cinta de seda mira el agua: Bryn, la tributo de Hjaldmark para los Juegos de la Ascensión. La dama Ottilie Marrow le lee en voz alta un libro sobre los modales de la corte.',
      'Seis días hasta Aurelia. ¿Qué haces?',
    ],
    suggestions: ['Me acerco a hablar con Bryn', 'Pregunto a Thora por la dama Marrow', 'Me pongo junto a Hrafn en la proa', 'Reviso las armas y la orilla'],
  },
  places: [
    { id: 'barcaza', name: 'La barcaza', desc: 'Cubierta de tablones, caballos en la bodega, el toldo de la dama a popa y su camarote cerrado con llave.' },
    { id: 'camarote', name: 'El camarote de la dama', desc: 'Alfombras, un baúl con cerradura imperial y un escritorio lleno de cartas.' },
    { id: 'orilla', name: 'La orilla de los Sauces', desc: 'Sauces, barro y juncos donde la barcaza se amarra de noche.' },
    { id: 'aldea', name: 'Hvitstad', desc: 'Un pueblo de pescadores a medio camino: mercado, una casa de baños y un templo del Anillo.' },
    { id: 'aurelia', name: 'Los muelles de Aurelia', desc: 'El puerto fluvial de la capital: grúas, aduanas y la sombra de los anillos de mármol.' },
    { id: 'monte', name: 'El monte', desc: 'Lejos del río, entre pinos. Lo que pase en la barcaza ocurre sin ti.', away: true },
  ],
  npcs: [
    { id: 'hrafn', name: 'Hrafn el Tuerto', role: 'capitán de la Compañía', bond: 'Hrafn el Tuerto', where: 'barcaza',
      desc: 'Cincuenta años, un ojo, barba trenzada con plata.', personality: 'Callado, paciente, brutalmente honesto cuando habla.',
      wants: 'Llegar al Cráter de Estelita y ver qué hay allí.', fears: 'Que el protagonista cometa su mismo error.',
      secret: 'Lleva veinte años preparando la caída del Emperador. Mató a tu padre porque él se lo pidió. Si el protagonista le pregunta por el Cráter con buenas razones, le cuenta que el Imperio esconde algo bajo los Juegos.' },
    { id: 'sigrun', name: 'Sigrun Mano Roja', role: 'lugarteniente', where: 'barcaza',
      desc: 'Treinta años, una mano tatuada de rojo, hacha corta.', personality: 'Ambiciosa, eficaz, desprecia la debilidad.',
      wants: 'El mando de la Compañía.', fears: 'Envejecer como segunda.',
      secret: 'Espía para Ottilie a cambio de dinero. Si Bryn intenta huir, la delatará.' },
    { id: 'thora', name: 'Thora', role: 'cocinera de la Compañía', where: 'barcaza',
      desc: 'Ancha, pelirroja, con un cucharón como cetro.', personality: 'Maternal, malhablada, sabe todo lo que pasa a bordo.',
      wants: 'Que nadie de la Compañía muera en una ciudad extraña.', fears: 'Aurelia.',
      secret: 'Conoció a tu padre. Sabe que Hrafn lloró la noche que lo mató.' },
    { id: 'bryn', name: 'Bryn', role: 'tributo de Hjaldmark para los Juegos', where: 'barcaza',
      desc: 'Dieciséis años, pelo rapado a un lado, nudillos de pescadora.', personality: 'Desafiante, rápida, más asustada de lo que deja ver.',
      wants: 'Huir antes de llegar al Cráter.', fears: 'Morir delante de todo el Imperio.',
      secret: 'El jarl Ketil la vendió para pagar una deuda. Tiene una ganzúa escondida en la trenza y piensa escapar en Hvitstad o en los muelles de Aurelia.' },
    { id: 'ottilie', name: 'Dama Ottilie Marrow', role: 'patrocinadora de los Juegos', where: 'camarote',
      desc: 'Cincuenta años, abanico de hueso, voz dulce.', personality: 'Culta, calculadora, con una conciencia que intenta no escuchar.',
      wants: 'Llegar a Aurelia con su tributo y cobrar.', fears: 'Que el Ministerio la deje fuera.',
      secret: 'Sabe que el ganador de los Juegos es entregado a un Eco. Tiene una carta del Ministerio que lo insinúa, en el baúl de su camarote.' },
    { id: 'eskil', name: 'Eskil', role: 'el siervo que salvaste', where: 'barcaza', startWhere: s => (vivo0(s, 'eskil') ? 'barcaza' : 'aldea'),
      desc: 'Catorce años, flaco, con una espada de madera.', personality: 'Leal, ingenuo, te sigue a todas partes.',
      wants: 'Ser útil.', fears: 'Que lo vuelvan a vender.',
      secret: 'Ha oído a Sigrun hablar con la dama de noche, aunque no entendió de qué.' },
  ],
  flags: [
    { id: 'bryn_confia', text: 'Bryn confía en ti.' },
    { id: 'plan_fuga', text: 'Tienes un plan con Bryn para que escape.', requires: ['bryn_confia'], until: 'muelles' },
    { id: 'bryn_huye', text: 'Bryn ha escapado.', needs: 14, requires: ['plan_fuga'], until: 'muelles' },
    { id: 'carta_ministerio', text: 'Has leído la carta del Ministerio: el ganador de los Juegos es entregado a un Eco.', needs: 15 },
    { id: 'sigrun_descubierta', text: 'Sabes que Sigrun espía para la dama.' },
    { id: 'aviso_saqueo', text: 'Sabes que van a asaltar la barcaza y has avisado a la Compañía.', until: 'saqueo' },
    { id: 'hrafn_habla', text: 'Hrafn te ha contado por qué viene a Aurelia.', needs: 13 },
    { id: 'thora_cuenta', text: 'Thora te ha contado cómo fue la noche en que murió tu padre.' },
    { id: 'ottilie_deuda', text: 'La dama Ottilie te debe un favor.' },
    { id: 'rito_llamada', text: 'Conoces el Rito de Llamada (el templo de Hvitstad o Thora te lo enseñan).', needs: 12 },
    { id: 'cuervo_confia', text: 'Un cuervo de dos voces que sigue la barcaza confía en ti.', needs: 11 },
    { id: 'lejos', text: 'El protagonista se ha alejado del río.' },
  ],
  events: [
    { id: 'hvitstad', day: 2, franja: 'tarde',
      text: () => 'La barcaza amarra en Hvitstad para comprar grano. Ottilie baja a los baños con dos guardias; Bryn se queda atada al toldo, mirando el mercado como quien mide distancias.' },
    { id: 'saqueo', day: 2, franja: 'noche',
      text: s => f(s.libre!, 'aviso_saqueo') ? 'En el meandro de los Sauces, los Hijos del Barro se acercan en botes sin luces. La Compañía los espera con antorchas: el asalto se rompe antes de empezar.'
        : 'En el meandro de los Sauces, los Hijos del Barro suben a la barcaza por los costados, con cuchillos entre los dientes. Gritos, un caballo encabritado, una antorcha cae al agua.',
      fight: s => {
        const l = s.libre!;
        if (f(l, 'lejos') || !['barcaza', 'camarote', 'orilla'].includes(l.place)) return null;
        const n = f(l, 'aviso_saqueo') ? 1 : 3;
        const j = jefe(l);
        return { enemies: Array.from({ length: n }, (_, i) => ({ id: `barro-${i + 1}`, name: n > 1 ? `Hijo del Barro ${i + 1}` : 'Hijo del Barro', ...SAQUEADOR })),
          ally: l.npcs[j].alive ? { name: j === 'hrafn' ? 'Hrafn el Tuerto' : 'Sigrun Mano Roja', dmg: '1d10', from: 2 } : null,
          advantage: f(l, 'aviso_saqueo') ? 'Los estabais esperando: ventaja en la primera ronda.' : null, reason: 'saqueo' };
      } },
    { id: 'cena', day: 3, franja: 'anochecer',
      text: s => `La dama Ottilie invita al protagonista a cenar en su camarote. Quiere saber quién es y por qué un chico del norte mira tanto a su tributo. ${f(s.libre!, 'saqueo_ganado') ? 'Ha oído que peleaste bien en los Sauces; le interesa.' : ''} Ofrece un puesto de escudero en su casa de Aurelia.` },
    { id: 'confesion', day: 4, franja: 'noche',
      text: s => s.libre!.npcs.hrafn.alive ? 'Hrafn se sienta junto al protagonista en la popa, con una jarra. Por primera vez habla sin que le pregunten: de los fiordos, de tu padre, de lo que le debe. No pide perdón.' : 'Thora se sienta junto al protagonista en la popa, con una jarra, y habla de tu padre sin que le pregunten.' },
    { id: 'muelles', day: 5, franja: 'tarde',
      text: s => f(s.libre!, 'bryn_huye') ? 'La barcaza llega a los muelles de Aurelia sin su tributo. Ottilie está lívida; Sigrun busca culpables.'
        : 'La barcaza llega a los muelles de Aurelia. Bajan a Bryn con las muñecas atadas con seda entre una multitud que aplaude. Los espejos-eco ya la están retransmitiendo.',
      resolve: (_s, l) => {
        for (const id of ['hrafn', 'sigrun', 'thora', 'ottilie', 'eskil']) if (l.npcs[id].alive) l.npcs[id].where = 'aurelia';
        if (f(l, 'bryn_huye')) { l.npcs.bryn.where = 'monte'; return ['Bryn ha desaparecido en el río.']; }
        l.npcs.bryn.where = 'aurelia'; return [];
      } },
    { id: 'presentacion', day: 6, franja: 'mañana',
      text: s => f(s.libre!, 'bryn_huye') ? 'En la plaza de los Anillos presentan a los tributos de todas las regiones. Por Hjaldmark solo sube uno. El heraldo anuncia que se elegirá un sustituto «entre los acompañantes». Ottilie mira al protagonista.'
        : 'En la plaza de los Anillos presentan a los tributos de todas las regiones. Bryn sube al estrado con la barbilla alta. Busca al protagonista entre la multitud.' },
  ],
  hitos: [
    { id: 'infusion', text: 'La Infusión: el Aliento llega al hacha o la espada en un momento límite (los Sauces) o enseñado por Hrafn.', ok: (s, l) => s.unlocks.includes('rito') && (f(l, 'saqueo_ganado') || f(l, 'hrafn_habla')), reason: 'El Aliento llegó al acero en el río Hvit.' },
    { id: 'lazos', text: 'Lazos: conocer el Rito de Llamada.', ok: (_s, l) => f(l, 'rito_llamada'), reason: 'Aprendiste el Rito de Llamada en el viaje a Aurelia.' },
  ],
  enemies: [
    { id: 'saqueador', name: 'Hijo del Barro', ...SAQUEADOR, where: 'en el río o la orilla', max: 3, ok: l => ['barcaza', 'orilla', 'monte'].includes(l.place) },
  ],
  lazos: [
    { creature: 'cuervo-dos-voces', ok: (s, l) => s.unlocks.includes('lazos') && f(l, 'cuervo_confia'), needs: 12, text: 'El cuervo de dos voces que sigue la barcaza desde los fiordos.' },
  ],
  canDie: (_s, l, npc) => npc === 'sigrun' || (npc === 'bryn' && happened(l, 'muelles')) || (npc === 'hrafn' && happened(l, 'confesion')),
  codex: ['juegos', 'juegos-verdad', 'aurelia', 'imperio', 'compania-cuervo', 'cuervo-plan', 'hjaldmark'],
  study: ['cuervo-dos-voces'],
  canEnd: (_s, l) => happened(l, 'presentacion'),
  met: ['sigrun', 'thora'],
  allies: [{ npc: 'hrafn', dmg: '1d10' }, { npc: 'sigrun', dmg: '1d10' }, { npc: 'thora', dmg: '1d6' }, { npc: 'eskil', dmg: '1d4' }],
  home: 'la barcaza',
  dieRule: 'Sigrun puede morir. Bryn solo a partir de los muelles. Hrafn solo después de su confesión del día 4, y solo si el protagonista lo decide.',
  defeat: 'Un golpe te tira por la borda. El agua helada te despierta; alguien te saca por el cuello.',
  outcome: (_s, l) => ({
    title: f(l, 'bryn_huye') ? 'Bryn es libre. Hjaldmark necesita otro tributo.' : 'Llegaste a Aurelia con la tributo.',
    lines: [
      !l.npcs.hrafn.alive ? 'Hrafn ha muerto.' : f(l, 'hrafn_habla') ? 'Sabes por qué Hrafn quiere ver el Cráter.' : 'Hrafn sigue guardando sus razones.',
      f(l, 'carta_ministerio') ? 'Sabes lo que recibe de verdad el ganador de los Juegos.' : 'Los Juegos siguen pareciendo solo gloria.',
      f(l, 'sigrun_descubierta') ? 'Sabes que Sigrun espía para la dama.' : 'Alguien de la Compañía tiene dos amos.',
      'Acto II: Aurelia y los Juegos de la Ascensión. ¿Qué habría querido tu padre de ti?',
    ],
  }),
};
