// El mundo abierto: todo el mapa, sus facciones y su gente. No hay guion: el jugador va a donde quiera
// y se convierte en lo que haga. El calendario solo trae noticias del mundo, que pasan aunque no estés.
import { CREATURES, CODEX } from '../data/world';
import { LOCATIONS, locationById } from '../data/map';
import { FACTIONS } from '../data/factions';
import { RANK_XP, RANKS, SENDAS } from '../data/sendas';
import { WEAPONS } from '../data/combat';
import type { Bible, BibleNpc } from '../engine/bibleTypes';
import { sendaRank } from '../engine/character';
import { FOES, foesIn, routesHere, standing, whyNotRank } from '../engine/open';
import { LAZO_RANK, sendaCap } from '../engine/sendas';
import { TONE } from './acto1/common';

const npc = (id: string, name: string, role: string, where: string, desc: string, personality: string, wants: string, fears: string, secret: string): BibleNpc =>
  ({ id, name, role, where, desc, personality, wants, fears, secret });

const NPCS: BibleNpc[] = [
  npc('kanzaki', 'Teniente Rui Kanzaki', 'Vigía de Plata, jefe del puesto de Amagiri (recluta Vigías)', 'amagiri', 'Cuarenta años, una pierna rígida, olor a sake.', 'Cansado, irónico, decente bajo la culpa.', 'Vigías que no mueran el primer año.', 'Lo que pasa en el Muro Este.', 'Firma los «traslados» al Muro Este de los aspirantes que fallan el Examen. Sospecha que allí el Imperio los convierte en Huecos.'),
  npc('corso', 'Maestra Ilvane Corso', 'maestra de Trazado en la Academia (admite oyentes)', 'academia', 'Cincuenta años, guantes siempre puestos.', 'Exigente, irónica, cálida a escondidas.', 'Entender las Fracturas.', 'Que la Academia descubra su secreto.', 'Tiene una Fractura en la mano. Busca la página perdida del diario de Tobías Rell, que explica cómo cerrarlas.'),
  npc('odalys', 'Maestra Odalys Venn', 'artífice del Gremio en Brasaforja (acepta aprendices)', 'brasaforja', 'Gafas de soldador en la frente, manos quemadas.', 'Brillante, codiciosa, honesta con los datos.', 'Inventos que se vendan.', 'Que el Imperio le quite lo que hace.', 'Vende diseños al Imperio en secreto. Su abuela es de piedra en Mirr.'),
  npc('sabine', 'Sabine Holt', 'inquisidora de la Corona en Aurelia', 'aurelia', 'Uniforme gris, pelo corto con canas, ojos que no parpadean.', 'Justa a su manera, implacable, cansada.', 'Que ningún niño vuelva a morir por un Vacío descontrolado.', 'Haberse equivocado en algo sin arreglo.', 'Guarda un expediente que prueba que el Imperio provocó la Purga de Ishmer.'),
  npc('corvo', 'Corvo', 'contacto de la Hermandad de la Ceniza en los Bajos', 'los-bajos', 'Guantes de piel, voz suave.', 'Paciente, encantador, nunca miente del todo.', 'Reclutar portadores de Tonos raros.', 'Que Kaeda le culpe de un fracaso.', 'Vende a la Inquisición a quien le estorba dentro de la Hermandad.'),
  npc('kaeda', 'Kaeda, la Viuda Gris', 'líder de la Hermandad de la Ceniza', 'cenizal', 'Sesenta años, pelo blanco, media cara quemada.', 'Serena, terrible en lo que hace.', 'Derribar al Emperador.', 'Morir sin que nadie pague por Ishmer.', 'Cree que en el Cráter de Estelita se puede herir al Emperador. Tiene un Pacto con un Eco mayor que le está comiendo la memoria.'),
  npc('hrafn', 'Hrafn el Tuerto', 'capitán de la Compañía del Cuervo', 'campamento-cuervo', 'Cincuenta años, un ojo, barba trenzada con plata.', 'Callado, paciente, brutalmente honesto.', 'Ver caer al Emperador.', 'Que los jóvenes repitan sus errores.', 'Lleva veinte años preparando la caída del Emperador desde dentro.'),
  npc('iskra', 'Iskra Vey', 'capitana de la Garza Terca, del Código de la Vela', 'brecha', 'Treinta años, cicatriz en la ceja.', 'Pragmática, dura, leal a su manera.', 'Que su barco sobreviva al invierno.', 'Quedarse sin tripulación.', 'Tiene media carta de un paso a través de la Niebla. La otra mitad es el premio del piso cincuenta de la Torre.'),
  npc('calloway', 'Calloway Sén', 'dueño de la Torre del Desafío', 'brecha', 'Elegante, guantes blancos, risa fácil.', 'Encantador, codicioso.', 'Que nadie pase el piso cincuenta.', 'Que se sepa que amaña combates.', 'Amaña las apuestas y vende información al Imperio.'),
  npc('ilse', 'Madre Ilse', 'sanadora mayor de los del Cuenco', 'valle-doce', 'Setenta años, manos enormes, delantal manchado.', 'Mandona, tierna, incansable.', 'Que nadie muera de lo que se puede curar.', 'Que la obliguen a elegir bando.', 'Ha curado en secreto a gente de la Hermandad y a soldados imperiales en la misma noche. Sabe preparar el antídoto contra la Fractura temprana.'),
  npc('archivero', 'El Archivero', 'guardián de la Puerta del Silencio', 'puerta-silencio', 'No se le ve la cara; habla muy bajo.', 'Educado, paciente, inquietante.', 'Que la verdad espere.', 'Que alguien la diga antes de tiempo.', 'Es un Silente. Enciende velas por los de piedra. Borra recuerdos a quien sabe demasiado.'),
  npc('natsu', 'Natsu', 'buhonera que viaja por Kirasame y Aurelia', 'paso-grullas', 'Veinte años, sombrero de paja enorme, un buey llamado Señor Lento.', 'Charlatana, generosa, rápida con el cuchillo.', 'Vender luz a quien no puede pagarla.', 'Los aduaneros.', 'Pasa estelita de contrabando bajo el fondo falso de su carro.'),
  npc('oona', 'Oona', 'sacerdotisa del templo flotante', 'templo-flotante', 'Vieja, ciega, con collares de conchas.', 'Serena, burlona.', 'Que los niños del archipiélago tengan su Rito.', 'La Niebla.', 'Enseña el Rito de Llamada a quien se lo pide con humildad.'),
];

