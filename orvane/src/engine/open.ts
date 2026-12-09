// Mundo abierto: viajar por el mapa, la reputación con cada facción, unirse y ascender, y practicar una senda.
// El narrador PROPONE; aquí se valida contra el mapa, las facciones y las sendas, y se aplica.
import { FACTIONS, factionById, type FactionId } from '../data/factions';
import { locationById, routesFrom, shortestPath } from '../data/map';
import { RANKS, sendaById, type SendaId } from '../data/sendas';
import type { CampaignState } from '../state/types';
import { sendaRank } from './character';
import { visitRegion, canUnlock, unlock } from './progress';
import { Rng } from './rng';
import { gainXp } from './sendas';
import { newFight } from './story';
import { BEASTS, beastById } from '../data/beasts';
import { rarityById } from '../data/rarity';
import { grantLoot, type LootSlot } from './loot';
import type { EnemyDef, StoryEvent } from './storyTypes';
import { unlockById } from '../data/unlocks';
import type { Bible } from './bibleTypes';
import { addClue, addCompanion, addQuest, closeQuest, companionAllies, companionsFollow, dropCompanion, resolve, stepQuest, threatDanger, threatStage, viaWhyNot } from './quests';
import type { ViaId } from '../data/threat';

type S = CampaignState;
type P = { type: string; [k: string]: unknown };

// ------------------------------------------------------------------ Facciones

export const standing = (s: S, id: FactionId) => s.factions?.[id] ?? { rep: 0, rank: 0 };
export const memberOf = (s: S) => FACTIONS.filter(f => standing(s, f.id).rank > 0);

/** Por qué no puedes llegar al siguiente rango de una facción ahora (null si puedes). */
export function whyNotRank(s: S, id: FactionId, place?: string): string | null {
  const f = factionById(id); if (!f) return 'Facción desconocida.';
  const st = standing(s, id);
  if (st.rank >= 3) return 'Ya tienes el rango más alto.';
  const rival = memberOf(s).find(m => f.rivals.includes(m.id) || m.rivals.includes(id));
  if (rival) return `Sirves a ${rival.name}, su enemiga.`;
  const next = f.ranks[st.rank];
  if (st.rep < next.rep) return `Necesitas reputación ${next.rep} (tienes ${st.rep}).`;
  if (next.senda && !next.senda.any.some(x => sendaRank(s.character, x) >= next.senda!.rank))
    return `Necesitas ${RANKS[next.senda.rank]} en ${next.senda.any.map(x => sendaById(x)!.name).join(' o ')}.`;
  if (place && !f.presence.includes(place)) return `Aquí no hay nadie de ${f.short} que pueda aceptarte.`;
  return null;
}

function setStanding(s: S, id: FactionId, v: { rep: number; rank: number }) {
  s.factions = { ...(s.factions ?? {}), [id]: v };
}

// ------------------------------------------------------------------ Encuentros

