// Motor del modo narrador libre. El narrador (Claude) cuenta y PROPONE; este módulo valida cada propuesta
// contra la biblia del prólogo, tira los dados, mueve el reloj del mundo y aplica solo lo legal.
import { ATTRIBUTES, SKILLS, type AttrId, type SkillId } from '../data/creation';
import { actOf, bibleFor, bibleOf } from '../story/libres';
import type { CampaignState } from '../state/types';
import type { Bible, BibleEvent } from './bibleTypes';
import { rollCheck, type CheckSpec } from './dice';
import { FRANJAS, type ChronicleEntry, type LibreState } from './libreTypes';
import { Rng, type RollRecord } from './rng';
import { applyEffects, fightRound, newFight, type FightExtra } from './story';
import { openProposal } from './open';
import { companionAllies, threatTick } from './quests';
import { afterDelve, delveFight, fightSpoils, grantLoot } from './loot';
import { buy, sell } from './shop';
import { beastById } from '../data/beasts';
import { rarityOf, rarityById } from '../data/rarity';
import { checkXp, gainXp } from './sendas';
import { sendaOfSkill, type SendaId } from '../data/sendas';
import type { Effect, StoryEvent } from './storyTypes';

type S = CampaignState;

// ------------------------------------------------------------------ Protocolo

export type Proposal = { type: string; [k: string]: unknown };
export interface DmCheck { attr: AttrId; skill?: SkillId; dc: number; motivo: string; ventaja?: boolean; desventaja?: boolean; senda?: string }
export interface DmResponse { narracion: string; habla?: string; prueba: DmCheck | null; propuestas: Proposal[]; sugerencias: string[] }

/** Normaliza lo que devuelve el narrador (sin validar contra el mundo todavía). */
export function coerceDm(raw: unknown): DmResponse {
  const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const narracion = typeof o.narracion === 'string' ? o.narracion.trim().slice(0, 5000) : '';
  if (!narracion) throw new Error('Respuesta sin narración.');
  let prueba: DmCheck | null = null;
  if (o.prueba && typeof o.prueba === 'object') {
    const p = o.prueba as Record<string, unknown>;
    const attr = String(p.attr ?? '') as AttrId;
    if (!ATTRIBUTES.some(a => a.id === attr)) throw new Error(`Atributo desconocido en la prueba: ${attr}`);
    const skill = p.skill ? String(p.skill) as SkillId : undefined;
    if (skill && !SKILLS.some(k => k.id === skill)) throw new Error(`Habilidad desconocida en la prueba: ${skill}`);
    prueba = { attr, skill, dc: Math.max(5, Math.min(25, Math.round(Number(p.dc) || 12))), motivo: String(p.motivo ?? '').slice(0, 120), ventaja: !!p.ventaja, desventaja: !!p.desventaja, senda: typeof p.senda === 'string' ? p.senda : undefined };
  }
  const propuestas = (Array.isArray(o.propuestas) ? o.propuestas : []).filter((p): p is Proposal => !!p && typeof p === 'object' && typeof (p as Proposal).type === 'string').slice(0, 16);
  const sugerencias = (Array.isArray(o.sugerencias) ? o.sugerencias : []).filter((x): x is string => typeof x === 'string').map(x => x.slice(0, 90)).slice(0, 4);
  return { narracion, habla: typeof o.habla === 'string' && o.habla ? o.habla.slice(0, 40) : undefined, prueba, propuestas, sugerencias };
}

// ------------------------------------------------------------------ Inicio

export function libreAvailable(s: S): boolean { return !!bibleOf(s); }

export function beginLibre(s: S): S {
  const b = bibleOf(s);
  if (!b) throw new Error('Este origen aún no tiene prólogo libre.');
  if (s.libre) return { ...s, storyMode: 'libre' };
  const npcs: LibreState['npcs'] = {};
  // En el Acto I, quien ya existía en el prólogo conserva si vive, lo que recuerda y lo que siente.
  const prev = s.past?.[s.past.length - 1]?.npcs ?? {};
  for (const n of b.npcs) {
    const was = prev[n.id]; const bond = n.bond ? s.bonds.find(x => x.npc === n.bond) : undefined;
    npcs[n.id] = { attitude: bond?.value ?? was?.attitude ?? 0, alive: !(was?.alive === false || bond?.fallen), where: n.startWhere?.(s) ?? n.where, memories: was?.memories.slice(-4) ?? [], met: !!n.bond || !!was?.met || b.met.includes(n.id) };
  }
  const l: LibreState = {
    day: b.start.day, franja: b.start.franja, place: b.startPlace?.(s) ?? b.start.place, npcs, flags: {}, clocks: {}, events: [], facts: [], threads: [], cast: [],
    chronicle: [], summary: '', summarizedUpTo: 0, suggestions: b.start.suggestions, nextId: 1, rolls: [], turnsHere: 0, unnarrated: [],
  };
  const n: S = { ...structuredClone(s), storyMode: 'libre', libre: l };
  push(l, { role: 'narrador', text: b.start.opening(n).join('\n\n') });
  return n;
}

