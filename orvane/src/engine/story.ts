// Motor de la historia: aplica decisiones, tiradas y efectos. La interfaz nunca cambia el estado por su cuenta.
import { weaponById } from '../data/combat';
import { attrMod, gearTier, sendaRank } from './character';
import { GEAR_FX, rarityOf } from '../data/rarity';
import { invocables } from './summons';
import { bondSlots } from './technique';
import { creatureById } from '../data/world';
import { unlockById } from '../data/unlocks';
import { storyFor } from '../story';
import type { CampaignState } from '../state/types';
import { rollAmount, rollCheck, rollD20, type CheckSpec } from './dice';
import { canUnlock, discover, study, unlock, visitRegion } from './progress';
import { Rng, type RollRecord } from './rng';
import type { Choice, Effect, EnemyDef, FightState, LogEntry, StoryEvent, StoryNode } from './storyTypes';

type S = CampaignState;
const val = <T,>(x: T | ((s: S) => T) | undefined, s: S): T | undefined => (typeof x === 'function' ? (x as (s: S) => T)(s) : x);

import { tookChoice } from './flags';
export { flag, num, on, tookChoice } from './flags';

export function currentNode(s: S): StoryNode | null {
  if (!s.story) return null;
  return storyFor(s.character.origin).nodes[s.story.node] ?? null;
}

/** Empieza el prólogo del origen (si no ha empezado ya). */
export function beginStory(s: S): S {
  if (s.story) return s;
  const story = storyFor(s.character.origin);
  const n: S = { ...s, story: { node: story.start, flags: {}, taken: [], entered: [], log: [], rolls: [] } };
  return enter(n, story.start);
}

export function choicesFor(s: S): Choice[] {
  const node = currentNode(s);
  if (!node || node.fight || !node.choices) return [];
  return node.choices.filter(c => !tookChoice(s, node.id, c.id) && (!c.when || c.when(s)));
}

/** Aplica una decisión. Lanza un error si no está disponible ahora mismo. */
export function choose(s: S, choiceId: string): S { return applyChoice(s, choiceId); }

export interface ChoiceOverride {
  /** Resultado ya decidido por otra tirada (una acción libre). Si falta y la opción tiene prueba, se tira. */
  ok?: boolean;
  /** Cómo se anota en el diario (lo que escribió el jugador). */
  label?: string;
  /** Texto que sustituye al de la opción (la narración de la acción libre). */
  result?: string[];
  /** Efectos extra de la acción libre, ya validados. */
  extra?: Effect[];
  /** Eventos ya producidos (la tirada de la acción libre). */
  events?: StoryEvent[];
}

/** Aplica las consecuencias de una opción: sus efectos, su rama de éxito o fallo y el salto de escena. */
export function applyChoice(s: S, choiceId: string, o: ChoiceOverride = {}): S {
  const node = currentNode(s);
  if (!node) throw new Error('No hay historia en curso.');
  const c = choicesFor(s).find(x => x.id === choiceId);
  if (!c) throw new Error('Esa decisión no está disponible.');
  let n: S = structuredClone(s);
  const events: StoryEvent[] = [...(o.events ?? [])];
  let ok: boolean | undefined;
  const spec = val(c.check, n);
  if (spec && o.ok === undefined) {
    const rng = new Rng(n.rng);
    const rec = rollCheck(rng, n.character, spec);
    n.rng = rng.state(); ok = !!rec.success;
    pushRoll(n, rec); events.push({ kind: 'roll', text: rec.purpose, roll: rec, good: ok });
  } else if (spec) ok = o.ok;
  n = applyEffects(n, val(c.effects, n) ?? [], events);
  if (spec) n = applyEffects(n, (ok ? val(c.onSuccess, n) : val(c.onFailure, n)) ?? [], events);
  if (o.extra?.length) n = applyEffects(n, o.extra, events);
  const result = o.result ?? (typeof c.result === 'function' ? c.result(n, ok) : c.result ?? []);
  const next = typeof c.next === 'function' ? c.next(n, ok) : c.next;
  n.story!.taken.push(`${node.id}:${c.id}`);
  n.story!.log.push({ node: node.id, choice: o.label ?? c.text, result, events });
  return enter(n, next);
}

