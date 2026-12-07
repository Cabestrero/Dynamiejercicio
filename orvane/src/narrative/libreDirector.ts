// El narrador del modo libre (estilo Aethoria): cuenta lo que pasa y propone cambios; el motor decide.
import { ATTRIBUTES, SKILLS, tonoById } from '../data/creation';
import { unlockById } from '../data/unlocks';
import { coerceDm, placeName, timeLabel, type DmResponse } from '../engine/libre';
import type { ChronicleEntry } from '../engine/libreTypes';
import type { RollRecord } from '../engine/rng';
import { bibleFor } from '../story/libres';
import type { CampaignState } from '../state/types';
import { extractJson, getSample } from './director';
import { MANEUVERS, sanitize, type Interpretation } from '../engine/free';
import { fightActions } from '../engine/story';

type S = CampaignState;
const list = (xs: string[]) => (xs.length ? xs.join('; ') : '—');

const PROTOCOL = `FORMATO: responde ÚNICAMENTE con un objeto JSON válido:
{"narracion":"texto","habla":"nombre si habla sobre todo un personaje (opcional)","prueba":null | {"attr":"id","skill":"id (opcional)","dc":13,"motivo":"breve","ventaja":false},"propuestas":[...],"sugerencias":["...","..."]}
Atributos: ${ATTRIBUTES.map(a => a.id).join(', ')}. Habilidades: ${SKILLS.map(k => k.id).join(', ')}.
Dificultades: 9 fácil, 12 moderada, 15 difícil, 18 muy difícil, 21 casi imposible.

PROPUESTAS (el motor valida cada una y rechaza las ilegales):
- {"type":"tiempo","franjas":N}            (avanza el reloj; franjas: mañana, tarde, anochecer, noche. Úsalo cuando pase tiempo de verdad.)
- {"type":"lugar","id":"..."}               (el protagonista se mueve a ese lugar)
- {"type":"npc","npc":"id","lugar":"id"}    (un personaje se mueve)
- {"type":"vinculo","npc":"id","delta":N}   (−15..15; cómo cambia lo que ese personaje siente por el protagonista)
- {"type":"memoria","npc":"id","nota":"..."} (lo que ese personaje recordará)
- {"type":"marca","id":"...","valor":true}  (marca del mundo de la lista; algunas exigen prueba superada o momento)
- {"type":"saber","texto":"..."}            (algo que el protagonista ha averiguado de verdad)
- {"type":"objeto","texto":"...","cantidad":1|-1}  (cosas corrientes)
- {"type":"vida","delta":N}                 (daño −1..−6 solo tras una prueba FALLADA; curar 1..4)
- {"type":"combate","enemigos":[{"id":"...","n":1}],"motivo":"...","aliado":"id de un aliado posible que esté aquí (opcional)","sorpresa":"jugador|enemigo"}
- {"type":"hito","id":"..."}                (desbloqueo de la lista, cuando se cumple de verdad en la historia)
- {"type":"lazo","criatura":"...","nombre":"..."}
- {"type":"muerte","npc":"id"}              (solo personajes secundarios y solo cuando la historia lo trae)
- {"type":"codice","id":"..."} · {"type":"estudio","criatura":"...","nivel":1-3}
- MEMORIA: {"type":"hecho","texto":"..."} · {"type":"personaje","nombre":"...","papel":"...","nota":"..."} · {"type":"hilo","texto":"..."} · {"type":"hilo","cerrar":ID}
- {"type":"fin","texto":"..."}              (cerrar el prólogo, solo cuando se permite)`;

function rules(tone: string) {
  return `Eres el NARRADOR de Orvane, un RPG narrativo en español. ${tone}
Narra en segunda persona y en presente, con detalle concreto y sensorial, en 70–200 palabras. Diálogos con raya (—).

REGLAS INQUEBRANTABLES
1. El jugador puede escribir CUALQUIER cosa y la historia debe seguirle: ir a otro sitio, hablar con quien quiera, ignorar el misterio, huir, mentir, preparar planes propios. No hay camino correcto. Nunca le obligues a volver a «la trama»: el mundo reacciona y sigue su propio calendario.
2. NO decides resultados de dados. Si la acción tiene riesgo o incertidumbre, pide "prueba" y NO narres el desenlace todavía: el motor tirará y te pedirá el desenlace. Lo trivial no lleva prueba.
3. NO cambias números ni el estado: solo PROPONES en "propuestas". Lo que no propongas no ocurre para el motor (por ejemplo, si el protagonista prepara algo que importa, propón su "marca"; si va a otro sitio, propón "lugar"; si pasa el tiempo, propón "tiempo").
4. El mundo no gira alrededor del protagonista: cada personaje tiene objetivos, miedos y secretos, recuerda lo ocurrido y actúa por su cuenta. Los SUCESOS del calendario ocurren aunque el protagonista no esté; anticípalos con detalles sin revelarlos.
5. Conocimiento separado: lo marcado [SOLO NARRADOR] no lo sabe el protagonista. Revélalo solo si se lo gana (prueba superada, alguien convencido, una buena deducción). Premia el razonamiento del jugador cuando acierta.
6. El fracaso tiene consecuencias y abre caminos; no bloquees la historia.
7. MEMORIA: relee la crónica y continúa exactamente donde quedó (lugar, hora, quién está). No contradigas hechos establecidos. Registra con "hecho", "personaje" e "hilo" lo que deba recordarse.
8. "sugerencias": 2–4 ideas breves de lo que el jugador podría hacer ahora. Son solo ideas: nunca limitan.

${PROTOCOL}`;
}

