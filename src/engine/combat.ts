// Motor de combate por turnos. Todas las tiradas pasan por Rng (verificables).
// Posición simplificada en dos zonas: vanguardia (cuerpo a cuerpo) y retaguardia (a distancia, puede cubrirse).
import { creatureById } from '../data/bestiary';
import { classById } from '../data/classes';
import { itemById } from '../data/items';
import { spellById } from '../data/magic';
import { companionById } from '../data/quests';
import { raceById } from '../data/races';
import type { CreatureAttack, DamageType, StatusId } from '../data/types';
import type { ActiveStatus, CampaignState, Combatant, CombatState, Zone } from '../state/types';
import { roll } from './dice';
import { rollD20 } from './checks';
import { Rng } from './rng';
import {
  attackAbilityMod, attackBonus, availableAbilities, defense, initiativeMod, mod, proficiency, removeItem,
  spellAttack, spellDc, weaponOf,
} from './character';
import { companionCombatStats } from './companions';

export type CombatAction =
  | { type: 'attack'; target: string }
  | { type: 'ability'; abilityId: string; target?: string }
  | { type: 'spell'; spellId: string; target?: string }
  | { type: 'move' }
  | { type: 'defend' }
  | { type: 'cover' }
  | { type: 'item'; itemId: string; target?: string }
  | { type: 'flee' }
  | { type: 'parley'; target: string };

const has = (c: Combatant, s: StatusId) => c.statuses.some(x => x.id === s);
const alive = (c: Combatant) => c.hp > 0 && !c.fled;
export const PC_UID = 'pc';

export function effectiveDef(c: Combatant, vsRanged = false): number {
  let d = c.def + c.defendBonus;
  if (has(c, 'protegido')) d += 3;
  if (has(c, 'congelado')) d -= 2;
  if (vsRanged && c.cover) d += 2;
  if (c.kind === 'creature') {
    const cr = creatureById(c.refId);
    const ph = cr?.phases?.slice(0, c.phase) ?? [];
    d += ph.reduce((a, p) => a + (p.defBonus ?? 0), 0);
  }
  return d;
}

function damageMultiplier(target: Combatant, state: CampaignState, type: DamageType): number {
  if (target.kind === 'creature' || target.kind === 'summon') {
    const cr = creatureById(target.refId);
    if (cr?.immune?.includes(type)) return 0;
    if (cr?.vulnerable?.includes(type)) return 2;
    if (cr?.resist?.includes(type)) return 0.5;
    return 1;
  }
  const raceId = target.kind === 'pc' ? state.character.raceId : companionById(target.refId)?.race;
  if (raceId && raceById(raceId)?.resist?.includes(type)) return 0.5;
  return 1;
}

function applyDamage(cs: CombatState, state: CampaignState, target: Combatant, amount: number, type: DamageType): number {
  const mult = damageMultiplier(target, state, type);
  let dmg = Math.floor(amount * mult);
  if (target.kind === 'pc' && target.hp - dmg <= 0 && state.character.raceId === 'orco' && !target.usedOnce.includes('aguante')) {
    target.usedOnce.push('aguante'); dmg = target.hp - 1;
    cs.log.push(`${target.name} se niega a caer (Aguante implacable) y queda a 1 PV.`);
  }
  target.hp = Math.max(0, target.hp - dmg);
  const note = mult === 0 ? ' (inmune)' : mult === 2 ? ' (vulnerable)' : mult === 0.5 ? ' (resiste)' : '';
  cs.log.push(`${target.name} recibe ${dmg} de daño ${type}${note}. [${target.hp}/${target.maxHp} PV]`);
  if (target.hp === 0) cs.log.push(target.side === 'enemigo' ? `☠ ${target.name} cae.` : `✖ ${target.name} cae inconsciente.`);
  if (target.kind === 'creature' && target.hp > 0) checkPhase(cs, target);
  return dmg;
}

function checkPhase(cs: CombatState, c: Combatant) {
  const cr = creatureById(c.refId); if (!cr?.phases) return;
  while (c.phase < cr.phases.length && c.hp / c.maxHp <= cr.phases[c.phase].atHpPct) {
    const ph = cr.phases[c.phase]; c.phase++;
    cs.log.push(`⚠ FASE: ${ph.name}. ${ph.text}`);
    if (c.refId === 'capitan-bandido') c.zone = 'retaguardia';
  }
}

function addStatus(c: Combatant, id: StatusId, turns: number, source?: string) {
  const ex = c.statuses.find(s => s.id === id);
  if (ex) ex.turns = Math.max(ex.turns, turns); else c.statuses.push({ id, turns, source });
}

