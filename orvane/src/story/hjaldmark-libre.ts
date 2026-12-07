// Prólogo libre de Hjaldmark: «La deuda de sangre».
// Vives con el hombre que mató a tu padre. La Compañía va a tomar un fuerte, y el cuchillo estará a tu alcance.
import { tonoById } from '../data/creation';
import type { Bible } from '../engine/bibleTypes';
import type { LibreState } from '../engine/libreTypes';
const f = (l: LibreState, id: string) => !!l.flags[id];
const happened = (l: LibreState, id: string) => l.events.includes(id);

const GUARDIA = { hp: 7, def: 12, atk: 3, dmg: '1d6' };

/** Lo que queda en pie tras el asalto, según cómo se planeó. */
export function asalto(l: LibreState) {
  const plan = f(l, 'plan_puertas');
  return {
    siervos: plan && f(l, 'gunnhild_aliada') ? 'todos' : plan || f(l, 'siervos_avisados') ? 'mitad' : 'ninguno',
    eskil: f(l, 'eskil_protegido') || f(l, 'asalto_ganado') || (plan && f(l, 'eskil_entrenado')),
  } as const;
}

export const HJALDMARK_LIBRE: Bible = {
  origin: 'hjaldmark',
  title: 'La deuda de sangre',
  tone: 'Serio y humano, como Vinland Saga: la violencia tiene peso, la venganza vacía al que la busca y los hombres duros también tienen razones. Pensar bien se premia, como en Dr. Stone: un buen plan cambia cuánta gente muere. Nada de épica fácil.',
  world: `Orvane vive la Era del Anillo Roto. A los quince años cada persona pasa el Rito de la Vela: una vela de estelita revela su Tono y desde entonces usa el Aliento. En Hjaldmark, los fiordos del Norte, mandan los Jarls; los siervos se compran y se venden. La Compañía del Cuervo es una banda de mercenarios que vende su espada a los Jarls.
El protagonista tiene dieciséis años y vive en la Compañía desde los diez. Su padre, Ulf Haraldsson, fue el mejor guerrero del Cuervo hasta que se negó a quemar un granero con gente dentro, desertó y se escondió como siervo en una granja. Hrafn el Tuerto, capitán de la Compañía y antiguo hermano de armas de Ulf, lo mató en un duelo justo delante del niño y luego se lo llevó con él. Lo ha criado, le enseña a luchar, a leer y a pensar. El protagonista lo odia. Es invierno; la Compañía acampa a medio día del fuerte del Jarl Ketil, que esconde grano mientras su gente pasa hambre.

VERDAD OCULTA (solo para ti; el protagonista no la sabe):
- Hrafn no quería matar a Ulf. El Jarl Bersi, su patrón, le ordenó traer la cabeza del desertor, y Hrafn obedeció porque necesitaba su favor para su plan: derribar a todos los Jarls, el sistema que hizo esclava a su madre. Ulf lo sabía y aceptó el duelo para que Hrafn no tuviera que matar también a su mujer y a su hijo. Hrafn guarda el colgante de Ulf en su arcón.
- El Jarl Ketil conoce parte del secreto (estuvo en la sala cuando Bersi dio la orden). Si el protagonista lo encuentra moribundo tras el asalto, se lo dirá para hacer daño.
- Sigrun Mano Roja, la lugarteniente, quiere tomar el fuerte a fuego: quemar el granero de los siervos para que Ketil abra las puertas. Si nadie trae un plan mejor antes del consejo del día 3, Hrafn aceptará el de Sigrun.
- Dentro del fuerte, la sierva Gunnhild odia a Ketil y abriría la poterna del pozo si alguien se lo pide y le promete que los siervos saldrán libres. Se puede hablar con ella en el arroyo donde baja a por agua cada mañana. El guardia Orm bebe en la puerta norte al anochecer; se le puede emborrachar o sobornar. El cambio de guardia es a medianoche, y la poterna del pozo no se vigila durante ese rato.
- Pistas para un plan sin muertes de siervos: el turno de guardia (vigilando desde la colina de noche), el pozo y la poterna (Gunnhild o explorando), el granero de los siervos junto a la muralla este (desde la colina), quién está descontento dentro (Gunnhild, Orm).
- El godi Askel, en el santuario, conoce el Rito de Llamada (los Lazos) y lo enseña a quien le escucha con respeto.`,
  start: {
    day: 1, franja: 'mañana', place: 'campamento',
    opening: s => [
      'El Norte en invierno no tiene colores: tiene blancos, grises y el negro de los cuervos pintados en los escudos.',
      `Hrafn te tira al suelo por tercera vez esta mañana. No se ríe. Te tiende la mano, tú no la coges, y él asiente como si eso también fuera una lección. —Los pies, ${s.character.name}. Siempre los pies.`,
      'Te corrige la postura igual que lo hacía tu padre. Nadie más lo sabe. Tú sí.',
      'Huele a humo y a gachas: Thora ya está en el fuego. En el cercado, el siervo nuevo, Eskil, intenta partir leña con un hacha demasiado grande para él. Y en la tienda del capitán hay un mensajero con capa azul.',
      'El día es largo. ¿Qué haces?',
    ],
    suggestions: ['Me levanto y vuelvo a atacar a Hrafn', 'Voy al fuego de Thora', 'Ayudo a Eskil con la leña', 'Me acerco a la tienda del capitán a escuchar'],
  },
  places: [
    { id: 'campamento', name: 'El campamento del Cuervo', desc: 'Tiendas de cuero entre abetos nevados, el círculo de entrenamiento y los escudos con cuervos negros.' },
    { id: 'tienda', name: 'La tienda de Hrafn', desc: 'Una tienda grande con mapas, un arcón cerrado y la única silla del campamento.' },
    { id: 'fuego', name: 'El fuego de Thora', desc: 'La cocina de la Compañía: una olla enorme, humo y la anciana Thora.' },
    { id: 'cercado', name: 'El cercado de los siervos', desc: 'Donde duermen los siervos de la Compañía, entre la leña y los caballos.' },
    { id: 'santuario', name: 'El santuario del Norte', desc: 'Piedras grabadas en lo alto de una loma, a media mañana a caballo. El godi Askel cuida la llama.' },
    { id: 'colina', name: 'La colina del cuervo', desc: 'Una colina con pinos desde la que se ve entero el fuerte de Ketil: murallas de troncos, dos torres, el granero de los siervos al este.' },
    { id: 'arroyo', name: 'El arroyo helado', desc: 'Junto a la muralla oeste del fuerte. Los siervos bajan aquí a por agua por las mañanas.' },
    { id: 'puerta-norte', name: 'La puerta norte del fuerte', desc: 'Portón de troncos con una garita. Al anochecer, el guardia Orm bebe más de lo que debería.' },
    { id: 'fuerte', name: 'Dentro del fuerte de Ketil', desc: 'El patio embarrado, el pozo con su poterna, el granero de los siervos y la casa larga del Jarl.' },
    { id: 'bosque', name: 'El bosque de abetos', desc: 'Nieve hasta las rodillas, huellas de cabra y silencio.' },
    { id: 'camino-sur', name: 'El camino del sur', desc: 'Lejos de la Compañía. Desertar como tu padre.', away: true },
  ],
  npcs: [
    { id: 'hrafn', name: 'Hrafn el Tuerto', role: 'capitán de la Compañía, asesino de tu padre', bond: 'Hrafn el Tuerto', where: 'campamento',
      desc: 'Cuarenta y tantos años, un parche de cuero en el ojo izquierdo, voz baja que nunca necesita gritar.', personality: 'Paciente, frío, exigente; enseña haciendo preguntas. Respeta a quien piensa y desprecia la crueldad inútil.',
      wants: 'Derribar a los Jarls; lleva veinte años preparándolo.', fears: 'Morir como un perro sin nombre, igual que su madre.',
      secret: 'Mató a Ulf por orden del Jarl Bersi para no perder su favor. Ulf aceptó el duelo para salvar a su familia. Hrafn guarda su colgante y nunca se lo ha contado a nadie. Se dice que toda la sangre de hoy compra la libertad de mañana.' },
    { id: 'thora', name: 'Thora', role: 'cocinera de la Compañía', bond: 'Thora', where: 'fuego',
      desc: 'Anciana, sin dientes, con los brazos llenos de quemaduras viejas.', personality: 'Sin miedo y sin filtro; cariñosa a golpes de cucharón.',
      wants: 'Que el chico no se convierta en otro Hrafn.', fears: 'Ver morir a otro chico del Cuervo.',
      secret: 'Conoció a Ulf de joven. Sabe que Hrafn lloró la noche del duelo, solo, detrás de los caballos.' },
    { id: 'eskil', name: 'Eskil', role: 'siervo recién comprado', bond: 'Eskil', where: 'cercado',
      desc: 'De tu edad, flaco, con los nudillos en carne viva.', personality: 'Callado, obediente por miedo; quiere parecer valiente.',
      wants: 'Sobrevivir y que no lo vendan otra vez.', fears: 'Su primera batalla.',
      secret: 'Lo compraron para ir en primera fila en el asalto. No sabe sostener un escudo.' },
    { id: 'sigrun', name: 'Sigrun Mano Roja', role: 'lugarteniente de Hrafn', where: 'campamento',
      desc: 'Alta, la mano derecha tatuada de rojo hasta el codo.', personality: 'Eficaz, brutal, leal a Hrafn; desprecia la piedad.',
      wants: 'Tomar el fuerte rápido, a fuego.', fears: 'Que el chico la sustituya en la confianza de Hrafn.',
      secret: 'Su plan es incendiar el granero de los siervos para obligar a Ketil a abrir. Le da igual quién haya dentro.' },
    { id: 'askel', name: 'Askel', role: 'godi del santuario', where: 'santuario',
      desc: 'Viejo, con trenzas blancas y un cuervo manso en el hombro.', personality: 'Lento, irónico, escucha más de lo que habla.',
      wants: 'Que alguien herede lo que sabe.', fears: 'Que los Jarls quemen los santuarios.',
      secret: 'Conoce el Rito de Llamada y lo enseña a quien lo pide con respeto. Bendijo el matrimonio de Ulf.' },
    { id: 'ketil', name: 'El Jarl Ketil', role: 'señor del fuerte', where: 'fuerte',
      desc: 'Gordo, enfermo de miedo, con anillos en todos los dedos.', personality: 'Cruel por cobardía.',
      wants: 'Guardar el grano hasta que suba el precio.', fears: 'Morir sin herederos.',
      secret: 'Estuvo en la sala cuando el Jarl Bersi ordenó a Hrafn traer la cabeza de Ulf. Si muere, querrá llevarse a alguien por delante con esa verdad.' },
    { id: 'gunnhild', name: 'Gunnhild', role: 'sierva del fuerte', where: 'fuerte',
      desc: 'Mujer de treinta años, con marcas de grilletes en los tobillos.', personality: 'Desconfiada, valiente, práctica.',
      wants: 'Que los siervos del granero salgan vivos y libres.', fears: 'Que los mercenarios sean otro amo.',
      secret: 'Abriría la poterna del pozo durante el cambio de guardia de medianoche si alguien le promete que los siervos saldrán libres. Baja al arroyo por agua cada mañana.' },
    { id: 'orm', name: 'Orm', role: 'guardia de la puerta norte', where: 'puerta-norte',
      desc: 'Joven, con la nariz roja de frío y de cerveza.', personality: 'Charlatán, aburrido, sobornable.',
      wants: 'Volver a casa antes de la primavera.', fears: 'Ketil.',
      secret: 'Conoce el turno de guardia: a medianoche hay un cambio y la poterna del pozo queda sin vigilar un rato.' },
  ],
  flags: [
    { id: 'entreno_hrafn', text: 'Aguantaste un combate de entrenamiento entero con Hrafn: te enseñará la espada.', needs: 14, until: 'asalto' },
    { id: 'eskil_entrenado', text: 'Has enseñado a Eskil a sostener el escudo y a quedarse detrás.', needs: 11, until: 'asalto' },
    { id: 'eskil_protegido', text: 'Eskil no irá en primera fila (convenciste a Hrafn o lo escondiste).', until: 'asalto' },
    { id: 'pista_guardia', text: 'Conoces los turnos de guardia del fuerte y el cambio de medianoche.' },
    { id: 'pista_poterna', text: 'Sabes que la poterna del pozo da al patio y casi nadie la vigila.' },
    { id: 'pista_granero', text: 'Sabes que el granero de los siervos está pegado a la muralla este.' },
    { id: 'pista_descontento', text: 'Sabes quién, dentro del fuerte, odia a Ketil.' },
    { id: 'orm_borracho', text: 'Orm estará borracho o sobornado la noche del asalto.', until: 'asalto' },
    { id: 'gunnhild_aliada', text: 'Gunnhild abrirá la poterna del pozo durante el cambio de guardia.', needs: 13, until: 'asalto' },
    { id: 'siervos_avisados', text: 'Los siervos del granero saben que deben refugiarse y no salir.', until: 'asalto' },
    { id: 'plan_puertas', text: 'Hrafn ha aceptado tu plan para abrir el fuerte desde dentro, sin fuego.', requires: ['pista_poterna', 'pista_guardia'], until: 'consejo' },
    { id: 'rito_llamada', text: 'El godi Askel te enseñó el Rito de Llamada.', needs: 12 },
    { id: 'cuervo_confia', text: 'El cuervo de dos voces confía en ti.', needs: 11 },
    { id: 'secreto_sabido', text: 'Conoces el secreto de Hrafn (o la parte que Ketil sabía).', after: 'jarl' },
    { id: 'colgante', text: 'Encontraste el colgante de tu padre en el arcón de Hrafn.', needs: 13 },
    { id: 'hrafn_retado', text: 'Has retado a Hrafn a un duelo a la luz del día.', after: 'cuchillo' },
    { id: 'esperar', text: 'Has decidido esperar y seguir a Hrafn para entender quién era tu padre.', after: 'cuchillo' },
    { id: 'lejos', text: 'El protagonista ha desertado de la Compañía.' },
  ],
  events: [
    { id: 'encargo', day: 1, franja: 'tarde',
      text: () => 'Hrafn reúne a la Compañía junto al fuego. El mensajero de capa azul trae un encargo del Jarl Bersi: tomar el fuerte del Jarl Ketil, que esconde grano mientras su gente se muere de hambre. Hrafn mira al protagonista delante de todos: «Quiero tu plan antes del consejo, dentro de dos días». Sigrun sonríe: ella ya tiene uno.' },
    { id: 'rito', day: 2, franja: 'mañana',
      text: s => `Hrafn lleva él mismo al protagonista al santuario del Norte para su Rito de la Vela; el godi Askel lo celebra. Cuando el protagonista abra la mano ante la vela, la llama ${tonoById(s.character.tono)!.flame}: su Tono es ${tonoById(s.character.tono)!.name}. Hrafn dice «Igual que él» y no explica más. Narra el Rito cuando el protagonista llegue al santuario (si no va, Hrafn lo arrastra; el Rito puede retrasarse, no cancelarse) y propón {"type":"hito","id":"rito"}.` },
    { id: 'consejo', day: 3, franja: 'anochecer',
      text: () => 'Consejo en la tienda de Hrafn. Sigrun expone su plan: quemar el granero de los siervos junto a la muralla este para que Ketil abra. Hrafn pide el del protagonista. Si el protagonista no trae nada mejor (la marca plan_puertas), Hrafn acepta el de Sigrun. El asalto será esta misma noche.' },
    { id: 'asalto', day: 3, franja: 'noche',
      text: s => {
        const l = s.libre!;
        return f(l, 'plan_puertas')
          ? 'Medianoche. Cambio de guardia. La Compañía se arrastra por la nieve hacia la poterna del pozo.' + (f(l, 'gunnhild_aliada') ? ' La poterna se abre desde dentro: es Gunnhild.' : ' La poterna está atrancada; hay que forzarla.')
          : 'Las flechas de fuego de Sigrun vuelan hacia el granero de los siervos. Gritos dentro. La puerta norte se abre y salen los hombres de Ketil.';
      },
      fight: s => {
        const l = s.libre!;
        if (f(l, 'lejos')) return null;
        const plan = f(l, 'plan_puertas');
        const n = plan ? (f(l, 'gunnhild_aliada') ? 1 : 2) + (f(l, 'orm_borracho') ? 0 : 1) : 3;
        return {
          enemies: Array.from({ length: n }, (_, i) => ({ id: `guardia-${i + 1}`, name: `Guardia de Ketil ${i + 1}`, ...GUARDIA })),
          ally: { name: 'Hrafn el Tuerto', dmg: '1d8', from: 1 },
          advantage: plan ? 'Entráis durante el cambio de guardia: tienes ventaja en la primera ronda.' : null,
          reason: 'asalto',
        };
      },
      resolve: (_s, l) => f(l, 'lejos') ? ['Esa noche, lejos de la Compañía, ves desde el camino un resplandor rojo en el horizonte.'] : [] },
    { id: 'jarl', day: 99, franja: 'noche',
      text: () => 'El fuerte ha caído. En la casa larga, el Jarl Ketil se desangra junto a su trono, con una lanza en el vientre. Reconoce el escudo del Cuervo y sonríe con los dientes rojos. Si el protagonista se acerca, le dice lo que sabe: que Hrafn mató a Ulf por orden del Jarl Bersi y que Ulf «se dejó matar» (propón la marca secreto_sabido si lo oye). En ese momento límite, el Aliento del protagonista llega por primera vez a su arma: propón {"type":"hito","id":"infusion"} si ya tiene el Rito.' },
    { id: 'recuento', day: 4, franja: 'mañana',
      text: () => 'Amanece sobre el fuerte. Se cuentan los muertos, se reparte el grano. Hrafn manda abrir los graneros a la gente de Ketil.',
      effects: () => [{ t: 'heal' }, { t: 'codex', id: 'compania-cuervo' }, { t: 'item', text: 'Saco de grano del fuerte' }],
      resolve: (_s, l) => {
        if (f(l, 'lejos')) return [];
        const r = asalto(l); const out: string[] = [];
        out.push(r.siervos === 'todos' ? 'Los siervos del granero salieron todos vivos.' : r.siervos === 'mitad' ? 'La mitad de los siervos del granero salió con vida.' : 'El granero ardió con los siervos dentro.');
        if (!r.eskil && l.npcs.eskil.alive) { l.npcs.eskil.alive = false; out.push('Eskil murió en la primera fila.'); }
        if (r.siervos !== 'todos' && l.npcs.gunnhild.alive && !f(l, 'gunnhild_aliada')) { l.npcs.gunnhild.alive = false; out.push('Gunnhild no salió del granero.'); }
        return out;
      } },
    { id: 'cuchillo', day: 4, franja: 'noche',
      text: () => 'Noche en el fuerte tomado. Todos duermen borrachos de grano y de cerveza. Hrafn se ha quedado dormido junto al fuego, sentado, con la cabeza contra la pared. Su cuchillo está en el suelo, a un palmo de la mano del protagonista. Nadie más está despierto. Lo que haga ahora es decisión del jugador: matarlo (propón {"type":"muerte","npc":"hrafn"}), retarlo a duelo mañana (marca hrafn_retado), esperar (marca esperar) o cualquier otra cosa.' },
    { id: 'partida', day: 5, franja: 'mañana',
      text: s => s.libre!.npcs.hrafn.alive
        ? 'Llega otro mensajero: Hrafn ha sido contratado como escolta de un patrocinador en los Juegos de la Ascensión, en Aurelia. La Compañía se parte en dos; Hrafn se lleva a los mejores, y al protagonista. Si hay un duelo pendiente, se celebra ahora, a la luz del día, en el patio: Hrafn gana y perdona la vida otra vez, salvo que el jugador lo cambie todo.'
        : 'La Compañía despierta y encuentra a su capitán muerto. Sigrun mira al protagonista y lo sabe. Tiene que decidir qué hacer con el chico; el protagonista, qué hacer con lo que queda.',
      effects: () => [{ t: 'know', text: 'Los Juegos de la Ascensión se celebran en Aurelia; Hrafn escoltará a un patrocinador.' }] },
  ],
  hitos: [
    { id: 'rito', text: 'El Rito de la Vela (en el santuario).', ok: (_s, l) => happened(l, 'rito'), reason: 'Rito de la Vela en el santuario del Norte, con Hrafn delante.' },
    { id: 'infusion', text: 'La Infusión: el Aliento llega al arma en el fuerte de Ketil.', ok: (s, l) => happened(l, 'jarl') && s.unlocks.includes('rito'), reason: 'En la casa larga de Ketil, tu Aliento llegó al arma por primera vez.' },
    { id: 'arma:espada', text: 'La espada, si Hrafn te la enseñó.', ok: (_s, l) => f(l, 'entreno_hrafn'), reason: 'Hrafn te enseñó la espada igual que se la enseñó a tu padre.' },
    { id: 'lazos', text: 'Los Lazos: requiere el Rito de Llamada (Askel) y una criatura que confíe en ti.', ok: (_s, l) => f(l, 'rito_llamada') && f(l, 'cuervo_confia'), reason: 'Askel te enseñó el Rito de Llamada y un cuervo de dos voces confió en ti.' },
  ],
  enemies: [
    { id: 'guardia-ketil', name: 'Guardia de Ketil', ...GUARDIA, where: 'junto al fuerte (puerta norte, arroyo, dentro) si te descubren, antes del asalto', max: 2,
      ok: l => ['puerta-norte', 'arroyo', 'fuerte'].includes(l.place) && !happened(l, 'asalto') },
    { id: 'cabra-fiordo', name: 'Cabra de los fiordos', hp: 6, def: 11, atk: 3, dmg: '1d6', where: 'el bosque', max: 1, ok: l => l.place === 'bosque' },
  ],
  lazos: [
    { creature: 'cuervo-dos-voces', ok: (s, l) => s.unlocks.includes('lazos') && f(l, 'cuervo_confia'), needs: 10, text: 'El cuervo de dos voces del santuario, si confía en ti y conoces el Rito de Llamada.' },
  ],
  canDie: (_s, l, npc) => (npc === 'hrafn' && happened(l, 'cuchillo')) || (['ketil', 'orm', 'sigrun'].includes(npc) && happened(l, 'asalto')),
  codex: ['hjaldmark', 'compania-cuervo', 'cuervo-plan', 'rito', 'estelita', 'juegos', 'imperio'],
  study: ['cuervo-dos-voces', 'cabra-fiordo', 'serpiente-niebla'],
  canEnd: (_s, l) => happened(l, 'partida'),
  met: ['sigrun', 'askel'],
  allies: [{ npc: 'hrafn', dmg: '1d8' }, { npc: 'sigrun', dmg: '1d6' }],
  afterFight: { asalto: 'jarl' },
  home: 'la Compañía',
  dieRule: 'Pueden morir por la historia: Ketil, Orm y Sigrun desde el asalto; Hrafn solo desde la noche del cuchillo, y solo si el protagonista lo decide.',
  defeat: 'Te derriban en la nieve. Alguien te arrastra fuera de la pelea por el cuello de la capa: es Hrafn.',
  outcome: (_s, l) => {
    const r = asalto(l);
    const hrafn = !l.npcs.hrafn.alive ? 'Mataste a Hrafn mientras dormía. La venganza no sabe como esperabas.'
      : f(l, 'hrafn_retado') ? 'Retaste a Hrafn a la luz del día. Perdiste, y te perdonó la vida otra vez.'
      : f(l, 'esperar') ? 'Elegiste esperar. Seguirás a Hrafn hasta entender quién era tu padre.' : 'Hrafn sigue vivo. Tú también, y la deuda sigue abierta.';
    const title = f(l, 'lejos') ? 'Desertaste, como tu padre.' : r.siervos === 'todos' ? 'Abriste el fuerte sin quemar a nadie.' : r.siervos === 'mitad' ? 'Salvaste a una parte.' : 'El granero ardió.';
    return { title, lines: [
      hrafn,
      `Eskil: ${l.npcs.eskil.alive ? 'vive' : 'murió en su primera batalla'}.`,
      f(l, 'secreto_sabido') ? 'Sabes que tu padre se dejó matar para salvaros. Ya no sabes a quién odiar.' : 'El arcón de Hrafn guarda algo que todavía no has visto.',
      'Aurelia y los Juegos de la Ascensión esperan. ¿Qué habría querido tu padre de ti?',
    ] };
  },
};