function character(s: S) {
  const c = s.character;
  const tono = s.unlocks.includes('rito') ? tonoById(c.tono)!.name : 'aún no revelado (el Rito no se ha celebrado)';
  return `PROTAGONISTA: ${c.name}, ${c.age} años. Vida ${c.hp}/${c.maxHp}, Aliento ${c.breath}/${c.maxBreath}, Defensa ${c.defenseBase}.
Atributos (modificadores): ${ATTRIBUTES.map(a => `${a.id} ${c.attributes[a.id]}`).join(', ')}. Habilidades entrenadas: ${Object.entries(c.skills).map(([k, v]) => `${k} +${v}`).join(', ')}.
Tono: ${tono}. Movimientos: ${list(c.movements.map(m => m.name))}. Arma: ${c.weapon.family}. Ideal: ${c.ideal}.
Desbloqueado: ${list(s.unlocks.map(u => unlockById(u)?.name ?? u))}. Lazos: ${list(c.lazos.map(z => `${z.name} (${z.creature})`))}.
Lleva: ${list(s.inventory)}. Heridas: ${list(c.wounds.map(w => w.name))}.
Lo que sabe: ${list(s.knowledge.slice(-15).map(k => k.text))}`;
}

function line(e: ChronicleEntry, long: boolean) {
  const who = e.role === 'jugador' ? 'JUGADOR' : e.role === 'tirada' ? 'TIRADA' : e.role === 'motor' ? 'MOTOR' : e.role === 'evento' ? 'SUCESO' : (e.speaker ? `NARRADOR (${e.speaker})` : 'NARRADOR');
  return `[día ${e.day}, ${e.franja}] ${who}: ${e.text.slice(0, long ? 1400 : 500)}${e.applied?.length ? ` {aplicado: ${e.applied.join('; ')}}` : ''}`;
}