function push(l: LibreState, e: Omit<ChronicleEntry, 'id' | 'day' | 'franja'>): ChronicleEntry {
  const entry: ChronicleEntry = { id: l.nextId++, day: l.day, franja: l.franja, ...e };
  l.chronicle.push(entry);
  return entry;
}

const B = (s: S): Bible => { const b = bibleOf(s); if (!b) throw new Error('Sin biblia.'); return b; };
export const placeName = (s: S, id: string) => B(s).places.find(p => p.id === id)?.name ?? id;
export const timeLabel = (l: LibreState) => `Día ${l.day}, ${l.franja}`;

// ------------------------------------------------------------------ Tiempo y sucesos

/** Avanza el reloj franja a franja y dispara los sucesos del calendario. Se detiene si empieza un combate. */
export function advance(s: S, steps: number, events: StoryEvent[]): S {
  let n = s;
  for (let i = 0; i < steps; i++) {
    const l = n.libre!;
    const k = FRANJAS.indexOf(l.franja);
    if (k === FRANJAS.length - 1) { l.day += 1; l.franja = FRANJAS[0]; if (B(n).open) threatTick(n, events); } else l.franja = FRANJAS[k + 1];
    l.turnsHere = 0;
    for (const ev of B(n).events.filter(e => e.day === l.day && e.franja === l.franja && !l.events.includes(e.id))) {
      n = fireEvent(n, ev, events);
      if (n.libre!.fight) return n;
    }
  }
  return n;
}

/** Un suceso del mundo: ocurre esté o no el protagonista. */
export function fireEvent(s: S, ev: BibleEvent, events: StoryEvent[]): S {
  let n = s;
  const l = n.libre!;
  l.events.push(ev.id);
  l.unnarrated.push(ev.id);
  if (ev.effects) n = applyEffects(n, ev.effects(n), events);
  const lines = ev.resolve?.(n, n.libre!) ?? [];
  syncFallen(n, events);
  if (lines.length) push(n.libre!, { role: 'motor', text: lines.join(' ') });
  const fight = ev.fight?.(n);
  if (fight) {
    n.libre!.fight = newFight(fight.enemies, fight.ally, fight.advantage);
    if (B(n).open) n.libre!.fight.allies = companionAllies(n);
    n.libre!.fightReason = fight.reason;
    push(n.libre!, { role: 'evento', text: `${ev.text(n).split('.')[0]}.` });
  }
  return n;
}

/** Los vínculos del personaje reflejan las muertes del mundo. */
function syncFallen(s: S, events: StoryEvent[]) {
  for (const npc of B(s).npcs) {
    if (!npc.bond || s.libre!.npcs[npc.id]?.alive !== false) continue;
    const b = s.bonds.find(x => x.npc === npc.bond);
    if (b && !b.fallen) { b.fallen = true; events.push({ kind: 'fallen', text: npc.bond }); }
  }
}

// ------------------------------------------------------------------ Respuestas del narrador

export interface ApplyCtx {
  /** Resultado de la prueba que se acaba de tirar (si esta respuesta narra su desenlace). */
  check?: { ok: boolean; dc: number };
  /** Lo que escribió el jugador (si fue un turno suyo). */
  playerText?: string;
}

const MEMORY = new Set(['hecho', 'personaje', 'hilo', 'memoria']);