/** Lo que diría la opción si saliera bien y si saliera mal (para que el narrador conserve los hechos). */
export function choiceOutcomes(s: S, c: Choice): { ok?: string[]; ko?: string[]; plain?: string[] } {
  const spec = val(c.check, s);
  const r = (ok?: boolean) => (typeof c.result === 'function' ? c.result(s, ok) : c.result ?? []);
  try { return spec ? { ok: r(true), ko: r(false) } : { plain: r(undefined) }; } catch { return {}; }
}

function enter(s: S, nodeId: string): S {
  const story = storyFor(s.character.origin);
  const node = story.nodes[nodeId];
  if (!node) throw new Error(`Escena desconocida: ${nodeId}`);
  let n = s;
  n.story!.node = nodeId;
  if (!n.story!.entered.includes(nodeId)) {
    n.story!.entered.push(nodeId);
    const fx = val(node.onEnter, n) ?? [];
    if (fx.length) {
      const evs: StoryEvent[] = [];
      n = applyEffects(n, fx, evs);
      // Los efectos de entrada se anotan con la decisión que trajo hasta aquí (o en una entrada nueva).
      const last = n.story!.log[n.story!.log.length - 1];
      if (last) last.events.push(...evs); else n.story!.log.push({ node: nodeId, result: [], events: evs });
    }
    if (node.fight) n.story!.fight = startFight(n, node);
  }
  return n;
}

function pushRoll(s: S, r: RollRecord) {
  if (s.libre?.fight) s.libre.rolls = [...s.libre.rolls, r].slice(-30);
  else s.story!.rolls = [...s.story!.rolls, r].slice(-30);
}

export function applyEffects(s: S, fx: Effect[], events: StoryEvent[]): S {
  let n = s;
  for (const e of fx) {
    const c = n.character;
    switch (e.t) {
      case 'flag': n.story!.flags[e.key] = e.value; break;
      case 'add': n.story!.flags[e.key] = Number(n.story!.flags[e.key] ?? 0) + e.by; break;
      case 'bond': {
        const b = n.bonds.find(x => x.npc === e.npc); if (!b) throw new Error(`Vínculo desconocido: ${e.npc}`);
        const before = b.value; b.value = Math.max(-100, Math.min(100, b.value + e.delta));
        if (b.value !== before) events.push({ kind: 'bond', text: `${e.npc} ${e.delta > 0 ? '+' : '−'}${Math.abs(b.value - before)}`, good: e.delta > 0 });
        break;
      }
      case 'know':
        if (!n.knowledge.some(k => k.text === e.text)) { n.knowledge.push({ id: n.nextId++, text: e.text, source: 'prólogo' }); events.push({ kind: 'know', text: e.text, good: true }); }
        break;
      case 'item': if (!n.inventory.includes(e.text)) { n.inventory.push(e.text); events.push({ kind: 'item', text: e.text, good: true }); } break;
      case 'drop': if (n.inventory.includes(e.text)) { n.inventory = n.inventory.filter(i => i !== e.text); events.push({ kind: 'drop', text: e.text }); } break;
      case 'unlock':
        if (!canUnlock(n, e.id)) { n = unlock(n, e.id, e.reason); events.push({ kind: 'unlock', text: unlockById(e.id)!.name, good: true }); }
        break;
      case 'codex': if (!n.codex.includes(e.id)) { n = discover(n, e.id); events.push({ kind: 'codex', text: e.id, good: true }); } break;
      case 'study': {
        const before = n.bestiary[e.id] ?? 0; n = study(n, e.id, e.level);
        if ((n.bestiary[e.id] ?? 0) > before) events.push({ kind: 'study', text: creatureById(e.id)!.name, good: true });
        break;
      }
      case 'visit': n = visitRegion(n, e.id); break;
      case 'hp': {
        const before = c.hp; c.hp = Math.max(0, Math.min(c.maxHp, c.hp + e.delta));
        if (c.hp !== before) events.push({ kind: 'hp', text: `Vida ${c.hp - before > 0 ? '+' : '−'}${Math.abs(c.hp - before)}`, good: e.delta > 0 });
        break;
      }
      case 'heal': c.hp = c.maxHp; c.breath = c.maxBreath; break;
      case 'lazo': {
        const cr = creatureById(e.creature)!;
        if (c.lazos.length >= bondSlots(c)) break;
        c.lazos.push({ id: n.nextId++, creature: e.creature, name: e.name, size: cr.size, alive: true, level: 1, inherited: [] });
        // Resonancia: cada Lazo ensancha el Aliento.
        c.maxBreath += 1; c.breath += 1;
        events.push({ kind: 'lazo', text: `${e.name} (${cr.name})`, good: true });
        break;
      }
      case 'wound':
        if (!c.wounds.some(w => w.id === e.id)) { c.wounds.push({ id: e.id, name: e.name, text: e.text, permanent: true }); events.push({ kind: 'wound', text: e.name }); }
        break;
      case 'fallen': {
        const b = n.bonds.find(x => x.npc === e.npc); if (!b) throw new Error(`Vínculo desconocido: ${e.npc}`);
        if (!b.fallen) { b.fallen = true; events.push({ kind: 'fallen', text: e.npc }); }
        break;
      }
    }
  }
  return n;
}

