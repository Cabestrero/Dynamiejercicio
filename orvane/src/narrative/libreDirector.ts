// El narrador del modo libre (estilo Aethoria): cuenta lo que pasa y propone cambios; el motor decide.
import { ATTRIBUTES, SKILLS, tonoById } from '../data/creation';
import { unlockById } from '../data/unlocks';
import { modText } from '../engine/character';
import { coerceDm, placeName, timeLabel, type DmResponse } from '../engine/libre';
import type { ChronicleEntry } from '../engine/libreTypes';
import type { RollRecord } from '../engine/rng';
import { bibleOf } from '../story/libres';
import { locationById } from '../data/map';
import { CREATURES } from '../data/world';
import { STAGES, viaById, type ViaId } from '../data/threat';
import { DUNGEONS } from '../data/dungeons';
import { rarityOf } from '../data/rarity';
import { invocables } from '../engine/summons';
import type { CampaignState } from '../state/types';
import { extractJson, getSample } from './director';
import { MANEUVERS, sanitize, type Interpretation } from '../engine/free';
import { fightActions } from '../engine/story';

type S = CampaignState;
const list = (xs: string[]) => (xs.length ? xs.join('; ') : '—');

const PROTOCOL = `Responde SOLO con JSON: {"narracion":"...","habla":"nombre (opcional)","prueba":null|{"attr":"id","skill":"id?","dc":12,"motivo":"breve","ventaja":false,"senda":"id?"},"propuestas":[...],"sugerencias":["...","..."]}
attr: ${ATTRIBUTES.map(a => a.id).join(',')}. skill: ${SKILLS.map(k => k.id).join(',')}. dc: 9 fácil, 12 normal, 15 difícil, 18 muy difícil.
Propuestas (el motor valida y rechaza lo ilegal):
tiempo{franjas} · lugar{id} · viaje{id} (mundo abierto: ir a otro lugar por las rutas; el motor cuenta los días y los encuentros) · reputacion{faccion,delta −10..10} · unirse{faccion} · ascender{faccion} · abandonar{faccion} · practica{senda} (entrenar de verdad, una vez por franja) · npc{npc,lugar} · vinculo{npc,delta −15..15} · memoria{npc,nota} · marca{id,valor} · saber{texto} · objeto{texto,cantidad ±1} · vida{delta: −1..−6 solo tras prueba fallada; +1..4} · combate{enemigos:[{id,n}],motivo,aliado?,sorpresa?:"jugador"|"enemigo"} · hito{id} · lazo{criatura,nombre} · muerte{npc} · codice{id} · estudio{criatura,nivel 1-3} · hecho{texto} · personaje{nombre,papel,nota} · hilo{texto}|hilo{cerrar:ID} · fin{texto}
Ejemplo: {"type":"marca","id":"x"}. "senda" en la prueba: la disciplina que se ejercita (armas,aliento,bestias,medicina,trazado,sombra) si no se deduce de la habilidad.`;

const OPEN_PROTOCOL = `MUNDO ABIERTO, además: pista{id} (el protagonista descubre de verdad una pista de la Llamada; solo las que se pueden descubrir AQUÍ) · desenlace{via} (acabar con la Llamada: solo si el contexto dice que esa vía es POSIBLE AQUÍ y el jugador lo intenta en serio) · mision{titulo,pasos:["2-4 pasos"],de?} (alguien le encarga algo y lo acepta) · paso{mision:ID} (cumple el siguiente paso) · mision_fin{mision:ID,exito,texto} · companero{nombre,papel,tipo:"persona"|"bestia"} (alguien se une al viaje; solo si quiere y confía) · despedir{nombre,muere?} · dinero{delta: −500..30, motivo} (cobros y pagos de la historia: recompensas, sobornos, robos; comprar en tiendas lo hace el jugador con botones) · botin{tipo?:"arma"|"foco"|"botiquin"|"invocable"} (un hallazgo valioso SOLO tras una prueba superada de dificultad 15+; el motor decide qué y de qué rareza)
La LLAMADA no es «la trama»: es lo que pasa en el mundo. Crúzala con lo que persigue el protagonista (su misión personal), sin obligarle; sus efectos se ven en bestias, gente y caminos.`;

