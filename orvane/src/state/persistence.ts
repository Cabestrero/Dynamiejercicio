// Persistencia: exportación/importación JSON y almacenes de guardado.
// Cada guardado se VERIFICA leyéndolo de vuelta; si falla, se informa del error (nunca se simula).
import { SAVE_VERSION, type CampaignState } from './types';
import { START_BESTIARY, START_CODEX, START_REGION } from '../data/world';

const FORMAT = 'orvane-save';

export function exportCampaign(s: CampaignState): string {
  return JSON.stringify({ format: FORMAT, version: SAVE_VERSION, savedAt: new Date().toISOString(), state: s }, null, 1);
}

const REQUIRED: [keyof CampaignState, string][] = [
  ['version', 'number'], ['id', 'string'], ['rng', 'object'], ['character', 'object'], ['bonds', 'object'],
  ['knowledge', 'object'], ['inventory', 'object'], ['chapter', 'object'], ['nextId', 'number'],
];

export function migrate(state: CampaignState): CampaignState {
  // v1 es la versión actual. Futuras migraciones: if (state.version < 2) {...}
  state.character.wounds ??= [];
  // Partidas creadas antes de armas, técnicas y lazos
  state.character.weapon ??= { family: 'espada', material: 'comun', mastery: 1, cracks: 0 };
  state.character.arrows ??= 0; state.character.techniques ??= []; state.character.lazos ??= [];
  // Partidas creadas antes del desbloqueo progresivo y del mundo
  state.unlocks ??= [`arma:${state.character.weapon.family}`]; state.unlockLog ??= [];
  state.codex ??= [...(START_CODEX[state.character.origin] ?? [])]; state.visited ??= [START_REGION[state.character.origin] ?? 'aurelia'];
  state.bestiary ??= { ...(START_BESTIARY[state.character.origin] ?? {}) };
  return state;
}

export function importCampaign(text: string): CampaignState {
  let raw: unknown;
  try { raw = JSON.parse(text); } catch { throw new Error('El archivo no es JSON válido.'); }
  const env = raw as { format?: string; version?: number; state?: unknown };
  const st = (env && env.format === FORMAT ? env.state : raw) as Record<string, unknown>;
  if (!st || typeof st !== 'object') throw new Error('No parece una partida de Orvane.');
  for (const [k, t] of REQUIRED) if (typeof st[k] !== t) throw new Error(`Partida inválida: falta o es incorrecto "${k}".`);
  if ((st.version as number) > SAVE_VERSION) throw new Error('La partida es de una versión más nueva del juego.');
  const c = st.character as Record<string, unknown>;
  if (typeof c.name !== 'string' || typeof c.hp !== 'number' || typeof c.attributes !== 'object') throw new Error('Personaje inválido.');
  return migrate(st as unknown as CampaignState);
}

// ---------------- Almacenes ----------------
export interface SlotInfo { slot: string; name: string; origin: string; savedAt: string }
export interface SaveStore {
  kind: 'claude-db' | 'localStorage' | 'memoria';
  label: string;
  persistent: boolean;
  list(): Promise<SlotInfo[]>;
  save(slot: string, s: CampaignState): Promise<void>;
  load(slot: string): Promise<CampaignState | null>;
  remove(slot: string): Promise<void>;
}

const info = (slot: string, s: CampaignState): SlotInfo => ({ slot, name: s.character.name, origin: s.character.origin, savedAt: s.updatedAt });

class LocalStore implements SaveStore {
  kind = 'localStorage' as const; label = 'Navegador (localStorage)'; persistent = true;
  private key = (slot: string) => `orvane:save:${slot}`;
  async list() {
    const out: SlotInfo[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)!;
      if (!k.startsWith('orvane:save:')) continue;
      try { out.push(info(k.slice(12), importCampaign(localStorage.getItem(k)!))); } catch { /* ignorar corruptos */ }
    }
    return out.sort((a, b) => b.savedAt.localeCompare(a.savedAt));
  }
  async save(slot: string, s: CampaignState) {
    const text = exportCampaign(s);
    localStorage.setItem(this.key(slot), text);
    if (localStorage.getItem(this.key(slot)) !== text) throw new Error('La verificación del guardado falló.');
  }
  async load(slot: string) { const t = localStorage.getItem(this.key(slot)); return t ? importCampaign(t) : null; }
  async remove(slot: string) { localStorage.removeItem(this.key(slot)); }
}