export function libreContext(s: S): string {
  const b = bibleFor(s.character.origin)!; const l = s.libre!;
  const here = b.npcs.filter(n => l.npcs[n.id]?.alive && l.npcs[n.id]?.where === l.place);
  const elsewhere = b.npcs.filter(n => !(l.npcs[n.id]?.alive && l.npcs[n.id]?.where === l.place));
  const npc = (n: typeof b.npcs[number]) => {
    const st = l.npcs[n.id]; const bond = n.bond ? s.bonds.find(x => x.npc === n.bond) : null;
    return `- ${n.name} [id ${n.id}], ${n.role}${st.alive ? '' : ' (MUERTO)'}. ${n.desc} Carácter: ${n.personality} Quiere: ${n.wants} Teme: ${n.fears} Siente por el protagonista: ${bond ? bond.value : st.attitude}.${st.memories.length ? ` Recuerda: ${st.memories.slice(-4).join(' | ')}.` : ''}
  [SOLO NARRADOR] ${n.secret}`;
  };
  const upcoming = b.events.filter(e => e.day < 99 && !l.events.includes(e.id)).slice(0, 4);
  const since = l.chronicle.filter(e => e.id > l.summarizedUpTo);
  const window = (since.length >= 8 ? since : l.chronicle).slice(-16);
  return `=== MUNDO ===
${b.world}

=== AHORA ===
${timeLabel(l)}. Lugar: ${placeName(s, l.place)} [id ${l.place}].
Lugares: ${b.places.map(p => `${p.name} [${p.id}]${p.away ? ` (lejos de ${b.home}: lo que pase allí ocurre sin ti)` : ''}: ${p.desc}`).join(' | ')}

${character(s)}

=== PERSONAJES AQUÍ ===
${here.map(npc).join('\n') || '—'}
=== OTROS PERSONAJES (dónde están) ===
${elsewhere.map(n => `${npc(n)}\n  Está en: ${l.npcs[n.id].where ? placeName(s, l.npcs[n.id].where!) : '?'}`).join('\n')}

=== MARCAS DEL MUNDO (propón "marca" cuando se cumplan; el motor las usa para decidir consecuencias) ===
${b.flags.map(f => `- ${f.id}${l.flags[f.id] ? ' [YA]' : ''}: ${f.text}${f.needs ? ` (exige prueba superada de dificultad ≥ ${f.needs})` : ''}${f.until ? ` (solo antes de «${f.until}»)` : ''}${f.after ? ` (solo después de «${f.after}»)` : ''}${f.requires ? ` (exige antes: ${f.requires.join(', ')})` : ''}`).join('\n')}

=== DESBLOQUEOS POSIBLES ("hito") ===
${b.hitos.map(h => `- ${h.id}${s.unlocks.includes(h.id) ? ' [YA]' : ''}: ${h.text}`).join('\n')}
Lazos posibles: ${b.lazos.map(z => `${z.creature}: ${z.text}`).join('; ')}
Criaturas para "combate": ${b.enemies.map(e => `${e.id} (${e.name}; ${e.where}; máx. ${e.max})`).join('; ')}. Aliados posibles en combate: ${list(b.allies.map(a => a.npc))}. ${b.dieRule}
Códice: ${b.codex.join(', ')}. Bestiario: ${b.study.join(', ')}.
${b.canEnd(s, l) ? 'El prólogo YA puede cerrarse con "fin" cuando la escena final concluya.' : 'El prólogo aún no puede cerrarse.'}

=== CALENDARIO DEL MUNDO [SOLO NARRADOR] ===
${upcoming.map(e => `- Día ${e.day}, ${e.franja}: ${e.id}`).join('\n') || '—'}
Sucesos ya ocurridos: ${list(l.events)}.

=== MEMORIA ===
Crónica resumida: ${l.summary || '(la historia acaba de empezar)'}
Hechos: ${list(l.facts.slice(-30).map(f => f.text))}
Reparto inventado: ${list(l.cast.map(c => `${c.name} (${c.role}${c.note ? ': ' + c.note : ''})`))}
Hilos abiertos: ${list(l.threads.filter(t => t.open).map(t => `#${t.id} ${t.text}`))}

=== ÚLTIMOS MOMENTOS (la escena continúa desde el último) ===
${window.map((e, i) => line(e, i >= window.length - 5)).join('\n')}`;
}

export function playerPrompt(s: S, text: string): string {
  return `${libreContext(s)}\n\n=== ACCIÓN DEL JUGADOR ===\n${text}\n\nResponde con el JSON. Si la acción es arriesgada o incierta, pide "prueba" y no cuentes el desenlace todavía.`;
}

export function followupPrompt(s: S, playerText: string, roll: RollRecord, dc: number, reason: string): string {
  return `${libreContext(s)}\n\n=== ACCIÓN DEL JUGADOR ===\n${playerText}\n\n=== RESULTADO DEL MOTOR (inmutable) ===\n${reason}: d20 = ${roll.kept}, total ${roll.total} contra ${dc} → ${roll.success ? 'ÉXITO' : 'FALLO'}${roll.crit === 'exito' ? ' CRÍTICO' : roll.crit === 'fracaso' ? ' (pifia)' : ''}.\n\nNarra el desenlace coherente con este resultado (un crítico merece algo extra; un fallo tiene consecuencias y abre otras puertas) y propone los cambios. No pidas otra prueba ("prueba": null).`;
}

export function worldPrompt(s: S): string {
  const b = bibleFor(s.character.origin)!; const l = s.libre!;
  const what = l.unnarrated.map(id => {
    const ev = b.events.find(e => e.id === id);
    if (ev) return `SUCESO «${id}»: ${ev.text(s)}`;
    const [, reason, res] = id.split(':');
    return `FIN DEL COMBATE (${reason}): ${res === 'victoria' ? 'el protagonista ganó' : 'el protagonista cayó (sigue vivo, malherido)'}.`;
  });
  return `${libreContext(s)}\n\n=== ACABA DE OCURRIR (el jugador no ha escrito nada: cuéntalo tú) ===\n${what.join('\n')}\n\nNarra lo que ocurre ahora, con el protagonista donde está (si no está presente, cuenta lo que ve, oye o le llega). Termina dejando claro qué puede hacer el jugador. No pidas prueba salvo que el suceso obligue a reaccionar de inmediato.`;
}

export const systemFor = (s: S) => rules(bibleFor(s.character.origin)!.tone);

async function ask(s: S, prompt: string, signal?: AbortSignal): Promise<DmResponse> {
  const sample = await getSample();
  if (!sample) throw new Error('El narrador libre necesita Claude, y no está disponible en esta vista.');
  const full = `${systemFor(s)}\n\n${prompt}`;
  let last = '', err = '';
  for (let attempt = 0; attempt < 2; attempt++) {
    const input = attempt === 0 ? full : [{ role: 'user' as const, content: full }, { role: 'assistant' as const, content: last }, { role: 'user' as const, content: `Esa respuesta no vale (${err}). Repite SOLO el objeto JSON corregido.` }];
    const r = await sample(input, { modelTier: 'default', cache: false, signal });
    last = r.text;
    try { return coerceDm(extractJson(r.text)); } catch (e) { err = (e as Error).message; }
  }
  throw new Error(`el narrador no devolvió una respuesta válida (${err})`);
}

export const askPlayer = (s: S, text: string, signal?: AbortSignal) => ask(s, playerPrompt(s, text), signal);
export const askFollowup = (s: S, playerText: string, roll: RollRecord, dc: number, reason: string, signal?: AbortSignal) => ask(s, followupPrompt(s, playerText, roll, dc, reason), signal);
export const askWorld = (s: S, signal?: AbortSignal) => ask(s, worldPrompt(s), signal);

// ------------------------------------------------------------------ Resumen periódico

export const SUMMARY_EVERY = 8;
export const needsSummary = (s: S) => !!s.libre && s.libre.chronicle.filter(e => e.id > s.libre!.summarizedUpTo && e.role === 'narrador').length >= SUMMARY_EVERY;

export async function summarize(s: S): Promise<{ summary: string; upTo: number } | null> {
  const sample = await getSample(); if (!sample) return null;
  const l = s.libre!;
  const entries = l.chronicle.filter(e => e.id > l.summarizedUpTo);
  const prompt = `Eres el archivero de una partida de rol. Actualiza la CRÓNICA RESUMIDA integrando lo nuevo.
Reglas: español, tercera persona, máximo 300 palabras, orden cronológico; conserva nombres, lugares, acuerdos, planes, preparativos, revelaciones, muertes y cómo están las relaciones; quita lo trivial; no inventes nada. Termina con «Situación actual:» (dónde está ${s.character.name}, con quién, qué hora es y qué estaba haciendo).

CRÓNICA ANTERIOR:
${l.summary || '(vacía)'}

NUEVO:
${entries.map(e => line(e, true)).join('\n')}

Responde SOLO con JSON: {"resumen":"..."}`;
  const r = await sample(prompt, { modelTier: 'quick', cache: false });
  const j = extractJson(r.text) as { resumen?: unknown };
  if (typeof j.resumen !== 'string' || j.resumen.length < 20) return null;
  return { summary: j.resumen.slice(0, 3000), upTo: entries[entries.length - 1]?.id ?? l.summarizedUpTo };
}

/** En combate: convierte lo que escribe el jugador en una acción de la lista o una maniobra. */
export async function askFightMove(s: S, text: string, signal?: AbortSignal): Promise<Interpretation> {
  const sample = await getSample();
  if (!sample) throw new Error('Claude no está disponible.');
  const f = s.libre!.fight!;
  const prompt = `Eres el narrador de Orvane. ${s.character.name} está en un combate. Ronda ${f.round}. Enemigos: ${f.enemies.map(e => `${e.name} (${e.hp}/${e.max})`).join(', ')}. Vida ${s.character.hp}/${s.character.maxHp}, Aliento ${s.character.breath}.
Lugar: ${placeName(s, s.libre!.place)}. Lleva: ${s.inventory.join(', ') || 'nada'}.
Acciones de la lista:
${fightActions(s).filter(a => !a.disabled).map(a => `- id "${a.id}": ${a.label}. ${a.detail}`).join('\n')}
El jugador escribe: «${text}»
Si equivale a una acción de la lista, responde {"tipo":"opcion","id":"...","texto":["una frase con su matiz"]}.
Si es una jugada ingeniosa con el entorno o el cuerpo, responde {"tipo":"maniobra","resumen":"...","prueba":{"attr":"${ATTRIBUTES.map(a => a.id).join('|')}","skill":"opcional","dc":9-18},"efecto":"${Object.keys(MANEUVERS).join('|')}","exito":"una frase","fallo":"una frase"}. Efectos: ${Object.entries(MANEUVERS).map(([k, v]) => `${k} = ${v}`).join('; ')}.
Si es imposible ahora, {"tipo":"imposible","texto":["por qué, en una frase"]}.
Responde SOLO con el JSON.`;
  const r = await sample(prompt, { modelTier: 'quick', cache: false, signal });
  return sanitize(s, extractJson(r.text));
}