function saveMod(state: CampaignState, c: Combatant, ab: keyof Combatant['statuses'] | string): number {
  const a = ab as 'FUE' | 'DES' | 'CON' | 'INT' | 'SAB' | 'CAR';
  if (c.kind === 'pc') return mod(state.character.abilities[a]) + (state.character.saves.includes(a) ? proficiency(state.character.level) : 0) + (has(c, 'bendecido') ? 2 : 0);
  if (c.kind === 'companion') { const d = companionById(c.refId)!; const cls = classById(d.classId)!; return mod(d.abilities[a]) + (cls.saves.includes(a) ? 2 : 0) + (has(c, 'bendecido') ? 2 : 0); }
  const cr = creatureById(c.refId)!; return mod(cr.abilities[a]) + Math.floor(cr.level / 3);
}

// ---------------- Inicio ----------------
export function startCombat(state: CampaignState, rng: Rng, enemyIds: string[], opts: { surprise?: 'jugador' | 'enemigo' } = {}): CombatState {
  const ch = state.character;
  const combatants: Combatant[] = [];
  const w = weaponOf(ch);
  combatants.push({
    uid: PC_UID, side: 'aliado', kind: 'pc', refId: 'pc', name: ch.name, hp: ch.hp, maxHp: ch.maxHp, def: defense(ch),
    initiative: 0, speed: raceById(ch.raceId)?.speed ?? 9, zone: w.range === 'larga' ? 'retaguardia' : 'vanguardia',
    statuses: ch.statuses.map(s => ({ ...s })), defendBonus: 0, cover: false, phase: 0, fled: false, usedOnce: [],
  });
  for (const [id, cst] of Object.entries(state.companions)) {
    if (!cst.inParty || !cst.alive || cst.hp <= 0) continue;
    const st = companionCombatStats(id, cst);
    combatants.push({ uid: `comp-${id}`, side: 'aliado', kind: 'companion', refId: id, name: st.name, hp: cst.hp, maxHp: cst.maxHp, def: st.def,
      initiative: 0, speed: st.speed, zone: st.ranged ? 'retaguardia' : 'vanguardia', statuses: cst.statuses.map(s => ({ ...s })),
      defendBonus: 0, cover: false, phase: 0, fled: false, usedOnce: [] });
  }
  const counts: Record<string, number> = {};
  for (const eid of enemyIds) {
    const cr = creatureById(eid); if (!cr) continue;
    counts[eid] = (counts[eid] ?? 0) + 1;
    const n = enemyIds.filter(x => x === eid).length > 1 ? ` ${counts[eid]}` : '';
    const rangedOnly = cr.attacks.every(a => a.range !== 'cuerpo');
    combatants.push({ uid: `e-${eid}-${counts[eid]}`, side: 'enemigo', kind: 'creature', refId: eid, name: cr.name + n, hp: cr.hp, maxHp: cr.hp,
      def: cr.def, initiative: 0, speed: cr.speed, zone: rangedOnly ? 'retaguardia' : 'vanguardia', statuses: [], defendBonus: 0,
      cover: false, phase: 0, fled: false, usedOnce: [] });
  }
  const cs: CombatState = { id: `c${state.nextId}`, round: 1, order: [], turnIdx: 0, combatants, log: [], locationId: state.locationId, movedThisTurn: false, xpEarned: 0 };
  cs.log.push(`⚔ Comienza el combate: ${combatants.filter(c => c.side === 'enemigo').map(c => c.name).join(', ')}.`);
  for (const c of combatants) {
    const m = c.kind === 'pc' ? initiativeMod(ch) : c.kind === 'companion' ? mod(companionById(c.refId)!.abilities.DES) : mod(creatureById(c.refId)!.abilities.DES);
    const bonus = opts.surprise === 'jugador' && c.side === 'aliado' ? 10 : opts.surprise === 'enemigo' && c.side === 'enemigo' ? 10 : 0;
    const r = rollD20(rng, m + bonus, `Iniciativa de ${c.name}`);
    c.initiative = r.rec.total;
  }
  cs.order = [...combatants].sort((a, b) => b.initiative - a.initiative || (a.side === 'aliado' ? -1 : 1)).map(c => c.uid);
  cs.log.push('Orden de iniciativa: ' + cs.order.map(u => { const c = combatants.find(x => x.uid === u)!; return `${c.name} (${c.initiative})`; }).join(' → '));
  return cs;
}