/** Aplica una respuesta del narrador: la narración, una prueba pendiente o las propuestas válidas. */
export function applyResponse(s: S, r: DmResponse, ctx: ApplyCtx = {}): S {
  let n: S = structuredClone(s);
  const l = n.libre!;
  if (ctx.playerText) push(l, { role: 'jugador', text: ctx.playerText.slice(0, 600) });
  const entry = push(l, { role: 'narrador', text: r.narracion, speaker: r.habla, applied: [], rejected: [] });
  l.unnarrated = [];
  l.suggestions = r.sugerencias;
  const events: StoryEvent[] = [];
  // Si pide una prueba (y no es ya un desenlace), solo se guarda la memoria: el resto espera al dado.
  const waiting = !!r.prueba && !ctx.check;
  if (waiting) l.pending = { spec: { attr: r.prueba!.attr, skill: r.prueba!.skill, dc: r.prueba!.dc, advantage: r.prueba!.ventaja }, reason: r.prueba!.motivo, playerText: ctx.playerText ?? '', senda: r.prueba!.senda };
  let timeMoved = false;
  for (const p of r.propuestas) {
    if (waiting && !MEMORY.has(p.type)) { entry.rejected!.push(`${p.type}: espera al resultado de la prueba`); continue; }
    try {
      const res = applyProposal(n, p, ctx, events);
      n = res.s;
      if (p.type === 'tiempo') timeMoved = true;
      if (res.text) entry.applied!.push(res.text);
    } catch (e) { entry.rejected!.push(`${p.type}: ${(e as Error).message}`); }
    if (n.libre!.fight) break;
  }
  for (const e of events) entry.applied!.push(eventLabel(e));
  // El mundo no espera: si se alarga mucho la misma franja, el tiempo pasa solo.
  if (!timeMoved && !waiting && !n.libre!.fight) {
    n.libre!.turnsHere += 1;
    if (n.libre!.turnsHere >= 6) { const ev: StoryEvent[] = []; n = advance(n, 1, ev); push(n.libre!, { role: 'motor', text: `El tiempo pasa: ${timeLabel(n.libre!)}.`, applied: ev.map(eventLabel) }); }
  }
  return n;
}

function eventLabel(e: StoryEvent): string {
  switch (e.kind) {
    case 'unlock': return `Desbloqueado: ${e.text}`;
    case 'bond': return `Vínculo: ${e.text}`;
    case 'know': return `Sabes: ${e.text}`;
    case 'item': return `Llevas: ${e.text}`;
    case 'drop': return `Pierdes: ${e.text}`;
    case 'codex': return `Códice: ${e.text}`;
    case 'study': return `Bestiario: ${e.text}`;
    case 'lazo': return `Lazo: ${e.text}`;
    case 'fallen': return `${e.text} ha muerto`;
    case 'wound': return `Herida: ${e.text}`;
    default: return e.text;
  }
}

const num = (x: unknown, lo: number, hi: number) => { const v = Math.round(Number(x)); if (!Number.isFinite(v)) throw new Error('número no válido'); return Math.max(lo, Math.min(hi, v)); };
const str = (x: unknown, max: number) => { if (typeof x !== 'string' || !x.trim()) throw new Error('falta el texto'); return x.trim().slice(0, max); };

