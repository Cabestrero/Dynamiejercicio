// El narrador escribe el trasfondo con el jugador: lee lo que cuenta, propone una ficha y hace una pregunta.
// El motor (engine/backstory.ts) sanea la respuesta; aquí solo se pide.
import { ATTRIBUTES, ORIGINS, SKILLS, TONOS } from '../data/creation';
import { WEAPONS } from '../data/combat';
import { LOCATIONS } from '../data/map';
import { SENDAS } from '../data/sendas';
import { STARTING_WEAPONS } from '../data/unlocks';
import { allowedTonos } from '../engine/character';
import { coerceDraft, localDraft, type BackstoryInput, type Draft } from '../engine/backstory';
import { extractJson, getSample } from './director';

const WORLD = `Orvane: las Tierras Amuralladas, rodeadas por la Niebla. El Imperio de Aurelia gobierna desde la capital; el Norte (Hjaldmark) vive de Jarls y mercenarios; Vaskar son llanuras de tormentas; Mirr es una ciudad convertida en piedra hace cien años; Kirasame es un valle de lluvia eterna con el Muro Este contra los Huecos; Ishmer fue arrasada en la Purga de los Vacíos; Vael es la isla-academia; las Mil Velas son un archipiélago libre. La magia es el Aliento: cada persona tiene un Tono (Ceniza, Céfiro, Roca, Trueno, Marea; el Vacío está prohibido) que una vela revela en el Rito.`;

function spec(i: BackstoryInput) {
  const origins = ORIGINS.map(o => `${o.id} (${o.name}; Tonos ${allowedTonos(o.id).join('/')}; armas ${STARTING_WEAPONS[o.id].join('/')})`).join('; ');
  return `Devuelve SOLO JSON:
{"trasfondo":"120-220 palabras, segunda persona, concreto, sin destino épico regalado","apariencia":"una frase","origen":"id","lugar":"id del mapa donde empieza hoy","atributos":{${ATTRIBUTES.map(a => `"${a.id}":n`).join(',')}},"tono":"id","arma":"id","habilidades":["3 ids"],"sendas":{"principal":"id","secundaria":"id|null"},"ideal":"una frase","vinculos":[{"nombre":"","papel":"","valor":-100..100,"nota":"una frase"}],"objeto":"lo que lleva","herida":{"nombre":"","texto":""},"hilo":"lo que le mueve, una frase","etapas":["3-4 pasos concretos para conseguirlo; el primero, cercano y alcanzable desde donde empieza"],"companero":null|{"nombre":"","papel":"","tipo":"persona|bestia"},"saberes":["2-3 cosas que sabe"],"pregunta":"UNA pregunta breve para concretar algo del trasfondo"}
Reglas: los atributos son a la manera clásica (3-18). El jugador ha tirado ${i.rolls.join(', ')}: reparte EXACTAMENTE esas seis puntuaciones entre los atributos según su historia (lo más alto, en lo que mejor se le da). 2-3 vínculos, gente concreta de SU vida (inventa nombres propios). No le des poderes ni títulos: empieza con poco. "companero" solo si su historia trae a alguien o algo que viaja con él (un perro, un hermano); si no, null. Respeta lo que el jugador cuenta; rellena lo que falte con coherencia.
Orígenes (cultura): ${origins}${i.origin ? `. El jugador eligió el origen ${i.origin}.` : ''}
Lugares: ${LOCATIONS.map(l => `${l.id} (${l.region})`).join(', ')}
Habilidades: ${SKILLS.map(k => k.id).join(',')}. Tonos: ${TONOS.map(t => t.id).join(',')}. Armas: ${WEAPONS.map(w => w.id).join(',')}.
Sendas (en qué se irá especializando): ${SENDAS.map(x => `${x.id} = ${x.short}`).join(', ')}.`;
}

async function ask(prompt: string): Promise<unknown> {
  const sample = await getSample();
  if (!sample) throw new Error('sin narrador');
  const r = await sample(prompt, { modelTier: 'quick', cache: false });
  return extractJson(r.text);
}

/** Primera propuesta a partir de lo que escribió el jugador. Sin Claude, una lectura local. */
export async function draftBackstory(i: BackstoryInput): Promise<{ draft: Draft; local: boolean }> {
  try {
    const raw = await ask(`Eres el narrador de Orvane, un RPG serio y adulto (tono de Vinland Saga, ingenio de Dr. Stone). Vas a escribir con el jugador el trasfondo de su personaje.
${WORLD}
Personaje: ${i.name.trim()}, ${i.age} años.
Lo que cuenta el jugador:
«${i.text.trim()}»
${spec(i)}`);
    return { draft: coerceDraft(raw, i), local: false };
  } catch {
    return { draft: localDraft(i), local: true };
  }
}

/** Rehace la propuesta con la respuesta o la corrección del jugador. */
export async function reviseBackstory(i: BackstoryInput, prev: Draft, reply: string): Promise<{ draft: Draft; local: boolean }> {
  const before = { trasfondo: prev.trasfondo, origen: prev.origin, lugar: prev.place, atributos: prev.attributes, tono: prev.tono, arma: prev.weapon, habilidades: prev.skills, sendas: { principal: prev.primary, secundaria: prev.secondary }, ideal: prev.ideal, vinculos: prev.bonds.map(b => ({ nombre: b.npc, papel: b.role, valor: b.value, nota: b.about })), objeto: prev.item, herida: { nombre: prev.wound.name, texto: prev.wound.text }, hilo: prev.hilo, saberes: prev.saberes, etapas: prev.etapas, companero: prev.companion && { nombre: prev.companion.name, papel: prev.companion.role, tipo: prev.companion.kind } };
  try {
    const raw = await ask(`Eres el narrador de Orvane. Estás escribiendo con el jugador el trasfondo de ${i.name.trim()} (${i.age} años).
${WORLD}
Lo que contó al principio: «${i.text.trim()}»
Tu propuesta anterior: ${JSON.stringify(before)}
${prev.pregunta ? `Le preguntaste: «${prev.pregunta}»\n` : ''}El jugador responde o corrige: «${reply.trim()}»
Integra su respuesta (manda sobre tu propuesta) y cambia solo lo necesario.
${spec(i)}`);
    // Los atributos ya colocados (y los intercambios del jugador) se quedan como están.
    return { draft: { ...coerceDraft(raw, i), attributes: prev.attributes }, local: false };
  } catch {
    return { draft: { ...localDraft({ ...i, text: `${i.text}\n${reply}` }), attributes: prev.attributes, trasfondo: `${prev.trasfondo}\n\n${reply.trim()}`.slice(0, 1500) }, local: true };
  }
}
