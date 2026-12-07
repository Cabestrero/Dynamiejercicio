// Prólogo de Kirasame: «El farol apagado». Fuente: docs/ORIGENES.md §1 y docs/PROLOGO_KIRASAME.md.
// Solo describe; los dados, los efectos y los desbloqueos los aplica engine/story.ts.
import { tonoById } from '../data/creation';
import { weaponById } from '../data/combat';
import { flag, num, on } from '../engine/flags';
import type { CheckSpec } from '../engine/dice';
import type { Effect, Story, StoryNode } from '../engine/storyTypes';
import type { CampaignState } from '../state/types';

type S = CampaignState;
const MOMENTOS = 4;
const tono = (s: S) => tonoById(s.character.tono)!;
const momentos = (s: S) => num(s, 'momentos');
const quedan = (s: S) => MOMENTOS - momentos(s);
const libre = (s: S) => quedan(s) > 0;
const nombre = (s: S) => s.character.name;

/** Lo que el personaje ha averiguado, en sus palabras. */
function pistas(s: S): string[] {
  const p: string[] = [];
  p.push('Tres noches seguidas, marcas de garras en tres faroles.');
  if (on(s, 'pista_casas')) p.push('Las casas marcadas son la de los Oda (la familia de Mio), la del molinero Ishikawa y la de la viuda Haru.');
  if (on(s, 'pista_cristal')) p.push('Los tres faroles marcados tienen el cristal agrietado: su luz sale más débil.');
  if (on(s, 'pista_vigias')) p.push(on(s, 'pista_casas')
    ? 'Las tres familias mandaron un hijo al Examen de Vigía. Ninguno volvió.'
    : 'En veinte años, seis jóvenes de Tsuyuno fueron al Examen. Solo volvieron dos. Kenji es uno de los cuatro que no.');
  if (flag(s, 'pista_hora') === 'exacta') p.push('El Hueco llega siempre justo después de la segunda campana de Tobei.');
  if (flag(s, 'pista_hora') === 'vaga') p.push('El Hueco llega de noche, «a medianoche, más o menos».');
  if (on(s, 'pista_vuelven')) p.push('Según Genzō, los Huecos vuelven a los mismos sitios, como si buscaran algo que perdieron.');
  if (on(s, 'pista_voz')) p.push('Lo oíste murmurar delante de un farol. Sonaba a una palabra: «casa».');
  if (on(s, 'pista_propio')) p.push('El farol de tu casa también tiene el cristal agrietado. Lo rompió Kenji de niño, jugando con una pelota.');
  if (on(s, 'pista_sota')) p.push('Sota, el hermano de Mio, fue al Examen el mismo año que Kenji.');
  return p;
}
const nPistas = (s: S) => pistas(s).length - 1;

const prepNames: Record<string, string> = {
  prep_sayo: 'Sayo dormirá en el templo.',
  prep_templo: 'Los Oda, los Ishikawa y la viuda Haru pasarán la noche en el templo.',
  prep_faroles: 'Los cristales agrietados están cambiados.',
  prep_genzo: 'Genzō sabe la hora exacta y estará despierto.',
  prep_campana: 'Mio vigila desde el campanario.',
  prep_trampa: 'Hay una trampa en el patio de tu casa: el farol tapado y una cuerda.',
  prep_ventaja: 'Tienes un plan propio para el primer momento de la pelea.',
};
const preps = (s: S) => Object.keys(prepNames).filter(k => on(s, k)).map(k => prepNames[k]);
const sayoSalva = (s: S) => on(s, 'prep_sayo') || flag(s, 'kenji') === 'huida';
const odaSalvos = (s: S) => on(s, 'prep_templo');

function ataqueArma(s: S): CheckSpec {
  const w = weaponById(s.character.weapon.family)!;
  const attr = w.attack.reduce((a, b) => (s.character.attributes[b] > s.character.attributes[a] ? b : a));
  return { attr, skill: w.skill, dc: 13 };
}