// ---------------------------------------------------------------- Combate
// Rondas: actúas tú, luego tu aliado (si lo hay), luego cada enemigo vivo. Lo calcula todo el motor.

function startFight(s: S, node: StoryNode): FightState {
  const enemies = node.fight!.enemies(s).map(e => ({ ...e, max: e.hp }));
  const lines: string[] = [];
  const adv = node.fight!.firstRoundAdvantage?.(s) ?? null;
  if (adv) lines.push(adv);
  return { enemies, round: 1, used: [], lines, ward: 0, ally: node.fight!.ally?.(s) ?? null, advantage: adv };
}

/** Empieza un combate fuera de una escena escrita (lo pide el narrador libre). */
export function newFight(enemies: EnemyDef[], ally: FightState['ally'], advantage: string | null): FightState {
  return { enemies: enemies.map(e => ({ ...e, max: e.hp })), round: 1, used: [], lines: advantage ? [advantage] : [], ward: 0, ally, advantage };
}

export interface FightAction { id: string; label: string; detail: string; disabled?: string }

/** Efectos de combate de los Movimientos conocidos. */
const MOVE_FX: Record<string, { label: string; detail: string }> = {
  'forma-genzo': { label: 'Lluvia quieta', detail: 'Esperas y golpeas primero, con ventaja. El primer Hueco que te ataque esta ronda no llega a hacerlo.' },
  destello: { label: 'Destello', detail: 'Ataque con ventaja. Si aciertas, el Hueco queda aturdido y no ataca esta ronda.' },
  chispa: { label: 'Chispa', detail: 'Ataque con +1d6 de fuego.' },
  'paso-de-viento': { label: 'Paso de viento', detail: 'Atacas y te apartas: los Huecos atacan con desventaja esta ronda.' },
  raiz: { label: 'Raíz', detail: 'Atacas sin moverte: +2 de Defensa esta ronda.' },
  corriente: { label: 'Corriente', detail: 'Curas 1d6 y desvías el primer ataque de esta ronda.' },
  'hueco-de-aire': { label: 'Bocanada', detail: 'Absorbes el impulso del primer ataque de esta ronda y atacas.' },
};