export const currentCombatant = (cs: CombatState) => cs.combatants.find(c => c.uid === cs.order[cs.turnIdx])!;
const opponents = (cs: CombatState, c: Combatant) => cs.combatants.filter(x => x.side !== c.side && alive(x));
const allies = (cs: CombatState, c: Combatant) => cs.combatants.filter(x => x.side === c.side && alive(x));

/** ¿Puede `att` alcanzar a `tgt` con un ataque cuerpo a cuerpo? */
export function canMelee(cs: CombatState, att: Combatant, tgt: Combatant): boolean {
  if (att.zone !== 'vanguardia') return false;
  if (tgt.zone === 'vanguardia') return true;
  return !opponents(cs, att).some(o => o.zone === 'vanguardia');
}

// ---------------- Ataque genérico ----------------
interface AttackSpec { name: string; bonus: number; damage: string; dmgMod: number; type: DamageType; range: 'cuerpo' | 'corta' | 'larga'; advantage?: boolean; extraDice?: string; status?: { id: StatusId; turns: number; save?: string; dc?: number }; critRange?: number }

function performAttack(cs: CombatState, state: CampaignState, rng: Rng, att: Combatant, tgt: Combatant, spec: AttackSpec): boolean {
  const ranged = spec.range !== 'cuerpo';
  let adv = !!spec.advantage || has(att, 'oculto') || (has(tgt, 'derribado') && !ranged) || has(tgt, 'cegado');
  let dis = has(att, 'envenenado') || has(att, 'asustado') || has(att, 'cegado') || has(tgt, 'oculto') || (has(tgt, 'derribado') && ranged);
  if (ranged && att.zone === 'vanguardia' && opponents(cs, att).some(o => o.zone === 'vanguardia')) dis = true;
  if (adv && dis) { adv = false; dis = false; }
  const bonus = spec.bonus + (has(att, 'bendecido') ? 2 : 0);
  const { rec, natural } = rollD20(rng, bonus, `${att.name}: ${spec.name} contra ${tgt.name}`, { advantage: adv, disadvantage: dis, lucky: att.kind === 'pc' && state.character.raceId === 'mediano', pc: att.kind === 'pc' });
  att.statuses = att.statuses.filter(s => s.id !== 'oculto');
  const def = effectiveDef(tgt, ranged);
  const crit = natural >= (spec.critRange ?? 20);
  rec.target = def; rec.success = natural !== 1 && (crit || rec.total >= def); rec.crit = crit ? 'exito' : natural === 1 ? 'fracaso' : null;
  if (natural === 1 || (!crit && rec.total < def)) {
    cs.log.push(`${att.name} usa ${spec.name} contra ${tgt.name}: ${rec.kept}${bonus >= 0 ? '+' : ''}${bonus}=${rec.total} vs DEF ${def} → falla${natural === 1 ? ' (pifia)' : ''}.`);
    return false;
  }
  cs.log.push(`${att.name} usa ${spec.name} contra ${tgt.name}: ${rec.kept}${bonus >= 0 ? '+' : ''}${bonus}=${rec.total} vs DEF ${def} → ${crit ? '¡CRÍTICO!' : 'impacta'}.`);
  const d = roll(rng, spec.damage, `Daño de ${spec.name}`, spec.dmgMod, crit);
  let total = d.total;
  if (spec.extraDice) total += roll(rng, spec.extraDice, `Daño extra (${spec.name})`, 0, crit).total;
  applyDamage(cs, state, tgt, total, spec.type);
  if (spec.status && tgt.hp > 0) {
    if (spec.status.save && spec.status.dc) {
      const sv = rollD20(rng, saveMod(state, tgt, spec.status.save), `Salvación de ${tgt.name}`);
      if (sv.rec.total >= spec.status.dc) { cs.log.push(`${tgt.name} resiste el efecto (${sv.rec.total} vs CD ${spec.status.dc}).`); return true; }
    }
    addStatus(tgt, spec.status.id, spec.status.turns, att.name);
    cs.log.push(`${tgt.name} queda ${spec.status.id}.`);
  }
  return true;
}

function pcWeaponSpec(state: CampaignState): AttackSpec {
  const ch = state.character; const w = weaponOf(ch);
  return { name: w.item?.name ?? 'Puñetazo', bonus: attackBonus(ch), damage: w.damage, dmgMod: attackAbilityMod(ch), type: w.type, range: w.range,
    critRange: ch.specialization === 'campeon' ? 19 : 20 };
}

function creatureAttackSpec(a: CreatureAttack): AttackSpec {
  return { name: a.name, bonus: a.bonus, damage: a.damage, dmgMod: 0, type: a.type, range: a.range,
    status: a.status ? { id: a.status.id, turns: a.status.turns, save: a.status.save, dc: a.status.dc } : undefined };
}