const N: StoryNode[] = [
  // ---------------------------------------------------------------- 1 · La vida de antes
  {
    id: 'k1-lluvia', scene: 1, title: 'Cosecha bajo la lluvia', mood: 'dia',
    text: s => [
      'En Tsuyuno llueve trescientos días al año, y el té lo sabe: crece despacio, amargo y verde oscuro en las terrazas de la montaña.',
      `Llevas desde el amanecer con el cesto a la espalda, detrás de tu madre. Sayo corta las hojas sin mirarlas, como si las contara. No habla de Kenji. Nadie habla de Kenji. Mañana cumples quince años, ${nombre(s)}, y mañana es el Rito.`,
      'A mediodía la lluvia afloja. Tienes la tarde libre. Tu abuelo te ha hecho una seña desde la linde del bambú; tu madre ha dicho que necesita manos para las hierbas; y Mio te espera junto al río con esa cara de haber descubierto algo.',
    ],
    choices: [
      {
        id: 'genzo', text: 'Ir con Genzō al claro de bambú', detail: 'Entrena con él a escondidas. Tu madre no puede saberlo.',
        check: { attr: 'agilidad', skill: 'combate', dc: 12 },
        effects: [{ t: 'flag', key: 'tarde', value: 'genzo' }],
        onSuccess: [{ t: 'bond', npc: 'Genzō', delta: 10 }, { t: 'flag', key: 'genzo_aprueba', value: true }],
        onFailure: [{ t: 'bond', npc: 'Genzō', delta: 5 }, { t: 'hp', delta: -2 }],
        result: (_s, ok) => ok
          ? ['Genzō solo tiene un brazo, pero su caña te busca por todas partes. Esperas, quieto, como te enseñó: Lluvia quieta. Cuando por fin se lanza, tu golpe llega antes. Se queda mirándote un momento largo.', '—Otra vez —dice. Y es lo más parecido a un elogio que le has oído nunca.']
          : ['Te lanzas antes de tiempo y la caña de Genzō te cruza las costillas. Te arde.', '—La lluvia no tiene prisa —dice—. Tú tampoco deberías.'],
        next: 'k1-cena',
      },
      {
        id: 'sayo', text: 'Ayudar a Sayo con las hierbas', detail: 'Una tarde en la cocina con tu madre.',
        effects: [{ t: 'flag', key: 'tarde', value: 'sayo' }, { t: 'bond', npc: 'Sayo', delta: 10 }, { t: 'item', text: 'Ungüento de Sayo' }, { t: 'know', text: 'La raíz de niebla baja la fiebre y cierra heridas pequeñas.' }],
        result: [
          'Machacáis raíz de niebla en silencio. En un momento, sin levantar la vista, Sayo te dice que tienes las manos de tu padre. No te habla de tu padre desde hace años.',
          'Al terminar te mete un tarro de ungüento en el bolsillo. «Por si acaso», dice, y no explica por si acaso qué.',
        ],
        next: 'k1-cena',
      },
      {
        id: 'mio', text: 'Ir con Mio al río', detail: 'Ha encontrado algo en el bambú.',
        check: { attr: 'ingenio', skill: 'medicina', dc: 11 },
        effects: [{ t: 'flag', key: 'tarde', value: 'mio' }, { t: 'flag', key: 'con_mio', value: true }, { t: 'bond', npc: 'Mio', delta: 10 }, { t: 'study', id: 'zorro-lluvia', level: 2 }],
        onSuccess: [{ t: 'flag', key: 'zorro', value: 1 }],
        onFailure: [{ t: 'hp', delta: -1 }],
        result: (_s, ok) => [
          'Es un zorro. Gris azulado, flaco, con una pata atrapada en un lazo de cazador. La lluvia le resbala por el lomo sin mojarlo.',
          ok ? 'Le hablas bajo, sin mirarle a los ojos, y le vendas la pata con una tira de tu manga. Se queda quieto. Cuando os vais, os sigue un trecho entre las cañas.'
            : 'Te muerde en cuanto lo tocas. Mio se ríe de ti y le libera la pata con un palo. El zorro desaparece sin mirar atrás.',
          'De vuelta, Mio se para delante del farol de los Oda, el de su casa. «¿Tú ves esto?», pregunta. Hay arañazos en el poste. Ninguno de los dos dice nada más.',
        ],
        next: 'k1-cena',
      },
    ],
  },
  {
    id: 'k1-cena', scene: 1, title: 'El plato vacío', mood: 'noche',
    text: [
      'La cena es arroz, encurtidos y caldo. Sois tres a la mesa y hay cuatro platos. El de Kenji sigue en su sitio, limpio, boca abajo, como cada noche desde hace tres años.',
      'Genzō come con la mano buena y mira la puerta. Sayo te sirve más de lo que puedes comer. Fuera, la lluvia golpea el farol de la entrada.',
    ],
    choices: [
      {
        id: 'preguntar', text: '«Abuelo, ¿por qué dejaste que Kenji fuera al Examen?»',
        effects: [{ t: 'bond', npc: 'Sayo', delta: -5 }, { t: 'bond', npc: 'Genzō', delta: 5 }, { t: 'know', text: 'Genzō llevó a Kenji al Examen de Vigía. Sayo no se lo ha perdonado.' }],
        result: ['Sayo deja los palillos. Genzō tarda en contestar.', '—No le dejé ir —dice—. Le llevé yo.', 'Tu madre se levanta y sale a la lluvia sin farol. Genzō sigue comiendo. Le tiembla la mano.'],
        next: 'k2-rito',
      },
      {
        id: 'cuenco', text: 'Dar la vuelta al plato de Kenji y servirle arroz',
        effects: [{ t: 'bond', npc: 'Sayo', delta: 10 }, { t: 'bond', npc: 'Genzō', delta: -5 }],
        result: ['Nadie te lo impide. Sayo mira el arroz humeando en el plato de su hijo y se tapa la boca. Genzō se levanta y se va a dormir sin decir nada.', 'Esa noche oyes a tu madre llorar por primera vez en mucho tiempo. Suena a alivio.'],
        next: 'k2-rito',
      },
      {
        id: 'callar', text: 'Comer en silencio',
        result: ['Cenáis escuchando la lluvia. Es lo que hacéis siempre. Antes de acostarte, Genzō te pone la mano en la cabeza un segundo: «Mañana sabremos lo que eres».'],
        next: 'k2-rito',
      },
    ],
  },
  // ---------------------------------------------------------------- 2 · El Rito de la Vela
  {
    id: 'k2-rito', scene: 2, title: 'El Rito de la Vela', mood: 'rito',
    text: [
      'El templo de Tsuyuno huele a cera y a madera mojada. Al amanecer de tu decimoquinto cumpleaños, el monje Ren te sienta sobre la estera y te pone en la palma una vela de estelita, fría como una piedra de río.',
      '—Respira —dice—. No la mires a ella. Mírate a ti.',
      'Sayo está en la puerta, con los brazos cruzados. Genzō, detrás, no parpadea.',
    ],
    choices: [
      { id: 'respirar', text: 'Respirar hondo y abrir la mano', effects: s => [{ t: 'unlock', id: 'rito', reason: `Rito de la Vela en Tsuyuno, a los quince años: Tono ${tonoById(s.character.tono)!.name}.` }, { t: 'codex', id: 'rito' }], next: 'k2-llama' },
    ],
  },
  {
    id: 'k2-llama', scene: 2, title: 'La llama', mood: 'rito',
    text: s => [
      `La mecha prende sola. La llama ${tono(s).flame}.`,
      `—${tono(s).name} —dice el monje Ren, y lo apunta en el libro del templo.`,
      `Algo se abre en tu pecho como una puerta. Sabes, sin que nadie te lo enseñe, cómo se hace: ${tono(s).movement.name.replace('Primer Movimiento: ', '')}. ${tono(s).movement.text}`,
      s.character.tono === 'trueno' ? 'Genzō sonríe. Hace años que no lo ves sonreír. Kenji también era Trueno.' : 'Genzō sonríe. Hace años que no lo ves sonreír.',
      'Sayo no.',
    ],
    choices: [
      { id: 'genzo', text: 'Mirar a Genzō', effects: [{ t: 'bond', npc: 'Genzō', delta: 5 }], result: ['Genzō asiente despacio. «Mañana empezamos de verdad», dice. No le has oído decir «mañana» con ganas desde que se fue tu hermano.'], next: 'k3-garras' },
      { id: 'sayo', text: 'Mirar a Sayo', effects: [{ t: 'bond', npc: 'Sayo', delta: 5 }], result: ['Tu madre te sostiene la mirada. Después se da la vuelta y sale. En la puerta se detiene: «Sigue siendo tu vela, no la suya», dice. No sabes si habla de Genzō o de Kenji.'], next: 'k3-garras' },
      { id: 'apagar', text: 'Cerrar la mano sobre la llama', effects: [{ t: 'know', text: 'La llama de estelita no quema a quien la revela.' }], result: ['La llama no quema. Te late entre los dedos como un pájaro. El monje Ren te mira con algo parecido al respeto, o al miedo.'], next: 'k3-garras' },
    ],
  },
  // ---------------------------------------------------------------- 3 · La grieta
  {
    id: 'k3-garras', scene: 3, title: 'Garras en los faroles', mood: 'dia',
    text: [
      'Esa misma tarde, Tobei, el vigilante nocturno, reúne a la aldea en la plaza. Tres noches seguidas, tres faroles arañados. Garras largas, de arriba abajo, como si algo hubiera querido abrirlos.',
      'El jefe Daisuke decide mandar un corredor a Amagiri a pedir Vigías. Son cuatro días de ida y cuatro de vuelta.',
      'Genzō se inclina hacia ti y habla tan bajo que solo tú lo oyes: «No hay ocho días».',
      'Tienes dos días antes de que vuelva la noche que importa. No puedes hacerlo todo. Elige bien en qué gastas el tiempo.',
    ],
    onEnter: [{ t: 'study', id: 'hueco-menor', level: 2 }],
    choices: [{ id: 'empezar', text: 'Averiguar qué está pasando', next: 'k3-hub' }],
  },
  {
    id: 'k3-hub', scene: 3, title: 'Dos días', mood: 'dia',
    text: s => {
      const m = momentos(s);
      const t = m < 2 ? `Día uno, ${m === 0 ? 'mañana' : 'tarde'}.` : m < 4 ? `Día dos, ${m === 2 ? 'mañana' : 'tarde'}.` : 'Se acaba la tarde del segundo día.';
      const out = [t];
      if (m >= 2) out.push('Anoche aparecieron marcas nuevas en el farol de los Oda, más hondas. Mio no ha dormido.');
      out.push(libre(s) ? `Te ${quedan(s) === 1 ? 'queda un momento' : `quedan ${quedan(s)} momentos`} antes de tener que decidir qué hacer esta noche.` : 'Ya no te queda tiempo. Tienes que pensar con lo que sabes.');
      return out;
    },
    aside: s => ({ title: 'Lo que sabes', items: pistas(s) }),
    choices: [
      {
        id: 'faroles', text: 'Examinar los faroles arañados', detail: 'Un momento. Sentidos + Percepción.',
        when: libre,
        check: s => ({ attr: 'sentidos', skill: 'percepcion', dc: 13, advantage: on(s, 'con_mio') }),
        effects: [{ t: 'add', key: 'momentos', by: 1 }, { t: 'flag', key: 'pista_casas', value: true }],
        onSuccess: [{ t: 'flag', key: 'pista_cristal', value: true }],
        result: (s, ok) => [
          'Recorres la aldea con la lluvia de cara. Tres faroles: el de los Oda, el del molinero Ishikawa y el de la viuda Haru. Las garras empiezan arriba, a la altura de un hombre alto.',
          ok ? `${on(s, 'con_mio') ? 'Mio lo ve antes que tú, pero lo ves: ' : 'Y entonces lo ves: '}los tres cristales están agrietados. Por las grietas la luz sale más débil, casi gris.`
            : 'Hay algo más, lo notas, pero no sabes qué. Se te escapa.',
        ],
        next: 'k3-hub',
      },
      {
        id: 'registro', text: 'Leer el libro del templo', detail: 'Un momento. El monje Ren apunta cada Rito y cada partida.',
        when: libre,
        effects: [{ t: 'add', key: 'momentos', by: 1 }, { t: 'flag', key: 'pista_vigias', value: true }, { t: 'codex', id: 'vigias' }],
        result: s => [
          'Ren te deja el libro sin preguntar. En veinte años, seis jóvenes de Tsuyuno se fueron al Examen de Vigía. Volvieron dos: el sobrino de Daisuke, y hace mucho, tu abuelo.',
          'Los otros cuatro: Tetsu, hijo de la viuda Haru. Rin Ishikawa. Sota Oda. Kenji, tu hermano.',
          on(s, 'pista_casas') ? 'Las tres casas marcadas. Las tres familias de los que no volvieron. Solo falta una.' : 'Cuatro nombres. No sabes todavía qué hacer con ellos.',
        ],
        next: 'k3-hub',
      },
      {
        id: 'tobei', text: 'Preguntar a Tobei, el vigilante', detail: 'Un momento. Temple + Persuasión. Es un hombre gruñón.',
        when: libre,
        check: { attr: 'temple', skill: 'persuasion', dc: 11 },
        effects: [{ t: 'add', key: 'momentos', by: 1 }],
        onSuccess: [{ t: 'flag', key: 'pista_hora', value: 'exacta' }],
        onFailure: [{ t: 'flag', key: 'pista_hora', value: 'vaga' }],
        result: (_s, ok) => ok
          ? ['Le llevas té caliente a la garita y le escuchas quejarse un buen rato. Al final lo suelta: las tres veces, justo después de la segunda campana. Él estaba en el otro extremo de la aldea, como siempre a esa hora.', '—Como si lo supiera —gruñe.']
          : ['Tobei no está de humor. «A medianoche, más o menos. ¿Te crees que me paro a mirar la luna?», y te cierra la garita en la cara.'],
        next: 'k3-hub',
      },
      {
        id: 'velar', text: 'Pasar la noche en vela, escondido', detail: 'Un momento. Agilidad + Sigilo. Peligroso.',
        when: libre,
        check: { attr: 'agilidad', skill: 'sigilo', dc: 12 },
        effects: [{ t: 'add', key: 'momentos', by: 1 }, { t: 'flag', key: 'pista_hora', value: 'exacta' }, { t: 'study', id: 'hueco-menor', level: 3 }],
        onSuccess: [{ t: 'flag', key: 'pista_voz', value: true }],
        onFailure: [{ t: 'hp', delta: -3 }],
        result: (_s, ok) => [
          'Te escondes bajo el alero del granero con el farol tapado. Suena la segunda campana. Al poco, algo se mueve entre las casas: alto, hecho de sombra, con una grieta de luz donde debería estar el corazón.',
          ok ? 'Se para delante del farol de los Oda. Pega la cara al cristal. Murmura algo, una sola palabra, con una voz rota que casi reconoces: «…casa…». Luego se va hacia el bosque.'
            : 'Te mueves. Una teja cruje. La cosa gira la cabeza hacia ti y, antes de que entiendas nada, estás en el barro con el hombro abierto. Cuando levantas la vista, se ha ido.',
        ],
        next: 'k3-hub',
      },
      {
        id: 'genzo', text: 'Preguntar a Genzō por los Huecos', detail: 'Un momento. No le gusta hablar de eso.',
        when: libre,
        effects: [{ t: 'add', key: 'momentos', by: 1 }, { t: 'flag', key: 'pista_vuelven', value: true }, { t: 'bond', npc: 'Genzō', delta: 5 }, { t: 'study', id: 'hueco-menor', level: 3 }],
        result: ['Genzō afila su espada vieja, la que no usa desde que perdió el brazo. Tarda mucho en contestar.', '—Vuelven a los mismos sitios —dice al fin—. Como si buscaran algo que perdieron. —Y luego, más bajo—: No me preguntes qué.'],
        next: 'k3-hub',
      },
      {
        id: 'propio', text: 'Mirar el farol de tu casa', detail: 'Un momento.',
        when: s => libre(s) && on(s, 'pista_cristal'),
        effects: [{ t: 'add', key: 'momentos', by: 1 }, { t: 'flag', key: 'pista_propio', value: true }],
        result: ['Lo descuelgas con cuidado. El cristal tiene una grieta vieja, en forma de rayo. Te acuerdas: la hizo Kenji con una pelota, el verano que cumplió nueve años. Sayo nunca quiso cambiarlo.', 'No hay ninguna marca de garras. Todavía.'],
        next: 'k3-hub',
      },
      {
        id: 'mio', text: 'Ayudar a Mio en el horno de su padre', detail: 'Un momento.',
        when: libre,
        effects: [{ t: 'add', key: 'momentos', by: 1 }, { t: 'bond', npc: 'Mio', delta: 10 }, { t: 'flag', key: 'pista_sota', value: true }],
        result: ['Mio cuece cuencos que nadie va a comprar y habla sin parar para no pensar. En una pausa te enseña uno con dos nombres grabados por dentro: «Sota y Kenji». Lo hicieron juntos antes de irse al Examen.', '—Se fueron el mismo año —dice—. ¿Te acuerdas?'],
        next: 'k3-hub',
      },
      {
        id: 'zorro', text: 'Llevar comida al zorro del río', detail: 'Un momento.',
        when: s => libre(s) && num(s, 'zorro') >= 1,
        effects: [{ t: 'add', key: 'momentos', by: 1 }, { t: 'add', key: 'zorro', by: 1 }, { t: 'study', id: 'zorro-lluvia', level: 3 }],
        result: ['Dejas un puñado de arroz y un poco de pescado seco junto al lazo roto. Esperas. Al rato, el zorro sale del bambú cojeando, come sin dejar de mirarte y se tumba a dos pasos de ti mientras llueve.', 'Por un momento, notas la lluvia como la nota él.'],
        next: 'k3-hub',
      },
      {
        id: 'pensar', text: 'Sentarte a pensar con lo que sabes',
        detail: s => (libre(s) ? 'Puedes hacerlo ya, aunque te quede tiempo.' : 'Ha llegado el momento.'),
        next: 'k3-deducir',
      },
    ],
  },
  {
    id: 'k3-deducir', scene: 3, title: 'Lo que busca', mood: 'noche',
    text: [
      'Te sientas en el porche con las piernas recogidas. La lluvia cae recta. Ordenas lo que sabes una y otra vez, como Mio ordena sus cuencos.',
      '¿Qué busca esa cosa? ¿Y adónde irá esta noche?',
    ],
    aside: s => ({ title: 'Lo que sabes', items: pistas(s), note: 'Puedes razonarlo tú, o confiar en tu Ingenio. Pensarlo tú da mejor resultado si aciertas.' }),
    choices: [
      {
        id: 'familias', text: '«Busca las casas de los que nunca volvieron del Examen. Solo falta una: la nuestra.»',
        effects: s => [{ t: 'flag', key: 'deduccion', value: 'completa' }, { t: 'flag', key: 'prep', value: s.character.preparations + (flag(s, 'pista_hora') === 'exacta' ? 1 : 0) },
          { t: 'know', text: 'El Hueco recorre las casas de los que no volvieron del Examen. Esta noche vendrá a la tuya.' }],
        result: s => ['Se te hiela la sangre al decirlo en voz alta. Los Oda, los Ishikawa, la viuda Haru… y vosotros. Si sigue el orden, esta noche toca tu casa.',
          `Tienes ${s.character.preparations + (flag(s, 'pista_hora') === 'exacta' ? 1 : 0)} preparativos antes de que caiga la noche${flag(s, 'pista_hora') === 'exacta' ? ' (uno más porque sabes la hora exacta)' : ''}.`],
        next: 'k3-prep',
      },
      {
        id: 'cristales', text: '«Busca los faroles con el cristal roto. Cualquiera puede ser el siguiente.»',
        effects: s => [{ t: 'flag', key: 'deduccion', value: 'cristales' }, { t: 'flag', key: 'prep', value: Math.max(1, s.character.preparations - 1) }],
        result: ['Tiene sentido: la luz débil lo atrae. Pero hay docenas de faroles viejos en Tsuyuno. Puedes proteger algunos, no todos, y no sabes cuál será el siguiente.'],
        next: 'k3-prep',
      },
      {
        id: 'genzo', text: '«Viene a por Genzō. Es el único antiguo Vigía de la aldea.»',
        effects: [{ t: 'flag', key: 'deduccion', value: 'errada' }, { t: 'flag', key: 'prep', value: 1 }],
        result: ['Se lo dices a tu abuelo. Genzō no te contradice: se limita a sacar su espada vieja y a sentarse junto a la puerta. Toda la aldea duerme como siempre.'],
        next: 'k3-prep',
      },
      {
        id: 'tirada', text: 'No lo ves claro. Darle vueltas hasta que encaje',
        detail: s => `Ingenio + Deducción contra ${Math.max(8, 18 - 2 * nPistas(s))} (cada pista que tienes lo pone más fácil). Si sale bien, lo entiendes solo a medias.`,
        check: s => ({ attr: 'ingenio', skill: 'deduccion', dc: Math.max(8, 18 - 2 * nPistas(s)) }),
        onSuccess: s => [{ t: 'flag', key: 'deduccion', value: 'tirada' }, { t: 'flag', key: 'prep', value: Math.max(1, s.character.preparations - 1) }],
        onFailure: [{ t: 'flag', key: 'deduccion', value: 'errada' }, { t: 'flag', key: 'prep', value: 1 }],
        result: (_s, ok) => ok
          ? ['Al final encaja una parte: las casas marcadas son de familias que perdieron a un hijo en el Examen. No sabes cuál será la siguiente, pero sabes a quién proteger.']
          : ['Das vueltas y vueltas y no llegas a nada. Cuando oscurece, sigues sin saber qué busca.'],
        next: 'k3-prep',
      },
    ],
  },
  {
    id: 'k3-prep', scene: 3, title: 'Antes de la noche', mood: 'noche',
    text: s => [
      num(s, 'prep') > 0 ? `Te ${num(s, 'prep') === 1 ? 'queda un preparativo' : `quedan ${num(s, 'prep')} preparativos`} antes de la segunda campana.` : 'Ya no hay tiempo para más. Cae la noche.',
      'Cada preparativo es algo que de verdad puedes hacer antes de que oscurezca. No puedes hacerlo todo.',
    ],
    aside: s => ({ title: 'Preparado', items: preps(s).length ? preps(s) : ['Nada todavía.'] }),
    choices: [
      { id: 'sayo', text: 'Convencer a Sayo de que duerma en el templo', detail: 'Ella no quiere dejar la casa.', when: s => num(s, 'prep') > 0 && flag(s, 'deduccion') === 'completa',
        effects: [{ t: 'add', key: 'prep', by: -1 }, { t: 'flag', key: 'prep_sayo', value: true }, { t: 'bond', npc: 'Sayo', delta: 5 }],
        result: ['Al principio se niega. Luego te mira a la cara, ve algo, y coge su manta sin decir nada.'], next: 'k3-prep' },
      { id: 'templo', text: 'Reunir a los Oda, los Ishikawa y la viuda Haru en el templo', when: s => num(s, 'prep') > 0 && ['completa', 'tirada'].includes(String(flag(s, 'deduccion'))),
        effects: [{ t: 'add', key: 'prep', by: -1 }, { t: 'flag', key: 'prep_templo', value: true }, { t: 'bond', npc: 'Mio', delta: 5 }],
        result: ['El monje Ren abre las puertas del templo y enciende todas las velas. Mio te abraza al pasar, con su madre de la mano.'], next: 'k3-prep' },
      { id: 'faroles', text: 'Cambiar los cristales agrietados', detail: 'Un Hueco menos esta noche.', when: s => num(s, 'prep') > 0 && flag(s, 'deduccion') !== 'errada',
        effects: [{ t: 'add', key: 'prep', by: -1 }, { t: 'flag', key: 'prep_faroles', value: true }],
        result: ['El taller del alfarero tiene cristal de sobra. Cambiáis todos los que encontráis agrietados. La aldea brilla un poco más.'], next: 'k3-prep' },
      { id: 'genzo', text: 'Decirle a Genzō la hora exacta', detail: 'Peleará contigo desde el primer momento.', when: s => num(s, 'prep') > 0 && flag(s, 'pista_hora') === 'exacta',
        effects: [{ t: 'add', key: 'prep', by: -1 }, { t: 'flag', key: 'prep_genzo', value: true }],
        result: ['Genzō escucha, asiente y se ata la espada a la cintura. «Después de la segunda campana», repite.'], next: 'k3-prep' },
      { id: 'campana', text: 'Pedir a Mio que vigile desde el campanario', detail: 'Te avisará antes de que lleguen.', when: s => num(s, 'prep') > 0,
        effects: [{ t: 'add', key: 'prep', by: -1 }, { t: 'flag', key: 'prep_campana', value: true }],
        result: ['Mio sube con un farol tapado y una manta. «Si veo algo, toco tres veces», dice.'], next: 'k3-prep' },
      { id: 'trampa', text: 'Preparar una trampa en el patio', detail: 'El primero que entre llegará herido.', when: s => num(s, 'prep') > 0 && flag(s, 'deduccion') === 'completa',
        effects: [{ t: 'add', key: 'prep', by: -1 }, { t: 'flag', key: 'prep_trampa', value: true }],
        result: ['Tapas el farol de casa y tiendes una cuerda con estacas de bambú afiladas a la altura de un hombre. Genzō lo mira y no dice nada, pero te corrige el ángulo de dos estacas.'], next: 'k3-prep' },
      { id: 'noche', text: 'Esperar la noche', detail: s => (num(s, 'prep') > 0 ? 'Aún te quedan preparativos.' : ''), next: 'k4-noche' },
    ],
  },
  // ---------------------------------------------------------------- 4 · La noche
  {
    id: 'k4-noche', scene: 4, title: 'La segunda campana', mood: 'noche',
    text: s => [
      'Llueve. Tobei toca la primera campana. Luego, la segunda.',
      on(s, 'prep_campana') ? 'Casi enseguida, desde el campanario, Mio toca tres veces.' : 'Nada. Solo la lluvia. Y después, un crujido de bambú demasiado cerca.',
      on(s, 'prep_trampa') ? 'En el patio, la cuerda se tensa y algo chilla.' : '',
      `No es uno. Salen de entre las cañas como manchas de tinta: ${on(s, 'prep_faroles') ? 'dos' : 'tres'} Huecos menores, rápidos, con la grieta de luz latiendo en el pecho.`,
      on(s, 'prep_genzo') ? 'Genzō ya está a tu lado, con la espada desnuda.' : 'Genzō todavía no ha salido de casa.',
    ].filter(Boolean),
    choices: [{ id: 'luchar', text: 'Salir al patio con el arma', next: 'k4-combate' }],
  },
  {
    id: 'k4-combate', scene: 4, title: 'Huecos en el patio', mood: 'noche',
    text: ['Cada ronda actúas tú, después Genzō si está a tu lado, y después los Huecos. Ellos temen la luz de la estelita.'],
    fight: {
      enemies: s => {
        const n = on(s, 'prep_faroles') ? 2 : 3;
        return Array.from({ length: n }, (_, i) => ({ id: `hueco-${i + 1}`, name: `Hueco ${['uno', 'dos', 'tres'][i]}`, hp: i === 0 && on(s, 'prep_trampa') ? 2 : 6, def: 11, atk: 3, dmg: '1d6' }));
      },
      ally: s => ({ name: 'Genzō', dmg: '1d6', from: on(s, 'prep_genzo') ? 1 : 2 }),
      firstRoundAdvantage: s => on(s, 'prep_campana') ? 'Mio dio el aviso a tiempo: tienes ventaja en la primera ronda.'
        : on(s, 'prep_ventaja') ? 'Tu plan funciona: los pillas desprevenidos. Tienes ventaja en la primera ronda.'
        : num(s, 'zorro') >= 2 ? 'El zorro de lluvia gruñe en la oscuridad y te avisa: tienes ventaja en la primera ronda.' : null,
      win: 'k4-voz', lose: 'k4-voz',
    },
  },
  {
    id: 'k4-voz', scene: 4, title: 'La voz de Kenji', mood: 'noche',
    onEnter: s => [{ t: 'unlock', id: 'infusion', reason: flag(s, 'k4-combate:resultado') === 'derrota'
      ? 'La noche de Tsuyuno, de rodillas en el barro, tu Aliento llegó al arma para proteger a Genzō.'
      : 'La noche de Tsuyuno, protegiendo a Genzō, tu Aliento llegó al arma por primera vez.' }],
    text: s => [
      flag(s, 'k4-combate:resultado') === 'derrota'
        ? 'Estás de rodillas en el barro. Genzō se pone delante de ti y acaba con el último Hueco de un solo tajo, como si tuviera treinta años menos.'
        : 'El último Hueco se deshace en humo. Te tiemblan los brazos.',
      'Entonces lo ves. Más alto que los otros. Más despacio. Sale del bambú y camina hacia tu casa como quien vuelve tarde a cenar.',
      'Genzō se lanza contra él. La cosa ni lo mira: lo aparta de un golpe y tu abuelo choca contra el poste del farol y ya no se levanta.',
      `Algo se rompe dentro de ti. El Aliento te baja por los brazos y llega al arma como una corriente: por primera vez, tu ${weaponById(s.character.weapon.family)!.name.toLowerCase()} brilla con tu Tono.`,
      'La cosa se detiene delante de ti. La grieta de su pecho late. Inclina la cabeza.',
      `—${nombre(s)} —dice. Con la voz de Kenji.`,
    ],
    choices: [{ id: 'mirar', text: 'Mirarlo', next: 'k5-decision' }],
  },
  // ---------------------------------------------------------------- 5 · La decisión
  {
    id: 'k5-decision', scene: 5, title: 'La decisión', mood: 'noche',
    text: [
      'No se mueve. Duda. Lo ves dudar, un segundo, con la cabeza ladeada como Kenji cuando no entendía un chiste.',
      'Desde el suelo, Genzō escupe sangre y grita: «¡Ahora! ¡Mientras duda!».',
      'Esta decisión no se puede deshacer.',
    ],
    choices: [
      {
        id: 'atacar', text: 'Atacarlo mientras duda', detail: 'Tirada de ataque con tu arma. Tal vez acabe todo esta noche.',
        check: ataqueArma,
        onSuccess: [{ t: 'flag', key: 'kenji', value: 'herido' }],
        onFailure: [{ t: 'flag', key: 'kenji', value: 'escapa' }, { t: 'hp', delta: -3 }],
        result: (_s, ok) => ok
          ? ['Tu golpe entra hondo, junto a la grieta de luz. La cosa grita con la voz de tu hermano, un grito que vas a oír el resto de tu vida, y huye hacia el bambú dejando un rastro de humo.']
          : ['Golpeas y no encuentras nada. Un brazo de sombra te lanza contra la pared. Cuando te incorporas, se ha ido.'],
        next: 'k5-alba',
      },
      {
        id: 'nombre', text: 'Bajar el arma y llamarlo por su nombre', detail: 'Temple. No sabes qué pasará.',
        check: { attr: 'temple', dc: 12 },
        onSuccess: [{ t: 'flag', key: 'kenji', value: 'recuerda' }, { t: 'codex', id: 'huecos-recuerdan' }, { t: 'know', text: 'Kenji, o lo que queda de él, te dijo: «No vengáis al Examen».' }],
        onFailure: [{ t: 'flag', key: 'kenji', value: 'duda' }],
        result: (_s, ok) => ok
          ? ['«Kenji», dices. Y durante un instante, en la sombra, hay una cara. La suya. Con los ojos abiertos de miedo.', '«No vengáis al Examen», dice, con su voz de verdad. Luego la cara se borra y la cosa huye hacia el bosque, encorvada, como si le doliera algo.']
          : ['«Kenji», dices. La cosa repite tu nombre, dos veces, cada vez con menos voz. Luego se da la vuelta y se va.'],
        next: 'k5-alba',
      },
      {
        id: 'huir', text: 'Coger a Genzō y huir con los supervivientes', detail: 'Lo dejas marchar, y él a ti.',
        effects: [{ t: 'flag', key: 'kenji', value: 'huida' }],
        result: s => [
          'Cargas con tu abuelo y corres hacia el templo bajo la lluvia, gritando para que todos te sigan. La cosa no os persigue. Se queda en el patio, mirando la puerta de tu casa.',
          on(s, 'prep_sayo') ? '' : 'Por el camino arrancas a Sayo de la cocina, donde se había quedado escondida. Esta noche, al menos ella vive.',
        ].filter(Boolean),
        next: 'k5-alba',
      },
    ],
  },
  {
    id: 'k5-alba', scene: 5, title: 'El alba', mood: 'alba',
    onEnter: s => {
      const fx: Effect[] = [{ t: 'heal' }, { t: 'fallen', npc: 'Genzō' }, { t: 'codex', id: 'huecos-personas' }, { t: 'item', text: 'Espada rota de Genzō' },
        { t: 'item', text: 'Cuaderno de Genzō' }, { t: 'know', text: 'El Rito de Llamada, copiado a mano en el cuaderno de Genzō.' }, { t: 'item', text: 'Carta sin abrir de los Vigías' }];
      if (flag(s, 'tarde') === 'genzo') fx.push({ t: 'unlock', id: 'arma:espada', reason: 'La espada rota de Genzō, y lo que te enseñó en el claro de bambú.' });
      if (!sayoSalva(s)) fx.push({ t: 'fallen', npc: 'Sayo' }, { t: 'wound', id: 'farol-apagado', name: 'El farol apagado', text: 'Tu madre murió en la cocina, con el farol de Kenji en las manos.' });
      if (!odaSalvos(s)) fx.push({ t: 'know', text: 'Los Oda murieron esa noche. Mio está sola.' });
      return fx;
    },
    text: s => {
      const out = [
        'Amanece sin dejar de llover. Genzō está tendido en la estera del templo y respira como un fuelle roto. Te hace una seña con la mano buena.',
        'Te pone en las manos su espada, partida a un palmo de la empuñadura, y un cuaderno envuelto en tela encerada.',
        '—Un Vigía no caza monstruos —dice—. Caza lo que queda de las personas. No lo olvides nunca.',
        'No dice nada más.',
      ];
      out.push(sayoSalva(s) ? 'Sayo está sentada a su lado. No llora. Te coge la mano y no te la suelta.' : 'Sayo no está. La encontraron en la cocina, con el farol de Kenji entre las manos.');
      out.push(odaSalvos(s) ? 'Los Oda, los Ishikawa y la viuda Haru salen del templo uno a uno. Mio te busca con los ojos y, cuando te encuentra, respira.' : 'La casa de los Oda está abierta y en silencio. Mio está sentada en el umbral, abrazada a un cuenco con dos nombres grabados.');
      return out;
    },
    choices: [
      { id: 'kiri', text: 'Abrir el cuaderno. El zorro de lluvia te espera en la puerta: llamarlo Kiri', when: s => num(s, 'zorro') >= 2,
        effects: [{ t: 'unlock', id: 'lazos', reason: 'El Rito de Llamada del cuaderno de Genzō, y un zorro de lluvia que te eligió.' }, { t: 'lazo', creature: 'zorro-lluvia', name: 'Kiri' }],
        result: ['En la última página del cuaderno, con la letra apretada de tu abuelo, está el Rito de Llamada. Lo lees en voz alta, despacio, con la mano abierta hacia el zorro.', 'Te arde la palma. Cuando la miras, hay una marca nueva: la silueta de un zorro, del color de la lluvia. Kiri se tumba en tu sombra y desaparece en ella.'],
        next: 'k5-carta' },
      { id: 'ame', text: 'Abrir el cuaderno. El zorro de lluvia te espera en la puerta: llamarlo Ame', when: s => num(s, 'zorro') >= 2,
        effects: [{ t: 'unlock', id: 'lazos', reason: 'El Rito de Llamada del cuaderno de Genzō, y un zorro de lluvia que te eligió.' }, { t: 'lazo', creature: 'zorro-lluvia', name: 'Ame' }],
        result: ['En la última página del cuaderno está el Rito de Llamada. Lo lees en voz alta con la mano abierta hacia el zorro.', 'Te arde la palma. Hay una marca nueva: la silueta de un zorro. Ame se tumba en tu sombra y desaparece en ella.'],
        next: 'k5-carta' },
      { id: 'cuaderno', text: 'Abrir el cuaderno', when: s => num(s, 'zorro') < 2,
        result: ['En la última página, con la letra apretada de tu abuelo, está el Rito de Llamada: cómo se llama a una criatura para que viva en tu sombra. Necesitarás una que te acepte. Todavía no la tienes.'],
        next: 'k5-carta' },
    ],
  },
  {
    id: 'k5-carta', scene: 5, title: 'La carta', mood: 'alba', end: true,
    text: s => [
      'Entre las cosas de Genzō hay una carta con el sello de la Orden de los Vigías. Va dirigida a ti. No la ha abierto nadie.',
      ({ herido: 'Lo heriste. En algún lugar del bambú, la cosa que habla con la voz de Kenji se lame la herida.',
        escapa: 'Se escapó. Sigue ahí fuera, y sabe dónde vives.',
        recuerda: 'Te habló con su voz de verdad. «No vengáis al Examen.» No sabes si era un aviso o una súplica.',
        duda: 'Dijo tu nombre dos veces y se fue. No sabes si te reconoció.',
        huida: 'Lo dejaste marchar. Se quedó mirando la puerta de tu casa como si esperara que alguien le abriera.' } as Record<string, string>)[String(flag(s, 'kenji'))] ?? '',
      'El próximo Examen de Vigía empieza en cuarenta días.',
      '¿Qué le pasó a Kenji en el Examen?',
    ],
  },
];

