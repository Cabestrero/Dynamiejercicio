// Almacén de la aplicación: estado de campaña + estado de interfaz. Orquesta los turnos con el DM
// y el guardado automático (verificado).
import { useSyncExternalStore } from 'react';
import type { CampaignState } from './types';
import { GameAction, reduce } from './game';
import { AUTOSAVE_SLOT, detectStore, SaveStore } from './persistence';
import { needsSummary, summarize } from '../narrative/memory';
import { DEFAULT_SETTINGS, dmFollowup, dmTurn, DmSettings, resolveProvider } from '../narrative/providers';

export type View = 'juego' | 'personaje' | 'mundo' | 'inventario' | 'misiones' | 'diario' | 'compañeros' | 'combate' | 'config';

export interface AppState {
  game: CampaignState | null;
  view: View;
  busy: string | null;
  saveStore: SaveStore | null;
  saveStatus: { ok: boolean; text: string; at?: string } | null;
  settings: DmSettings;
  activeProvider: string;
  toast: string | null;
}

const SETTINGS_KEY = 'aethoria:settings';
function loadSettings(): DmSettings {
  try { const t = localStorage.getItem(SETTINGS_KEY); if (t) return { ...DEFAULT_SETTINGS, ...JSON.parse(t) }; } catch { /* sin almacenamiento */ }
  return { ...DEFAULT_SETTINGS };
}

let state: AppState = { game: null, view: 'juego', busy: null, saveStore: null, saveStatus: null, settings: loadSettings(), activeProvider: '…', toast: null };
const listeners = new Set<() => void>();
const emit = () => listeners.forEach(l => l());
export const getState = () => state;
export function setApp(patch: Partial<AppState>) { state = { ...state, ...patch }; emit(); }
export function useApp<T>(sel: (s: AppState) => T): T {
  return useSyncExternalStore(cb => { listeners.add(cb); return () => listeners.delete(cb); }, () => sel(state));
}

let saveTimer: ReturnType<typeof setTimeout> | null = null;
export function dispatch(action: GameAction) {
  if (!state.game) return;
  const next = reduce(state.game, action);
  setApp({ game: next, view: next.combat && !state.game.combat ? 'combate' : state.view });
  scheduleAutosave();
}
export function setGame(g: CampaignState | null) { setApp({ game: g, view: 'juego' }); if (g) scheduleAutosave(true); }

function scheduleAutosave(now = false) {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { void saveTo(AUTOSAVE_SLOT, true); }, now ? 50 : 1200);
}

export async function saveTo(slot: string, auto = false) {
  const { game, saveStore } = state;
  if (!game || !saveStore) return;
  try {
    await saveStore.save(slot, game);
    setApp({ saveStatus: { ok: true, text: `${auto ? 'Autoguardado' : 'Guardado en «' + slot + '»'} (${saveStore.persistent ? saveStore.label : 'NO persistente: ' + saveStore.label})`, at: new Date().toLocaleTimeString() } });
  } catch (e) {
    setApp({ saveStatus: { ok: false, text: `Error al guardar: ${(e as Error).message}`, at: new Date().toLocaleTimeString() } });
  }
}

export async function initApp() {
  const store = await detectStore();
  setApp({ saveStore: store });
  setApp({ activeProvider: await resolveProvider(state.settings) });
  try { const g = await store.load(AUTOSAVE_SLOT); if (g) setApp({ game: g, saveStatus: { ok: true, text: `Partida cargada desde ${store.label}` } }); }
  catch (e) { setApp({ saveStatus: { ok: false, text: `No se pudo cargar el autoguardado: ${(e as Error).message}` } }); }
}

export function updateSettings(patch: Partial<DmSettings>) {
  const settings = { ...state.settings, ...patch };
  setApp({ settings });
  try {
    const toStore = settings.rememberKey ? settings : { ...settings, apiKey: '' };
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(toStore));
  } catch { /* sin almacenamiento: los ajustes duran esta sesión */ }
  void resolveProvider(settings).then(p => setApp({ activeProvider: p }));
}

/** Turno narrativo completo: acción libre → DM → (prueba del motor → desenlace del DM). */
export async function playerTurn(text: string) {
  if (!state.game || state.busy) return;
  const action = text.trim(); if (!action) return;
  dispatch({ type: 'player-say', text: action });
  setApp({ busy: 'El Dungeon Master piensa…' });
  try {
    const r1 = await dmTurn(state.game!, action, state.settings);
    if (r1.warning) dispatch({ type: 'dm-error', message: r1.warning });
    dispatch({ type: 'dm-response', response: r1.response, followup: false, playerAction: action, source: r1.source });
    const g = state.game!;
    if (g.pendingCheck) {
      setApp({ busy: 'Los dados ruedan…' });
      dispatch({ type: 'request-check', request: g.pendingCheck });
      setApp({ busy: 'El Dungeon Master narra el desenlace…' });
      // El desenlace se pide en paralelo, pero no se muestra antes de que el dado termine de rodar.
      const [r2] = await Promise.all([dmFollowup(state.game!, action, state.settings), new Promise(r => setTimeout(r, 1300))]);
      if (r2.warning) dispatch({ type: 'dm-error', message: r2.warning });
      dispatch({ type: 'dm-response', response: r2.response, followup: true, playerAction: action, source: r2.source });
    }
    setApp({ activeProvider: r1.source });
    void maybeSummarize();
  } catch (e) {
    dispatch({ type: 'dm-error', message: `Error del DM: ${(e as Error).message}` });
  } finally { setApp({ busy: null }); }
}

let summarizing = false;
/** Resumen en segundo plano: no bloquea el juego. Si falla, se reintenta en el siguiente turno. */
export async function maybeSummarize(force = false) {
  const g = state.game;
  if (!g || summarizing || (!force && !needsSummary(g))) return;
  summarizing = true;
  try {
    const r = await summarize(g, state.settings);
    if (r) dispatch({ type: 'memory-update', ...r });
  } catch { /* se reintentará */ } finally { summarizing = false; }
}