/** Valida y aplica una propuesta. Lanza un error con el motivo si no es legal ahora mismo. */
export function applyProposal(s: S, p: Proposal, ctx: ApplyCtx, events: StoryEvent[]): { s: S; text?: string } {
  const b = B(s); let n = s; const l = n.libre!;
  const passed = (dc?: number) => !dc || (!!ctx.check?.ok && ctx.check.dc >= dc);
  const fx = (e: Effect[]) => { n = applyEffects(n, e, events); return n; };
  const npcId = (x: unknown) => {
    const k = String(x ?? '').toLowerCase();
    const found = b.npcs.find(m => m.id === k || m.name.toLowerCase() === k || m.bond?.toLowerCase() === k);
    if (!found) throw new Error(`personaje desconocido: ${String(x)}`);
    return found;
  };
  if (b.open) { const r = openProposal(n, p, ctx, events, advance, b); if (r) return r; }
  switch (p.type) {
    case 'marca': case 'flag': {
      const def = b.flags.find(x => x.id === p.id);
      if (!def) throw new Error(`marca desconocida: ${String(p.id)}`);
      const value = p.valor === undefined ? true : !!p.valor;
      if (def.until && l.events.includes(def.until)) throw new Error('ya es tarde para eso');
      if (def.after && !l.events.includes(def.after)) throw new Error('todavía no');
      const missing = (def.requires ?? []).filter(r => !l.flags[r]);
      if (value && missing.length) throw new Error(`antes hace falta: ${missing.join(', ')}`);
      if (value && !passed(def.needs)) throw new Error(`necesita una prueba superada de dificultad ${def.needs} o más`);
      if (!!l.flags[def.id] === value) return { s: n };
      l.flags[def.id] = value;
      return { s: n, text: value ? def.text : `Ya no: ${def.text}` };
    }
    case 'tiempo': {
      const steps = num(p.franjas, 1, 8);
      n = advance(n, steps, events);
      return { s: n, text: `Pasa el tiempo: ${timeLabel(n.libre!)}` };
    }
    case 'lugar': {
      const place = b.places.find(x => x.id === p.id);
      if (!place) throw new Error(`lugar desconocido: ${String(p.id)}`);
      if (l.fight) throw new Error('en mitad de un combate');
      l.place = place.id;
      l.flags.lejos = !!place.away;
      return { s: n, text: `Estás en: ${place.name}` };
    }
    case 'npc': {
      const m = npcId(p.npc); const place = b.places.find(x => x.id === p.lugar);
      if (!place) throw new Error(`lugar desconocido: ${String(p.lugar)}`);
      if (!l.npcs[m.id].alive) throw new Error(`${m.name} ha muerto`);
      l.npcs[m.id].where = place.id; return { s: n };
    }
    case 'vinculo': case 'actitud': {
      const d = num(p.delta, -15, 15);
      // Vínculos del trasfondo: gente que no está en la biblia, pero sí en la ficha.
      const free = s.bonds.find(x => x.npc.toLowerCase() === String(p.npc ?? '').toLowerCase());
      if (free && !b.npcs.some(m => m.bond === free.npc)) { if (free.fallen) throw new Error(`${free.npc} ha muerto`); fx([{ t: 'bond', npc: free.npc, delta: d }]); return { s: n }; }
      const m = npcId(p.npc);
      if (!l.npcs[m.id].alive) throw new Error(`${m.name} ha muerto`);
      l.npcs[m.id].met = true;
      if (m.bond) { fx([{ t: 'bond', npc: m.bond, delta: d }]); return { s: n }; }
      l.npcs[m.id].attitude = Math.max(-100, Math.min(100, l.npcs[m.id].attitude + d));
      return { s: n, text: `${m.name} ${d > 0 ? '+' : '−'}${Math.abs(d)}` };
    }
    case 'memoria': {
      const m = npcId(p.npc); l.npcs[m.id].memories = [...l.npcs[m.id].memories, str(p.nota, 200)].slice(-8); l.npcs[m.id].met = true;
      return { s: n };
    }
    case 'saber': fx([{ t: 'know', text: str(p.texto, 200) }]); return { s: n };
    case 'objeto': {
      const t = str(p.texto, 50);
      if (Number(p.cantidad) < 0) { if (!n.inventory.includes(t)) throw new Error(`no llevas «${t}»`); fx([{ t: 'drop', text: t }]); }
      else fx([{ t: 'item', text: t }]);
      return { s: n };
    }
    case 'vida': {
      const d = Number(p.delta);
      if (d < 0) { if (ctx.check?.ok !== false) throw new Error('el daño solo llega tras una prueba fallada'); fx([{ t: 'hp', delta: num(d, -6, -1) }]); if (n.character.hp < 1) n.character.hp = 1; }
      else fx([{ t: 'hp', delta: num(d, 1, 4) }]);
      return { s: n };
    }
    case 'combate': {
      if (l.fight) throw new Error('ya hay un combate');
      const list = Array.isArray(p.enemigos) ? p.enemigos as { id?: string; n?: number }[] : [];
      const foes = list.flatMap(x => {
        const e = b.enemies.find(y => y.id === x?.id);
        if (!e) throw new Error(`criatura no permitida aquí: ${String(x?.id)}`);
        if (!e.ok(l)) throw new Error(`${e.name} no puede aparecer ahora (${e.where})`);
        const count = Math.max(1, Math.min(e.max, Math.round(Number(x.n) || 1)));
        return Array.from({ length: count }, (_, i) => ({ id: `${e.id}-${i + 1}`, name: count > 1 ? `${e.name} ${i + 1}` : e.name, hp: e.hp, def: e.def, atk: e.atk, dmg: e.dmg }));
      });
      if (!foes.length) throw new Error('sin enemigos');
      const allyNpc = typeof p.aliado === 'string' && p.aliado ? npcId(p.aliado) : null;
      const allyDef = allyNpc && b.allies.find(a => a.npc === allyNpc.id);
      if (allyNpc && !allyDef) throw new Error(`${allyNpc.name} no lucha a tu lado`);
      const ally = allyNpc && allyDef && l.npcs[allyNpc.id].alive && l.npcs[allyNpc.id].where === l.place ? { name: allyNpc.name, dmg: allyDef.dmg, from: 1 } : null;
      l.fight = newFight(foes, ally, p.sorpresa === 'jugador' ? 'Los pillas por sorpresa: ventaja en la primera ronda.' : null);
      if (b.open) l.fight.allies = companionAllies(n).filter(a => a.name !== ally?.name);
      l.fightReason = str(p.motivo ?? 'combate', 80);
      return { s: n, text: `Combate: ${foes.map(f => f.name).join(', ')}` };
    }
    case 'hito': {
      const h = b.hitos.find(x => x.id === p.id);
      if (!h) throw new Error(`hito desconocido: ${String(p.id)}`);
      if (n.unlocks.includes(h.id)) return { s: n };
      if (!h.ok(n, l)) throw new Error(`aún no se cumple: ${h.text}`);
      if (!passed(h.needs)) throw new Error(`necesita una prueba superada de dificultad ${h.needs} o más`);
      fx([{ t: 'unlock', id: h.id, reason: h.reason }]);
      return { s: n };
    }
    case 'lazo': {
      const z = b.lazos.find(x => x.creature === p.criatura);
      if (!z) throw new Error(`criatura desconocida: ${String(p.criatura)}`);
      if (!z.ok(n, l)) throw new Error(`aún no: ${z.text}`);
      if (!passed(z.needs)) throw new Error(`necesita una prueba superada de dificultad ${z.needs} o más`);
      if (n.character.lazos.some(x => x.creature === z.creature)) return { s: n };
      fx([{ t: 'lazo', creature: z.creature, name: str(p.nombre, 24) }]);
      return { s: n };
    }
    case 'muerte': {
      const m = npcId(p.npc);
      if (!b.canDie(n, l, m.id)) throw new Error(`${m.name} no puede morir así ahora`);
      if (!l.npcs[m.id].alive) return { s: n };
      l.npcs[m.id].alive = false; syncFallen(n, events);
      return { s: n, text: `${m.name} ha muerto` };
    }
    case 'hecho': l.facts = [...l.facts, { id: l.nextId++, text: str(p.texto, 240) }].slice(-60); return { s: n };
    case 'personaje': {
      const name = str(p.nombre, 40);
      if (!l.cast.some(c => c.name === name)) l.cast = [...l.cast, { name, role: str(p.papel ?? 'vecino', 60), note: typeof p.nota === 'string' ? p.nota.slice(0, 160) : undefined }].slice(-30);
      return { s: n };
    }
    case 'hilo': {
      if (p.cerrar !== undefined) { const t = l.threads.find(x => x.id === Number(p.cerrar)); if (t) t.open = false; return { s: n }; }
      l.threads = [...l.threads, { id: l.nextId++, text: str(p.texto, 200), open: true }].slice(-30);
      return { s: n };
    }
    case 'codice': {
      const id = String(p.id);
      if (!b.codex.includes(id)) throw new Error(`entrada no disponible aquí: ${id}`);
      fx([{ t: 'codex', id }]); return { s: n };
    }
    case 'estudio': {
      const id = String(p.criatura);
      if (!b.study.includes(id)) throw new Error(`criatura desconocida aquí: ${id}`);
      fx([{ t: 'study', id, level: num(p.nivel, 1, 3) as 1 | 2 | 3 }]); return { s: n };
    }
    case 'fin': {
      if (!b.canEnd(n, l)) throw new Error('el capítulo aún no puede cerrarse');
      l.ended = { text: typeof p.texto === 'string' ? p.texto.slice(0, 400) : '' };
      return { s: n, text: 'Fin del capítulo' };
    }
    default: throw new Error('tipo desconocido');
  }
}