function rules(tone: string, open = false) {
  return `Eres el NARRADOR de Orvane, RPG narrativo en español. ${tone}
Segunda persona, presente, concreto y sensorial, 60–150 palabras. Diálogos con raya (—).
REGLAS
1. El jugador puede hacer CUALQUIER cosa; la historia le sigue. Nunca le empujes a «la trama»: el mundo reacciona y sigue su calendario.
2. Si hay riesgo o incertidumbre, pide "prueba" y NO cuentes el desenlace: el motor tira. Lo trivial no lleva prueba.
3. No cambias el estado: PROPONES. Lo no propuesto no ocurre (preparar algo → marca; moverse → lugar; pasar tiempo → tiempo).
4. Los personajes tienen sus objetivos y recuerdan. Los SUCESOS del calendario ocurren aunque el protagonista no esté.
5. [SOLO NARRADOR] no lo sabe el protagonista: revélalo solo si se lo gana. Premia las buenas deducciones.
6. El fracaso tiene consecuencias y abre caminos.
7. Continúa exactamente donde quedó la crónica; no contradigas hechos. Registra lo importante con hecho/personaje/hilo.
8. "sugerencias": 2–4 ideas breves.
${PROTOCOL}${open ? `\n${OPEN_PROTOCOL}` : ''}`;
}

function character(s: S) {
  const c = s.character;
  const tono = s.unlocks.includes('rito') ? tonoById(c.tono)!.name : 'sin revelar';
  return `${s.backstory ? `TRASFONDO: ${s.backstory.slice(0, 700)}
` : ''}PROTAGONISTA: ${c.name}, ${c.age} años. Vida ${c.hp}/${c.maxHp}, Aliento ${c.breath}/${c.maxBreath}. ${ATTRIBUTES.map(a => `${a.id} ${c.attributes[a.id]} (${modText(c.attributes[a.id])})`).join(', ')}. Entrenado: ${Object.keys(c.skills).join(', ')}.
Tono ${tono}. Movimientos: ${list(c.movements.map(m => m.name))}. Arma: ${c.weapon.family}. Ideal: ${c.ideal}. Desbloqueado: ${list(s.unlocks.map(u => unlockById(u)?.name ?? u))}.${c.lazos.length ? ` Lazos: ${c.lazos.map(z => `${z.name} (${z.creature})`).join(', ')}.` : ''}
Lleva: ${list(s.inventory)}.${s.money != null ? ` Dinero: ${s.money} coronas.` : ''}${c.gear ? ` Equipo: ${Object.values(c.gear).map(g => `${g!.name} (${rarityOf(g!.tier).name})`).join(', ')}.` : ''}${invocables(c).length ? ` Puede invocar: ${invocables(c).map(x => `${x.name} (${rarityOf(x.tier).name})`).join(', ')}.` : ''}${c.wounds.length ? ` Heridas: ${c.wounds.map(w => w.name).join(', ')}.` : ''} Sabe: ${list(s.knowledge.slice(-8).map(k => k.text))}`;
}

function line(e: ChronicleEntry, long: boolean) {
  const who = e.role === 'jugador' ? 'JUGADOR' : e.role === 'tirada' ? 'TIRADA' : e.role === 'motor' ? 'MOTOR' : e.role === 'evento' ? 'SUCESO' : 'NARRADOR';
  return `[d${e.day} ${e.franja}] ${who}: ${e.text.slice(0, long ? 900 : 260)}${e.applied?.length ? ` {${e.applied.join('; ')}}` : ''}`;
}