// ---------------- Acción del jugador ----------------
export interface ActionResult { ok: boolean; error?: string }

export function playerAction(state: CampaignState, rng: Rng, action: CombatAction): ActionResult {
  const cs = state.combat; if (!cs || cs.over) return { ok: false, error: 'No hay combate activo.' };
  const pc = currentCombatant(cs);
  if (pc.uid !== PC_UID) return { ok: false, error: 'No es tu turno.' };
  const ch = state.character;
  const target = 'target' in action && action.target ? cs.combatants.find(c => c.uid === action.target) : undefined;

  switch (action.type) {
    case 'move': {
      if (cs.movedThisTurn) return { ok: false, error: 'Ya te has movido este turno.' };
      if (has(pc, 'derribado')) { pc.statuses = pc.statuses.filter(s => s.id !== 'derribado'); cs.movedThisTurn = true; cs.log.push(`${pc.name} se levanta.`); return { ok: true }; }
      pc.zone = pc.zone === 'vanguardia' ? 'retaguardia' : 'vanguardia'; pc.cover = false; cs.movedThisTurn = true;
      cs.log.push(`${pc.name} se mueve a la ${pc.zone}.`);
      return { ok: true };
    }
    case 'attack': {
      if (!target || !alive(target) || target.side !== 'enemigo') return { ok: false, error: 'Objetivo no válido.' };
      const spec = pcWeaponSpec(state);
      if (spec.range === 'cuerpo' && !canMelee(cs, pc, target)) return { ok: false, error: 'No alcanzas a ese objetivo cuerpo a cuerpo (muévete a vanguardia o elige otro).' };
      performAttack(cs, state, rng, pc, target, spec);
      break;
    }
    case 'ability': {
      if (action.abilityId === 'aliento-draco') {
        if (ch.raceId !== 'draconido') return { ok: false, error: 'Habilidad no disponible.' };
        if (pc.usedOnce.includes('aliento')) return { ok: false, error: 'Ya usaste tu aliento en este combate.' };
        if (ch.stamina < 3) return { ok: false, error: 'Resistencia insuficiente.' };
        ch.stamina -= 3; pc.usedOnce.push('aliento');
        cs.log.push(`${pc.name} exhala un cono de fuego.`);
        const dmg = roll(rng, '2d6', 'Aliento dracónico');
        for (const e of opponents(cs, pc)) {
          const sv = rollD20(rng, saveMod(state, e, 'DES'), `Salvación DES de ${e.name}`);
          applyDamage(cs, state, e, sv.rec.total >= 8 + mod(ch.abilities.CON) + proficiency(ch.level) ? Math.floor(dmg.total / 2) : dmg.total, 'fuego');
        }
        break;
      }
      const ab = availableAbilities(ch).find(a => a.id === action.abilityId);
      if (!ab) return { ok: false, error: 'Habilidad no disponible a tu nivel.' };
      if ((ab.cost.stamina ?? 0) > ch.stamina || (ab.cost.mana ?? 0) > ch.mana) return { ok: false, error: 'No tienes recursos suficientes.' };
      const eff = ab.effect;
      if (eff.kind === 'attack') {
        if (!target || !alive(target) || target.side !== 'enemigo') return { ok: false, error: 'Elige un enemigo.' };
        const spec = pcWeaponSpec(state);
        if (spec.range === 'cuerpo' && !canMelee(cs, pc, target)) return { ok: false, error: 'No alcanzas a ese objetivo.' };
        spec.name = ab.name; spec.advantage = eff.advantage; spec.extraDice = eff.bonusDamage;
        if (eff.status) spec.status = { id: eff.status, turns: eff.statusTurns ?? 1, save: 'CON', dc: 8 + attackAbilityMod(ch) + proficiency(ch.level) };
        performAttack(cs, state, rng, pc, target, spec);
      } else if (eff.kind === 'heal') {
        if (ab.id === 'recuperacion-arcana') { const r = roll(rng, '1d6', ab.name, ch.level); ch.mana = Math.min(ch.maxMana, ch.mana + r.total); cs.log.push(`${pc.name} recupera ${r.total} de maná.`); }
        else if (ab.id === 'pacto-sangre') { const r = roll(rng, '1d6', ab.name); pc.hp = Math.max(1, pc.hp - r.total); ch.mana = Math.min(ch.maxMana, ch.mana + r.total * 2); cs.log.push(`${pc.name} sacrifica ${r.total} PV y gana ${r.total * 2} de maná.`); }
        else { const r = roll(rng, eff.dice, ab.name, ch.level); pc.hp = Math.min(pc.maxHp, pc.hp + r.total); cs.log.push(`${pc.name} recupera ${r.total} PV.`); }
      } else if (eff.kind === 'defend') { pc.defendBonus = eff.defBonus; cs.log.push(`${pc.name} adopta ${ab.name} (+${eff.defBonus} DEF).`); }
      else if (eff.kind === 'buff') {
        const tg = eff.ally ? allies(cs, pc) : [pc];
        for (const t of tg) addStatus(t, eff.status, eff.turns, pc.name);
        cs.log.push(`${pc.name} usa ${ab.name}.`);
      }
      ch.stamina -= ab.cost.stamina ?? 0; ch.mana -= ab.cost.mana ?? 0;
      break;
    }
    case 'spell': {
      const sp = spellById(action.spellId);
      if (!sp || !ch.spells.includes(sp.id) || !sp.combat) return { ok: false, error: 'No conoces ese hechizo o no sirve en combate.' };
      if (ch.mana < sp.manaCost) return { ok: false, error: 'Maná insuficiente.' };
      const r = castSpell(cs, state, rng, pc, sp.id, target);
      if (!r.ok) return r;
      ch.mana -= sp.manaCost;
      break;
    }
    case 'defend': pc.defendBonus = 2; cs.log.push(`${pc.name} se pone en guardia (+2 DEF).`); break;
    case 'cover':
      if (pc.zone !== 'retaguardia') return { ok: false, error: 'Sólo puedes cubrirte en la retaguardia.' };
      pc.cover = true; cs.log.push(`${pc.name} se pone a cubierto (+2 DEF contra ataques a distancia).`); break;
    case 'item': {
      const it = itemById(action.itemId);
      if (!it?.use || !state.inventory.some(e => e.itemId === it.id)) return { ok: false, error: 'No tienes ese objeto usable.' };
      const tg = target && target.side === 'aliado' && alive(target) ? target : pc;
      removeItem(state.inventory, it.id, 1);
      useConsumable(cs, state, rng, tg, it.id);
      break;
    }
    case 'flee': {
      const engaged = opponents(cs, pc).filter(o => o.zone === 'vanguardia').length;
      const dc = 10 + engaged * 2;
      const r = rollD20(rng, mod(ch.abilities.DES), 'Huida (DES)', { pc: true });
      r.rec.target = dc; r.rec.success = r.rec.total >= dc;
      if (r.rec.total >= dc) { cs.over = 'huida'; cs.log.push(`${pc.name} logra huir (${r.rec.total} vs CD ${dc}).`); }
      else cs.log.push(`${pc.name} intenta huir pero no lo consigue (${r.rec.total} vs CD ${dc}).`);
      break;
    }
    case 'parley': {
      if (!target || target.side !== 'enemigo' || !alive(target)) return { ok: false, error: 'Objetivo no válido.' };
      const cr = creatureById(target.refId);
      if (!cr?.canParley) { cs.log.push(`${target.name} no entiende o no quiere negociar.`); break; }
      const wounded = opponents(cs, pc).reduce((a, e) => a + e.hp, 0) / opponents(cs, pc).reduce((a, e) => a + e.maxHp, 0);
      const dc = wounded <= 0.5 ? 13 : cr.behavior === 'cobarde' ? 13 : 16;
      const best = Math.max(...(['persuasion', 'intimidacion'] as const).map(s => mod(ch.abilities.CAR) + (ch.skills.includes(s) ? proficiency(ch.level) : 0)));
      const r = rollD20(rng, best, `Negociar con ${target.name}`, { pc: true });
      r.rec.target = dc; r.rec.success = r.rec.total >= dc;
      if (r.rec.total >= dc) { cs.over = 'pacto'; cs.log.push(`${target.name} acepta parlamentar (${r.rec.total} vs CD ${dc}). El combate se detiene.`); }
      else cs.log.push(`${target.name} rechaza tus palabras (${r.rec.total} vs CD ${dc}).`);
      break;
    }
  }
  checkEnd(cs);
  if (!cs.over) endTurn(state, rng);
  return { ok: true };
}

