// Acciones libres: el jugador escribe lo que hace, un narrador (Claude o el intérprete local) propone
// cómo se resuelve, y el MOTOR valida esa propuesta, tira los dados y aplica solo efectos permitidos.
// El narrador nunca decide un resultado: escribe el texto de éxito y el de fallo; el dado elige.
import { ATTRIBUTES, SKILLS, type AttrId, type SkillId } from '../data/creation';
import type { CampaignState } from '../state/types';
import { rollCheck } from './dice';
import { Rng } from './rng';
import { applyEffects, choicesFor, choose, currentNode, fightAct, fightActions } from './story';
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

export type Interpretation =
  | { tipo: 'opcion'; id: string; texto: string[] }
  | { tipo: 'accion'; resumen: string; prueba?: FreeCheck; exito: { texto: string[]; efectos: FreeEffect[] }; fallo: { texto: string[]; efectos: FreeEffect[] } }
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
  onlyChoices: boolean;
  grants: FreeGrant[];
  left: number;
  hint?: string;
  reason?: string;
}

const specOf = (node: StoryNode): FreeSpec => node.libre ?? {};
const usedHere = (s: S, node: StoryNode) => Number(s.story?.flags[`libre:${node.id}`] ?? 0);

/** Qué admite la escena actual. La interfaz y el narrador lo leen; el motor lo vuelve a comprobar al aplicar. */
export function freeContext(s: S): FreeContext {
  const node = currentNode(s);
  if (!node || node.end) return { mode: null, onlyChoices: true, grants: [], left: 0, reason: 'Aquí ya no hay nada que hacer.' };
  if (node.fight && s.story?.fight) return { mode: 'combate', onlyChoices: false, grants: [], left: Infinity, hint: 'En combate, una acción libre ocupa tu turno.' };
  const sp = specOf(node);
  const max = sp.max ?? DEFAULT_MAX;
  const left = Math.max(0, max - usedHere(s, node));
  const allowed = !sp.onlyChoices && left > 0 && (!sp.when || sp.when(s));
  return {
    mode: 'historia', onlyChoices: !allowed, left: allowed ? left : 0, hint: sp.hint,
    grants: allowed ? (sp.grants?.(s) ?? []) : [],
    reason: sp.onlyChoices ? 'Este momento se decide entre las opciones: lo que escribas se interpretará como una de ellas.'
      : left === 0 || (sp.when && !sp.when(s)) ? 'Aquí ya no puedes hacer nada más por tu cuenta: lo que escribas se interpretará como una de las opciones.' : undefined,
  };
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
    if (ctx.mode !== 'historia' || ctx.onlyChoices) throw new Error(ctx.reason ?? 'Aquí no se puede hacer una acción libre.');
    const grantIds = new Set(ctx.grants.map(g => g.id));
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
    const ex = (r.exito ?? {}) as Record<string, unknown>, fa = (r.fallo ?? {}) as Record<string, unknown>;
    const prueba = check(r.prueba, false);
    const exito = { texto: texts(ex.texto), efectos: effects(ex.efectos) };
    if (!exito.texto.length) throw new Error('El narrador no escribió qué pasa.');
    const fallo = prueba ? { texto: texts(fa.texto).length ? texts(fa.texto) : ['No sale como esperabas.'], efectos: effects(fa.efectos).filter(e => e.t !== 'pista') } : { texto: [], efectos: [] };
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
  if (ctx.mode !== 'historia' || ctx.onlyChoices) throw new Error(ctx.reason ?? 'Aquí no se puede hacer una acción libre.');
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
  // Las pistas se resuelven contra la escena ANTES de pagar el coste (el coste puede cerrar la escena).
  const fx = toEffects(n, branch.efectos);
  n = applyEffects(n, [...(val(specOf(node).cost, n) ?? []), { t: 'add', key: `libre:${node.id}`, by: 1 }, ...fx], events);
  n.story!.log.push({ node: node.id, choice: said, result: branch.texto, events });
  return remember(n, node.id, playerText, it.resumen + (it.prueba ? (ok ? ' (salió bien)' : ' (salió mal)') : ''));
}

function remember(s: S, node: string, text: string, summary: string): S {
  s.story!.libres = [...(s.story!.libres ?? []), { node, text: text.slice(0, 280), summary: summary.slice(0, 200) }].slice(-20);
  return s;
}
