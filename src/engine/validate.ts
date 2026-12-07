// PUERTA DEL MOTOR: valida y aplica las propuestas del DM. Nada narrativo cambia números sin pasar por aquí.
import { creatureById } from '../data/bestiary';
import { SKILLS, STATUSES } from '../data/classes';
import { FACTION_IDS, factionName } from '../data/factions';
import { itemById } from '../data/items';
import { companionById, DECISION_TAGS, questById } from '../data/quests';
import { ABILITIES } from '../data/types';
import { locationById, npcById } from '../data/valdoria';
import type { DmCheck, Proposal } from '../narrative/protocol';
import type { CampaignState, CheckRequest } from '../state/types';
import { addItem, removeItem, countItem } from './character';
import { normalizeDc } from './checks';
import { formatCoins } from './economy';
import { routesFrom, isSecretLocation, advanceTime } from './travel';

export interface TurnContext { checkSucceeded?: boolean; checkFailed?: boolean; checkSkill?: string; xpGiven: number; coinsGiven: number }
export interface Verdict { ok: boolean; reason?: string }

const clampInt = (n: unknown) => (typeof n === 'number' && Number.isFinite(n) ? Math.trunc(n) : NaN);

export function validateProposal(s: CampaignState, p: Proposal, ctx: TurnContext): Verdict {
  const lvl = s.character.level;
  switch (p.type) {
    case 'xp': {
      const a = clampInt(p.amount); const cap = (ctx.checkSucceeded ? 50 : 25) * lvl;
      if (!(a > 0)) return { ok: false, reason: 'XP no positiva' };
      if (ctx.xpGiven + a > cap) return { ok: false, reason: `XP excede el máximo por turno (${cap})` };
      return { ok: true };
    }
    case 'coins': {
      const a = clampInt(p.amount);
      if (Number.isNaN(a) || a === 0) return { ok: false, reason: 'Cantidad inválida' };
      if (a < 0 && -a > s.coins) return { ok: false, reason: 'No tiene tanto dinero' };
      if (a > 0 && ctx.coinsGiven + a > 200_000) return { ok: false, reason: 'Ganancia excesiva para un turno' };
      return { ok: true };
    }
    case 'item': {
      const it = itemById(p.itemId); const q = clampInt(p.qty);
      if (!it) return { ok: false, reason: `Objeto desconocido: ${p.itemId}` };
      if (!q) return { ok: false, reason: 'Cantidad inválida' };
      if (q > 3) return { ok: false, reason: 'Demasiadas unidades' };
      if (q < 0 && countItem(s.inventory, it.id) < -q) return { ok: false, reason: 'No posee el objeto' };
      if (q > 0 && it.price > 1_000_000 && it.kind !== 'clave') return { ok: false, reason: 'Objeto demasiado valioso para darlo narrativamente' };
      if (q > 0 && it.kind === 'clave' && countItem(s.inventory, it.id) > 0) return { ok: false, reason: 'Ya tiene ese objeto clave' };
      return { ok: true };
    }
    case 'reputation': {
      const d = clampInt(p.delta);
      if (!FACTION_IDS.includes(p.faction)) return { ok: false, reason: `Facción desconocida: ${p.faction}` };
      if (!d || Math.abs(d) > 15) return { ok: false, reason: 'Cambio de reputación fuera de rango' };
      return { ok: true };
    }
    case 'attitude': {
      const n = npcById(p.npc); const d = clampInt(p.delta);
      if (!n) return { ok: false, reason: `NPC desconocido: ${p.npc}` };
      if (n.locationId !== s.locationId && !s.npcs[p.npc]?.met) return { ok: false, reason: 'NPC no presente ni conocido' };
      if (!d || Math.abs(d) > 25) return { ok: false, reason: 'Cambio de actitud fuera de rango' };
      return { ok: true };
    }
    case 'npcMemory': {
      if (!npcById(p.npc)) return { ok: false, reason: `NPC desconocido: ${p.npc}` };
      if (!p.note || typeof p.note !== 'string') return { ok: false, reason: 'Nota vacía' };
      return { ok: true };
    }
    case 'quest': {
      const q = questById(p.quest);
      if (!q) return { ok: false, reason: `Misión desconocida: ${p.quest}` };
      const cur = s.quests[q.id];
      if (!cur) return p.stage === 'inicio' ? { ok: true } : { ok: false, reason: 'La misión debe iniciarse con "inicio"' };
      if (cur.status !== 'activa') return { ok: false, reason: 'La misión ya terminó' };
      const stage = q.stages.find(x => x.id === cur.stage);
      if (!stage?.next?.includes(p.stage)) return { ok: false, reason: `Transición no permitida ${cur.stage}→${p.stage}` };
      if (q.personal && !s.companions[q.personal]?.recruited) return { ok: false, reason: 'Misión personal de un compañero no reclutado' };
      return { ok: true };
    }
    case 'discover': {
      const l = locationById(p.location);
      if (!l) return { ok: false, reason: `Lugar desconocido: ${p.location}` };
      if (s.discovered[l.id]) return { ok: false, reason: 'Ya conocido' };
      if (isSecretLocation(l.id) && !routesFrom(s.locationId).some(r => r.dest === l.id)) return { ok: false, reason: 'Lugar secreto no accesible desde aquí' };
      return { ok: true };
    }
    case 'secret': {
      const loc = locationById(s.locationId)!;
      if (!loc.secrets.some(x => x.id === p.secret)) return { ok: false, reason: 'Ese secreto no está en esta localización' };
      if (s.secretsFound.includes(p.secret)) return { ok: false, reason: 'Ya descubierto' };
      return { ok: true };
    }
    case 'combat': {
      if (s.combat && !s.combat.over) return { ok: false, reason: 'Ya hay un combate' };
      if (!Array.isArray(p.enemies) || !p.enemies.length || p.enemies.length > 6) return { ok: false, reason: 'Lista de enemigos inválida' };
      const loc = locationById(s.locationId)!;
      for (const e of p.enemies) {
        const cr = creatureById(e);
        if (!cr) return { ok: false, reason: `Criatura desconocida: ${e}` };
        const plausible = loc.encounters.includes(e) || (cr.category === 'humanoide' && cr.level <= 2);
        if (!plausible) return { ok: false, reason: `${cr.name} no es plausible en ${loc.name}` };
      }
      return { ok: true };
    }
    case 'decision':
      if (!p.summary || !Array.isArray(p.tags)) return { ok: false, reason: 'Decisión mal formada' };
      return { ok: true };
    case 'damage': {
      const a = clampInt(p.amount);
      if (!ctx.checkFailed) return { ok: false, reason: 'El daño narrativo sólo procede tras una prueba fallada' };
      if (!(a > 0) || a > 6 * lvl + 6) return { ok: false, reason: 'Daño fuera de rango' };
      return { ok: true };
    }
    case 'heal': { const a = clampInt(p.amount); return a > 0 && a <= 10 ? { ok: true } : { ok: false, reason: 'Curación fuera de rango' }; }
    case 'status':
      if (!STATUSES.some(x => x.id === p.status)) return { ok: false, reason: 'Estado desconocido' };
      if (STATUSES.find(x => x.id === p.status)!.harmful && !ctx.checkFailed) return { ok: false, reason: 'Estado perjudicial sin prueba fallada' };
      return { ok: true };
    case 'journal': return p.text ? { ok: true } : { ok: false, reason: 'Texto vacío' };
    case 'time': { const h = clampInt(p.hours); return h >= 0 && h <= 72 ? { ok: true } : { ok: false, reason: 'Tiempo fuera de rango' }; }
    case 'recruit': {
      const c = companionById(p.companion);
      if (!c) return { ok: false, reason: 'Compañero desconocido' };
      const st = s.companions[c.id];
      if (st.recruited || !st.alive) return { ok: false, reason: 'No reclutable' };
      if (c.locationId !== s.locationId) return { ok: false, reason: 'No está aquí' };
      if (!ctx.checkSucceeded) return { ok: false, reason: 'Requiere superar una prueba' };
      return { ok: true };
    }
    case 'npcDeath': {
      const n = npcById(p.npc);
      if (!n || n.locationId !== s.locationId) return { ok: false, reason: 'NPC no presente' };
      return { ok: true };
    }
    case 'fact': return typeof p.text === 'string' && p.text.trim().length > 3 ? { ok: true } : { ok: false, reason: 'Hecho vacío' };
    case 'character': {
      if (typeof p.name !== 'string' || !p.name.trim() || typeof p.role !== 'string') return { ok: false, reason: 'Personaje mal formado' };
      return { ok: true };
    }
    case 'thread':
      if (p.close !== undefined) return s.memory.threads.some(t => t.id === p.close && t.open) ? { ok: true } : { ok: false, reason: 'Hilo inexistente o ya cerrado' };
      return typeof p.text === 'string' && p.text.trim().length > 3 ? { ok: true } : { ok: false, reason: 'Hilo vacío' };
    default: return { ok: false, reason: `Tipo de propuesta desconocido` };
  }
}