function useConsumable(cs: CombatState, state: CampaignState, rng: Rng, tg: Combatant, itemId: string) {
  const it = itemById(itemId)!; const u = it.use!;
  cs.log.push(`${tg.name} usa ${it.name}.`);
  if (u.heal) { const r = roll(rng, u.heal, it.name); tg.hp = Math.min(tg.maxHp, tg.hp + r.total); cs.log.push(`Recupera ${r.total} PV.`); }
  if (u.mana && tg.kind === 'pc') state.character.mana = Math.min(state.character.maxMana, state.character.mana + u.mana);
  if (u.stamina && tg.kind === 'pc') state.character.stamina = Math.min(state.character.maxStamina, state.character.stamina + u.stamina);
  if (u.cure) tg.statuses = tg.statuses.filter(s => !u.cure!.includes(s.id));
  if (u.grant) addStatus(tg, u.grant, u.turns ?? 3);
}

function castSpell(cs: CombatState, state: CampaignState, rng: Rng, caster: Combatant, spellId: string, target?: Combatant, casterStats?: { atk: number; dc: number }): ActionResult {
  const sp = spellById(spellId)!; const eff = sp.effect;
  const atk = casterStats?.atk ?? spellAttack(state.character); const dc = casterStats?.dc ?? spellDc(state.character);
  cs.log.push(`${caster.name} lanza ${sp.name}.`);
  if (eff.kind === 'damage') {
    const targets = eff.area ? opponents(cs, caster) : target && alive(target) && target.side !== caster.side ? [target] : [];
    if (!targets.length) return { ok: false, error: 'Elige un enemigo como objetivo.' };
    const dmg = roll(rng, eff.dice, sp.name);
    let dealt = 0;
    for (const t of targets) {
      if (sp.id === 'proyectil') { dealt += applyDamage(cs, state, t, dmg.total, eff.type); continue; }
      if (eff.save) {
        const sv = rollD20(rng, saveMod(state, t, eff.save), `Salvación ${eff.save} de ${t.name}`);
        const saved = sv.rec.total >= dc;
        cs.log.push(`${t.name} ${saved ? 'resiste parcialmente' : 'no resiste'} (${sv.rec.total} vs CD ${dc}).`);
        dealt += applyDamage(cs, state, t, saved ? Math.floor(dmg.total / 2) : dmg.total, eff.type);
        if (!saved && eff.status && t.hp > 0) { addStatus(t, eff.status, 2, caster.name); cs.log.push(`${t.name} queda ${eff.status}.`); }
      } else {
        const r = rollD20(rng, atk, `Ataque mágico contra ${t.name}`, { pc: caster.kind === 'pc' });
        const d = effectiveDef(t, sp.range !== 'cuerpo');
        r.rec.target = d; r.rec.success = r.natural === 20 || (r.natural !== 1 && r.rec.total >= d);
        if (r.natural === 20 || (r.natural !== 1 && r.rec.total >= d)) dealt += applyDamage(cs, state, t, r.natural === 20 ? dmg.total * 2 : dmg.total, eff.type);
        else cs.log.push(`El hechizo falla (${r.rec.total} vs DEF ${d}).`);
      }
    }
    if (sp.id === 'drenaje' && dealt > 0) { const h = Math.floor(dealt / 2); caster.hp = Math.min(caster.maxHp, caster.hp + h); cs.log.push(`${caster.name} absorbe ${h} PV.`); }
  } else if (eff.kind === 'heal') {
    const tg = target && target.side === caster.side && alive(target) ? target : caster;
    const r = roll(rng, eff.dice, sp.name);
    tg.hp = Math.min(tg.maxHp, tg.hp + r.total); cs.log.push(`${tg.name} recupera ${r.total} PV.`);
  } else if (eff.kind === 'status') {
    if (eff.ally) { for (const a of allies(cs, caster)) addStatus(a, eff.status, eff.turns, caster.name); cs.log.push(`Los aliados quedan ${eff.status}.`); }
    else if (!eff.save) { addStatus(caster, eff.status, eff.turns, caster.name); cs.log.push(`${caster.name} queda ${eff.status}.`); }
    else {
      if (!target || !alive(target) || target.side === caster.side) return { ok: false, error: 'Elige un enemigo como objetivo.' };
      const sv = rollD20(rng, saveMod(state, target, eff.save), `Salvación de ${target.name}`);
      if (sv.rec.total >= dc) cs.log.push(`${target.name} resiste (${sv.rec.total} vs CD ${dc}).`);
      else { addStatus(target, eff.status, eff.turns, caster.name); cs.log.push(`${target.name} queda ${eff.status}.`); }
    }
  } else if (sp.id === 'esqueleto') {
    const sk = creatureById('esqueleto')!;
    cs.combatants.push({ uid: `s-${cs.combatants.length}`, side: caster.side, kind: 'summon', refId: 'esqueleto', name: 'Esqueleto alzado', hp: sk.hp, maxHp: sk.hp, def: sk.def,
      initiative: caster.initiative - 1, speed: sk.speed, zone: 'vanguardia', statuses: [], defendBonus: 0, cover: false, phase: 0, fled: false, usedOnce: [] });
    cs.order.splice(cs.turnIdx + 1, 0, `s-${cs.combatants.length - 1}`);
    cs.log.push('Un esqueleto se alza de los restos y se une a la lucha.');
  } else cs.log.push('El hechizo no tiene efecto en combate.');
  return { ok: true };
}

