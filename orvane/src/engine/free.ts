// Acciones libres: el jugador escribe lo que hace, un narrador (Claude o el intérprete local) propone
// cómo se resuelve, y el MOTOR valida esa propuesta, tira los dados y aplica solo efectos permitidos.
// El narrador nunca decide un resultado: escribe el texto de éxito y el de fallo; el dado elige.
import { ATTRIBUTES, SKILLS, type AttrId, type SkillId } from '../data/creation';
import type { CampaignState } from '../state/types';
import { rollCheck } from './dice';
import { Rng } from './rng';
import { applyChoice, applyEffects, choicesFor, choose, currentNode, fightAct, fightActions } from './story';
import type { Effect, FreeGrant, FreeSpec, StoryEvent, StoryNode } from './storyTypes';

type S = CampaignState;

export type FreeEffect =
  | { t: 'pista'; id: string }
  | { t: 'vinculo'; npc: string; delta: number }
  | { t: 'saber'; text: string }
  | { t: 'objeto'; text: string }
  | { t: 'vida'; delta: number };

export interface FreeCheck { attr: AttrId; skill?: SkillId; dc: number }
export type Maneuver = 'ventaja' | 'aturdir' | 'dano' | 'defensa';

/** Hacia dónde lleva la acción: una salida de la escena (sus consecuencias reales) con el resultado que corresponda. */
export interface FreeNext { opcion: string; resultado?: boolean }
export interface FreeBranch { texto: string[]; efectos: FreeEffect[]; sigue?: FreeNext }
export type Interpretation =
  | { tipo: 'opcion'; id: string; texto: string[] }
  | { tipo: 'accion'; resumen: string; prueba?: FreeCheck; exito: FreeBranch; fallo: FreeBranch }
  | { tipo: 'maniobra'; resumen: string; prueba: FreeCheck; efecto: Maneuver; exito: string; fallo: string }
  | { tipo: 'imposible'; texto: string[] };

export const MANEUVERS: Record<Maneuver, string> = {
  ventaja: 'atacas con ventaja este turno',
  aturdir: 'el Hueco más cercano no ataca esta ronda',
  dano: 'el Hueco más cercano recibe 1d6 de daño sin tirada de ataque',
  defensa: '+4 de Defensa esta ronda',
};

const DEFAULT_MAX = 2;
const val = <T,>(x: T | ((s: S) => T) | undefined, s: S): T | undefined => (typeof x === 'function' ? (x as (s: S) => T)(s) : x);
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.round(v)));

export interface FreeContext {
  /** 'historia', 'combate' o null si aquí no se puede escribir nada. */
  mode: 'historia' | 'combate' | null;
  /** Si se puede actuar sin avanzar (quedándose en la escena). */
  canStay: boolean;
  /** Toda acción debe acabar en una salida de la escena. */
  mustAdvance: boolean;
  /** Salidas disponibles (las opciones de la escena): por ahí avanza la historia. */
  exits: { id: string; text: string }[];
  grants: FreeGrant[];
  /** Acciones sin avanzar que quedan aquí. */
  left: number;
  hint?: string;
}

const specOf = (node: StoryNode): FreeSpec => node.libre ?? {};
const usedHere = (s: S, node: StoryNode) => Number(s.story?.flags[`libre:${node.id}`] ?? 0);

/** Qué admite la escena actual. La interfaz y el narrador lo leen; el motor lo vuelve a comprobar al aplicar. */
export function freeContext(s: S): FreeContext {
  const none: FreeContext = { mode: null, canStay: false, mustAdvance: true, exits: [], grants: [], left: 0 };
  if (s.storyMode === 'libre') return s.libre?.fight ? { ...none, mode: 'combate', canStay: true, mustAdvance: false, left: Infinity } : none;
  const node = currentNode(s);
  if (!node || node.end) return none;
  if (node.fight && s.story?.fight) return { ...none, mode: 'combate', canStay: true, mustAdvance: false, left: Infinity, hint: 'En combate, una acción libre ocupa tu turno.' };
  const sp = specOf(node);
  const max = sp.max ?? DEFAULT_MAX;
  const left = Math.max(0, max - usedHere(s, node));
  const canStay = !sp.mustAdvance && left > 0 && (!sp.when || sp.when(s));
  const exits = choicesFor(s).map(c => ({ id: c.id, text: c.text }));
  return { mode: 'historia', canStay, mustAdvance: !canStay, exits, left: canStay ? left : 0, hint: sp.hint, grants: sp.grants?.(s) ?? [] };
}

