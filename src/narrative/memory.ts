// Resumen periódico de la campaña: Claude condensa la crónica para que los hechos antiguos
// no se pierdan cuando los mensajes salen de la ventana de contexto.
import type { CampaignState } from '../state/types';
import { extractJson } from './protocol';
import { callClaudeRaw, resolveProvider, type DmSettings } from './providers';

export const SUMMARY_EVERY = 6; // respuestas del DM entre resúmenes

export function needsSummary(s: CampaignState): boolean {
  return s.narrative.filter(n => n.id > s.memory.summarizedUpTo && (n.role === 'dm' || n.role === 'npc')).length >= SUMMARY_EVERY;
}

export function summaryPrompt(s: CampaignState): string {
  const entries = s.narrative.filter(n => n.id > s.memory.summarizedUpTo);
  const open = s.memory.threads.filter(t => t.open);
  return `Eres el archivero de una campaña de rol. Actualiza la CRÓNICA RESUMIDA integrando los nuevos acontecimientos.
Reglas: español, tercera persona, máx. 350 palabras, orden cronológico, conserva nombres propios, lugares, acuerdos, deudas, revelaciones, muertes y el estado de relaciones; elimina lo trivial. No inventes nada que no esté en el texto. Termina con una frase "Situación actual:" (dónde está ${s.character.name}, con quién y qué estaba haciendo).
Indica qué hilos abiertos quedaron resueltos en estos acontecimientos.

CRÓNICA ANTERIOR:
${s.memory.summary || '(vacía)'}

HILOS ABIERTOS:
${open.map(t => `#${t.id} ${t.text}`).join('\n') || '(ninguno)'}

NUEVOS ACONTECIMIENTOS:
${entries.map(n => `[día ${n.day}] ${n.role === 'player' ? 'JUGADOR' : n.role === 'roll' ? 'TIRADA' : n.role === 'system' ? 'MOTOR' : (n.speaker ?? 'DM')}: ${n.text.slice(0, 900)}`).join('\n')}

Responde SOLO con JSON: {"summary":"...","closedThreads":[IDs]}`;
}

export async function summarize(s: CampaignState, settings: DmSettings): Promise<{ summary: string; upTo: number; closeThreads: number[] } | null> {
  const p = await resolveProvider(settings);
  if (p === 'local') return null;
  const upTo = s.narrative[s.narrative.length - 1]?.id ?? 0;
  const text = await callClaudeRaw(p, settings, 'Eres un archivero preciso. Respondes sólo con JSON válido.', summaryPrompt(s), 'quick');
  const j = extractJson(text) as { summary?: unknown; closedThreads?: unknown };
  if (typeof j.summary !== 'string' || j.summary.length < 20) return null;
  const closeThreads = Array.isArray(j.closedThreads) ? j.closedThreads.filter((x): x is number => typeof x === 'number') : [];
  return { summary: j.summary, upTo, closeThreads };
}