/** Lo que puede salirte al paso en cada región. */
export const FOES: Record<string, (EnemyDef & { regions: string[] })[]> = {
  bandido: [{ id: 'bandido', name: 'Bandido', hp: 7, def: 11, atk: 3, dmg: '1d6', regions: ['hjaldmark', 'vaskar', 'aurelia', 'kirasame', 'ishmer'] }],
  hueco: [{ id: 'hueco-menor', name: 'Hueco menor', hp: 6, def: 11, atk: 3, dmg: '1d6', regions: ['kirasame', 'ishmer', 'vaskar', 'mirr'] }],
  lobo: [{ id: 'lobo-ceniciento', name: 'Lobo ceniciento', hp: 8, def: 12, atk: 4, dmg: '1d6', regions: ['kirasame', 'hjaldmark'] }],
  centinela: [{ id: 'centinela', name: 'Centinela de estelita', hp: 12, def: 14, atk: 4, dmg: '1d8', regions: ['vaskar', 'mirr'] }],
  serpiente: [{ id: 'serpiente-niebla', name: 'Serpiente de niebla', hp: 14, def: 13, atk: 5, dmg: '1d10', regions: ['hjaldmark'] }],
  pirata: [{ id: 'pirata', name: 'Pirata', hp: 8, def: 12, atk: 4, dmg: '1d6', regions: ['velas'] }],
  soldado: [{ id: 'soldado', name: 'Soldado imperial', hp: 8, def: 13, atk: 4, dmg: '1d8', regions: ['aurelia', 'ishmer', 'kirasame'] }],
  // La Llamada: bestias que han oído al Pastor, y su Heraldo, que guarda el Cráter.
  llamada: [{ id: 'bestia-llamada', name: 'Bestia de la Llamada', hp: 9, def: 12, atk: 4, dmg: '1d8', regions: ['hjaldmark', 'vaskar', 'aurelia', 'kirasame', 'ishmer', 'mirr', 'vael', 'velas'] }],
  heraldo: [{ id: 'heraldo', name: 'Heraldo del Pastor', hp: 34, def: 15, atk: 6, dmg: '2d6', regions: [] }],
};
/** Enemigos de una región: gente, Huecos y las bestias salvajes que viven allí (las épicas, solo en sitios muy peligrosos). */
export const foesIn = (region: string, danger = 5) => [
  ...Object.values(FOES).flat().filter(f => f.regions.includes(region)),
  ...BEASTS.filter(b => b.regions.includes(region) && rarityById(b.rarity).tier <= (danger >= 4 ? 3 : 2)).map(b => ({ id: b.id, name: b.name, hp: b.hp, def: b.def, atk: b.atk, dmg: b.dmg, regions: b.regions })),
];

// ------------------------------------------------------------------ Propuestas del mundo abierto

const num = (x: unknown, lo: number, hi: number) => { const v = Math.round(Number(x)); if (!Number.isFinite(v)) throw new Error('número no válido'); return Math.max(lo, Math.min(hi, v)); };

/**
 * Valida y aplica las propuestas propias del mundo abierto. Devuelve null si el tipo no es de aquí.
 * `advance` es el reloj del motor libre (se pasa para no crear dependencias circulares).
 */