export function fightActions(s: S, fight?: FightState): FightAction[] {
  const f = fight ?? s.story?.fight ?? s.libre?.fight; if (!f) return [];
  const c = s.character; const w = weaponById(c.weapon.family)!;
  const acts: FightAction[] = [];
  const noArrows = c.weapon.family === 'arco' && c.arrows <= 0;
  acts.push({ id: 'atacar', label: `Atacar con ${w.name.toLowerCase()}`, detail: `${w.damage} de daño${c.weapon.family === 'arco' ? ` · ${c.arrows} flechas` : ''}`, disabled: noArrows ? 'No te quedan flechas.' : undefined });
  for (const m of c.movements) {
    const fx = MOVE_FX[m.id]; if (!fx) continue;
    acts.push({ id: `mov:${m.id}`, label: fx.label, detail: `1 Aliento. ${fx.detail}`, disabled: c.breath < 1 ? 'Sin Aliento.' : noArrows && m.id !== 'corriente' ? 'No te quedan flechas.' : undefined });
  }
  acts.push({ id: 'defender', label: 'Cubrirte', detail: '+4 de Defensa esta ronda.' });
  const med = sendaRank(c, 'medicina');
  if (med >= 1) acts.push({ id: 'curar', label: 'Primeros auxilios', detail: `1 Aliento. Curas 1d4+${med} de Vida.`, disabled: c.breath < 1 ? 'Sin Aliento.' : c.hp >= c.maxHp ? 'No estás herido.' : undefined });
  for (const x of invocables(c)) if (!f.used.includes(`invocar:${x.id}`))
    acts.push({ id: `invocar:${x.id}`, label: `Invocar: ${x.name}`, detail: `${x.cost} Aliento. ${rarityOf(x.tier).name}: lucha a tu lado ${x.rounds} rondas (${x.dmg}).`, disabled: c.breath < x.cost ? 'Sin Aliento.' : undefined });
  if (s.inventory.some(i => i.startsWith('Farol de estelita')) && !f.used.includes('farol'))
    acts.push({ id: 'farol', label: 'Alzar el farol', detail: 'Una vez. La luz de estelita hace retroceder a los Huecos: atacan con desventaja dos rondas.' });
  const balm = s.inventory.find(i => i.startsWith('Ungüento'));
  if (balm) acts.push({ id: 'unguento', label: balm, detail: 'Curas 1d6 y gastas el ungüento.' });
  return acts;
}

export interface FightExtra {
  /** Lo que escribió el jugador y cómo lo cuenta el narrador; va al principio de la ronda. */
  intro?: string[];
  /** Maniobra libre ya validada (engine/free.ts). */
  maneuver?: { resumen: string; prueba: CheckSpec; efecto: 'ventaja' | 'aturdir' | 'dano' | 'defensa'; exito: string; fallo: string };
}

export function fightAct(s: S, actionId: string, extra: FightExtra = {}): S {
  const node = currentNode(s);
  if (!node?.fight || !s.story?.fight) throw new Error('Esa acción no está disponible.');
  const n: S = structuredClone(s);
  const end = fightRound(n, n.story!.fight!, actionId, extra);
  if (!end) return n;
  const f = n.story!.fight!;
  const won = end === 'win';
  const entry: LogEntry = { node: node.id, choice: '· Combate', result: [won ? `Ganas el combate en ${f.round - 1} rondas.` : 'Caes de rodillas. Ya no puedes levantar el arma.'], events: [] };
  n.story!.fight = undefined;
  n.story!.flags[`${node.id}:resultado`] = won ? 'victoria' : 'derrota';
  n.story!.log.push(entry);
  return enter(n, won ? node.fight.win : node.fight.lose);
}

/**
 * Una ronda de combate sobre un estado YA clonado: tú, tu aliado y cada enemigo vivo.
 * Devuelve 'win', 'lose' o null si sigue. En el prólogo no se muere: al perder te quedas con 1 de Vida.
 */