/** Convierte lo que propone el narrador en algo que el motor acepta, o lanza un error explicando qué no vale. */
export function sanitize(s: S, raw: unknown): Interpretation {
  const r = (raw ?? {}) as Record<string, unknown>;
  const ctx = freeContext(s);
  const texts = (x: unknown, n = 4) => (Array.isArray(x) ? x : typeof x === 'string' ? [x] : []).filter((t): t is string => typeof t === 'string' && t.trim() !== '').map(t => t.trim().slice(0, 600)).slice(0, n);
  const tipo = r.tipo;

  if (tipo === 'imposible') return { tipo, texto: texts(r.texto).length ? texts(r.texto) : ['Eso no puedes hacerlo aquí.'] };

  if (tipo === 'opcion') {
    const id = String(r.id ?? '');
    const ok = ctx.mode === 'combate' ? fightActions(s).some(a => a.id === id && !a.disabled) : choicesFor(s).some(c => c.id === id);
    if (!ok) throw new Error(`El narrador eligió una opción que no está disponible (${id}).`);
    return { tipo, id, texto: texts(r.texto, 2) };
  }

  const check = (x: unknown, required: boolean): FreeCheck | undefined => {
    if (!x || typeof x !== 'object') { if (required) throw new Error('Falta la prueba.'); return undefined; }
    const p = x as Record<string, unknown>;
    const attr = String(p.attr ?? '') as AttrId;
    if (!ATTRIBUTES.some(a => a.id === attr)) throw new Error(`Atributo desconocido: ${attr}`);
    const skill = p.skill ? String(p.skill) as SkillId : undefined;
    if (skill && !SKILLS.some(k => k.id === skill)) throw new Error(`Habilidad desconocida: ${skill}`);
    return { attr, skill, dc: clamp(Number(p.dc) || 12, 8, 20) };
  };

  if (tipo === 'maniobra') {
    if (ctx.mode !== 'combate') throw new Error('Una maniobra solo tiene sentido en combate.');
    const efecto = String(r.efecto ?? '') as Maneuver;
    if (!(efecto in MANEUVERS)) throw new Error(`Maniobra desconocida: ${efecto}`);
    return { tipo, resumen: texts(r.resumen, 1)[0] ?? 'Maniobra', prueba: check(r.prueba, true)!, efecto, exito: texts(r.exito, 1)[0] ?? 'Sale bien.', fallo: texts(r.fallo, 1)[0] ?? 'No sale.' };
  }

  if (tipo === 'accion') {
    if (ctx.mode !== 'historia') throw new Error('Aquí no se puede hacer una acción libre.');
    const grantIds = new Set(ctx.grants.map(g => g.id));
    const exitIds = new Set(ctx.exits.map(e => e.id));
    const effects = (x: unknown): FreeEffect[] => {
      const out: FreeEffect[] = []; let pistas = 0, saber = 0, objeto = 0;
      for (const e of Array.isArray(x) ? x : []) {
        const o = (e ?? {}) as Record<string, unknown>;
        if (o.t === 'pista' && grantIds.has(String(o.id)) && pistas < 1) { out.push({ t: 'pista', id: String(o.id) }); pistas++; }
        else if (o.t === 'vinculo' && s.bonds.some(b => b.npc === o.npc && !b.fallen)) out.push({ t: 'vinculo', npc: String(o.npc), delta: clamp(Number(o.delta) || 0, -8, 8) });
        else if (o.t === 'saber' && typeof o.text === 'string' && saber < 1) { out.push({ t: 'saber', text: o.text.slice(0, 200) }); saber++; }
        else if (o.t === 'objeto' && typeof o.text === 'string' && objeto < 1) { out.push({ t: 'objeto', text: o.text.slice(0, 50) }); objeto++; }
        else if (o.t === 'vida') out.push({ t: 'vida', delta: clamp(Number(o.delta) || 0, -4, 2) });
      }
      return out;
    };
    const next = (x: unknown, ok: boolean): FreeNext | undefined => {
      if (!x) return undefined;
      const o = (typeof x === 'string' ? { opcion: x } : x) as Record<string, unknown>;
      const id = String(o.opcion ?? o.id ?? '');
      if (!exitIds.has(id)) throw new Error(`Salida desconocida: ${id}. Las salidas son: ${[...exitIds].join(', ')}`);
      return { opcion: id, resultado: typeof o.resultado === 'boolean' ? o.resultado : ok };
    };
    const ex = (r.exito ?? {}) as Record<string, unknown>, fa = (r.fallo ?? {}) as Record<string, unknown>;
    const prueba = check(r.prueba, false);
    const exito: FreeBranch = { texto: texts(ex.texto), efectos: effects(ex.efectos), sigue: next(ex.sigue, true) };
    if (!exito.texto.length) throw new Error('El narrador no escribió qué pasa.');
    const fallo: FreeBranch = prueba
      ? { texto: texts(fa.texto).length ? texts(fa.texto) : ['No sale como esperabas.'], efectos: effects(fa.efectos).filter(e => e.t !== 'pista'), sigue: next(fa.sigue, false) }
      : { texto: [], efectos: [] };
    const branches = prueba ? [exito, fallo] : [exito];
    if (!ctx.canStay && branches.some(b => !b.sigue)) throw new Error('Aquí la acción tiene que llevar a una de las salidas de la escena ("sigue"), salga bien o mal.');
    return { tipo, resumen: texts(r.resumen, 1)[0] ?? 'Acción libre', prueba, exito, fallo };
  }
  throw new Error('El narrador devolvió una respuesta sin tipo válido.');
}