export function openProposal(s: S, p: P, ctx: { check?: { ok: boolean; dc: number } }, events: StoryEvent[], advance: (s: S, franjas: number, ev: StoryEvent[]) => S, b?: Bible): { s: S; text?: string } | null {
  let n = s; const l = n.libre!;
  switch (p.type) {
    case 'lugar': case 'viaje': {
      const dest = locationById(String(p.id ?? p.destino ?? ''));
      if (!dest) throw new Error(`lugar desconocido: ${String(p.id ?? p.destino)}`);
      if (l.fight) throw new Error('en mitad de un combate');
      if (dest.id === l.place) return { s: n };
      const path = shortestPath(l.place, dest.id);
      if (!path) throw new Error(`no hay camino hasta ${dest.name}`);
      const franjas = path.days > 0 ? path.days * 4 : 1;
      n = advance(n, franjas, events);
      const ln = n.libre!;
      if (ln.fight) return { s: n, text: 'El viaje se interrumpe' };
      ln.place = dest.id; ln.turnsHere = 0;
      companionsFollow(n);
      n = visitRegion(n, dest.region);
      let text = path.days > 0 ? `Viajas a ${dest.name}: ${path.days} ${path.days === 1 ? 'día' : 'días'}${path.stops.length > 2 ? ` por ${path.stops.slice(1, -1).map(x => locationById(x)!.name).join(', ')}` : ''}` : `Vas a ${dest.name}`;
      // Encuentro al llegar: cuanto más peligroso el sitio y más largo el viaje, más fácil.
      if (path.days > 0) {
        const rng = new Rng(n.rng); const d = rng.die(20); n.rng = rng.state();
        // La Llamada vuelve los caminos más peligrosos y suelta bestias por todas partes.
        const pool = threatStage(n) >= 1 && !n.threat?.resolved ? [...foesIn(dest.region, dest.danger), ...FOES.llamada] : foesIn(dest.region, dest.danger).filter(f => f.id !== 'bestia-llamada');
        if (pool.length && d <= (dest.danger + threatDanger(n)) * 2 + Math.min(3, path.days) - 2) {
          const foe = pool[d % pool.length];
          // Una bestia salvaje puede ser un alfa: más dura, sola, y deja botín de su rareza.
          const beast = beastById(foe.id); const alfa = !!beast && d % 5 === 0;
          const count = alfa ? 1 : dest.danger >= 4 ? 2 : 1;
          ln.fight = newFight(Array.from({ length: count }, (_, i) => ({ id: `${foe.id}-${i + 1}`, name: alfa ? `${foe.name} alfa` : count > 1 ? `${foe.name} ${i + 1}` : foe.name, hp: alfa ? Math.ceil(foe.hp * 1.5) : foe.hp, def: foe.def, atk: foe.atk + (alfa ? 1 : 0), dmg: foe.dmg })), null, null);
          ln.fight.allies = companionAllies(n);
          ln.fightReason = alfa ? `alfa:${beast!.id}` : 'encuentro';
          ln.unnarrated.push(`viaje:${dest.id}:${foe.id}`);
          text += `. Te sale al paso: ${foe.name}${alfa ? ' alfa' : ''}${count > 1 ? ' (2)' : ''}`;
        }
      }
      return { s: n, text };
    }
    case 'reputacion': {
      const f = factionById(String(p.faccion ?? p.id ?? ''));
      if (!f) throw new Error(`facción desconocida: ${String(p.faccion)}`);
      const d = num(p.delta, -10, 10);
      const st = standing(n, f.id);
      setStanding(n, f.id, { ...st, rep: Math.max(-100, Math.min(100, st.rep + d)) });
      return { s: n, text: `${f.short} ${d >= 0 ? '+' : '−'}${Math.abs(d)}` };
    }
    case 'unirse': case 'ascender': {
      const f = factionById(String(p.faccion ?? p.id ?? ''));
      if (!f) throw new Error(`facción desconocida: ${String(p.faccion)}`);
      const st = standing(n, f.id);
      if (p.type === 'unirse' && st.rank > 0) throw new Error(`ya eres de ${f.short}`);
      if (p.type === 'ascender' && st.rank === 0) throw new Error(`no eres de ${f.short}`);
      const why = whyNotRank(n, f.id, l.place);
      if (why) throw new Error(why);
      const r = f.ranks[st.rank];
      setStanding(n, f.id, { rep: st.rep, rank: st.rank + 1 });
      if (st.rank === 0) for (const rv of f.rivals) { const o = standing(n, rv); setStanding(n, rv, { ...o, rep: Math.max(-100, o.rep - 15) }); }
      if (r.item && !n.inventory.includes(r.item)) { n.inventory = [...n.inventory, r.item]; events.push({ kind: 'item', text: r.item, good: true }); }
      if (r.unlock && !canUnlock(n, r.unlock)) { n = unlock(n, r.unlock, `${f.name}: ${r.name}`); events.push({ kind: 'unlock', text: unlockById(r.unlock)!.name, good: true }); }
      if (f.codex && !n.codex.includes(f.codex)) n = { ...n, codex: [...n.codex, f.codex] };
      events.push({ kind: 'faccion', text: `${f.name}: ${r.name}`, good: true });
      return { s: n };
    }
    case 'abandonar': {
      const f = factionById(String(p.faccion ?? p.id ?? ''));
      if (!f) throw new Error(`facción desconocida: ${String(p.faccion)}`);
      const st = standing(n, f.id); if (!st.rank) throw new Error(`no eres de ${f.short}`);
      setStanding(n, f.id, { rank: 0, rep: Math.max(-100, st.rep - 30) });
      events.push({ kind: 'faccion', text: `Dejas ${f.name}`, good: false });
      return { s: n };
    }
    case 'practica': {
      const id = String(p.senda ?? '') as SendaId;
      if (!sendaById(id)) throw new Error(`senda desconocida: ${String(p.senda)}`);
      if (l.flags[`practica:${l.day}:${l.franja}`]) throw new Error('ya has practicado en este rato');
      const here = locationById(l.place);
      const teacher = !!here?.trains.includes(id);
      l.flags[`practica:${l.day}:${l.franja}`] = true;
      n = gainXp(n, id, (teacher ? 4 : 2) + (ctx.check?.ok ? 1 : 0), events);
      return { s: n, text: `Practicas ${sendaById(id)!.name.toLowerCase()}${teacher ? ' con alguien que sabe' : ''}` };
    }
    case 'pista': {
      const text = addClue(n, String(p.id ?? p.pista ?? ''), l.place);
      events.push({ kind: 'know', text, good: true });
      return { s: n, text };
    }
    case 'desenlace': {
      const via = String(p.via ?? p.id ?? '') as ViaId;
      const why = viaWhyNot(n, via, l.place);
      if (why) throw new Error(why);
      n = resolve(n, via, events);
      return { s: n, text: 'La Llamada termina' };
    }
    case 'dinero': {
      // Pagos y cobros de la historia (un soborno, una recompensa, un robo). El motor pone los topes.
      const d = num(p.delta ?? p.cantidad, -500, 30);
      if (d < 0 && (n.money ?? 0) < -d) throw new Error(`no tiene ${-d} coronas (lleva ${n.money ?? 0})`);
      if (d > 0) { const key = `dinero:${l.day}:${l.franja}`; if (l.flags[key]) throw new Error('ya cobró algo en este rato'); l.flags[key] = true; }
      n.money = (n.money ?? 0) + d;
      return { s: n, text: d >= 0 ? `+${d} coronas` : `Pagas ${-d} coronas` };
    }
    case 'botin': {
      // Un hallazgo de verdad (un cofre, un maestro agradecido) tras una prueba difícil superada. El motor tira la rareza.
      if (!ctx.check?.ok || ctx.check.dc < 15) throw new Error('el botín se gana: hace falta una prueba superada de dificultad 15 o más');
      const key = `botin:${l.day}:${l.franja}`; if (l.flags[key]) throw new Error('ya hubo botín en este rato');
      l.flags[key] = true;
      const slot = ['arma', 'foco', 'botiquin', 'invocable'].includes(String(p.tipo)) ? p.tipo as LootSlot : undefined;
      grantLoot(n, 'comun', ctx.check.dc >= 18 ? 'epica' : 'rara', events, slot);
      return { s: n };
    }
    case 'mision': {
      const q = addQuest(n, String(p.titulo ?? ''), Array.isArray(p.pasos) ? p.pasos.map(String) : [], typeof p.de === 'string' ? p.de : undefined);
      return { s: n, text: `Misión nueva: ${q.title}` };
    }
    case 'paso': { const r = stepQuest(n, String(p.mision ?? p.id ?? ''), events); return r; }
    case 'mision_fin': return { s: n, text: closeQuest(n, String(p.mision ?? p.id ?? ''), p.exito !== false, String(p.texto ?? ''), events) };
    case 'companero': {
      if (!b) throw new Error('sin biblia');
      return { s: n, text: addCompanion(n, b, String(p.nombre ?? p.npc ?? ''), String(p.papel ?? ''), p.tipo === 'bestia' ? 'bestia' : p.tipo === 'persona' ? 'persona' : undefined) };
    }
    case 'despedir': return { s: n, text: dropCompanion(n, String(p.nombre ?? p.npc ?? ''), p.muere === true || p.motivo === 'muere', events) };
    default: return null;
  }
}

/** Rutas desde aquí, para el narrador y el panel. */
export const routesHere = (place: string) => routesFrom(place).map(r => ({ ...r, loc: locationById(r.to)! }));