export function fightRound(n: S, f: FightState, actionId: string, extra: FightExtra = {}): 'win' | 'lose' | null {
  const a = actionId === 'maniobra' && extra.maneuver ? { disabled: undefined } : fightActions(n, f).find(x => x.id === actionId);
  if (!a || a.disabled) throw new Error('Esa acción no está disponible.');
  const c = n.character;
  const rng = new Rng(n.rng);
  const lines: string[] = [];
  const living = () => f.enemies.filter(e => e.hp > 0);
  const adv = f.round === 1 && !!f.advantage;
  let defBonus = 0, negate = 0, enemyDis = f.ward > 0;
  const w = weaponById(c.weapon.family)!;

  const attack = (opts: { advantage?: boolean; extra?: string; label: string; move?: boolean }) => {
    const target = living()[0]; if (!target) return false;
    const mod = Math.max(...w.attack.map(x => attrMod(c.attributes[x]))) + (c.skills[w.skill] ?? 0) + GEAR_FX.arma.hit[gearTier(c, 'arma')];
    const plus = GEAR_FX.arma.dmg[gearTier(c, 'arma')] + (opts.move ? GEAR_FX.foco.move[gearTier(c, 'foco')] : 0);
    const strikes = w.damage.includes('×2') ? 2 : 1;
    const dmgNotation = w.damage.replace(/\s*×2/, '');
    let hitAny = false;
    for (let i = 0; i < strikes && target.hp > 0; i++) {
      if (c.weapon.family === 'arco') c.arrows = Math.max(0, c.arrows - 1);
      const r = rollD20(rng, mod, `${opts.label} contra ${target.name}`, target.def, { advantage: opts.advantage || adv, pc: true });
      pushRoll(n, r);
      if (r.success) {
        hitAny = true;
        let dmg = rollAmount(rng, dmgNotation, 'Daño').total;
        if (r.crit === 'exito') dmg += rollAmount(rng, dmgNotation, 'Crítico').total;
        if (opts.extra) dmg += rollAmount(rng, opts.extra, 'Daño extra').total;
        dmg += plus;
        target.hp = Math.max(0, target.hp - dmg);
        lines.push(`${opts.label}: ${r.kept}${mod >= 0 ? '+' : ''}${mod} = ${r.total} contra ${target.def}. Aciertas: ${dmg} de daño${target.hp === 0 ? `. ${target.name} se deshace en humo.` : '.'}`);
      } else lines.push(`${opts.label}: ${r.kept}${mod >= 0 ? '+' : ''}${mod} = ${r.total} contra ${target.def}. Fallas.`);
    }
    return hitAny;
  };

  if (extra.intro?.length) lines.push(...extra.intro);
  if (actionId === 'maniobra' && extra.maneuver) {
    const m = extra.maneuver;
    const r = rollCheck(rng, c, m.prueba); pushRoll(n, r);
    lines.push(`${m.resumen}: ${r.kept}${r.modifier >= 0 ? '+' : ''}${r.modifier} = ${r.total} contra ${m.prueba.dc}. ${r.success ? m.exito : m.fallo}`);
    if (r.success) {
      const t = living()[0];
      if (m.efecto === 'ventaja') attack({ label: 'Atacas', advantage: true });
      else if (m.efecto === 'aturdir' && t) f.used.push(`aturdido:${f.round}:${t.id}`);
      else if (m.efecto === 'dano' && t) { const d = rollAmount(rng, '1d6', 'Daño de la maniobra').total; t.hp = Math.max(0, t.hp - d); lines.push(`${t.name} recibe ${d} de daño${t.hp === 0 ? ' y se deshace en humo.' : '.'}`); }
      else if (m.efecto === 'defensa') defBonus += 4;
    }
  } else if (actionId === 'atacar') attack({ label: 'Atacas' });
  else if (actionId.startsWith('mov:')) {
    const id = actionId.slice(4); c.breath -= 1;
    const name = MOVE_FX[id].label;
    if (id === 'forma-genzo') { attack({ move: true, label: name, advantage: true }); negate = 1; }
    else if (id === 'destello') { const t = living()[0]; if (attack({ move: true, label: name, advantage: true }) && t && t.hp > 0) { f.used.push(`aturdido:${f.round}:${t.id}`); } }
    else if (id === 'chispa') attack({ move: true, label: name, extra: '1d6' });
    else if (id === 'paso-de-viento') { attack({ move: true, label: name }); enemyDis = true; }
    else if (id === 'raiz') { attack({ move: true, label: name }); defBonus += 2; }
    else if (id === 'corriente') { const h = rollAmount(rng, '1d6', 'Curación').total; c.hp = Math.min(c.maxHp, c.hp + h); negate = 1; lines.push(`${name}: recuperas ${h} de Vida y preparas el desvío.`); }
    else if (id === 'hueco-de-aire') { attack({ move: true, label: name }); negate = 1; }
  } else if (actionId === 'defender') { defBonus += 4; lines.push('Te cubres y esperas el golpe.'); }
  else if (actionId === 'farol') { f.used.push('farol'); f.ward = 2; enemyDis = true; lines.push('Alzas el farol. La luz de estelita los hace retroceder.'); }
  else if (actionId.startsWith('invocar:')) {
    const x = invocables(c).find(y => `invocar:${y.id}` === actionId)!;
    c.breath -= x.cost; f.used.push(actionId);
    f.allies = [...(f.allies ?? []), { name: x.name, dmg: x.dmg, from: f.round, until: f.round + x.rounds - 1 }];
    lines.push(`Invocas a ${x.name}: el sello se enciende y la bestia sale de la luz.`);
  }
  else if (actionId === 'curar') { const med = sendaRank(c, 'medicina') + GEAR_FX.botiquin.heal[gearTier(c, 'botiquin')]; c.breath -= 1; const h = rollAmount(rng, `1d4+${med}`, 'Primeros auxilios').total; c.hp = Math.min(c.maxHp, c.hp + h); lines.push(`Aprietas el vendaje entre golpe y golpe: +${h} de Vida.`); }
  else if (actionId === 'unguento') { const h = rollAmount(rng, '1d6', 'Ungüento').total; c.hp = Math.min(c.maxHp, c.hp + h); const balm = n.inventory.find(i => i.startsWith('Ungüento'))!; const at = n.inventory.indexOf(balm); n.inventory = n.inventory.filter((_, j) => j !== at); lines.push(`El ungüento escuece y cierra: +${h} de Vida.`); }

  // Aliado
  for (const ally of [f.ally, ...(f.allies ?? [])]) {
    if (!ally || f.round < ally.from || ((ally as { until?: number }).until ?? Infinity) < f.round || !living().length) continue;
    const t = living()[0]; const d = rollAmount(rng, ally.dmg, `Golpe de ${ally.name}`).total;
    t.hp = Math.max(0, t.hp - d);
    lines.push(`${ally.name} golpea: ${d} de daño${t.hp === 0 ? `. ${t.name} cae.` : '.'}`);
  }

  // Enemigos
  for (const e of living()) {
    if (f.used.includes(`aturdido:${f.round}:${e.id}`)) { lines.push(`${e.name} sigue aturdido.`); continue; }
    if (negate > 0) { negate--; lines.push(`${e.name} se lanza, pero llegas antes.`); continue; }
    const def = c.defenseBase + defBonus;
    const r = rollD20(rng, e.atk, `${e.name} ataca`, def, { disadvantage: enemyDis });
    pushRoll(n, r);
    if (r.success) { const d = rollAmount(rng, e.dmg, 'Daño').total; c.hp = Math.max(0, c.hp - d); lines.push(`${e.name} ataca: ${r.total} contra tu Defensa ${def}. Te alcanza: −${d} Vida.`); }
    else lines.push(`${e.name} ataca: ${r.total} contra tu Defensa ${def}. Lo esquivas.`);
    if (c.hp === 0) break;
  }
  if (f.ward > 0) f.ward--;
  f.lines = [...f.lines, `Ronda ${f.round}`, ...lines].slice(-24);
  f.round++;
  n.rng = rng.state();

  const won = living().length === 0, lost = c.hp === 0;
  if (lost) c.hp = 1; // en el prólogo no se muere: alguien te saca de ahí
  return won ? 'win' : lost ? 'lose' : null;
}
