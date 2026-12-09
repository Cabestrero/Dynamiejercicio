// Estado global de la aplicación (sin librerías): un objeto + suscriptores.
import { useSyncExternalStore } from 'react';
import { createCharacter, upgradeAttributes, type CreationInput } from '../engine/character';
import { validateTechnique, type TechniqueDesign, type TechniqueState } from '../engine/technique';
import { newSeed } from '../engine/rng';
import { START_BESTIARY, START_CODEX, START_REGION } from '../data/world';
import { has } from '../engine/progress';
import { beginStory, choose, fightAct } from '../engine/story';
import { applyFree } from '../engine/free';
import { interpret } from '../narrative/director';
import { START_MONEY } from '../data/shops';
import { applyResponse, beginLibre, delve, shopBuy, shopSell, travel, beginNextAct, endLibre, libreFight, needsWorldTurn, rollPending } from '../engine/libre';
import { askFightMove, askFollowup, askPlayer, askWorld, needsSummary, summarize } from '../narrative/libreDirector';
import { campaignFromDraft, type Draft } from '../engine/backstory';
import { SAVE_VERSION, type CampaignState } from './types';
import { AUTOSAVE_SLOT, detectStore, exportCampaign, importCampaign, type SaveStore, type SlotInfo } from './persistence';

export type View = 'titulo' | 'creacion' | 'historia' | 'ficha' | 'inventario' | 'comercio' | 'misiones' | 'companeros' | 'mundo' | 'diario' | 'ajustes';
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
  const game = newCampaign(input);
  setApp({ game, view: 'historia' });
  await saveGame(AUTOSAVE_SLOT);
}

