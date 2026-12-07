// Acto I de las Mil Velas: «La Torre del Desafío». La otra mitad del mapa es el premio del piso cincuenta.
import type { Bible } from '../../engine/bibleTypes';
import { TONE, f, happened, pf, vivo0 } from './common';

const LUCHADOR = { hp: 9, def: 12, atk: 4, dmg: '1d8' };
const MATON = { hp: 7, def: 11, atk: 3, dmg: '1d6' };
/** Pisos que ha subido el protagonista en la Torre (cada combate ganado allí cuenta). */
export const pisos = (l: Parameters<Bible['canEnd']>[1]) => [f(l, 'piso_10') || f(l, 'piso10_ganado'), f(l, 'piso_20') || f(l, 'piso20_ganado'), f(l, 'piso_30')].filter(Boolean).length * 10;

export const VELAS_ACTO1: Bible = {
  origin: 'velas',
  title: 'La Torre del Desafío',
  tone: TONE,
  world: `Orvane, Era del Anillo Roto. Las Mil Velas son un archipiélago sin rey, regido por el Código de la Vela: ningún capitán manda sobre otro. En la isla de Brecha está la Torre del Desafío: cien pisos, combates uno contra uno, apuestas, fama. Cada piso de diez en diez tiene un guardián; quien lo vence sube. Los premios de algunos pisos los ponen particulares.
La capitana Mara, madre del protagonista, desapareció en la Niebla. Dejó la otra mitad de su mapa como premio del piso cincuenta. La Garza Terca llega a Brecha con lo que queda de la tripulación.

VERDAD OCULTA (solo para ti):
- El dueño de la Torre, Calloway Sén, guarda la media carta de Mara en su despacho del piso cien. No piensa darla: el piso cincuenta no lo ha pasado nadie en seis años porque su guardián, la Hermana Wren, tiene orden de no perder. Calloway vende información del mapa al Imperio.
- Wren era la segunda de Mara. Se quedó en tierra cuando Mara entró en la Niebla y lleva seis años esperando a alguien de su sangre. Si reconoce al protagonista (por el colgante de Mara, por cómo pelea o porque se lo dicen), lo ayudará en secreto.
- Las apuestas de la Torre están amañadas por Calloway: los combates «grandes» los decide él. Hay un libro de apuestas en su despacho.
- Subir de verdad: combates de piso (piso_10, piso_20, piso_30) que el protagonista gana en la Torre. En este acto no se llega al cincuenta: el objetivo es ganarse el derecho a intentarlo, o encontrar otra forma de llegar al mapa.
- El maestro Graydon (el usurero) tiene un agente en Brecha, Nym, que vigila la Garza.`,
  start: {
    day: 1, franja: 'tarde', place: 'muelle',
    opening: s => [
      'Brecha huele a brea, a pescado frito y a dinero. La Torre del Desafío se levanta en el centro de la isla como un dedo de piedra negra, con banderas de colores en cada diez pisos.',
      `${vivo0(s, 'bo') ? 'Bo amarra la Garza cantando algo sucio.' : 'La Garza amarra en silencio.'} Iskra mira la Torre con los brazos cruzados: «El piso cincuenta. Seis años sin que nadie lo pase. Tu madre sabía elegir premios».`,
      pf(s, 'mapa_descifrado') ? 'Llevas la media carta descifrada en el pecho. La otra mitad está ahí arriba.' : 'Llevas la media carta sin descifrar del todo. La otra mitad está ahí arriba.',
      '¿Qué haces?',
    ],
    suggestions: ['Voy a inscribirme en la Torre', 'Pregunto en el muelle por el piso cincuenta', 'Busco una taberna para escuchar', 'Me quedo en la Garza con la tripulación'],
  },
  places: [
    { id: 'muelle', name: 'El muelle de Brecha', desc: 'Barcos de cien banderas, grúas, tablones de apuestas pintados a mano.' },
    { id: 'garza', name: 'La Garza Terca', desc: 'Vuestro barco, amarrado al final del muelle.' },
    { id: 'torre', name: 'La Torre del Desafío', desc: 'Planta baja: inscripción, gradas, el foso de los combates. Escaleras hacia los pisos.' },
    { id: 'despacho', name: 'El despacho de Calloway', desc: 'El piso cien: cristal, mapas enmarcados y un libro de apuestas encadenado.' },
    { id: 'taberna', name: 'El Ancla Rota', desc: 'Taberna de luchadores y apostadores, con un tablón de rivales.' },
    { id: 'calas', name: 'Las calas', desc: 'Al otro lado de la isla: playas, rocas y rayas de niebla en los días de bruma.', away: true },
  ],
  npcs: [
    { id: 'bo', name: 'Bo Tellen', role: 'cocinero, tu mejor amigo', bond: 'Bo Tellen', where: 'garza',
      desc: 'Grande, risueño, con la mano derecha vendada o entera según el motín.', personality: 'Alegre, protector, odia el silencio.',
      wants: 'Que nadie más muera por un mapa.', fears: 'Volver a quedarse solo.', secret: 'Ha apostado sus ahorros a que subes el piso diez.' },
    { id: 'iskra', name: 'Iskra Vey', role: 'capitana de la Garza', bond: 'Iskra Vey', where: 'garza',
      desc: 'Treinta años, cicatriz en la ceja.', personality: 'Pragmática, dura, leal a su manera.',
      wants: 'Que la Garza sobreviva.', fears: 'Que la tripulación la abandone.', secret: 'Conoció a Wren. No sabe si sigue viva.' },
    { id: 'calloway', name: 'Calloway Sén', role: 'dueño de la Torre', where: 'despacho',
      desc: 'Elegante, guantes blancos, risa fácil.', personality: 'Encantador, codicioso, nunca pierde una apuesta.',
      wants: 'Que nadie pase el piso cincuenta.', fears: 'Que se sepa que amaña los combates.',
      secret: 'Tiene la media carta de Mara en su despacho y vende información al Imperio. Puede ofrecer al protagonista un trato: perder un combate a cambio de mirar el mapa una noche.' },
    { id: 'wren', name: 'Hermana Wren', role: 'guardiana del piso cincuenta', where: 'torre',
      desc: 'Cuarenta años, cabeza rapada, una lanza.', personality: 'Silenciosa, paciente, triste.',
      wants: 'Que alguien de la sangre de Mara llegue hasta ella.', fears: 'Que Calloway descubra su lealtad.',
      secret: 'Fue la segunda de Mara. Si reconoce al protagonista, le contará cómo es el piso cincuenta y dónde guarda Calloway el mapa.' },
    { id: 'tavi', name: 'Tavi Corr', role: 'luchador de la Torre, piso veinte', where: 'taberna',
      desc: 'Diecisiete años, sonrisa mellada, dos cuchillos.', personality: 'Fanfarrón, generoso, odia a Calloway.',
      wants: 'Llegar al piso cincuenta antes que nadie.', fears: 'Deberle dinero a Calloway.',
      secret: 'Calloway le obligó a perder dos combates. Sabe que existe el libro de apuestas.' },
    { id: 'nym', name: 'Nym', role: 'agente de Graydon', where: 'muelle',
      desc: 'Abrigo largo, libreta.', personality: 'Educado, frío.', wants: 'Cobrar la deuda de la Garza.', fears: 'El Código de la Vela.',
      secret: 'Tiene orden de embargar la Garza la noche del día 3 si la deuda no está pagada.' },
  ],
  flags: [
    { id: 'inscrito', text: 'Te has inscrito en la Torre del Desafío.' },
    { id: 'piso_10', text: 'Has vencido al guardián del piso diez.', requires: ['inscrito'] },
    { id: 'piso_20', text: 'Has vencido al guardián del piso veinte.', requires: ['piso_10'] },
    { id: 'piso_30', text: 'Has vencido al guardián del piso treinta.', requires: ['piso_20'] },
    { id: 'wren_reconoce', text: 'Wren te ha reconocido como hijo de Mara.' },
    { id: 'libro_apuestas', text: 'Has visto el libro de apuestas amañadas de Calloway.', needs: 15 },
    { id: 'mapa_visto', text: 'Has visto la media carta de Mara en el despacho de Calloway.', needs: 16 },
    { id: 'trato_calloway', text: 'Has aceptado el trato de Calloway: perder a cambio de ver el mapa.' },
    { id: 'tavi_aliado', text: 'Tavi Corr está de tu parte.' },
    { id: 'garza_protegida', text: 'La tripulación vigila la Garza por la noche.', until: 'embargo' },
    { id: 'raya_confia', text: 'Una raya de niebla de las calas se ha acercado a ti.', needs: 12 },
    { id: 'rito_llamada', text: 'Conoces el Rito de Llamada (Oona o Wren te lo enseñan).', needs: 12 },
    { id: 'lejos', text: 'El protagonista está al otro lado de la isla.' },
  ],
  events: [
    { id: 'presentacion', day: 1, franja: 'noche',
      text: () => 'En las gradas de la Torre, Calloway Sén presenta los combates de la semana desde un palco. Anuncia que «el piso cincuenta sigue esperando a alguien con valor». Mira hacia la Garza.' },
    { id: 'combate_10', day: 2, franja: 'tarde',
      text: s => f(s.libre!, 'inscrito') ? 'Toca el combate del piso diez para los inscritos nuevos. El guardián, un pescador enorme llamado Holt el Ancla, espera en el foso.' : 'En la Torre se celebran los combates del piso diez. Los nuevos inscritos suben o se rompen la nariz.',
      fight: s => {
        const l = s.libre!;
        if (!f(l, 'inscrito') || l.place !== 'torre') return null;
        return { enemies: [{ id: 'ancla', name: 'Holt el Ancla', ...LUCHADOR }], ally: null, advantage: null, reason: 'piso10' };
      } },
    { id: 'embargo', day: 3, franja: 'noche',
      text: s => f(s.libre!, 'garza_protegida') || pf(s, 'deuda_pagada') ? 'Nym y tres matones bajan al muelle con un papel de embargo. Encuentran a la tripulación despierta y armada, y el Código de la Vela de su parte. Se van.'
        : 'Nym y tres matones suben a la Garza con un papel de embargo y antorchas.',
      fight: s => {
        const l = s.libre!;
        if (f(l, 'garza_protegida') || pf(s, 'deuda_pagada') || !['garza', 'muelle'].includes(l.place)) return null;
        return { enemies: [1, 2].map(i => ({ id: `maton-${i}`, name: `Matón de Graydon ${i}`, ...MATON })), ally: l.npcs.bo.alive ? { name: 'Bo Tellen', dmg: '1d6', from: 1 } : null, advantage: null, reason: 'embargo' };
      },
      resolve: (s, l) => (f(l, 'garza_protegida') || pf(s, 'deuda_pagada') || ['garza', 'muelle'].includes(l.place) ? [] : (l.flags.garza_embargada = true, ['Embargan la Garza mientras no estás.'])) },
    { id: 'cena', day: 4, franja: 'anochecer',
      text: () => 'Calloway invita al protagonista a cenar en el piso cien. Cristal, mapas y vino de Aurelia. Le ofrece un trato: perder su próximo combate a cambio de ver la media carta de Mara una noche entera.' },
    { id: 'combate_20', day: 5, franja: 'tarde',
      text: s => pisos(s.libre!) >= 10 ? 'Toca el combate del piso veinte. Calloway ha elegido al rival: Tavi Corr.' : 'En la Torre se celebran los combates del piso veinte.',
      fight: s => {
        const l = s.libre!;
        if (pisos(l) < 10 || l.place !== 'torre' || f(l, 'trato_calloway') || f(l, 'tavi_aliado')) return null;
        return { enemies: [{ id: 'tavi', name: 'Tavi Corr', ...LUCHADOR, atk: 5 }], ally: null, advantage: null, reason: 'piso20' };
      } },
    { id: 'zarpar', day: 6, franja: 'mañana',
      text: s => `Amanece en Brecha. ${pisos(s.libre!) ? `El nombre del protagonista está pintado en el tablón del piso ${pisos(s.libre!)}.` : 'El nombre del protagonista no está en ningún tablón.'} El piso cincuenta sigue ahí arriba.` },
  ],
  hitos: [
    { id: 'infusion', text: 'La Infusión: el Aliento llega al arma en un combate de la Torre.', ok: (s, l) => s.unlocks.includes('rito') && (f(l, 'piso10_ganado') || f(l, 'embargo_ganado') || f(l, 'piso_10')), reason: 'El Aliento llegó al acero en el foso de la Torre del Desafío.' },
    { id: 'tecnicas', text: 'Técnicas propias: Wren te enseña que las Formas se inventan.', ok: (s, l) => s.unlocks.includes('rito') && f(l, 'wren_reconoce'), reason: 'La Hermana Wren te enseñó a inventar tus propias Formas.' },
    { id: 'lazos', text: 'Lazos: conocer el Rito de Llamada.', ok: (_s, l) => f(l, 'rito_llamada'), reason: 'Aprendiste el Rito de Llamada en Brecha.' },
  ],
  enemies: [
    { id: 'luchador', name: 'Luchador de la Torre', ...LUCHADOR, where: 'en la Torre', max: 1, ok: l => l.place === 'torre' },
    { id: 'maton', name: 'Matón', ...MATON, where: 'en el muelle, la taberna o la Garza', max: 3, ok: l => ['muelle', 'taberna', 'garza'].includes(l.place) },
  ],
  lazos: [
    { creature: 'raya-niebla', ok: (s, l) => s.unlocks.includes('lazos') && f(l, 'raya_confia'), needs: 13, text: 'La raya de niebla de las calas, si la entiendes.' },
  ],
  canDie: (_s, _l, npc) => npc === 'nym' || npc === 'tavi' || npc === 'calloway',
  codex: ['velas', 'codigo-vela', 'niebla', 'niebla-mundo', 'estelita'],
  study: ['raya-niebla'],
  canEnd: (_s, l) => happened(l, 'zarpar'),
  met: ['iskra'],
  allies: [{ npc: 'bo', dmg: '1d6' }, { npc: 'iskra', dmg: '1d8' }, { npc: 'tavi', dmg: '1d6' }],
  home: 'Brecha',
  dieRule: 'Solo Nym, Tavi y Calloway pueden morir por la historia. Bo e Iskra no mueren en este acto.',
  defeat: 'Caes de rodillas en la arena del foso. El público silba; alguien te saca a rastras.',
  outcome: (_s, l) => ({
    title: pisos(l) ? `Subiste hasta el piso ${pisos(l)}.` : f(l, 'mapa_visto') ? 'Viste el mapa sin subir un solo piso.' : 'La Torre sigue entera.',
    lines: [
      f(l, 'wren_reconoce') ? 'Wren, la segunda de tu madre, está de tu parte.' : 'La guardiana del piso cincuenta no sabe quién eres.',
      f(l, 'mapa_visto') ? 'Has visto la otra mitad del mapa.' : 'La otra mitad del mapa sigue en el despacho de Calloway.',
      f(l, 'garza_embargada') ? 'Graydon os ha embargado la Garza.' : 'La Garza sigue siendo vuestra.',
      'Acto II: el piso cincuenta, y la Niebla detrás. ¿Qué vio Mara al otro lado?',
    ],
  }),
};