/** Contexto para el narrador, recortado para gastar poco: lo cercano completo y lo lejano en una línea. */
export function libreContext(s: S): string {
  const b = bibleOf(s)!; const l = s.libre!;
  const alive = (id: string) => l.npcs[id]?.alive;
  const here = b.npcs.filter(n => alive(n.id) && l.npcs[n.id]?.where === l.place);
  const region = (id?: string | null) => (id ? locationById(id)?.region : undefined);
  // En el mundo abierto solo cuenta a quien conoces o a quien está en tu región: el resto no gasta palabras.
  const elsewhere = b.npcs.filter(n => !here.includes(n) && (!b.open || l.npcs[n.id]?.memories.length || (n.bond && s.bonds.some(x => x.npc === n.bond)) || region(l.npcs[n.id]?.where) === region(l.place)));
  const feel = (n: typeof b.npcs[number]) => { const bond = n.bond ? s.bonds.find(x => x.npc === n.bond) : null; return bond ? bond.value : l.npcs[n.id].attitude; };
  const npc = (n: typeof b.npcs[number]) => {
    const st = l.npcs[n.id];
    return `- ${n.name} [${n.id}], ${n.role}. ${n.desc} ${n.personality} Quiere: ${n.wants} Teme: ${n.fears} Aprecio: ${feel(n)}.${st.memories.length ? ` Recuerda: ${st.memories.slice(-3).join(' | ')}.` : ''}
  [SOLO NARRADOR] ${n.secret}`;
  };
  const far = (n: typeof b.npcs[number]) => `${n.name} [${n.id}], ${n.role}${alive(n.id) ? `, en ${l.npcs[n.id].where ?? '?'}, aprecio ${feel(n)}` : ', MUERTO'}`;
  const open = b.flags.filter(f => !l.flags[f.id] && !(f.until && l.events.includes(f.until)) && !(f.after && !l.events.includes(f.after)));
  const done = b.flags.filter(f => l.flags[f.id]).map(f => f.id);
  const here2 = b.places.find(p => p.id === l.place);
  const upcoming = b.events.filter(e => e.day < 99 && !l.events.includes(e.id)).slice(0, 3);
  const since = l.chronicle.filter(e => e.id > l.summarizedUpTo);
  const window = (since.length >= 6 ? since : l.chronicle).slice(-10);
  const hitos = b.hitos.filter(h => !s.unlocks.includes(h.id) && (!b.open || !h.ok || h.ok(s, l)));
  const zs = b.lazos.filter(z => !s.character.lazos.some(x => x.creature === z.creature) && (!b.open || z.ok?.(s, l)));
  const foes = b.open ? b.enemies.filter(e => e.ok(l)) : b.enemies;
  const marks = b.open && !open.length ? '' : `MARCAS posibles (propón "marca" al cumplirse): ${open.map(f => `${f.id}: ${f.text}${f.needs ? ` [prueba ≥${f.needs}]` : ''}${f.requires?.some(r => !l.flags[r]) ? ` [antes: ${f.requires.filter(r => !l.flags[r]).join(',')}]` : ''}`).join(' | ') || '—'}\nYa puestas: ${list(done)}\n`;
  // El códice y el bestiario del mundo entero son largos: en el mundo abierto solo lo que falta y lo de la región.
  const codex = b.open ? b.codex.filter(c => !s.codex.includes(c)).slice(0, 30) : b.codex;
  const study = b.open ? b.study.filter(id => { const c = CREATURES.find(x => x.id === id); return !c || c.region === region(l.place); }) : b.study;
  return `=== MUNDO ===
${b.world}

=== AHORA ===
${timeLabel(l)}. En ${here2?.name ?? l.place} [${l.place}]: ${here2?.desc ?? ''}
${b.open ? '' : `Otros lugares: ${b.places.filter(p => p !== here2).map(p => `${p.name} [${p.id}]${p.away ? ' (lejos: lo de ' + b.home + ' pasa sin ti)' : ''}`).join('; ')}
`}${character(s)}${b.context ? `
${b.context(s)}` : ''}

AQUÍ:
${here.map(npc).join('\n') || '—'}
OTROS: ${elsewhere.map(far).join('; ') || '—'}

${marks}${hitos.length ? `HITOS: ${hitos.map(h => `${h.id}: ${h.text}`).join(' | ')}\n` : ''}${zs.length ? `Lazos: ${zs.map(z => `${z.creature}: ${z.text}`).join(' | ')}\n` : ''}Combate con: ${foes.map(e => `${e.id} (${e.where}, máx ${e.max})`).join('; ') || '—'}. Aliados: ${list(b.allies.map(a => a.npc))}. ${b.dieRule}
Códice: ${codex.join(',')}. Bestiario: ${study.join(',')}.
${b.canEnd(s, l) ? 'YA se puede cerrar con "fin" cuando concluya la escena.' : 'Aún no se puede cerrar.'}
CALENDARIO [SOLO NARRADOR]: ${upcoming.map(e => `d${e.day} ${e.franja}: ${e.id}`).join('; ') || '—'}. Ocurridos: ${list(l.events)}.

=== MEMORIA ===
Resumen: ${l.summary || '(acaba de empezar)'}
Hechos: ${list(l.facts.slice(-15).map(f => f.text))}
${l.cast.length ? `Reparto: ${l.cast.slice(-12).map(c => `${c.name} (${c.role})`).join('; ')}\n` : ''}Hilos: ${list(l.threads.filter(t => t.open).slice(-6).map(t => `#${t.id} ${t.text}`))}

=== ÚLTIMO (continúa desde aquí) ===
${window.map((e, i) => line(e, i >= window.length - 3)).join('\n')}`;
}

export function playerPrompt(s: S, text: string): string {
  return `${libreContext(s)}\n\n=== ACCIÓN DEL JUGADOR ===\n${text}\n\nResponde con el JSON. Si la acción es arriesgada o incierta, pide "prueba" y no cuentes el desenlace todavía.`;
}

export function followupPrompt(s: S, playerText: string, roll: RollRecord, dc: number, reason: string): string {
  return `${libreContext(s)}\n\n=== ACCIÓN DEL JUGADOR ===\n${playerText}\n\n=== RESULTADO DEL MOTOR (inmutable) ===\n${reason}: d20 = ${roll.kept}, total ${roll.total} contra ${dc} → ${roll.success ? 'ÉXITO' : 'FALLO'}${roll.crit === 'exito' ? ' CRÍTICO' : roll.crit === 'fracaso' ? ' (pifia)' : ''}.\n\nNarra el desenlace coherente con este resultado (un crítico merece algo extra; un fallo tiene consecuencias y abre otras puertas) y propone los cambios. No pidas otra prueba ("prueba": null).`;
}

export function worldPrompt(s: S): string {
  const b = bibleOf(s)!; const l = s.libre!;
  const what = l.unnarrated.map(id => {
    const ev = b.events.find(e => e.id === id);
    if (ev) return `SUCESO «${id}»: ${ev.text(s)}`;
    const [kind, reason, res] = id.split(':');
    if (kind === 'llegada') return `LLEGADA: el protagonista acaba de llegar a ${placeName(s, reason)} tras el viaje. Describe el lugar con lo que ve, oye y huele, y quién hay.`;
    if (kind === 'amenaza') { const st = STAGES.find(x => x.id === reason); return st ? `LA LLAMADA AVANZA — ${st.name}: ${st.text} Muéstralo en lo que el protagonista ve u oye aquí, y crúzalo con lo que persigue (${s.hilo ?? 'su misión'}).` : ''; }
    if (kind === 'desenlace') { const v = viaById(reason as ViaId); return v ? `DESENLACE DE LA LLAMADA — ${v.name}: ${v.ending} Narra este final con peso y con lo que ha vivido el protagonista; propón fin{texto} con un epílogo de una frase.` : ''; }
    if (kind === 'mazmorra') { const d = DUNGEONS.find(x => x.id === reason); if (!d) return ''; return res === 'fin' ? `MAZMORRA VENCIDA: ${d.name}. El guardián ha caído; el botín ya está en la crónica. Cuenta la salida.` : res === 'huida' ? `HUIDA DE ${d.name}: el protagonista sale malherido, arrastrándose.` : `MAZMORRA ${d.name}: piso ${res} superado. Describe lo que hay más abajo${Number(res) >= d.floors.length ? ` (el guardián, ${d.boss.name}, espera)` : ''}; puede seguir bajando o salir.`; }
    if (kind === 'viaje') return `ENCUENTRO EN EL CAMINO a ${placeName(s, reason)}: ${res}.`;
    return `FIN DEL COMBATE (${reason}): ${res === 'victoria' ? 'el protagonista ganó' : 'el protagonista cayó (sigue vivo, malherido)'}.`;
  });
  return `${libreContext(s)}\n\n=== ACABA DE OCURRIR (el jugador no ha escrito nada: cuéntalo tú) ===\n${what.join('\n')}\n\nNarra lo que ocurre ahora, con el protagonista donde está (si no está presente, cuenta lo que ve, oye o le llega). Termina dejando claro qué puede hacer el jugador. No pidas prueba salvo que el suceso obligue a reaccionar de inmediato.`;
}

export const systemFor = (s: S) => rules(bibleOf(s)!.tone, !!bibleOf(s)!.open);

async function ask(s: S, prompt: string, signal?: AbortSignal): Promise<DmResponse> {
  const sample = await getSample();
  if (!sample) throw new Error('El narrador libre necesita Claude, y no está disponible en esta vista.');
  const full = `${systemFor(s)}\n\n${prompt}`;
  let last = '', err = '';
  for (let attempt = 0; attempt < 2; attempt++) {
    const input = attempt === 0 ? full : [{ role: 'user' as const, content: full }, { role: 'assistant' as const, content: last }, { role: 'user' as const, content: `Esa respuesta no vale (${err}). Repite SOLO el objeto JSON corregido.` }];
    const r = await sample(input, { modelTier: 'quick', cache: false, signal });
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
