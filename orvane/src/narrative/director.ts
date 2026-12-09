// El narrador de acciones libres. Propone; nunca decide. Lo que devuelve pasa por engine/free.ts,
// que valida cada campo, tira los dados con el RNG de la partida y aplica solo efectos permitidos.
//  - Claude: dentro del artefacto de claude.ai, con la capacidad "sample" (sin clave).
//  - Local: sin IA, reconoce acciones parecidas a las opciones de la escena.
import { modText } from '../engine/character';
import { ATTRIBUTES, SKILLS, tonoById } from '../data/creation';
import { freeContext, MANEUVERS, sanitize, type Interpretation } from '../engine/free';
import { choiceOutcomes, choicesFor, currentNode, fightActions } from '../engine/story';
import { storyFor } from '../story';
import type { CampaignState } from '../state/types';

type S = CampaignState;
type SampleFn = (input: string | { role: 'user' | 'assistant'; content: string }[], opts?: Record<string, unknown>) => Promise<{ text: string }>;

let samplePromise: Promise<SampleFn | null> | null = null;
export function getSample(): Promise<SampleFn | null> {
  if (!samplePromise) {
    samplePromise = (async () => {
      try {
        if (typeof window === 'undefined' || !window.claude?.use) return null;
        const t = new Promise<null>(r => setTimeout(() => r(null), 10000));
        return (await Promise.race([window.claude.use('sample'), t])) as SampleFn | null;
      } catch { return null; }
    })();
  }
  return samplePromise;
}

export function extractJson(text: string): unknown {
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const body = fence ? fence[1] : text;
  const start = body.indexOf('{');
  if (start < 0) throw new Error('La respuesta no contiene JSON.');
  let depth = 0, inStr = false, esc = false;
  for (let i = start; i < body.length; i++) {
    const ch = body[i];
    if (inStr) { if (esc) esc = false; else if (ch === '\\') esc = true; else if (ch === '"') inStr = false; continue; }
    if (ch === '"') inStr = true;
    else if (ch === '{') depth++;
    else if (ch === '}') { depth--; if (depth === 0) return JSON.parse(body.slice(start, i + 1)); }
  }
  throw new Error('JSON incompleto en la respuesta.');
}

const plain = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const STOP = new Set('a al con de del el en la las lo los mi me se su sus te un una y o que por para como mas ya le les tu yo'.split(' '));
const words = (t: string) => plain(t).split(/[^a-zñ]+/).filter(w => w.length > 2 && !STOP.has(w));

/** Sin IA: busca la opción que más se parece a lo escrito. */
export function localInterpret(s: S, text: string): Interpretation {
  const ctx = freeContext(s);
  const opts = ctx.mode === 'combate'
    ? fightActions(s).filter(a => !a.disabled).map(a => ({ id: a.id, t: `${a.label} ${a.detail}` }))
    : choicesFor(s).map(c => ({ id: c.id, t: `${c.text} ${typeof c.detail === 'function' ? c.detail(s) : c.detail ?? ''}` }));
  const w = new Set(words(text));
  let best: { id: string; score: number } | null = null;
  for (const o of opts) {
    const ow = words(o.t); if (!ow.length) continue;
    const hit = ow.filter(x => w.has(x) || [...w].some(y => y.length > 4 && (x.startsWith(y.slice(0, 5)) || y.startsWith(x.slice(0, 5))))).length;
    const score = hit / Math.min(ow.length, Math.max(3, w.size));
    if (!best || score > best.score) best = { id: o.id, score };
  }
  if (best && best.score >= 0.34) return { tipo: 'opcion', id: best.id, texto: [] };
  return { tipo: 'imposible', texto: ['Sin conexión con Claude, solo puedo reconocer acciones parecidas a las opciones. Prueba a decirlo de otra forma o elige una opción.'] };
}

function characterBrief(s: S): string {
  const c = s.character;
  const attrs = ATTRIBUTES.map(a => `${a.name} ${c.attributes[a.id]} (${modText(c.attributes[a.id])})`).join(', ');
  const skills = Object.entries(c.skills).map(([k, v]) => `${SKILLS.find(x => x.id === k)?.name} +${v}`).join(', ') || 'ninguna';
  const tono = s.unlocks.includes('rito') ? tonoById(c.tono)?.name : 'aún no revelado';
  return [
    `Nombre: ${c.name}. Vida ${c.hp}/${c.maxHp}. Aliento ${c.breath}/${c.maxBreath}. Defensa ${c.defenseBase}.`,
    `Atributos (modificadores): ${attrs}.`, `Habilidades entrenadas: ${skills}.`,
    `Tono: ${tono}. Movimientos: ${c.movements.map(m => m.name).join(', ') || 'ninguno'}.`,
    `Lleva: ${s.inventory.join(', ') || 'nada'}.`,
    `Vínculos: ${s.bonds.map(b => `${b.npc} (${b.role}, ${b.fallen ? 'muerto' : b.value})`).join('; ')}.`,
    c.wounds.length ? `Heridas: ${c.wounds.map(w => w.name).join(', ')}.` : '',
  ].filter(Boolean).join('\n');
}