// ---------------------------------------------------------------- Acciones libres
// Qué puede conseguir el jugador escribiendo lo que hace, escena por escena. El motor lo hace cumplir.
const PISTA_GRANTS: { id: string; key: string; value: string | boolean; text: string; when?: (s: S) => boolean }[] = [
  { id: 'casas', key: 'pista_casas', value: true, text: 'Qué casas tienen los faroles marcados: los Oda, el molinero Ishikawa y la viuda Haru.' },
  { id: 'cristal', key: 'pista_cristal', value: true, text: 'Que los faroles marcados tienen el cristal agrietado (hay que mirarlos de cerca).' },
  { id: 'vigias', key: 'pista_vigias', value: true, text: 'Que esas familias (y la tuya) mandaron un hijo al Examen de Vigía y no volvió.' },
  { id: 'hora', key: 'pista_hora', value: 'exacta', text: 'La hora exacta: justo después de la segunda campana de Tobei.', when: s => flag(s, 'pista_hora') !== 'exacta' },
  { id: 'vuelven', key: 'pista_vuelven', value: true, text: 'Que los Huecos vuelven a los mismos sitios, como si buscaran algo (lo sabe un antiguo Vigía).' },
  { id: 'voz', key: 'pista_voz', value: true, text: 'Que el Hueco murmura «casa» delante de los faroles (hay que verlo de noche).' },
  { id: 'propio', key: 'pista_propio', value: true, text: 'Que el farol de tu casa también tiene el cristal agrietado.', when: s => on(s, 'pista_cristal') },
  { id: 'sota', key: 'pista_sota', value: true, text: 'Que Sota Oda y Kenji fueron juntos al Examen el mismo año.' },
];
const PREP_GRANTS: { id: string; key: string; text: string; when: (s: S) => boolean }[] = [
  { id: 'sayo', key: 'prep_sayo', text: 'Sayo queda a salvo esta noche, lejos de casa.', when: s => flag(s, 'deduccion') === 'completa' },
  { id: 'templo', key: 'prep_templo', text: 'Las familias marcadas (Oda, Ishikawa, Haru) pasan la noche protegidas.', when: s => ['completa', 'tirada'].includes(String(flag(s, 'deduccion'))) },
  { id: 'faroles', key: 'prep_faroles', text: 'Los faroles débiles quedan arreglados: un Hueco menos esta noche.', when: s => flag(s, 'deduccion') !== 'errada' },
  { id: 'genzo', key: 'prep_genzo', text: 'Genzō está despierto y listo a la hora justa: pelea desde la primera ronda.', when: s => flag(s, 'pista_hora') === 'exacta' },
  { id: 'trampa', key: 'prep_trampa', text: 'Una trampa en el patio: el primer Hueco llega herido.', when: s => flag(s, 'deduccion') === 'completa' },
  { id: 'ventaja', key: 'prep_ventaja', text: 'Un plan propio para sorprenderlos: ventaja en la primera ronda.', when: () => true },
];