/** Noticias del mundo. Ocurren estés donde estés; el narrador las cuenta como rumores o como algo que ves. */
const NEWS: Bible['events'] = [
  { id: 'rumor-juegos', day: 4, franja: 'tarde', text: () => 'Por los caminos corre la noticia: este año se celebran los Juegos de la Ascensión. Cada región elegirá dos tributos de 15 a 19 años.' },
  { id: 'tormenta', day: 9, franja: 'noche', text: s => `Una Gran Tormenta barre las Llanuras de Vaskar desde la Niebla.${locationById(s.libre!.place)?.region === 'vaskar' ? ' El protagonista está en ella: necesita refugio.' : ' Se ve su luz verde en el horizonte del oeste.'}`,
    effects: s => (locationById(s.libre!.place)?.region === 'vaskar' && locationById(s.libre!.place)?.kind === 'salvaje' ? [{ t: 'hp', delta: -2 }] : []) },
  { id: 'examen', day: 14, franja: 'mañana', text: () => 'En Amagiri empieza el Examen de Vigía de este año. Los aspirantes de la Orden se presentan en el puesto.' },
  { id: 'leva', day: 21, franja: 'mañana', text: () => 'Se pregonan los tributos de los Juegos en todas las plazas. Los espejos-eco repiten sus nombres.' },
  { id: 'juegos', day: 35, franja: 'mañana', text: () => 'Empiezan los Juegos de la Ascensión en el Cráter de Estelita, retransmitidos a todo el Imperio.' },
];