/** Aplica una propuesta YA validada. Devuelve un texto de registro para el jugador (o null). */
export function applyProposal(s: CampaignState, p: Proposal, ctx: TurnContext): string | null {
  const day = s.world.day;
  switch (p.type) {
    case 'xp': ctx.xpGiven += Math.trunc(p.amount); return null; // la XP se aplica en el reductor (subida de nivel)
    case 'coins': s.coins += Math.trunc(p.amount); if (p.amount > 0) ctx.coinsGiven += p.amount; return `${p.amount > 0 ? '+' : '−'}${formatCoins(Math.abs(p.amount))}`;
    case 'item': {
      const it = itemById(p.itemId)!; const q = Math.trunc(p.qty);
      if (q > 0) addItem(s.inventory, it.id, q); else removeItem(s.inventory, it.id, -q);
      return `${q > 0 ? 'Obtienes' : 'Pierdes'}: ${it.name}${Math.abs(q) > 1 ? ` ×${Math.abs(q)}` : ''}`;
    }
    case 'reputation':
      s.reputation[p.faction] = Math.max(-100, Math.min(100, (s.reputation[p.faction] ?? 0) + Math.trunc(p.delta)));
      return `Reputación con ${factionName(p.faction)} ${p.delta > 0 ? '+' : ''}${Math.trunc(p.delta)}`;
    case 'attitude': {
      const n = ensureNpc(s, p.npc); n.attitude = Math.max(-100, Math.min(100, n.attitude + Math.trunc(p.delta))); n.met = true;
      return `${npcById(p.npc)!.name}: actitud ${p.delta > 0 ? 'mejora' : 'empeora'}`;
    }
    case 'npcMemory': { const n = ensureNpc(s, p.npc); n.memories.push({ day, text: String(p.note).slice(0, 300) }); n.met = true; return null; }
    case 'quest': {
      const q = questById(p.quest)!; const stage = q.stages.find(x => x.id === p.stage);
      if (!stage) return null;
      const cur = s.quests[q.id] ?? (s.quests[q.id] = { stage: p.stage, status: 'activa', history: [] });
      cur.stage = p.stage; cur.history.push({ day, stage: p.stage });
      if (stage.end) cur.status = stage.end === 'exito' ? 'completada' : stage.end === 'fracaso' ? 'fallida' : 'alternativa';
      s.journal.push({ day, kind: 'mision', text: `${q.name}: ${stage.text}` });
      return p.stage === 'inicio' ? `Nueva misión: ${q.name}` : `Misión actualizada: ${q.name}`;
    }
    case 'discover': {
      const l = locationById(p.location)!; s.discovered[l.id] = 'rumor';
      s.journal.push({ day, kind: 'descubrimiento', text: `Has oído hablar de ${l.name}.` });
      return `Nuevo lugar en el mapa: ${l.name}`;
    }
    case 'secret': {
      const loc = locationById(s.locationId)!; const sec = loc.secrets.find(x => x.id === p.secret)!;
      s.secretsFound.push(sec.id); s.journal.push({ day, kind: 'descubrimiento', text: sec.text });
      if (sec.reward && itemById(sec.reward)) addItem(s.inventory, sec.reward, 1);
      return `Secreto descubierto${sec.reward ? ` (+${itemById(sec.reward)?.name})` : ''}`;
    }
    case 'decision': {
      const tags = p.tags.filter(t => (DECISION_TAGS as readonly string[]).includes(t));
      s.decisions.push({ day, summary: String(p.summary).slice(0, 300), tags });
      (p as { tags: string[] }).tags = tags;
      return null;
    }
    case 'damage': s.character.hp = Math.max(0, s.character.hp - Math.trunc(p.amount)); return `Recibes ${Math.trunc(p.amount)} de daño`;
    case 'heal': s.character.hp = Math.min(s.character.maxHp, s.character.hp + Math.trunc(p.amount)); return `Recuperas ${Math.trunc(p.amount)} PV`;
    case 'status': s.character.statuses.push({ id: p.status, turns: Math.max(1, Math.min(24, Math.trunc(p.turns) || 1)) }); return `Estado: ${p.status}`;
    case 'journal': s.journal.push({ day, kind: p.kind ?? 'nota', text: String(p.text).slice(0, 500) }); return null;
    case 'time': advanceTime(s, Math.trunc(p.hours)); return null;
    case 'recruit': { const st = s.companions[p.companion]; st.recruited = true; st.inParty = true; st.approval = Math.max(st.approval, 10); return `${companionById(p.companion)!.name} se une al grupo`; }
    case 'npcDeath': { const n = ensureNpc(s, p.npc); n.alive = false; s.journal.push({ day, kind: 'evento', text: `${npcById(p.npc)!.name} ha muerto.` }); return `${npcById(p.npc)!.name} ha muerto`; }
    case 'fact': {
      const m = s.memory; const text = p.text.trim().slice(0, 260);
      if (!m.facts.some(f => f.text === text)) m.facts.push({ id: s.nextId++, day, text, about: p.about ? String(p.about).slice(0, 60) : undefined });
      if (m.facts.length > 80) m.facts.splice(0, m.facts.length - 80);
      return null;
    }
    case 'character': {
      const m = s.memory; const name = p.name.trim().slice(0, 60);
      const loc = p.location && locationById(p.location) ? p.location : s.locationId;
      const ex = m.cast.find(c => c.name.toLowerCase() === name.toLowerCase());
      if (ex) { ex.role = p.role.slice(0, 80) || ex.role; if (p.note) ex.note = String(p.note).slice(0, 240); ex.locationId = loc; }
      else m.cast.push({ name, role: p.role.slice(0, 80), locationId: loc, note: String(p.note ?? '').slice(0, 240), day });
      if (m.cast.length > 40) m.cast.splice(0, m.cast.length - 40);
      return ex ? null : `Nuevo personaje: ${name}`;
    }
    case 'thread': {
      const m = s.memory;
      if (p.close !== undefined) { const t = m.threads.find(x => x.id === p.close); if (t) t.open = false; return null; }
      m.threads.push({ id: s.nextId++, day, text: p.text.trim().slice(0, 240), open: true });
      const open = m.threads.filter(t => t.open); if (open.length > 25) open[0].open = false;
      if (m.threads.length > 60) m.threads.splice(0, m.threads.length - 60);
      return null;
    }
    default: return null;
  }
}