/** Mundo abierto: empieza con la ficha escrita a partir del trasfondo. */
export async function startFromDraft(draft: Draft, seed: number) {
  const game = campaignFromDraft(draft, seed);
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
  if (game) setApp({ game: resume(game), view: 'historia' });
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
  setApp({ game: resume(game), view: 'historia' });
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

// ---------- Modo de juego ----------
/** Partidas antiguas: si ya había historia guiada, sigue siendo guiada. */
function resume(g: CampaignState): CampaignState {
  const up = upgradeAttributes(g.character.attributes);
  if (up) g = { ...g, character: { ...g.character, attributes: up } };
  // Mundo abierto anterior a la Llamada: empieza ahora, con lo que te movía como misión personal.
  if (g.chapter.id === 'mundo' && g.money == null) g = { ...g, money: START_MONEY };
  if (g.chapter.id === 'mundo' && !g.threat) g = { ...g, threat: { level: 0, stage: 0, clues: [] }, companions: g.companions ?? [],
    quests: g.quests ?? (g.hilo ? [{ id: 'personal', kind: 'personal', title: g.hilo, status: 'activa', steps: [
      { text: 'Averigua por dónde empezar: alguien sabe algo', done: false }, { text: 'Sigue la pista hasta donde lleve', done: false }, { text: 'Consigue lo que te mueve', done: false }] }] : []) };
  if (g.storyMode === 'libre') return g;
  if (g.story) return { ...g, storyMode: 'guiado' };
  return g;
}
export async function chooseMode(mode: 'guiado' | 'libre') {
  const g = app.game; if (!g) return;
  setApp({ game: mode === 'libre' ? beginLibre(g) : { ...beginStory(g), storyMode: 'guiado' } });
  await saveGame(AUTOSAVE_SLOT);
}

// ---------- Narrador libre ----------
export type LibreBusy = null | 'narrador' | 'dado' | 'mundo' | 'resumen';
let libreBusy: LibreBusy = null;
let libreError: string | null = null;
let lastFailed: { kind: 'player'; text: string } | { kind: 'world' } | null = null;
const lsubs = new Set<() => void>();
const lemit = () => lsubs.forEach(f => f());
export function useLibreStatus(): { busy: LibreBusy; error: string | null; canRetry: boolean } {
  return useSyncExternalStore(f => { lsubs.add(f); return () => lsubs.delete(f); }, () => libreStatusSnap);
}
let libreStatusSnap: { busy: LibreBusy; error: string | null; canRetry: boolean } = { busy: null, error: null, canRetry: false };
function setLibre(b: LibreBusy, e: string | null = libreError) { libreBusy = b; libreError = e; libreStatusSnap = { busy: b, error: e, canRetry: !!lastFailed }; lemit(); }

/** Aplica el estado nuevo solo si nadie cambió la partida mientras se pensaba. */
function commit(before: CampaignState, after: CampaignState): boolean {
  if (app.game !== before) return false;
  setApp({ game: after }); return true;
}

/** El jugador escribe qué hace. El narrador responde; si pide prueba, el motor tira y el narrador cuenta el desenlace. */
export async function librePlay(text: string): Promise<boolean> {
  const g = app.game; const t = text.trim();
  if (!g?.libre || !t || libreBusy) return false;
  setLibre('narrador', null); lastFailed = null;
  try {
    const r = await askPlayer(g, t);
    let s = applyResponse(g, r, { playerText: t });
    if (!commit(g, s)) return false;
    if (s.libre!.pending) s = await resolveCheck(s);
    await afterTurn();
    return true;
  } catch (e) {
    lastFailed = { kind: 'player', text: t };
    setLibre(null, `El narrador no respondió: ${(e as Error).message}`);
    return false;
  } finally { if (libreBusy) setLibre(null); }
}

async function resolveCheck(s: CampaignState): Promise<CampaignState> {
  setLibre('dado');
  const r = rollPending(s);
  if (!commit(s, r.s)) return s;
  await new Promise(res => setTimeout(res, 900)); // que se vea el dado antes del desenlace
  setLibre('narrador');
  const cur = app.game!;
  const resp = await askFollowup(cur, r.playerText, r.roll, r.check.dc, r.reason);
  const next = applyResponse(cur, { ...resp, prueba: null }, { check: r.check });
  commit(cur, next);
  return next;
}

/** Después de cada turno: si el mundo tiene algo que contar (un suceso, el final de un combate), lo cuenta. */
async function afterTurn() {
  for (let guard = 0; guard < 2; guard++) {
    const g = app.game;
    if (!g || !needsWorldTurn(g)) break;
    setLibre('mundo');
    try {
      const r = await askWorld(g);
      let s = applyResponse(g, r, {});
      if (!commit(g, s)) break;
      if (s.libre!.pending) s = await resolveCheck(s);
    } catch (e) {
      lastFailed = { kind: 'world' };
      setLibre(null, `El narrador no pudo contar lo que pasa: ${(e as Error).message}`);
      await saveGame(AUTOSAVE_SLOT);
      return;
    }
  }
  await saveGame(AUTOSAVE_SLOT);
  const g = app.game;
  if (g && needsSummary(g)) {
    try {
      const r = await summarize(g);
      if (r && app.game === g) setApp({ game: { ...g, libre: { ...g.libre!, summary: r.summary, summarizedUpTo: r.upTo } } });
    } catch { /* el resumen puede esperar */ }
  }
}

export async function libreRetry() {
  const f = lastFailed; if (!f || libreBusy) return;
  lastFailed = null;
  if (f.kind === 'player') await librePlay(f.text);
  else { setLibre(null, null); await afterTurn(); setLibre(null); }
}

/** Una ronda del combate del modo libre (las acciones son las mismas que en el guiado). */
export async function libreFightAct(actionId: string) {
  const g = app.game; if (!g?.libre?.fight || libreBusy) return;
  setApp({ game: libreFight(g, actionId) });
  await afterFight();
}
/** En combate también se puede escribir: Claude lo convierte en una acción o una maniobra y el motor la resuelve. */
export async function libreFightFree(text: string): Promise<string | null> {
  const g = app.game; const t = text.trim();
  if (!g?.libre?.fight || !t || libreBusy) return null;
  setLibre('narrador', null);
  try {
    const it = await askFightMove(g, t);
    if (app.game !== g) return null;
    const said = `«${t.slice(0, 200)}»`;
    if (it.tipo === 'imposible') { setLibre(null); return it.texto.join(' '); }
    if (it.tipo === 'opcion') setApp({ game: libreFight(g, it.id, { intro: [said, ...it.texto] }) });
    else if (it.tipo === 'maniobra') setApp({ game: libreFight(g, 'maniobra', { intro: [said], maneuver: it }) });
    setLibre(null);
    await afterFight();
    return null;
  } catch (e) { setLibre(null, `No se pudo resolver: ${(e as Error).message}`); return null; }
}
async function afterFight() {
  await saveGame(AUTOSAVE_SLOT);
  if (!app.game!.libre!.fight) { await afterTurn(); setLibre(null); }
}

/** Mundo abierto: viajar a un lugar del mapa. El motor resuelve el viaje y el narrador cuenta la llegada. */
export async function libreTravel(dest: string): Promise<string | null> {
  const g = app.game; if (!g?.libre || libreBusy) return null;
  try { setApp({ game: travel(g, dest), view: 'historia' }); } catch (e) { return (e as Error).message; }
  window.scrollTo?.(0, 0);
  await afterFight();
  return null;
}

/** Tiendas: comprar y vender lo resuelve el motor al momento. Devuelve el error, si lo hay. */
export async function buyOffer(shopId: string, offerId: string): Promise<string | null> {
  const g = app.game; if (!g?.libre || libreBusy) return null;
  try { setApp({ game: shopBuy(g, shopId, offerId) }); } catch (e) { return (e as Error).message; }
  await saveGame(AUTOSAVE_SLOT); return null;
}
export async function sellItem(item: string): Promise<string | null> {
  const g = app.game; if (!g?.libre || libreBusy) return null;
  try { setApp({ game: shopSell(g, item) }); } catch (e) { return (e as Error).message; }
  await saveGame(AUTOSAVE_SLOT); return null;
}

/** Mazmorra: bajar al siguiente piso (empieza un combate). */
export async function libreDelve(): Promise<string | null> {
  const g = app.game; if (!g?.libre || libreBusy) return null;
  try { setApp({ game: delve(g), view: 'historia' }); } catch (e) { return (e as Error).message; }
  window.scrollTo?.(0, 0);
  await saveGame(AUTOSAVE_SLOT);
  return null;
}
export async function libreLeaveDelve() {
  const g = app.game; if (!g?.delve) return;
  setApp({ game: { ...g, delve: undefined } }); await saveGame(AUTOSAVE_SLOT);
}

/** Del prólogo cerrado al Acto I. */
export async function continueAct() {
  const g = app.game; if (!g || libreBusy) return;
  setApp({ game: beginNextAct(g) });
  window.scrollTo?.(0, 0);
  await saveGame(AUTOSAVE_SLOT);
}

/** Mundo abierto: tras el desenlace de la Llamada, el mundo sigue y se puede seguir jugando. */
export async function libreKeepPlaying() {
  const g = app.game; if (!g?.libre?.ended) return;
  const n = structuredClone(g); delete n.libre!.ended;
  setApp({ game: n }); await saveGame(AUTOSAVE_SLOT);
}

export async function libreEnd() {
  const g = app.game; if (!g) return;
  setApp({ game: endLibre(g) });
  await saveGame(AUTOSAVE_SLOT);
}