// ---------------- Turnos e IA ----------------
function checkEnd(cs: CombatState) {
  if (cs.over) return;
  const pc = cs.combatants.find(c => c.uid === PC_UID)!;
  if (!cs.combatants.some(c => c.side === 'enemigo' && alive(c))) cs.over = 'victoria';
  else if (pc.hp <= 0) cs.over = 'derrota';
}

/** Procesa el inicio de turno (estados). Devuelve false si el combatiente pierde el turno. */
function startTurn(cs: CombatState, state: CampaignState, rng: Rng, c: Combatant): boolean {
  c.defendBonus = 0;
  let skip = false;
  for (const s of c.statuses) {
    if (s.id === 'envenenado') applyDamage(cs, state, c, roll(rng, '1d4', 'Veneno').total, 'veneno');
    if (s.id === 'ardiendo') applyDamage(cs, state, c, roll(rng, '1d6', 'Quemadura').total, 'fuego');
    if (s.id === 'sangrando') applyDamage(cs, state, c, roll(rng, '1d4', 'Sangrado').total, 'cortante');
    if (s.id === 'aturdido' || s.id === 'hechizado') skip = true;
  }
  c.statuses = c.statuses.map(s => ({ ...s, turns: s.turns - 1 })).filter(s => s.turns > 0 || s.id === 'oculto' && s.turns >= 0);
  c.statuses = c.statuses.filter(s => s.turns > 0);
  if (skip) cs.log.push(`${c.name} pierde su turno.`);
  return !skip && c.hp > 0;
}

