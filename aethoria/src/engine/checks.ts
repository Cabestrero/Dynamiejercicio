import type { Ability, SkillId } from '../data/types';
import { skillById } from '../data/classes';
import type { Character, CheckRequest, CheckResult } from '../state/types';
import { Rng, RollRecord } from './rng';
import { mod, proficiency } from './character';

export const DIFFICULTIES = [
  { dc: 5, name: 'Muy fácil' }, { dc: 10, name: 'Fácil' }, { dc: 13, name: 'Moderada' },
  { dc: 16, name: 'Difícil' }, { dc: 20, name: 'Muy difícil' }, { dc: 25, name: 'Extrema' },
];
export const VALID_DCS = DIFFICULTIES.map(d => d.dc);
export const difficultyName = (dc: number) => DIFFICULTIES.find(d => d.dc === dc)?.name ?? `CD ${dc}`;
/** Ajusta cualquier CD propuesta a la escala oficial más cercana. */
export const normalizeDc = (dc: number) => VALID_DCS.reduce((best, d) => Math.abs(d - dc) < Math.abs(best - dc) ? d : best, 13);

export interface D20Options { advantage?: boolean; disadvantage?: boolean; lucky?: boolean; pc?: boolean }

/** Tirada de d20 con ventaja/desventaja (se anulan entre sí) y suerte mediana (repite un 1 natural). */
export function rollD20(rng: Rng, modifier: number, purpose: string, opt: D20Options = {}): { rec: RollRecord; natural: number } {
  const start = rng.counter;
  const adv = !!opt.advantage && !opt.disadvantage;
  const dis = !!opt.disadvantage && !opt.advantage;
  const dice: number[] = [rng.die(20)];
  if (adv || dis) dice.push(rng.die(20));
  let kept = adv ? Math.max(...dice) : dis ? Math.min(...dice) : dice[0];
  if (opt.lucky && kept === 1) { const r = rng.die(20); dice.push(r); kept = r; }
  const rec = rng.record({ id: start, notation: `1d20${adv ? ' (ventaja)' : dis ? ' (desventaja)' : ''}${modifier >= 0 ? '+' : ''}${modifier}`, dice, kept, modifier, total: kept + modifier, purpose, ...(opt.pc ? { actor: 'pc' as const } : {}) });
  return { rec, natural: kept };
}

export function checkModifier(ch: Character, req: Pick<CheckRequest, 'ability' | 'skill' | 'save'>): number {
  const base = mod(ch.abilities[req.ability]);
  if (req.save) return base + (ch.saves.includes(req.ability) ? proficiency(ch.level) : 0);
  if (req.skill && ch.skills.includes(req.skill)) return base + proficiency(ch.level);
  return base;
}

/** Resuelve una prueba solicitada. Críticos: 20 natural siempre éxito, 1 natural siempre fracaso. */
export function resolveCheck(rng: Rng, ch: Character, req: CheckRequest): CheckResult {
  const skill = req.skill ? skillById(req.skill) : undefined;
  const ability: Ability = skill ? skill.ability : req.ability;
  const r = { ...req, ability };
  let modifier = checkModifier(ch, r);
  const statusIds = ch.statuses.map(s => s.id);
  const dis = !!req.disadvantage || statusIds.includes('envenenado') || statusIds.includes('agotado');
  if (statusIds.includes('bendecido') && req.save) modifier += 2;
  const label = req.save ? `Salvación de ${ability}` : skill ? `Prueba de ${skill.name}` : `Prueba de ${ability}`;
  const { rec, natural } = rollD20(rng, modifier, label, { advantage: req.advantage, disadvantage: dis, lucky: ch.raceId === 'mediano', pc: true });
  let success: boolean; let opposed: number | undefined;
  if (req.contestMod !== undefined) {
    const o = rollD20(rng, req.contestMod, 'Tirada enfrentada (oponente)');
    opposed = o.rec.total;
    success = rec.total > opposed || (rec.total === opposed && modifier >= req.contestMod);
  } else success = rec.total >= req.dc;
  const critical = natural === 20 ? 'exito' : natural === 1 ? 'fracaso' : null;
  if (critical === 'exito') success = true;
  if (critical === 'fracaso') success = false;
  rec.target = opposed ?? req.dc; rec.success = success; rec.crit = critical;
  return { request: r, roll: rec, total: rec.total, success, critical, margin: rec.total - (opposed ?? req.dc), opposed };
}

export function skillAbility(skill?: SkillId): Ability | undefined { return skill ? skillById(skill)?.ability : undefined; }
