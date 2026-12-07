// Estado global de la aplicación (sin librerías): un objeto + suscriptores.
import { useSyncExternalStore } from 'react';
import { createCharacter, type CreationInput } from '../engine/character';
import { validateTechnique, type TechniqueDesign, type TechniqueState } from '../engine/technique';
import { newSeed } from '../engine/rng';
import { START_BESTIARY, START_CODEX, START_REGION } from '../data/world';
import { has } from '../engine/progress';
import { beginStory, choose, fightAct } from '../engine/story';
import { applyFree } from '../engine/free';
import { interpret } from '../narrative/director';
import { SAVE_VERSION, type CampaignState } from './types';
import { AUTOSAVE_SLOT, detectStore, exportCampaign, importCampaign, type SaveStore, type SlotInfo } from './persistence';

export type View = 'titulo' | 'creacion' | 'historia' | 'ficha' | 'mundo';
export type SaveStatus = { state: 'idle' | 'saving' | 'ok' | 'error'; message?: string };

interface AppState { view: View; game: CampaignState | null; store: SaveStore | null; slots: SlotInfo[]; save: SaveStatus }

let app: AppState = { view: 'titulo', game: null, store: null, slots: [], save: { state: 'idle' } };
const subs = new Set<() => void>();
const emit = () => subs.forEach(f => f());
export function setApp(p: Partial<AppState>) { app = { ...app, ...p }; emit(); }
export function useApp(): AppState {
  return useSyncExternalStore(f => { subs.add(f); return () => subs.delete(f); }, () => app);
}

export async function initStore() {
  const store = await detectStore();
  setApp({ store });
  await refreshSlots();
}
export async function refreshSlots() {
  if (!app.store) return;
  try { setApp({ slots: await app.store.list() }); } catch { setApp({ slots: [] }); }
}

/** Crea la partida a partir de la ficha validada por el motor. */
export function newCampaign(input: CreationInput, seed = newSeed()): CampaignState {
  const { character, bonds, knowledge, item } = createCharacter(input);
  const now = new Date().toISOString();
  let nextId = 1;
  return {
    version: SAVE_VERSION, id: `orv-${(seed >>> 0).toString(36)}`, createdAt: now, updatedAt: now,
    rng: { seed, counter: 0 }, character, bonds,
    knowledge: knowledge.map(text => ({ id: nextId++, text, source: 'origen' })),
    inventory: [item], chapter: { id: `prologo-${input.origin}`, scene: 0 }, nextId,
    unlocks: [`arma:${input.weapon}`], unlockLog: [{ id: `arma:${input.weapon}`, reason: 'Arma inicial de tu origen', at: now }],
    codex: [...START_CODEX[input.origin]], visited: [START_REGION[input.origin]], bestiary: { ...START_BESTIARY[input.origin] },
  };
}

export async function startGame(input: CreationInput) {
  const game = beginStory(newCampaign(input));
  setApp({ game, view: 'historia' });
  await saveGame(AUTOSAVE_SLOT);
}

export async function saveGame(slot: string) {
  if (!app.game || !app.store) return;
  const game = { ...app.game, updatedAt: new Date().toISOString() };
  setApp({ game, save: { state: 'saving' } });
  try {
    await app.store.save(slot, game);
    setApp({ save: { state: 'ok', message: `Guardado: ${app.store.label}` } });
    await refreshSlots();
  } catch (e) {
    setApp({ save: { state: 'error', message: `No se pudo guardar: ${(e as Error).message}` } });
  }
}

export async function loadGame(slot: string) {
  if (!app.store) return;
  const game = await app.store.load(slot);
  if (game) setApp({ game: beginStory(game), view: 'historia' });
}

export async function deleteSlot(slot: string) {
  if (!app.store) return;
  await app.store.remove(slot); await refreshSlots();
}

export function exportFile(): { name: string; text: string } | null {
  if (!app.game) return null;
  return { name: `orvane-${app.game.character.name.toLowerCase().replace(/[^a-z0-9]+/gi, '-')}.json`, text: exportCampaign(app.game) };
}

export function importFile(text: string) {
  const game = importCampaign(text); // lanza un error legible si no es válido
  setApp({ game: beginStory(game), view: 'historia' });
}

// ---------- Técnicas propias (diseño) ----------
// Diseñar es libre; APRENDER requiere entrenar en la historia (tirada del motor), por eso nace con learned=false.
export async function addTechniqueDesign(d: TechniqueDesign): Promise<string[]> {
  const g = app.game; if (!g) return ['No hay partida.'];
  if (!has(g, 'tecnicas')) return ['Las técnicas propias aún están selladas.'];
  const errs = validateTechnique(g.character, d, g.character.techniques.length);
  if (errs.length) return errs;
  const t: TechniqueState = { ...d, name: d.name.trim(), restrictionText: d.restrictionText.trim(), id: g.nextId, learned: false, uses: 0 };
  setApp({ game: { ...g, nextId: g.nextId + 1, character: { ...g.character, techniques: [...g.character.techniques, t] } } });
  await saveGame(AUTOSAVE_SLOT);
  return [];
}
export async function removeTechnique(id: number) {
  const g = app.game; if (!g) return;
  setApp({ game: { ...g, character: { ...g.character, techniques: g.character.techniques.filter(t => t.id !== id) } } });
  await saveGame(AUTOSAVE_SLOT);
}

// ---------- Historia ----------
/** Aplica una decisión del prólogo (el motor tira y valida) y autoguarda. */
export async function storyChoose(choiceId: string) {
  const g = app.game; if (!g) return;
  setApp({ game: choose(g, choiceId) });
  await saveGame(AUTOSAVE_SLOT);
}
export async function storyFight(actionId: string) {
  const g = app.game; if (!g) return;
  setApp({ game: fightAct(g, actionId) });
  await saveGame(AUTOSAVE_SLOT);
}

/** Acción escrita por el jugador: el narrador la interpreta, el motor la valida y la resuelve. */
export async function storyFree(text: string, signal?: AbortSignal): Promise<{ ok: boolean; message?: string; source?: 'claude' | 'local' }> {
  const g = app.game; if (!g || !text.trim()) return { ok: false };
  try {
    const r = await interpret(g, text.trim(), signal);
    if (app.game !== g) return { ok: false, message: 'La partida cambió mientras se pensaba la acción. Vuelve a escribirla.' };
    setApp({ game: applyFree(g, r.it, text.trim()) });
    await saveGame(AUTOSAVE_SLOT);
    return { ok: r.it.tipo !== 'imposible', message: r.warning, source: r.source };
  } catch (e) {
    if ((e as Error).name === 'AbortError') return { ok: false };
    return { ok: false, message: `No se pudo resolver la acción: ${(e as Error).message}` };
  }
}