function toEffects(s: S, fx: FreeEffect[]): Effect[] {
  const grants = freeContext(s).grants;
  return fx.map((e): Effect => {
    switch (e.t) {
      case 'pista': { const g = grants.find(x => x.id === e.id)!; return { t: 'flag', key: g.key, value: g.value }; }
      case 'vinculo': return { t: 'bond', npc: e.npc, delta: e.delta };
      case 'saber': return { t: 'know', text: e.text };
      case 'objeto': return { t: 'item', text: e.text };
      case 'vida': return { t: 'hp', delta: e.delta };
    }
  });
}

/** Aplica una interpretación ya saneada. Devuelve el estado nuevo (igual si era imposible). */
export function applyFree(s: S, it: Interpretation, playerText: string): S {
  const said = `«${playerText.trim().slice(0, 280)}»`;
  const node = currentNode(s);
  if (!node || !s.story) throw new Error('No hay historia en curso.');

  if (it.tipo === 'imposible') {
    const n = structuredClone(s);
    n.story!.log.push({ node: node.id, choice: said, result: it.texto, events: [] });
    return n;
  }

  if (it.tipo === 'opcion') {
    if (s.story.fight) return fightAct(s, it.id, { intro: [said, ...it.texto] });
    const before = s.story.log.length;
    const n = choose(s, it.id);
    const entry = n.story!.log[before];
    if (entry) { entry.choice = said; entry.result = [...it.texto, ...entry.result]; }
    return remember(n, node.id, playerText, choicesFor(s).find(c => c.id === it.id)?.text ?? it.id);
  }

  if (it.tipo === 'maniobra') return remember(fightAct(s, 'maniobra', { intro: [said], maneuver: it }), node.id, playerText, it.resumen);

  // Acción libre en la historia
  const ctx = freeContext(s);
  if (ctx.mode !== 'historia') throw new Error('Aquí no se puede hacer una acción libre.');
  let n: S = structuredClone(s);
  const events: StoryEvent[] = [];
  let ok = true;
  if (it.prueba) {
    const rng = new Rng(n.rng);
    const rec = rollCheck(rng, n.character, it.prueba);
    n.rng = rng.state(); ok = !!rec.success;
    n.story!.rolls = [...n.story!.rolls, rec].slice(-30);
    events.push({ kind: 'roll', text: rec.purpose, roll: rec, good: ok });
  }
  const branch = ok ? it.exito : it.fallo;
  const summary = it.resumen + (it.prueba ? (ok ? ' (salió bien)' : ' (salió mal)') : '');
  // Las pistas se resuelven contra la escena antes de moverse.
  const fx = toEffects(n, branch.efectos);
  if (branch.sigue) {
    // Avanza: las consecuencias reales de esa salida, con la narración y la tirada de la acción libre.
    const to = applyChoice(n, branch.sigue.opcion, { ok: branch.sigue.resultado ?? ok, label: said, result: branch.texto, extra: fx, events });
    return remember(to, node.id, playerText, `${summary} → ${ctx.exits.find(e => e.id === branch.sigue!.opcion)?.text ?? branch.sigue.opcion}`);
  }
  if (!ctx.canStay) throw new Error('Aquí la acción tiene que llevar a una de las salidas de la escena.');
  n = applyEffects(n, [...(val(specOf(node).cost, n) ?? []), { t: 'add', key: `libre:${node.id}`, by: 1 }, ...fx], events);
  n.story!.log.push({ node: node.id, choice: said, result: branch.texto, events });
  return remember(n, node.id, playerText, summary);
}

function remember(s: S, node: string, text: string, summary: string): S {
  s.story!.libres = [...(s.story!.libres ?? []), { node, text: text.slice(0, 280), summary: summary.slice(0, 200) }].slice(-20);
  return s;
}