class MemoryStore implements SaveStore {
  kind = 'memoria' as const; label = 'Memoria temporal (se pierde al cerrar)'; persistent = false;
  private m = new Map<string, string>();
  async list() { return [...this.m.entries()].map(([k, v]) => info(k, importCampaign(v))); }
  async save(slot: string, s: CampaignState) { this.m.set(slot, exportCampaign(s)); }
  async load(slot: string) { const t = this.m.get(slot); return t ? importCampaign(t) : null; }
  async remove(slot: string) { this.m.delete(slot); }
}

// --- Almacén de artefacto de Claude (capacidad "db"): datos privados por usuario ---
interface DbDoc { get(): Promise<{ exists?: boolean; data?: () => Record<string, unknown> } | Record<string, unknown> | null>; set(v: Record<string, unknown>): Promise<unknown>; delete(): Promise<unknown> }
interface DbApi { doc(path: string): DbDoc; collection(path: string): { get(): Promise<unknown> } }
declare global { interface Window { claude?: { use(name: string): Promise<unknown> } } }

function docData(snap: unknown): Record<string, unknown> | null {
  if (!snap) return null;
  const s = snap as { exists?: boolean | (() => boolean); data?: unknown };
  if (typeof s.data === 'function') { const ex = typeof s.exists === 'function' ? s.exists() : s.exists; return ex === false ? null : (s.data as () => Record<string, unknown>)() ?? null; }
  if (s.data && typeof s.data === 'object') return s.data as Record<string, unknown>;
  return snap as Record<string, unknown>;
}
function collectionDocs(snap: unknown): { id: string; data: Record<string, unknown> }[] {
  const s = snap as { docs?: unknown[] } | unknown[];
  const arr = Array.isArray(s) ? s : (s as { docs?: unknown[] })?.docs ?? [];
  return arr.map(d => { const x = d as { id?: string; data?: unknown }; return { id: x.id ?? '', data: (typeof x.data === 'function' ? (x.data as () => Record<string, unknown>)() : x.data ?? x) as Record<string, unknown> }; });
}

class ClaudeDbStore implements SaveStore {
  kind = 'claude-db' as const; label = 'Claude (almacenamiento del artefacto, privado)'; persistent = true;
  constructor(private db: DbApi, private uid: string) {}
  // data/users/<uid> es una colección privada del usuario; cada partida es un documento "save-<ranura>".
  private path = (slot: string) => `data/users/${this.uid}/save-${slot}`;
  async probe() {
    const d = this.db.doc(`data/users/${this.uid}/probe`); const t = new Date().toISOString();
    await d.set({ t }); const back = docData(await d.get());
    if (!back || back.t !== t) throw new Error('probe');
  }
  async list() {
    const snap = await this.db.collection(`data/users/${this.uid}`).get();
    return collectionDocs(snap).filter(d => String(d.data.slot ?? '') !== '' && d.data.json).flatMap(d => { try { return [info(String(d.data.slot), importCampaign(String(d.data.json)))]; } catch { return []; } })
      .sort((a, b) => b.savedAt.localeCompare(a.savedAt));
  }
  async save(slot: string, s: CampaignState) {
    const json = exportCampaign(s);
    await this.db.doc(this.path(slot)).set({ slot, json, savedAt: s.updatedAt });
    const back = docData(await this.db.doc(this.path(slot)).get());
    if (!back || back.savedAt !== s.updatedAt) throw new Error('La verificación del guardado en Claude falló.');
  }
  async load(slot: string) { const d = docData(await this.db.doc(this.path(slot)).get()); return d?.json ? importCampaign(String(d.json)) : null; }
  async remove(slot: string) { await this.db.doc(this.path(slot)).delete(); }
}

function localStorageWorks(): boolean {
  try { const k = '__orvane_probe'; localStorage.setItem(k, '1'); const ok = localStorage.getItem(k) === '1'; localStorage.removeItem(k); return ok; } catch { return false; }
}

/** Elige el mejor almacén disponible: Claude db → localStorage → memoria. */
export async function detectStore(): Promise<SaveStore> {
  try {
    if (typeof window !== 'undefined' && window.claude?.use) {
      const timeout = new Promise<null>(r => setTimeout(() => r(null), 6000));
      const db = await Promise.race([window.claude.use('db'), timeout]) as DbApi | null;
      const user = await Promise.race([window.claude.use('user'), timeout]) as { id(): Promise<string> } | null;
      if (db && user) { const uid = await user.id(); if (uid) { const st = new ClaudeDbStore(db, uid); await Promise.race([st.probe(), new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 8000))]); return st; } }
    }
  } catch { /* sigue con el siguiente */ }
  if (typeof window !== 'undefined' && localStorageWorks()) return new LocalStore();
  return new MemoryStore();
}

export const AUTOSAVE_SLOT = 'auto';