export function ensureNpc(s: CampaignState, id: string) {
  return s.npcs[id] ?? (s.npcs[id] = { attitude: npcById(id)?.startingAttitude ?? 0, met: false, alive: true, memories: [] });
}

/** Convierte la petición de prueba del DM en una petición válida del motor (CD normalizada, habilidad/atributo existentes). */
export function sanitizeCheck(s: CampaignState, c: DmCheck, playerAction: string): CheckRequest | null {
  const skill = c.skill && SKILLS.some(x => x.id === c.skill) ? c.skill : undefined;
  const ability = skill ? SKILLS.find(x => x.id === skill)!.ability : c.ability && (ABILITIES as string[]).includes(c.ability) ? c.ability : undefined;
  if (!ability) return null;
  let contestMod: number | undefined;
  if (c.opponent) {
    const cr = creatureById(c.opponent);
    const npc = npcById(c.opponent);
    if (cr) contestMod = Math.floor((cr.abilities[ability] - 10) / 2) + Math.floor(cr.level / 2);
    else if (npc) contestMod = 2 + Math.floor((ensureNpc(s, npc.id).attitude < 0 ? 1 : 0));
  }
  return { skill, ability, dc: normalizeDc(c.dc), reason: String(c.reason).slice(0, 200), advantage: c.advantage, disadvantage: c.disadvantage, save: c.save, contestMod, playerAction };
}