export const MUNDO: Bible = {
  origin: 'mundo',
  title: 'Las Tierras Amuralladas',
  open: true,
  tone: TONE,
  world: `Orvane, la Era del Anillo Roto. Hace mil años la gente mató a sus dioses; sus restos forman un anillo roto en el cielo, y sus fragmentos, la estelita, dan luz y poder. Las Tierras Amuralladas están rodeadas por la Niebla. A los quince años cada persona pasa el Rito de la Vela, que revela su Tono (Ceniza, Céfiro, Roca, Trueno, Marea; Vacío y Alba están prohibidos). El Aliento es la magia de los Tonos; el Trazado, la de los círculos; los Lazos, contratos con criaturas; los Pactos con Ecos (las mentes rotas de los dioses) dan poder a cambio de un precio. Los Huecos son personas devoradas por su Eco.
Regiones: Hjaldmark (fiordos, clanes, mercenarios), Vaskar (tormentas, ruinas de las Órdenes, el Gremio), el Silencio de Mirr (todos de piedra hace cien años), Aurelia (la capital del Emperador Eterno y los Bajos), Kirasame (lluvia, bambú, Vigías, Huecos), Ishmer (quemada en la Purga, la Hermandad), Vael (la Academia) y las Mil Velas (islas libres, la Torre del Desafío).
Este es un mundo abierto: no hay trama obligatoria. El protagonista crece por SENDAS (Armas, Aliento, Bestias, Medicina, Trazado, Sombra) haciendo cosas, y puede unirse a FACCIONES si se gana su confianza y tiene la senda que piden. Las noticias del calendario pasan estés donde estés.`,
  start: {
    day: 1, franja: 'mañana', place: 'aurelia',
    opening: s => [
      `Es por la mañana en ${locationById(s.libre?.place ?? '')?.name ?? 'Aurelia'}. ${locationById(s.libre?.place ?? '')?.desc ?? ''}`,
      s.inventory.length ? `Llevas encima ${s.inventory.join(', ').replace(/^./, c => c.toLowerCase())}. Nada más: lo demás tendrás que ganártelo.` : '',
      s.hilo ? `Lo que te mueve: ${s.hilo}` : '',
      '¿Qué haces?',
    ].filter(Boolean),
    suggestions: ['Miro a mi alrededor', 'Busco dónde dormir esta noche', 'Pregunto por trabajo', 'Reviso lo que llevo'],
  },
  startPlace: s => (s.startPlace && locationById(s.startPlace) ? s.startPlace : 'aurelia'),
  places: LOCATIONS.map(l => ({ id: l.id, name: l.name, desc: l.desc })),
  npcs: NPCS,
  flags: [],
  events: NEWS,
  hitos: WEAPONS.map(w => ({ id: `arma:${w.id}`, text: `Aprender a usar ${w.name.toLowerCase()} (si alguien te enseña o la usas de verdad).`, ok: s => sendaRank(s.character, 'armas') >= 1, needs: 12, reason: `Aprendiste a usar ${w.name.toLowerCase()}.` })),
  enemies: Object.values(FOES).flat().map(f => ({ ...f, where: f.regions.join(', '), max: 3, ok: l => f.regions.includes(locationById(l.place)?.region ?? '') })),
  lazos: CREATURES.filter(c => c.kind === 'lazo' && c.region !== '?').map(c => ({
    creature: c.id, needs: { pequena: 11, mediana: 13, grande: 16, colosal: 20 }[c.size],
    text: `${c.name} (${c.region}; ${c.size}; Bestias ${RANKS[LAZO_RANK[c.size]]})`,
    ok: (s, l) => s.unlocks.includes('lazos') && locationById(l.place)?.region === c.region && sendaRank(s.character, 'bestias') >= LAZO_RANK[c.size],
  })),
  canDie: () => true,
  codex: CODEX.flatMap(c => [c.id, ...(c.layers ?? []).map(x => x.id)]),
  study: CREATURES.map(c => c.id),
  canEnd: () => false,
  met: [],
  allies: [{ npc: 'hrafn', dmg: '1d10' }, { npc: 'kanzaki', dmg: '1d8' }, { npc: 'iskra', dmg: '1d8' }, { npc: 'natsu', dmg: '1d4' }],
  home: 'donde estás',
  dieRule: 'Cualquiera puede morir si la historia lo trae, pero los personajes importantes solo por decisiones del jugador o en combate.',
  defeat: 'Caes. Cuando despiertas, alguien te ha arrastrado lejos, te han quitado algo y el día ha cambiado.',
  outcome: s => ({ title: s.character.name, lines: [] }),
  context: s => {
    const l = s.libre!; const here = locationById(l.place)!; const c = s.character;
    const sendas = SENDAS.map(x => { const xp = c.sendas?.[x.id] ?? 0; const r = sendaRank(c, x.id); const cap = sendaCap(s, x.id); return `${x.name} ${RANKS[r]} (${xp}/${RANK_XP[Math.min(5, r + 1)]}${cap < 5 && r >= cap ? ', TOPE' : ''})`; }).join('; ');
    const facs = FACTIONS.filter(f => f.public || standing(s, f.id).rep !== 0 || f.presence.includes(l.place)).map(f => {
      const st = standing(s, f.id);
      const why = st.rank < 3 ? whyNotRank(s, f.id, l.place) : null;
      return `${f.short} [${f.id}]: rep ${st.rep}${st.rank ? `, MIEMBRO (${f.ranks[st.rank - 1].name})` : ''}${st.rank < 3 ? ` → ${f.ranks[st.rank].name}: ${why ?? 'PUEDE proponerse ahora'}` : ''}`;
    }).join(' | ');
    const present = FACTIONS.filter(f => f.presence.includes(l.place)).map(f => f.short);
    return `SENDAS (suben solas con las pruebas; propón "practica" cuando entrene de verdad): ${sendas}
FACCIONES: ${facs}
En ${here.name}: ${here.kind}, peligro ${here.danger}/5. Servicios: ${here.services.join(', ') || 'ninguno'}. Enseñan aquí: ${here.trains.join(', ') || 'nadie'}. Facciones presentes: ${present.join(', ') || 'ninguna'}. Peligros: ${foesIn(here.region).map(f => f.id).join(', ') || '—'}.
RUTAS desde aquí (para ir, propón "viaje"): ${routesHere(l.place).map(r => `${r.loc.name} [${r.to}] ${r.days ? `${r.days} d` : 'al lado'}${r.by === 'barco' ? ' en barco' : ''}`).join('; ')}
Lazos posibles aquí: ${CREATURES.filter(x => x.kind === 'lazo' && x.region === here.region).map(x => `${x.id} (${x.size})`).join(', ') || '—'}.${s.hilo ? `\nHILO PERSONAL: ${s.hilo}` : ''}`;
  },
};
