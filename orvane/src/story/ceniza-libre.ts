// Prólogo libre de la Ceniza: «El nombre prestado».
// Tu Tono es Vacío, y está prohibido. Tienes tres días para engañar a la llama del Rito.
import type { Bible } from '../engine/bibleTypes';
import type { LibreState } from '../engine/libreTypes';
const f = (l: LibreState, id: string) => !!l.flags[id];
const happened = (l: LibreState, id: string) => l.events.includes(id);

const GUARDIA = { hp: 7, def: 12, atk: 3, dmg: '1d6' };
/** Los planes para falsear el Rito. Cualquiera bien hecho basta; sin ninguno, la llama se apaga delante de Sabine. */
const PLANES = ['brasa_dedal', 'vela_doble', 'tinta_calor', 'rito_cambiado'];
export const ritoSuperado = (l: LibreState) => PLANES.some(p => f(l, p));
/** La delación solo llega si Sabine sospecha y el Rito no la ha calmado. */
export const teodorArrestado = (l: LibreState) => !ritoSuperado(l) || (f(l, 'sabine_sospecha') && !f(l, 'sospecha_disipada'));

export const CENIZA_LIBRE: Bible = {
  origin: 'ceniza',
  title: 'El nombre prestado',
  tone: 'Serio y humano, como Vinland Saga: el miedo es cotidiano, la injusticia tiene rostros concretos y nadie es solo malo. Pensar bien se premia, como en Dr. Stone: engañar a la llama es un problema real de calor, química y horarios. Nada de épica fácil.',
  world: `Orvane vive la Era del Anillo Roto. A los quince años cada persona pasa el Rito de la Vela: una vela de estelita revela su Tono. Hay dos Tonos que no se nombran; uno es Vacío, y desde la Purga de Ceniza se castiga con la muerte. Hace diez años el Imperio arrasó la provincia de Ishmer por culpa de un portador de Vacío que perdió el control; miles de refugiados viven ahora en los Bajos de Aurelia, los barrios sin sol bajo la capital.
El protagonista tiene quince años y se llama Noa Orlen según sus papeles (o el nombre que el jugador eligió). Su verdadero nombre murió en la Purga: solo recuerda olor a humo y una mano soltando la suya. Su Tono es Vacío: ante la vela de estelita, su Aliento absorbe el calor y la llama se apaga, aunque la vela sigue caliente. El Rito es obligatorio, público y lo supervisa la inquisidora Sabine Holt dentro de tres días (día 4 por la mañana). Si la llama se apaga delante de ella, lo ejecutarán.

REGLAS FIJAS DE LA LLAMA (no las cambies; el protagonista solo las conoce si investiga o razona):
- La llama de estelita se apaga cuando el Aliento del portador absorbe su calor. Si cerca de la mano hay OTRA fuente de calor, el Aliento la absorbe primero y la llama sigue viva unos segundos (lo que dura el Rito).
- Planes que funcionan, cada uno con su riesgo: (1) una brasa escondida en un dedal de latón en la palma (riesgo: quemarse, el olor); (2) una vela con mecha de doble núcleo que haga el cerero Nils (riesgo: Nils puede hablar; hay que pagarle); (3) la reacción química de las tintas de Teodor: polvo de hierro y sal en un saquito húmedo dan calor una hora (riesgo: si se moja demasiado, humea); (4) conseguir que el Rito se haga otro día con otro inquisidor (el escribiente Ansel Brask lleva la agenda y acepta sobornos; riesgo: deja papel).
- Un plan solo vale si se prepara de verdad (marca con prueba superada).

VERDAD OCULTA (solo para ti):
- Teodor ha falsificado papeles para más de doscientos refugiados de Ishmer. El protagonista fue el primero.
- Quien delatará a Teodor es Corvo, el contacto de la Hermandad de la Ceniza: quiere que el protagonista quede en deuda con la Hermandad, que recluta portadores de Vacío. Hay pruebas para quien las busque: Corvo visitó la oficina de la inquisición el día 3 (lo vio la vecina Marga; está en el registro de Ansel Brask).
- Sabine tiene un expediente de la Purga que demuestra que el Imperio provocó aquel descontrol. Lo guarda en su despacho, en la oficina de la inquisición.
- La vecina Marga es una chismosa, no una mala persona.
- El cerero Nils, en el mercado, conoce el Rito de Llamada y tiene una rata farolera que le hace compañía.`,
  start: {
    day: 1, franja: 'anochecer', place: 'casa',
    opening: s => [
      'En los Bajos de Aurelia nunca es de día. La luz baja por los pozos de ventilación como agua sucia, y a esta hora ya no baja nada.',
      `Copias a la luz de una vela con la pluma de Teodor. Él corrige tu letra sin levantar la vista: «La ese más abierta, ${s.character.name}. Las mentiras se notan en las eses». Lía duerme en la otra cama, con un pie fuera de la manta.`,
      'En la mesa, entre los papeles, hay una citación con el sello de la inquisición: tu Rito de la Vela es dentro de tres días, en la oficina de la calle de los Pozos. Firma: Sabine Holt.',
      'Teodor no ha dicho nada desde que llegó la carta. Tú sabes por qué. La llama de la vela tiembla cuando acercas la mano.',
      '¿Qué haces?',
    ],
    suggestions: ['Le cuento a Teodor lo que me pasa con las velas', 'Acerco la mano a la vela para ver qué ocurre', 'Sigo copiando y espero a que Teodor hable', 'Salgo a los túneles a pensar'],
  },
  places: [
    { id: 'casa', name: 'La casa de Teodor', desc: 'Dos habitaciones bajo una escalera: la mesa de copias, las tintas, la cama de Lía.' },
    { id: 'mercado', name: 'El mercado de los Pozos', desc: 'Puestos bajo los pozos de luz: cera, carbón, ropa vieja. Ahí está el cerero Nils.' },
    { id: 'casa-marga', name: 'La casa de Marga', desc: 'La vecina de enfrente: cortinas que se mueven solas cuando pasa alguien.' },
    { id: 'oficina', name: 'La oficina de la inquisición', desc: 'Calle de los Pozos. Una sala de Ritos con bancos, el despacho de Sabine y el escritorio del escribiente Ansel Brask.' },
    { id: 'taberna', name: 'El Candil Ciego', desc: 'Taberna sin ventanas donde Corvo tiene su mesa de siempre.' },
    { id: 'tuneles', name: 'Los túneles', desc: 'Antiguos desagües. Por aquí se mueven los que no tienen papeles.' },
    { id: 'carcel', name: 'La cárcel de la calle Baja', desc: 'Donde encierran a los falsificadores. Huele a cal.' },
    { id: 'arriba', name: 'Aurelia de arriba', desc: 'La capital al sol: anillos de mármol, guardias, gente que no mira abajo.' },
    { id: 'fuera', name: 'Fuera de la ciudad', desc: 'Por la salida de los desagües, al campo. Lejos de todo.', away: true },
  ],
  npcs: [
    { id: 'teodor', name: 'Teodor Orlen', role: 'tu padre adoptivo, escribano', bond: 'Teodor Orlen', where: 'casa',
      desc: 'Cincuenta años, gafas remendadas, dedos negros de tinta.', personality: 'Meticuloso, tierno, culpable; hace bromas secas cuando tiene miedo.',
      wants: 'Salvar al menos a una persona de cada injusticia que copió.', fears: 'Que lo descubran y tú pagues por ello.',
      secret: 'Transcribió las órdenes de la Purga palabra por palabra. Desde entonces ha falsificado papeles para más de doscientos refugiados. Sabe hacer la reacción de hierro y sal que calienta las tintas.' },
    { id: 'lia', name: 'Lía', role: 'tu hermana adoptiva, nueve años', bond: 'Lía', where: 'casa',
      desc: 'Pelo enredado, rodillas peladas, preguntas infinitas.', personality: 'Alegre, curiosa, incapaz de guardar un secreto.',
      wants: 'Que la lleves a ver el sol de arriba.', fears: 'Quedarse sola.',
      secret: 'Ha notado que a su hermano le asustan las velas. Mañana por la tarde se lo contará a Marga sin mala intención, salvo que alguien hable con ella antes.' },
    { id: 'sabine', name: 'Sabine Holt', role: 'inquisidora, «la Cazadora de Velas»', bond: 'Sabine Holt', where: 'oficina',
      desc: 'Uniforme gris impecable, pelo corto con canas, ojos que no parpadean.', personality: 'Justa a su manera, implacable, cansada.',
      wants: 'Que ningún niño vuelva a morir como murieron los suyos.', fears: 'Haberse equivocado en algo que no tiene arreglo.',
      secret: 'Su marido y su hija murieron en Ishmer por un Vacío descontrolado. Guarda en su despacho un expediente que demuestra que el Imperio provocó aquel descontrol. Se dice que la Purga fue necesaria.' },
    { id: 'corvo', name: 'Corvo', role: 'contacto de la Hermandad de la Ceniza', where: 'taberna',
      desc: 'Amable, voz suave, guantes de piel aunque haga calor.', personality: 'Paciente, encantador, siempre un paso por delante.',
      wants: 'Que el protagonista entre en la Hermandad.', fears: 'Que la Hermandad pierda a un Vacío.',
      secret: 'Lleva años observando al protagonista. Si el Rito sale bien, igualmente delatará a Teodor el día 4 por la noche para que el protagonista necesite a la Hermandad. Visitó la oficina de la inquisición el día 3.' },
    { id: 'marga', name: 'Marga', role: 'vecina de enfrente', where: 'casa-marga',
      desc: 'Viuda, con un gato y muchas opiniones.', personality: 'Chismosa, generosa con la comida, asustadiza.',
      wants: 'Estar enterada.', fears: 'Que la confundan con una refugiada.',
      secret: 'Vio a Corvo entrar en la oficina de la inquisición el día 3.' },
    { id: 'nils', name: 'Nils', role: 'cerero del mercado', where: 'mercado',
      desc: 'Viejo, casi sordo, con una rata farolera en el hombro.', personality: 'Gruñón y honrado; cobra caro y cumple.',
      wants: 'Dinero para medicinas.', fears: 'La inquisición.',
      secret: 'Puede hacer una vela de doble núcleo en un día. Conoce el Rito de Llamada.' },
    { id: 'ansel', name: 'Ansel Brask', role: 'escribiente de la inquisición', where: 'oficina',
      desc: 'Joven, flaco, con deudas de juego.', personality: 'Nervioso, servil, avaricioso.',
      wants: 'Pagar sus deudas.', fears: 'Sabine.',
      secret: 'Lleva la agenda de los Ritos y el registro de visitas. Por dinero, cambiaría la fecha de un Rito a otro inquisidor más descuidado.' },
  ],
  flags: [
    { id: 'confesado_teodor', text: 'Teodor sabe que tu Tono es Vacío.' },
    { id: 'lia_advertida', text: 'Has hablado con Lía y no dirá nada de las velas.', needs: 11, until: 'lia_habla' },
    { id: 'pista_calor', text: 'Has entendido que el Aliento absorbe primero otra fuente de calor cercana.' },
    { id: 'brasa_dedal', text: 'Tienes una brasa en un dedal de latón y has practicado esconderla.', needs: 13, requires: ['pista_calor'], until: 'rito' },
    { id: 'vela_doble', text: 'Nils ha hecho una vela de doble núcleo y alguien la cambiará en la oficina.', needs: 14, until: 'rito' },
    { id: 'tinta_calor', text: 'Llevas un saquito de hierro y sal que dará calor durante el Rito.', needs: 12, requires: ['pista_calor', 'confesado_teodor'], until: 'rito' },
    { id: 'rito_cambiado', text: 'Ansel ha cambiado tu Rito a otro día, con otro inquisidor.', needs: 15, until: 'rito' },
    { id: 'sabine_sospecha', text: 'Sabine sospecha de ti.' },
    { id: 'sospecha_disipada', text: 'Has convencido a Sabine de que no hay nada que sospechar.', needs: 16, requires: ['sabine_sospecha'] },
    { id: 'pista_delator', text: 'Sabes que Corvo visitó la oficina de la inquisición el día 3.' },
    { id: 'expediente', text: 'Tienes el expediente de la Purga de Sabine.', needs: 16 },
    { id: 'entregarse', text: 'Te has entregado a Sabine a cambio de la libertad de Teodor y Lía.', after: 'arresto' },
    { id: 'huir_con_lia', text: 'Has huido con Lía por los túneles.', after: 'arresto' },
    { id: 'trato_corvo', text: 'Has aceptado la ayuda de la Hermandad: sacarán a Teodor, y te pedirán algo.', after: 'arresto' },
    { id: 'rito_llamada', text: 'Nils te enseñó el Rito de Llamada.', needs: 12 },
    { id: 'rata_confia', text: 'La rata farolera confía en ti.', needs: 10 },
    { id: 'lejos', text: 'El protagonista ha salido de la ciudad.' },
  ],
  events: [
    { id: 'lia_habla', day: 2, franja: 'tarde',
      text: s => f(s.libre!, 'lia_advertida')
        ? 'Lía juega en la escalera con el gato de Marga. Marga le pregunta por su hermano, y Lía, muy seria, dice que es un secreto. Marga sonríe y no insiste.'
        : 'Lía juega en la escalera con el gato de Marga. Sin mala intención le cuenta que «a mi hermano le asustan las velas, las apaga con mirarlas». Esa misma tarde, Marga lo comenta en el mercado. Las palabras bajan por los Bajos como agua.',
      resolve: (_s, l) => { if (!f(l, 'lia_advertida')) { l.flags.sabine_sospecha = true; return ['Sabine ha oído hablar de ti.']; } return []; } },
    { id: 'visita', day: 3, franja: 'mañana',
      text: s => f(s.libre!, 'sabine_sospecha')
        ? 'Sabine Holt baja en persona a la casa de Teodor con dos guardias. Pregunta por los papeles del protagonista, mira las velas de la mesa, pregunta a Lía por su hermano. No acusa a nadie. Dice: «Mañana te veo en el Rito». Se puede intentar disipar su sospecha (marca sospecha_disipada, prueba muy difícil).'
        : 'Por la calle de los Pozos pasan dos guardias con una lista de nombres. Detienen a una familia de refugiados del final de la calle, los Halloran. Nadie sabe por qué.' },
    { id: 'rito', day: 4, franja: 'mañana',
      text: s => {
        const l = s.libre!;
        if (f(l, 'rito_cambiado')) return 'Hoy era el Rito, pero Ansel lo ha cambiado: lo celebra un inquisidor viejo y medio dormido, en una sala vacía. La llama se apaga un instante y el inquisidor ni levanta la vista; firma. El Tono del protagonista es Vacío, y nadie lo sabe. Propón {"type":"hito","id":"rito"}.';
        return ritoSuperado(l)
          ? 'El Rito, en la oficina de la calle de los Pozos, con Sabine delante y diez familias en los bancos. El protagonista abre la mano ante la vela: el plan funciona, la llama tiembla pero sigue viva el tiempo justo. Sabine apunta un Tono cualquiera en el registro. Solo el protagonista siente lo que pasó de verdad: su Tono es Vacío. Propón {"type":"hito","id":"rito"}.'
          : 'El Rito, en la oficina de la calle de los Pozos, con Sabine delante. El protagonista abre la mano ante la vela y la llama se apaga, aunque la vela sigue caliente. Silencio. Sabine se levanta despacio: «Vacío». Los guardias desenvainan. Propón {"type":"hito","id":"rito"} y narra la huida o la captura.';
      },
      fight: s => {
        const l = s.libre!;
        if (ritoSuperado(l) || f(l, 'lejos')) return null;
        return { enemies: [1, 2].map(i => ({ id: `guardia-${i}`, name: `Guardia de la inquisición ${i}`, ...GUARDIA })), ally: null, advantage: null, reason: 'huida' };
      } },
    { id: 'arresto', day: 4, franja: 'noche',
      text: s => teodorArrestado(s.libre!)
        ? 'Llaman a la puerta de Teodor de madrugada. Lo arrestan por falsificador: alguien lo ha delatado con nombres y fechas. Se lo llevan a la cárcel de la calle Baja. Lía grita. Corvo aparece en la escalera poco después, con su voz suave: la Hermandad puede sacar a Teodor, a cambio de algo. Ahora decide el jugador: entregarse a Sabine, huir con Lía, aceptar a Corvo o cualquier otra cosa.'
        : 'Esa noche arrestan a otra familia de refugiados con papeles de Teodor: los Halloran. Teodor se entera al amanecer y no dice nada en todo el día. Corvo deja una nota bajo la puerta: «La próxima vez puede ser él».',
      effects: () => [{ t: 'codex', id: 'hermandad' }] },
    { id: 'invierno', day: 6, franja: 'mañana',
      text: () => 'Pasan los días. Llega el frío a los Bajos. Es la hora de contar qué quedó de la familia Orlen.',
      effects: () => [{ t: 'heal' }, { t: 'codex', id: 'purga' }, { t: 'know', text: 'La lista de tributos de los Juegos de la Ascensión incluye un nombre que no debería estar ahí.' }],
      resolve: (_s, l) => {
        if (!teodorArrestado(l)) return [];
        if (f(l, 'entregarse')) return ['Sabine cumplió su palabra a su manera: Teodor salió libre, sin oficio y vigilado. Tú quedas bajo su custodia.'];
        if (f(l, 'trato_corvo')) return ['La Hermandad sacó a Teodor de la cárcel. Salió con las manos rotas: ya no podrá escribir.'];
        l.npcs.teodor.alive = false;
        return ['Teodor murió en la cárcel antes del invierno. Lía pregunta cada noche cuándo vuelve.'];
      } },
  ],
  hitos: [
    { id: 'rito', text: 'El Rito de la Vela (el día 4, en la oficina).', ok: (_s, l) => happened(l, 'rito'), reason: 'Rito de la Vela en la calle de los Pozos. Tu Tono es Vacío.' },
    { id: 'infusion', text: 'La Infusión: el Aliento llega al arma en un momento límite (una huida, una pelea a vida o muerte).', ok: (s, l) => s.unlocks.includes('rito') && (happened(l, 'arresto') || !!l.flags.huida_ganado), reason: 'Huyendo por los Bajos, tu Aliento llegó al arma por primera vez.' },
    { id: 'lazos', text: 'Los Lazos: requiere el Rito de Llamada (Nils) y una criatura que confíe en ti.', ok: (_s, l) => f(l, 'rito_llamada') && f(l, 'rata_confia'), reason: 'Nils te enseñó el Rito de Llamada y una rata farolera confió en ti.' },
  ],
  enemies: [
    { id: 'guardia-inquisicion', name: 'Guardia de la inquisición', ...GUARDIA, where: 'la oficina, la cárcel o arriba, si te descubren', max: 2,
      ok: l => ['oficina', 'carcel', 'arriba'].includes(l.place) },
    { id: 'raton-tuneles', name: 'Saqueador de los túneles', hp: 5, def: 11, atk: 2, dmg: '1d6', where: 'los túneles', max: 2, ok: l => l.place === 'tuneles' },
  ],
  lazos: [
    { creature: 'rata-farolera', ok: (s, l) => s.unlocks.includes('lazos') && f(l, 'rata_confia'), needs: 10, text: 'La rata farolera de Nils, si confía en ti y conoces el Rito de Llamada.' },
  ],
  canDie: (_s, l, npc) => ['corvo', 'ansel'].includes(npc) && happened(l, 'rito'),
  codex: ['aurelia', 'los-bajos', 'hermandad', 'hermandad-precio', 'purga', 'rito', 'rito-ocultos', 'imperio'],
  study: ['rata-farolera'],
  canEnd: (_s, l) => happened(l, 'invierno'),
  met: ['corvo', 'marga', 'nils'],
  allies: [],
  home: 'Aurelia',
  dieRule: 'Pueden morir por la historia: Corvo y Ansel, solo desde el Rito. Teodor, Lía y Sabine no.',
  defeat: 'Te reducen contra el suelo. Las manos de un guardia te aprietan la nuca. Sigues vivo.',
  outcome: (_s, l) => {
    const preso = teodorArrestado(l);
    const teodor = !preso ? 'Teodor sigue libre, copiando, y sigue salvando a quien puede.'
      : f(l, 'entregarse') ? 'Teodor salió libre porque tú te entregaste.' : f(l, 'trato_corvo') ? 'Teodor salió con las manos rotas. Le debes a la Hermandad.' : 'Teodor murió en la cárcel.';
    return { title: ritoSuperado(l) ? 'Engañaste a la llama.' : 'La llama se apagó delante de Sabine.', lines: [
      teodor,
      f(l, 'huir_con_lia') ? 'Lía está contigo, lejos de casa.' : 'Lía sigue en los Bajos.',
      f(l, 'pista_delator') ? 'Sabes que fue Corvo quien delató.' : 'No sabes quién delató a Teodor.',
      f(l, 'expediente') ? 'Tienes el expediente de la Purga.' : 'El expediente de la Purga sigue en el despacho de Sabine.',
      '¿Cuál es tu verdadero nombre, y quién soltó tu mano en Ishmer?',
    ] };
  },
};