const LIBRE: Record<string, StoryNode['libre']> = {
  'k1-lluvia': { max: 2, hint: 'Una tarde tranquila antes de todo. Acciones pequeñas: hablar, ayudar, mirar.' },
  'k1-cena': { max: 2, hint: 'La cena familiar. Lo que digas puede acercarte o alejarte de Genzō y de Sayo.' },
  'k2-rito': { mustAdvance: true },
  'k2-llama': { max: 1 },
  'k3-garras': { max: 1 },
  'k3-hub': {
    max: 99, when: libre, cost: [{ t: 'add', key: 'momentos', by: 1 }],
    hint: 'Cada acción libre que se queda en la investigación gasta un momento, igual que las opciones. Una idea propia buena puede descubrir una de las pistas por otro camino. Si el jugador se pone a razonar o da la investigación por terminada, sigue por "pensar".',
    grants: s => PISTA_GRANTS.filter(g => (g.when ? g.when(s) : !on(s, g.key))).map(({ id, key, value, text }) => ({ id, key, value, text })),
  },
  'k3-deducir': { mustAdvance: true, hint: 'El jugador expone su propia deducción o hace algo para averiguarlo. Avanza por la salida cuya conclusión coincide con lo que concluye: "familias", "cristales" o "genzo" (sin prueba: acertar razonando es lo que se premia). Si es vaga o no concluye nada, pon una prueba de Ingenio y sigue por "tirada" con resultado igual al de la prueba.' },
  'k3-prep': {
    max: 99, when: s => num(s, 'prep') > 0, cost: [{ t: 'add', key: 'prep', by: -1 }],
    hint: 'Cada acción libre que se queda aquí gasta un preparativo. Un plan propio razonable puede conseguir UNO de los logros de la lista; si no encaja con ninguno, solo efectos pequeños. Si el jugador sale a esperar o enfrentar la noche, sigue por "noche".',
    grants: s => PREP_GRANTS.filter(g => g.when(s) && !on(s, g.key)).map(({ id, key, text }) => ({ id, key, value: true, text })),
  },
  'k4-noche': { max: 1 },
  'k4-voz': { mustAdvance: true },
  'k5-decision': { mustAdvance: true, hint: 'Decisión irreversible: el jugador puede hacer lo que quiera, pero sus consecuencias son las de una salida. Si lo hiere o lo hace huir herido → "atacar" (resultado true); si su golpe falla o la cosa escapa ilesa → "atacar" (false); si logra que recuerde quién era → "nombre" (true); si le habla y no logra nada → "nombre" (false); si se marcha con Genzō y la gente → "huir".' },
  'k5-alba': { mustAdvance: true },
};
for (const n of N) if (LIBRE[n.id]) n.libre = LIBRE[n.id];