export function endTurn(state: CampaignState, rng: Rng) {
  const cs = state.combat!;
  for (let guard = 0; guard < 100 && !cs.over; guard++) {
    cs.turnIdx++;
    cs.movedThisTurn = false;
    if (cs.turnIdx >= cs.order.length) { cs.turnIdx = 0; cs.round++; cs.log.push(`— Ronda ${cs.round} —`); }
    const c = currentCombatant(cs);
    if (!alive(c)) continue;
    const canAct = startTurn(cs, state, rng, c);
    checkEnd(cs); if (cs.over) break;
    if (c.uid === PC_UID) { if (canAct) return; else continue; }
    if (canAct) aiTurn(cs, state, rng, c);
    checkEnd(cs);
  }
}

function pickTarget(cs: CombatState, rng: Rng, att: Combatant, melee: boolean, behavior: string): Combatant | undefined {
  let pool = opponents(cs, att);
  if (melee) pool = pool.filter(t => canMelee(cs, att, t));
  if (!pool.length) return undefined;
  if (behavior === 'tactico' || behavior === 'inteligente') return [...pool].sort((a, b) => a.hp - b.hp)[0];
  if (behavior === 'territorial') return pool.find(p => p.zone === 'vanguardia') ?? pool[0];
  return pool[Math.floor(rng.float() * pool.length)];
}