// ------------------------------------------------------------------ Pruebas

/** Tira la prueba que pidió el narrador. Devuelve el estado y el resultado para el siguiente turno. */
export function rollPending(s: S): { s: S; check: { ok: boolean; dc: number }; roll: RollRecord; spec: CheckSpec; reason: string; playerText: string } {
  const p = s.libre?.pending; if (!p) throw new Error('No hay ninguna prueba pendiente.');
  let n: S = structuredClone(s);
  const rng = new Rng(n.rng);
  const roll = rollCheck(rng, n.character, p.spec);
  n.rng = rng.state();
  let l = n.libre!;
  l.rolls = [...l.rolls, roll].slice(-30);
  l.pending = undefined;
  // Lo que haces te cambia: cada prueba da experiencia a su senda (más si sale bien).
  const senda = (p.senda ?? sendaOfSkill(p.spec.skill)) as SendaId | undefined;
  let ups = '';
  if (senda && n.character.sendas) { const ev: StoryEvent[] = []; n = gainXp(n, senda, checkXp(!!roll.success, p.spec.dc, roll.crit), ev); l = n.libre!; if (ev.length) ups = ` ${ev.map(e => e.text).join('. ')}.`; }
  push(l, { role: 'tirada', text: `${p.reason ? `${p.reason}. ` : ''}${roll.purpose}: ${roll.kept}${roll.modifier >= 0 ? '+' : '−'}${Math.abs(roll.modifier)} = ${roll.total} contra ${p.spec.dc}. ${roll.success ? 'Éxito' : 'Fallo'}${roll.crit === 'exito' ? ' crítico' : roll.crit === 'fracaso' ? ' (pifia)' : ''}.${ups}`, roll });
  return { s: n, check: { ok: !!roll.success, dc: p.spec.dc }, roll, spec: p.spec, reason: p.reason, playerText: p.playerText };
}

