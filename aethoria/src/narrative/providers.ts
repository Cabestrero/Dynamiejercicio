// Proveedores del Dungeon Master. Todos devuelven texto que se interpreta con el protocolo JSON.
//  - claude-artifact: dentro de un artefacto de claude.ai, usa la capacidad "sample" (no requiere clave).
//  - anthropic-api:   ejecución local/autoalojada con clave propia de la API de Anthropic.
//  - local:           DM determinista sin IA (siempre disponible).
import type { CampaignState } from '../state/types';
import { localDm, localDmFollow } from './localDM';
import { coerceResponse, DmResponse, extractJson } from './protocol';
import { followupMessage, systemPrompt, userTurnMessage } from './prompt';

export type ProviderId = 'auto' | 'claude-artifact' | 'anthropic-api' | 'local';
export interface DmSettings { provider: ProviderId; apiKey: string; model: string; rememberKey: boolean }
export const DEFAULT_SETTINGS: DmSettings = { provider: 'auto', apiKey: '', model: 'claude-sonnet-5-5', rememberKey: false };
export const MODELS = ['claude-sonnet-5-5', 'claude-opus-5-5', 'claude-haiku-5-5'];

type SampleFn = ((input: { role: 'user' | 'assistant'; content: string }[], opts?: Record<string, unknown>) => Promise<{ text: string }>);
let samplePromise: Promise<SampleFn | null> | null = null;
export function getSample(): Promise<SampleFn | null> {
  if (!samplePromise) {
    samplePromise = (async () => {
      try {
        if (typeof window === 'undefined' || !window.claude?.use) return null;
        const t = new Promise<null>(r => setTimeout(() => r(null), 8000));
        return (await Promise.race([window.claude.use('sample'), t])) as SampleFn | null;
      } catch { return null; }
    })();
  }
  return samplePromise;
}

export async function resolveProvider(settings: DmSettings): Promise<Exclude<ProviderId, 'auto'>> {
  if (settings.provider !== 'auto') return settings.provider;
  if (await getSample()) return 'claude-artifact';
  if (settings.apiKey) return 'anthropic-api';
  return 'local';
}

export const providerLabel = (p: ProviderId) => ({
  auto: 'Automático', 'claude-artifact': 'Claude (claude.ai)', 'anthropic-api': 'Claude (API con tu clave)', local: 'DM local sin IA',
}[p]);

/** Llamada de bajo nivel a Claude: devuelve el texto. */
export async function callClaudeRaw(provider: 'claude-artifact' | 'anthropic-api', settings: DmSettings, sys: string, userMsg: string, tier: 'quick' | 'default' = 'default'): Promise<string> {
  if (provider === 'claude-artifact') {
    const sample = await getSample();
    if (!sample) throw new Error('La capacidad de Claude no está disponible en esta vista.');
    const r = await sample([{ role: 'user', content: `${sys}\n\n${userMsg}` }], { modelTier: tier, cache: false });
    return r.text;
  }
  if (!settings.apiKey) throw new Error('Falta la clave de la API de Anthropic (Configuración).');
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': settings.apiKey, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
    body: JSON.stringify({ model: settings.model, max_tokens: 1800, system: sys, messages: [{ role: 'user', content: userMsg }] }),
  });
  if (!res.ok) throw new Error(`API de Anthropic: ${res.status} ${(await res.text()).slice(0, 200)}`);
  const j = await res.json() as { content?: { type: string; text?: string }[] };
  return (j.content ?? []).filter(c => c.type === 'text').map(c => c.text).join('');
}

async function callClaude(provider: 'claude-artifact' | 'anthropic-api', settings: DmSettings, userMsg: string): Promise<DmResponse> {
  const sys = systemPrompt();
  const text = await callClaudeRaw(provider, settings, sys, userMsg);
  try { return coerceResponse(extractJson(text)); }
  catch {
    // Un reintento pidiendo sólo JSON
    if (provider === 'claude-artifact') {
      const sample = (await getSample())!;
      const r = await sample([{ role: 'user', content: `${sys}\n\n${userMsg}` }, { role: 'assistant', content: text }, { role: 'user', content: 'Tu respuesta no era JSON válido. Repite SOLO el objeto JSON.' }], { modelTier: 'quick', cache: false });
      return coerceResponse(extractJson(r.text));
    }
    throw new Error('El DM devolvió una respuesta no válida.');
  }
}

export interface DmCallResult { response: DmResponse; source: string; warning?: string }

export async function dmTurn(state: CampaignState, playerText: string, settings: DmSettings): Promise<DmCallResult> {
  const p = await resolveProvider(settings);
  if (p === 'local') return { response: localDm(state, playerText), source: 'local' };
  try { return { response: await callClaude(p, settings, userTurnMessage(state, playerText)), source: p }; }
  catch (e) { return { response: localDm(state, playerText), source: 'local', warning: `Claude no respondió (${(e as Error).message}). Responde el DM local.` }; }
}

export async function dmFollowup(state: CampaignState, playerText: string, settings: DmSettings): Promise<DmCallResult> {
  const res = state.lastCheck!;
  const p = await resolveProvider(settings);
  if (p === 'local') return { response: localDmFollow(state, playerText, res), source: 'local' };
  try { return { response: await callClaude(p, settings, followupMessage(state, playerText, res)), source: p }; }
  catch (e) { return { response: localDmFollow(state, playerText, res), source: 'local', warning: `Claude no respondió (${(e as Error).message}). Responde el DM local.` }; }
}
