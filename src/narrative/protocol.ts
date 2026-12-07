// Protocolo entre el Dungeon Master (IA o local) y el motor.
// La IA NUNCA modifica el estado: devuelve narración + una petición de prueba + PROPUESTAS.
// El motor valida cada propuesta (validate.ts) y aplica sólo las legales.
import type { Ability, SkillId, StatusId } from '../data/types';

export type Proposal =
  | { type: 'xp'; amount: number; reason?: string }
  | { type: 'coins'; amount: number; reason?: string }
  | { type: 'item'; itemId: string; qty: number; reason?: string }
  | { type: 'reputation'; faction: string; delta: number; reason?: string }
  | { type: 'attitude'; npc: string; delta: number; reason?: string }
  | { type: 'npcMemory'; npc: string; note: string }
  | { type: 'quest'; quest: string; stage: string }
  | { type: 'discover'; location: string }
  | { type: 'secret'; secret: string }
  | { type: 'combat'; enemies: string[]; surprise?: 'jugador' | 'enemigo' }
  | { type: 'decision'; summary: string; tags: string[] }
  | { type: 'damage'; amount: number; reason?: string }
  | { type: 'heal'; amount: number; reason?: string }
  | { type: 'status'; status: StatusId; turns: number }
  | { type: 'journal'; text: string; kind?: 'nota' | 'rumor' | 'descubrimiento' }
  | { type: 'time'; hours: number }
  | { type: 'recruit'; companion: string }
  | { type: 'npcDeath'; npc: string; reason?: string }
  | { type: 'fact'; text: string; about?: string }
  | { type: 'character'; name: string; role: string; location?: string; note?: string }
  | { type: 'thread'; text: string; close?: number };

export interface DmCheck { skill?: SkillId; ability?: Ability; dc: number; reason: string; advantage?: boolean; disadvantage?: boolean; save?: boolean; opponent?: string }

export interface DmResponse {
  narration: string;
  speaker?: string;
  check?: DmCheck | null;
  proposals: Proposal[];
  suggestions: string[];
}

export const PROPOSAL_DOC = `
Tipos de "proposals" permitidos (el motor valida y puede rechazar):
- {"type":"xp","amount":N,"reason":"..."}            (máx. 25×nivel por turno; 50×nivel si hubo prueba superada)
- {"type":"coins","amount":N,"reason":"..."}          (en COBRES; negativo = pagar. Ganancia máx. 20 oro = 200000 c)
- {"type":"item","itemId":"id","qty":N}               (sólo IDs del catálogo; qty negativa = perder)
- {"type":"reputation","faction":"id","delta":N}      (|delta| ≤ 15)
- {"type":"attitude","npc":"id","delta":N}            (|delta| ≤ 25; NPC presente o ya conocido)
- {"type":"npcMemory","npc":"id","note":"..."}        (lo que el NPC recordará)
- {"type":"quest","quest":"id","stage":"id"}          (iniciar con "inicio" o avanzar a una etapa listada en "siguientes")
- {"type":"discover","location":"id"}                 (el protagonista conoce la existencia del lugar)
- {"type":"secret","secret":"id"}                     (secreto de la localización actual descubierto)
- {"type":"combat","enemies":["id",...],"surprise":"jugador|enemigo"} (sólo criaturas plausibles aquí; ≤6)
- {"type":"decision","summary":"...","tags":["tag",...]} (decisiones morales relevantes; los compañeros reaccionan)
- {"type":"damage","amount":N}                        (sólo tras una prueba FALLADA; ≤ 6×nivel+6)
- {"type":"heal","amount":N}                          (≤ 10)
- {"type":"status","status":"id","turns":N}
- {"type":"journal","text":"...","kind":"nota|rumor|descubrimiento"}
- {"type":"time","hours":N}                           (0–72)
- {"type":"recruit","companion":"id"}                 (sólo si el compañero está aquí y se superó una prueba)
- {"type":"npcDeath","npc":"id"}                      (sólo NPC presentes)
MEMORIA (úsala siempre que ocurra algo que deba recordarse más adelante):
- {"type":"fact","text":"...","about":"id o nombre"}   (hecho establecido en la historia: nombres, lugares, revelaciones, acuerdos)
- {"type":"character","name":"...","role":"...","location":"id","note":"..."} (personaje con nombre que INVENTAS en escena)
- {"type":"thread","text":"..."}                      (promesa, plan, deuda, cita o cabo suelto abierto)
- {"type":"thread","close":ID}                        (cerrar un hilo abierto por su ID cuando se resuelva)
`;

/** Extrae el primer objeto JSON de un texto (la IA a veces envuelve con ```json). */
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

/** Normaliza una respuesta arbitraria a DmResponse con tipos seguros (sin validar contra el mundo). */
export function coerceResponse(raw: unknown): DmResponse {
  const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const narration = typeof o.narration === 'string' ? o.narration.slice(0, 6000) : '';
  if (!narration) throw new Error('Respuesta sin narración.');
  const proposals = Array.isArray(o.proposals) ? o.proposals.filter(p => p && typeof p === 'object' && typeof (p as { type?: unknown }).type === 'string') as Proposal[] : [];
  const suggestions = Array.isArray(o.suggestions) ? o.suggestions.filter(s => typeof s === 'string').slice(0, 6) as string[] : [];
  let check: DmCheck | null = null;
  if (o.check && typeof o.check === 'object') {
    const c = o.check as Record<string, unknown>;
    if (typeof c.dc === 'number' && (typeof c.skill === 'string' || typeof c.ability === 'string')) {
      check = { skill: c.skill as SkillId | undefined, ability: c.ability as Ability | undefined, dc: c.dc, reason: String(c.reason ?? ''),
        advantage: !!c.advantage, disadvantage: !!c.disadvantage, save: !!c.save, opponent: typeof c.opponent === 'string' ? c.opponent : undefined };
    }
  }
  return { narration, speaker: typeof o.speaker === 'string' ? o.speaker : undefined, check, proposals: proposals.slice(0, 16), suggestions };
}
