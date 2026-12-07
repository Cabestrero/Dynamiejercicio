import { classById } from '../data/classes';
import { itemById } from '../data/items';
import { companionById, COMPANIONS } from '../data/quests';
import type { DamageType } from '../data/types';
import type { CampaignState, CompanionState } from '../state/types';
import { mod } from './character';

export function initialCompanionState(id: string): CompanionState {
  const d = companionById(id)!; const cls = classById(d.classId)!;
  const con = mod(d.abilities.CON);
  const maxHp = cls.hitDie + con + (d.level - 1) * (Math.floor(cls.hitDie / 2) + 1 + con);
  return { recruited: false, inParty: false, approval: 0, alive: true, left: false, hp: maxHp, maxHp,
    stamina: cls.baseStamina, mana: cls.baseMana, level: d.level, statuses: [], memories: [] };
}

export function companionCombatStats(id: string, st: CompanionState) {
  const d = companionById(id)!;
  const w = itemById(d.weapon)?.weapon ?? { damage: '1d4', type: 'contundente' as DamageType, ability: 'FUE' as const, range: 'cuerpo' as const };
  const a = itemById(d.armor ?? '')?.armor;
  const dex = mod(d.abilities.DES);
  const abilityMod = w.ability === 'FIN' ? Math.max(mod(d.abilities.FUE), dex) : mod(d.abilities[w.ability]);
  const prof = 2 + Math.floor((st.level - 1) / 4);
  return {
    name: d.name, def: 10 + (a?.def ?? 0) + (a?.maxDex !== undefined ? Math.min(dex, a.maxDex) : dex) + (d.classId === 'guerrero' ? 2 : 0),
    atk: abilityMod + prof, damage: w.damage, dmgMod: abilityMod, type: w.type, ranged: w.range === 'larga',
    weaponName: itemById(d.weapon)?.name ?? 'Puños', speed: d.race === 'enano' ? 7.5 : 9,
  };
}

export interface ApprovalChange { companionId: string; delta: number; reason: string }

/** Aplica una decisión etiquetada a todos los compañeros del grupo. Determinista: +8 por gusto, -10 por disgusto. */
export function applyDecisionToCompanions(state: CampaignState, tags: string[], summary: string): ApprovalChange[] {
  const out: ApprovalChange[] = [];
  for (const def of COMPANIONS) {
    const st = state.companions[def.id];
    if (!st?.inParty || !st.alive) continue;
    let delta = 0;
    for (const t of tags) { if (def.likes.includes(t)) delta += 8; if (def.dislikes.includes(t)) delta -= 10; }
    if (!delta) continue;
    st.approval = Math.max(-100, Math.min(100, st.approval + delta));
    st.memories.push({ day: state.world.day, text: summary, delta });
    out.push({ companionId: def.id, delta, reason: summary });
  }
  return out;
}

/** Devuelve los compañeros que abandonan el grupo por desaprobación (y los marca). */
export function checkDepartures(state: CampaignState): string[] {
  const gone: string[] = [];
  for (const def of COMPANIONS) {
    const st = state.companions[def.id];
    if (st?.inParty && st.alive && st.approval <= def.leaveBelow) { st.inParty = false; st.left = true; gone.push(def.id); }
  }
  return gone;
}

export const approvalLabel = (a: number) =>
  a >= 60 ? 'Devoción' : a >= 30 ? 'Amistad' : a >= 10 ? 'Simpatía' : a > -10 ? 'Neutral' : a > -30 ? 'Recelo' : a > -60 ? 'Hostilidad' : 'Ruptura';