export function buildPrompt(s: S, text: string): string {
  const node = currentNode(s)!;
  const story = storyFor(s.character.origin);
  const ctx = freeContext(s);
  const sceneText = typeof node.text === 'function' ? node.text(s) : node.text;
  const aside = node.aside?.(s);
  const recent = s.story!.log.slice(-4).map(e => `- ${e.choice ?? ''} ${e.result.join(' ')}`.trim()).join('\n');
  const libres = (s.story!.libres ?? []).slice(-8).map(l => `- «${l.text}» → ${l.summary}`).join('\n');
  const outcome = (o: ReturnType<typeof choiceOutcomes>) =>
    o.plain ? `\n    Lo que pasa: ${o.plain.join(' ')}` : o.ok ? `\n    Si sale bien: ${o.ok.join(' ')}\n    Si sale mal: ${o.ko?.join(' ')}` : '';
  const options = ctx.mode === 'combate'
    ? fightActions(s).filter(a => !a.disabled).map(a => `- id "${a.id}": ${a.label}. ${a.detail}`).join('\n')
    : choicesFor(s).map(c => `- id "${c.id}": ${c.text}${c.detail ? `. ${typeof c.detail === 'function' ? c.detail(s) : c.detail}` : ''}${outcome(choiceOutcomes(s, c))}`).join('\n');
  const f = s.story!.fight;
  const fight = f ? `Combate, ronda ${f.round}. Enemigos: ${f.enemies.map(e => `${e.name} (${e.hp}/${e.max} de vida${e.hp === 0 ? ', caído' : ''})`).join(', ')}.` : '';

  const allowed = ctx.mode === 'combate'
    ? `Tipos permitidos: "opcion", "maniobra", "imposible".
Maniobra: algo ingenioso con el entorno o el cuerpo que no es un ataque normal (lanzar barro a los ojos, derribar un farol, usar la trampa…). Ocupa el turno. Elige UN efecto si sale bien:
${Object.entries(MANEUVERS).map(([k, v]) => `  "${k}": ${v}`).join('\n')}`
    : `Tipos permitidos: "opcion", "accion", "imposible".${node.libre?.hint ? ` ${node.libre.hint}` : ''}
${ctx.canStay
    ? `Una "accion" puede quedarse en esta escena (quedan ${ctx.left > 50 ? 'varias' : ctx.left} acciones así) o AVANZAR por una de las salidas con "sigue".`
    : 'Aquí toda "accion" tiene que AVANZAR: pon "sigue" en éxito y en fallo.'}
Pistas o logros que una acción puede conseguir aquí (como mucho UNO, y solo si la acción lo justifica de verdad):
${ctx.grants.length ? ctx.grants.map(g => `  "${g.id}": ${g.text}`).join('\n') : '  (ninguno: solo efectos pequeños)'}`;

  return `Eres el narrador de Orvane, un RPG narrativo en español con tono serio y humano (como Vinland Saga) y donde pensar bien se premia (como Dr. Stone). El jugador ha escrito lo que hace su personaje. Tú NO decides si sale bien: propones una prueba y escribes el texto de éxito y el de fallo; el juego tira los dados.

## Mundo
${story.context ?? ''}

## Personaje
${characterBrief(s)}

## Escena actual: ${node.title ?? node.id}
${sceneText.join('\n')}
${aside ? `\n${aside.title}:\n${aside.items.map(i => `- ${i}`).join('\n')}` : ''}
${fight}

## Lo último que pasó
${recent || '(nada aún)'}
${libres ? `\n## Acciones libres anteriores del jugador\n${libres}` : ''}

## ${ctx.mode === 'combate' ? 'Acciones de combate' : 'Salidas de la escena (opciones y sus consecuencias)'}
${options || '(ninguna)'}

## Lo que escribe el jugador
«${text}»

## Cómo responder
${allowed}

Reglas:
1. El jugador manda en lo que hace su personaje. Respeta su idea aunque no sea ninguna opción: cuéntala tal como la hace y resuélvela con justicia.
2. "opcion": solo si lo escrito es en esencia una opción tal cual. En "texto" pon como mucho UNA frase con el matiz del jugador; el juego añade el texto de la opción.
3. "accion": todo lo demás que sea posible en este momento y lugar. Si hay riesgo o duda, pon una prueba: atributo (${ATTRIBUTES.map(a => a.id).join(', ')}), habilidad opcional (${SKILLS.map(k => k.id).join(', ')}) y dificultad: 9 fácil, 12 moderada, 15 difícil, 18 muy difícil. Sin prueba solo para lo trivial.
4. Avanzar: si la acción del jugador cierra la escena o lleva la historia hacia delante, pon en la rama "sigue": {"opcion": id de la salida cuyas CONSECUENCIAS encajan, "resultado": true o false}. El juego aplicará los efectos reales de esa salida (y su rama de éxito o fallo según "resultado") y pasará a la escena siguiente, pero con TU texto. Por eso tu texto debe contar la acción del jugador y llegar a los mismos hechos que esa salida (lo que se descubre, quién está a salvo, qué ocurre). Cada rama puede ir a una salida distinta (por ejemplo, si sale mal, la salida con peor consecuencia).
5. Efectos extra en "efectos": {"t":"pista","id":...} (solo de la lista y solo en éxito), {"t":"vinculo","npc":nombre exacto,"delta":-8..8}, {"t":"saber","text":...}, {"t":"objeto","text":...} (algo corriente), {"t":"vida","delta":-4..2}. Nada más: los desbloqueos, las muertes y los saltos de escena solo llegan a través de "sigue".
6. "imposible": solo si rompe el mundo, está fuera de lugar o de tiempo, o el personaje no podría hacerlo de ninguna manera. Explica por qué en una o dos frases, sin sermonear, y sugiere algo que sí podría hacer.
7. Escribe en segunda persona, presente, 2–4 frases por texto, concreto y sobrio. No decidas lo que siente el jugador ni hables por él más allá de lo que escribió. Los demás personajes actúan según su carácter. No reveles verdades que el personaje no puede saber ni contradigas lo que ya pasó.

Responde SOLO con un objeto JSON, sin nada más:
{"tipo":"opcion","id":"...","texto":["..."]}
{"tipo":"accion","resumen":"...","prueba":{"attr":"...","skill":"...","dc":12},"exito":{"texto":["..."],"efectos":[...],"sigue":{"opcion":"...","resultado":true}},"fallo":{"texto":["..."],"efectos":[...],"sigue":{"opcion":"...","resultado":false}}}
("sigue" es opcional donde se puede quedar en la escena; quítalo para quedarse.)
{"tipo":"maniobra","resumen":"...","prueba":{"attr":"...","skill":"...","dc":12},"efecto":"aturdir","exito":"...","fallo":"..."}
{"tipo":"imposible","texto":["..."]}`;
}

export interface Interpreted { it: Interpretation; source: 'claude' | 'local'; warning?: string }

/** Pide al narrador una interpretación ya saneada. Si Claude falla, responde el intérprete local. */
export async function interpret(s: S, text: string, signal?: AbortSignal): Promise<Interpreted> {
  const sample = await getSample();
  if (!sample) return { it: sanitize(s, localInterpret(s, text)), source: 'local' };
  const prompt = buildPrompt(s, text);
  let last = '', lastError = '';
  try {
    for (let attempt = 0; attempt < 2; attempt++) {
      const input = attempt === 0 ? prompt : [{ role: 'user' as const, content: prompt }, { role: 'assistant' as const, content: last }, { role: 'user' as const, content: `Esa respuesta no vale (${lastError}). Repite SOLO el objeto JSON corregido.` }];
      const r = await sample(input, { modelTier: 'quick', cache: false, signal });
      last = r.text;
      try { return { it: sanitize(s, extractJson(r.text)), source: 'claude' }; }
      catch (e) { lastError = (e as Error).message; }
    }
    throw new Error(lastError);
  } catch (e) {
    const err = e as { code?: string; message?: string };
    if (err?.code === 'not_granted') samplePromise = Promise.resolve(null);
    if ((e as Error).name === 'AbortError') throw e;
    return { it: sanitize(s, localInterpret(s, text)), source: 'local', warning: `Claude no pudo interpretar la acción (${err?.message ?? 'error'}). Responde el intérprete local.` };
  }
}