const CONTEXT = `Orvane es un mundo de fantasía de inspiración japonesa y nórdica, en la Era del Anillo Roto: un anillo en el cielo se partió y sus fragmentos, la estelita, dan luz y poder. Las personas despiertan su Tono en el Rito de la Vela y usan el Aliento para técnicas. Los Huecos son criaturas de sombra con una grieta de luz en el pecho; temen la luz de estelita. La Orden de los Vigías los caza; para entrar hay que pasar el Examen de Vigía, del que muchos no vuelven.
Tsuyuno es una aldea de té en la montaña de Kirasame, donde llueve casi siempre. Faroles de estelita protegen las casas. Gente:
- Genzō: el abuelo del personaje, antiguo Vigía, manco, parco y duro; enseñó al personaje la forma «Lluvia quieta».
- Sayo: la abuela, curandera, tierna y terca; no quiere dejar su casa.
- Kenji: hermano mayor del personaje; fue al Examen hace tres años y no volvió. Su plato sigue en la mesa.
- Mio: amiga del personaje, hija del alfarero Oda; su hermano Sota tampoco volvió del Examen.
- Tobei: el vigilante gruñón que toca las campanas de noche. Ren: el monje del templo, que lleva el libro de la aldea.
- También: el molinero Ishikawa, la viuda Haru y el viejo Daisuke.
Verdad que el jugador aún no sabe (no la reveles): el Hueco grande es lo que queda de Kenji y busca las casas de las familias que perdieron a un hijo en el Examen; esta noche irá a la del personaje.`;

export const KIRASAME: Story = { id: 'kirasame', title: 'El farol apagado', start: 'k1-lluvia', context: CONTEXT, nodes: Object.fromEntries(N.map(n => [n.id, n])) };
/** Resumen del desenlace para la pantalla final y las pruebas. */
export function desenlace(s: S): { sayo: boolean; oda: boolean; nivel: 'completo' | 'mitigado' | 'peor' } {
  const sayo = sayoSalva(s), oda = odaSalvos(s);
  return { sayo, oda, nivel: sayo && oda ? 'completo' : sayo || oda ? 'mitigado' : 'peor' };
}
export const PISTAS = pistas;