// ------------------------------------------------------------------ Combate

/** Una ronda del combate en curso. Al terminar, el motor anota el resultado y dispara lo que venga después. */
export function libreFight(s: S, actionId: string, extra: FightExtra = {}): S {
  if (!s.libre?.fight) throw new Error('No hay combate.');
  let n: S = structuredClone(s);
  const l = n.libre!;
  const end = fightRound(n, l.fight!, actionId, extra);
  if (!end) return n;
  const reason = l.fightReason ?? 'combate';
  const rounds = l.fight!.round - 1;
  const heraldo = l.fight!.enemies.some(e => e.id.startsWith('heraldo'));
  const foeIds = l.fight!.enemies.map(e => e.id);
  l.fight = undefined; l.fightReason = undefined;
  const won = end === 'win';
  const b = B(n);
  l.flags[`${reason}_ganado`] = won;
  if (won && heraldo && n.threat) n.threat.heraldo = true;
  push(l, { role: 'motor', text: won ? `Ganas el combate en ${rounds} ${rounds === 1 ? 'ronda' : 'rondas'}.` : b.defeat });
  if (won && B(n).open) { const ev: StoryEvent[] = []; const got = fightSpoils(n, foeIds, reason, ev); if (got) push(l, { role: 'motor', text: `Recoges: ${got}.` }); }
  if (reason.startsWith('mazmorra:')) {
    // En una mazmorra, el narrador cuenta el piso siguiente (o la salida), no el combate suelto.
    const ev: StoryEvent[] = []; const t = afterDelve(n, reason, won, ev);
    if (t) push(l, { role: 'motor', text: `${t}.`, applied: ev.map(eventLabel) });
  } else l.unnarrated.push(won ? `combate:${reason}:victoria` : `combate:${reason}:derrota`);
  if (won && reason.startsWith('alfa:')) {
    const beast = beastById(reason.split(':')[1]);
    if (beast) { const ev: StoryEvent[] = []; const tier = rarityById(beast.rarity).tier; grantLoot(n, rarityOf(tier).id, rarityOf(tier + 1).id, ev); push(l, { role: 'motor', text: `El alfa deja algo atrás.`, applied: ev.map(eventLabel) }); }
  }
  const nextId = b.afterFight?.[reason];
  const after = nextId && b.events.find(e => e.id === nextId);
  if (after && !l.events.includes(after.id)) { const ev: StoryEvent[] = []; n = fireEvent(n, after, ev); }
  // Pelear también enseña: el acero sube más si ganas.
  if (n.character.sendas) { const ev: StoryEvent[] = []; n = gainXp(n, 'armas', won ? 4 : 1, ev); if (ev.length) push(n.libre!, { role: 'motor', text: ev.map(e => e.text).join('. ') + '.' }); }
  return n;
}