function aiTurn(cs: CombatState, state: CampaignState, rng: Rng, c: Combatant) {
  if (c.kind === 'creature' || (c.kind === 'summon' && c.side === 'enemigo')) return creatureTurn(cs, state, rng, c);
  if (c.kind === 'summon') { const t = pickTarget(cs, rng, c, true, 'agresivo') ?? pickTarget(cs, rng, c, false, 'agresivo'); if (t) performAttack(cs, state, rng, c, t, creatureAttackSpec(creatureById('esqueleto')!.attacks[0])); return; }
  // Compañero
  const def = companionById(c.refId)!; const cst = state.companions[c.refId];
  const st = companionCombatStats(c.refId, cst);
  // Curación de emergencia: Corvin no cura; Dagna usa segundo aliento
  if (def.classId === 'guerrero' && c.hp < c.maxHp * 0.35 && !c.usedOnce.includes('aliento2')) {
    c.usedOnce.push('aliento2'); const r = roll(rng, '1d10', 'Segundo aliento', cst.level); c.hp = Math.min(c.maxHp, c.hp + r.total);
    cs.log.push(`${c.name} recupera el aliento (+${r.total} PV).`); return;
  }
  if (def.classId === 'hechicero' && cst.mana >= 3) {
    const t = pickTarget(cs, rng, c, false, 'tactico'); if (t) { cst.mana -= 3; castSpell(cs, state, rng, c, 'proyectil', t, { atk: st.atk, dc: 8 + st.atk }); return; }
  }
  const melee = !st.ranged;
  if (melee && c.zone !== 'vanguardia') { c.zone = 'vanguardia'; cs.log.push(`${c.name} avanza a la vanguardia.`); }
  const t = pickTarget(cs, rng, c, melee, 'tactico');
  if (!t) { cs.log.push(`${c.name} busca una apertura.`); return; }
  const adv = def.classId === 'picaro' && opponents(cs, c).some(o => o !== t && o.zone === 'vanguardia') ? false : def.classId === 'picaro';
  performAttack(cs, state, rng, c, t, { name: st.weaponName, bonus: st.atk, damage: st.damage, dmgMod: st.dmgMod, type: st.type, range: st.ranged ? 'larga' : 'cuerpo', advantage: adv, extraDice: def.classId === 'picaro' && adv ? '1d6' : undefined });
}

function creatureTurn(cs: CombatState, state: CampaignState, rng: Rng, c: Combatant) {
  const cr = creatureById(c.refId)!;
  // Moral: huir si está muy herido (los no muertos con moral 0 nunca huyen)
  if (cr.morale > 0 && c.hp / c.maxHp <= cr.morale && cr.behavior !== 'inteligente') {
    c.fled = true; cs.log.push(`${c.name} huye del combate.`); return;
  }
  const attacks = [...cr.attacks, ...(cr.phases?.slice(0, c.phase).flatMap(p => p.addAttack ? [p.addAttack] : []) ?? [])];
  // Ataque en área si hay varios objetivos y el monstruo es inteligente
  const area = attacks.find(a => a.area);
  if (area && opponents(cs, c).length >= 2 && (cr.behavior === 'inteligente' || rng.float() < 0.5)) {
    cs.log.push(`${c.name} usa ${area.name}.`);
    for (const t of opponents(cs, c)) performAttack(cs, state, rng, c, t, creatureAttackSpec(area));
    return;
  }
  const meleeAtk = attacks.find(a => a.range === 'cuerpo' && !a.area);
  const rangedAtk = attacks.find(a => a.range !== 'cuerpo' && !a.area);
  // Tácticos con arma a distancia prefieren mantenerse atrás
  if (rangedAtk && (c.zone === 'retaguardia' || !meleeAtk)) {
    const t = pickTarget(cs, rng, c, false, cr.behavior); if (t) { performAttack(cs, state, rng, c, t, creatureAttackSpec(rangedAtk)); return; }
  }
  if (meleeAtk) {
    if (c.zone !== 'vanguardia') { c.zone = 'vanguardia'; cs.log.push(`${c.name} carga hacia la vanguardia.`); }
    const t = pickTarget(cs, rng, c, true, cr.behavior);
    if (t) { performAttack(cs, state, rng, c, t, creatureAttackSpec(meleeAtk)); return; }
  }
  if (rangedAtk) { const t = pickTarget(cs, rng, c, false, cr.behavior); if (t) performAttack(cs, state, rng, c, t, creatureAttackSpec(rangedAtk)); }
}

/** Si el primer turno no es del jugador, avanza la IA hasta él. */
export function runUntilPlayer(state: CampaignState, rng: Rng) {
  const cs = state.combat!;
  const c = currentCombatant(cs);
  if (c.uid === PC_UID) { if (!startTurn(cs, state, rng, c)) endTurn(state, rng); return; }
  if (alive(c) && startTurn(cs, state, rng, c)) aiTurn(cs, state, rng, c);
  checkEnd(cs);
  if (!cs.over) endTurn(state, rng);
}

/** Copia PV/estados del combate al personaje y compañeros. */
export function syncBack(state: CampaignState) {
  const cs = state.combat; if (!cs) return;
  for (const c of cs.combatants) {
    if (c.kind === 'pc') { state.character.hp = c.hp; state.character.statuses = c.statuses.filter(s => s.id !== 'oculto') as ActiveStatus[]; }
    if (c.kind === 'companion') { const s = state.companions[c.refId]; s.hp = c.hp; s.statuses = c.statuses.filter(x => x.id !== 'oculto'); }
  }
}

export const zoneName = (z: Zone) => z === 'vanguardia' ? 'Vanguardia' : 'Retaguardia';