/** El narrador tiene algo que contar sin que el jugador haya escrito (sucesos, el final de un combate). */
export const needsWorldTurn = (s: S) => !!s.libre && !s.libre.fight && !s.libre.pending && s.libre.unnarrated.length > 0 && !s.libre.ended;

/** Cierra el prólogo con el desenlace que calcula la biblia. */
export function endLibre(s: S): S {
  const b = B(s); if (!s.libre || !b.canEnd(s, s.libre)) throw new Error('El capítulo aún no puede cerrarse.');
  const n: S = structuredClone(s);
  if (!n.libre!.ended) n.libre!.ended = { text: '' };
  return n;
}

/** ¿Hay un capítulo siguiente escrito para continuar? */
export const nextActAvailable = (s: S) => !!s.libre?.ended && actOf(s) === 0 && !!bibleFor(s.character.origin, 1);

/** Pasa del prólogo cerrado al Acto I: guarda el prólogo, conserva al personaje y abre el nuevo capítulo. */
export function beginNextAct(s: S): S {
  if (!nextActAvailable(s)) throw new Error('No hay un capítulo siguiente que empezar.');
  const b = B(s); const l = s.libre!;
  const outcome = b.outcome(s, l);
  const past = { act: 0, title: b.title, outcome, flags: { ...l.flags }, npcs: structuredClone(l.npcs), summary: l.summary, chronicle: l.chronicle };
  let n: S = { ...structuredClone(s), chapter: { id: `acto1-${s.character.origin}`, scene: 0 }, past: [...(s.past ?? []), past], libre: undefined, storyMode: 'libre' };
  // Entre capítulos pasan semanas: el cuerpo se recupera.
  n.character.hp = n.character.maxHp; n.character.breath = n.character.maxBreath;
  const ev: StoryEvent[] = [];
  if (!n.unlocks.includes('rito')) n = applyEffects(n, [{ t: 'unlock', id: 'rito', reason: 'El Rito de la Vela, en el prólogo' }], ev);
  n = beginLibre(n);
  n.libre!.summary = `PRÓLOGO «${b.title}»: ${outcome.title} ${outcome.lines.join(' ')}${l.summary ? `\n${l.summary}` : ''}`.slice(0, 2400);
  return n;
}

/**
 * Mundo abierto: el jugador elige destino en el mapa. El motor cuenta los días, los sucesos y los encuentros;
 * después el narrador describe la llegada (o el encuentro) sin que el jugador escriba nada.
 */
/** Comprar en una tienda de este lugar. */
export function shopBuy(s: S, shopId: string, offerId: string): S {
  const r = buy(structuredClone(s), shopId, offerId, advance);
  push(r.s.libre!, { role: 'motor', text: `${r.text}.` });
  return r.s;
}
/** Vender algo de la bolsa en el mercado de este lugar. */
export function shopSell(s: S, item: string): S {
  const r = sell(structuredClone(s), item);
  push(r.s.libre!, { role: 'motor', text: `${r.text}.` });
  return r.s;
}

/** Bajar al siguiente piso de la mazmorra de este lugar. */
export function delve(s: S): S {
  if (!B(s).open) throw new Error('Aquí no hay mazmorras.');
  const n: S = structuredClone(s);
  const t = delveFight(n);
  push(n.libre!, { role: 'motor', text: `${t}.` });
  return n;
}

export function travel(s: S, dest: string): S {
  const b = B(s); const l0 = s.libre;
  if (!b.open || !l0) throw new Error('Aquí no se viaja por el mapa.');
  if (l0.fight || l0.pending || l0.ended) throw new Error('Ahora no puedes ponerte en camino.');
  const events: StoryEvent[] = [];
  const r = openProposal(structuredClone(s), { type: 'viaje', id: dest }, {}, events, advance, b)!;
  const n = r.s; const l = n.libre!;
  if (l.place === l0.place && !l.fight) return s;
  const extra = events.filter(e => e.kind === 'senda' || e.kind === 'hp' || e.kind === 'unlock').map(e => e.text);
  push(l, { role: 'motor', text: `${r.text ?? 'Te pones en camino'}.${extra.length ? ` ${extra.join('. ')}.` : ''}` });
  if (!l.fight) l.unnarrated.push(`llegada:${l.place}`);
  return n;
}
