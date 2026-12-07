// Reductor del juego: TODA mutación del estado de campaña pasa por aquí y por las reglas del motor.
import { creatureById } from '../data/bestiary';
import { classById, statusName } from '../data/classes';
import { itemById, RECIPES } from '../data/items';
import { COMPANIONS, companionById, questById } from '../data/quests';
import { LOCATIONS, locationById, npcById, WORLD_EVENTS } from '../data/valdoria';
import { companionCombatStats, initialCompanionState, applyDecisionToCompanions, checkDepartures } from '../engine/companions';
import { applyXp, countItem, createCharacter, CreationInput, longRest, removeItem, addItem, shortRest, mod } from '../engine/character';
import { resolveCheck, rollD20 } from '../engine/checks';
import { CombatAction, playerAction, runUntilPlayer, startCombat, syncBack } from '../engine/combat';
import { roll } from '../engine/dice';
import { buyPrice, sellPrice, formatCoins } from '../engine/economy';
import { newSeed, Rng } from '../engine/rng';
import { advanceTime, encounterChance, routesFrom, travelOptions } from '../engine/travel';
import { applyProposal, ensureNpc, sanitizeCheck, TurnContext, validateProposal } from '../engine/validate';
import type { DmResponse } from '../narrative/protocol';
import { CampaignState, CheckRequest, NarrativeEntry, SAVE_VERSION, emptyMemory } from './types';

export type GameAction =
  | { type: 'player-say'; text: string }
  | { type: 'dm-response'; response: DmResponse; followup: boolean; playerAction: string; source: string }
  | { type: 'dm-error'; message: string }
  | { type: 'request-check'; request: CheckRequest }
  | { type: 'travel'; dest: string }
  | { type: 'rest'; kind: 'corto' | 'largo' }
  | { type: 'search' }
  | { type: 'buy'; npc: string; itemId: string }
  | { type: 'sell'; npc: string; itemId: string }
  | { type: 'equip'; itemId: string }
  | { type: 'unequip'; slot: 'weapon' | 'armor' | 'shield' }
  | { type: 'use-item'; itemId: string }
  | { type: 'drop-item'; itemId: string }
  | { type: 'craft'; recipeId: string }
  | { type: 'recruit'; companion: string }
  | { type: 'party'; companion: string; inParty: boolean }
  | { type: 'combat'; action: CombatAction }
  | { type: 'combat-close' }
  | { type: 'encounter'; choice: 'luchar' | 'evitar' | 'parlamentar' }
  | { type: 'specialize'; id: string }
  | { type: 'note'; text: string }
  | { type: 'memory-update'; summary: string; upTo: number; closeThreads: number[] }
  | { type: 'start-combat-debug'; enemies: string[] };

// ---------- Creación ----------
export function newCampaign(input: CreationInput, seed = newSeed()): CampaignState {
  const { character, inventory, coins } = createCharacter(input);
  const now = new Date().toISOString();
  const s: CampaignState = {
    version: SAVE_VERSION, id: `camp-${(seed >>> 0).toString(36)}`, createdAt: now, updatedAt: now,
    rng: { seed, counter: 0 }, character, inventory, coins,
    locationId: 'ravenbrook', discovered: {}, secretsFound: [], quests: {}, npcs: {}, companions: {},
    reputation: { valdoria: 0, gremio: 0, circulo: 0, alba: 0, velo: 0, liga: 0, valtherion: 0, arvandor: 0, ironhold: 0, drakmor: 0, liria: 0 },
    decisions: [], journal: [], narrative: [], world: { day: 1, hour: 9, firedEvents: [], priceShifts: [] },
    combatHistory: [], rollLog: [], defeated: {}, rejected: [], nextId: 1, memory: emptyMemory(),
  };
  for (const l of LOCATIONS) if (l.startDiscovered) s.discovered[l.id] = 'visitado';
  for (const r of routesFrom('ravenbrook')) if (!LOCATIONS.find(l => l.id === r.dest)?.id.match(/guarida|claro|galeria/)) s.discovered[r.dest] ??= 'rumor';
  for (const c of COMPANIONS) s.companions[c.id] = initialCompanionState(c.id);
  if (input.backgroundId === 'soldado') s.journal.push({ day: 1, kind: 'nota', text: 'Mara Hoz fue tu sargento en la guardia real. Ahora dicen que lidera bandidos.' });
  s.journal.push({ day: 1, kind: 'nota', text: 'Llegas a Ravenbrook, villa agrícola de Valdoria. Dicen que sus pozos se están volviendo amargos.' });
  push(s, 'system', `Día 1 · ${character.name} llega a Ravenbrook.`);
  return s;
}

function push(s: CampaignState, role: NarrativeEntry['role'], text: string, extra: Partial<NarrativeEntry> = {}) {
  s.narrative.push({ id: s.nextId++, role, text, day: s.world.day, ...extra });
  if (s.narrative.length > 300) s.narrative.splice(0, s.narrative.length - 300);
}

function withRng<T>(s: CampaignState, fn: (rng: Rng) => T): T {
  const rng = new Rng(s.rng);
  const out = fn(rng);
  s.rng = rng.state();
  for (const r of rng.log) {
    s.rollLog.push({ ...r, day: s.world.day });
  }
  if (s.rollLog.length > 400) s.rollLog.splice(0, s.rollLog.length - 400);
  return out;
}

function grantXp(s: CampaignState, amount: number, reason: string) {
  if (amount <= 0) return;
  const r = applyXp(s.character, amount);
  push(s, 'system', `+${amount} XP (${reason}).`);
  if (r.levels) {
    push(s, 'system', `★ ¡Subes a nivel ${s.character.level}! +${r.hpGained} PV máx.${r.newSpells.length ? ' Nuevos hechizos: ' + r.newSpells.join(', ') + '.' : ''}${r.newAbilities.length ? ' Nuevas habilidades: ' + r.newAbilities.join(', ') + '.' : ''}`);
    for (const c of Object.values(s.companions)) if (c.inParty && c.level < s.character.level) { c.level++; c.maxHp += 6; c.hp += 6; }
  }
}

/** Dispara los acontecimientos del mundo cuyo día ha llegado: el mundo avanza aunque el jugador no actúe. */
export function fireWorldEvents(s: CampaignState) {
  for (const ev of WORLD_EVENTS) {
    if (ev.day <= s.world.day && !s.world.firedEvents.includes(ev.id)) {
      s.world.firedEvents.push(ev.id);
      if (ev.priceShift) s.world.priceShifts.push(ev.priceShift);
      s.journal.push({ day: s.world.day, kind: 'evento', text: `${ev.title}: ${ev.text}` });
      push(s, 'system', `📜 Noticias del reino — ${ev.title}: ${ev.text}`);
    }
  }
  // Plazo de la Semilla: si llega el día 18 sin devolverla, la misión fracasa por sí sola.
  const sem = s.quests['q-semilla'];
  if (s.world.day >= 18 && sem?.status === 'activa' && sem.stage !== 'semilla-devuelta') {
    sem.stage = 'semilla-vendida'; sem.status = 'fallida'; sem.history.push({ day: s.world.day, stage: 'semilla-vendida' });
    s.journal.push({ day: s.world.day, kind: 'evento', text: 'Pasó la luna llena. El Árbol Madre se marchita y Silvaran se vuelve hostil.' });
    push(s, 'system', 'La luna llena pasa sin que la Semilla vuelva a Silvaran.');
  }
}

function applyDmProposals(s: CampaignState, resp: DmResponse, ctx: TurnContext) {
  const notes: string[] = [];
  let startEnemies: { enemies: string[]; surprise?: 'jugador' | 'enemigo' } | null = null;
  for (const p of resp.proposals) {
    const v = validateProposal(s, p, ctx);
    if (!v.ok) { s.rejected.push({ day: s.world.day, proposal: JSON.stringify(p).slice(0, 200), reason: v.reason ?? '' }); continue; }
    if (p.type === 'combat') { startEnemies = { enemies: p.enemies, surprise: p.surprise }; continue; }
    const before = ctx.xpGiven;
    const note = applyProposal(s, p, ctx);
    if (p.type === 'xp') grantXp(s, ctx.xpGiven - before, p.reason ?? 'acción');
    if (p.type === 'quest') { const st = questById(p.quest)!.stages.find(x => x.id === p.stage); if (st?.xp) grantXp(s, st.xp, questById(p.quest)!.name); }
    if (p.type === 'decision') {
      const changes = applyDecisionToCompanions(s, p.tags, p.summary);
      for (const c of changes) notes.push(`${companionById(c.companionId)!.name} ${c.delta > 0 ? 'aprueba' : 'desaprueba'} (${c.delta > 0 ? '+' : ''}${c.delta})`);
      for (const id of checkDepartures(s)) {
        push(s, 'system', `💔 ${companionById(id)!.name} abandona el grupo: no puede seguir a tu lado después de esto.`);
        s.journal.push({ day: s.world.day, kind: 'evento', text: `${companionById(id)!.name} te ha abandonado.` });
      }
    }
    if (note) notes.push(note);
  }
  if (notes.length) push(s, 'system', notes.join(' · '));
  if (s.character.hp <= 0) handleDowned(s);
  if (startEnemies) beginCombat(s, startEnemies.enemies, startEnemies.surprise);
}

function handleDowned(s: CampaignState) {
  // El fracaso no termina la partida: genera consecuencias.
  const lost = Math.floor(s.coins * 0.3);
  s.coins -= lost; s.character.hp = 1;
  advanceTime(s, 12);
  push(s, 'system', `Pierdes el conocimiento. Despiertas horas después, magullado${lost ? `, con ${formatCoins(lost)} menos en la bolsa` : ''}.`);
  s.journal.push({ day: s.world.day, kind: 'evento', text: 'Caíste inconsciente. Alguien te dejó con vida… ¿por qué?' });
}

function beginCombat(s: CampaignState, enemies: string[], surprise?: 'jugador' | 'enemigo') {
  withRng(s, rng => {
    s.combat = startCombat(s, rng, enemies, { surprise });
    runUntilPlayer(s, rng);
    syncBack(s);
  });
  if (s.combat?.over) finishCombat(s);
}

function finishCombat(s: CampaignState) {
  const cs = s.combat!; if (!cs.over) return;
  syncBack(s);
  const dead = cs.combatants.filter(c => c.side === 'enemigo' && c.hp <= 0);
  const fled = cs.combatants.filter(c => c.side === 'enemigo' && c.fled);
  const loot: string[] = [];
  withRng(s, rng => {
    if (cs.over === 'victoria' || cs.over === 'pacto') {
      let xp = 0;
      for (const d of dead) {
        const cr = creatureById(d.refId)!; xp += cr.xp; s.defeated[cr.id] = (s.defeated[cr.id] ?? 0) + 1;
        for (const l of cr.loot ?? []) if (rng.float() < l.chance) { addItem(s.inventory, l.itemId, l.qty ?? 1); loot.push(itemById(l.itemId)?.name ?? l.itemId); }
        if (cr.coins) { const c = roll(rng, cr.coins, `Monedas de ${cr.name}`).total * 100; s.coins += c; loot.push(formatCoins(c)); }
      }
      for (const f of fled) xp += Math.floor(creatureById(f.refId)!.xp / 2);
      if (cs.over === 'pacto') for (const e of cs.combatants.filter(c => c.side === 'enemigo' && c.hp > 0 && !c.fled)) xp += Math.floor(creatureById(e.refId)!.xp / 2);
      cs.xpEarned = xp;
    }
    // Compañeros caídos: salvación de muerte (CON CD 10). La muerte es permanente.
    for (const c of cs.combatants.filter(x => x.kind === 'companion' && x.hp <= 0)) {
      const def = companionById(c.refId)!; const st = s.companions[c.refId];
      const sv = rollD20(rng, mod(def.abilities.CON), `Salvación contra la muerte de ${def.name}`);
      if (sv.rec.total >= 10 && cs.over !== 'derrota') { st.hp = 1; cs.log.push(`${def.name} sobrevive a sus heridas (${sv.rec.total}).`); }
      else if (sv.rec.total >= 10) { st.hp = 1; cs.log.push(`${def.name} sobrevive, malherido.`); }
      else { st.alive = false; st.inParty = false; cs.log.push(`✝ ${def.name} muere (${sv.rec.total} vs 10).`); s.journal.push({ day: s.world.day, kind: 'combate', text: `${def.name} murió en combate.` }); }
    }
  });
  const summary = `${cs.over === 'victoria' ? 'Victoria' : cs.over === 'derrota' ? 'Derrota' : cs.over === 'huida' ? 'Huida' : 'Pacto'} contra ${cs.combatants.filter(c => c.side === 'enemigo').map(c => c.name).join(', ')}`;
  s.combatHistory.push({ day: s.world.day, summary });
  s.journal.push({ day: s.world.day, kind: 'combate', text: summary + '.' });
  push(s, 'system', `${summary}.${loot.length ? ' Botín: ' + loot.join(', ') + '.' : ''}`);
  if (cs.xpEarned) grantXp(s, cs.xpEarned, 'combate');
  if (cs.over === 'derrota') { s.character.hp = 0; handleDowned(s); }
  advanceTime(s, 1);
}

// ---------- Reductor ----------
export function reduce(prev: CampaignState, action: GameAction): CampaignState {
  const s: CampaignState = structuredClone(prev);
  s.updatedAt = new Date().toISOString();
  const err = (m: string) => { push(s, 'system', `⚠ ${m}`); return s; };
  const loc = locationById(s.locationId)!;

  switch (action.type) {
    case 'player-say': push(s, 'player', action.text.slice(0, 1000)); return s;
    case 'dm-error': return err(action.message);
    case 'dm-response': {
      const r = action.response;
      push(s, r.speaker ? 'npc' : 'dm', r.narration, r.speaker ? { speaker: r.speaker } : {});
      s.suggestions = r.suggestions.map(x => String(x).slice(0, 120));
      const ctx: TurnContext = { xpGiven: 0, coinsGiven: 0 };
      if (action.followup && s.lastCheck) { ctx.checkSucceeded = s.lastCheck.success; ctx.checkFailed = !s.lastCheck.success; ctx.checkSkill = s.lastCheck.request.skill; }
      if (!action.followup && r.check) {
        const req = sanitizeCheck(s, r.check, action.playerAction);
        if (req) { s.pendingCheck = req; return s; } // la prueba se tira en 'request-check'; las propuestas se aplican tras el resultado
      }
      s.pendingCheck = undefined;
      applyDmProposals(s, r, ctx);
      if (action.followup) s.lastCheck = undefined;
      fireWorldEvents(s);
      return s;
    }
    case 'request-check': {
      const req = action.request;
      const res = withRng(s, rng => resolveCheck(rng, s.character, req));
      s.lastCheck = res; s.pendingCheck = undefined;
      const crit = res.critical === 'exito' ? ' ¡ÉXITO CRÍTICO!' : res.critical === 'fracaso' ? ' ¡FRACASO CRÍTICO!' : '';
      push(s, 'roll', `${res.roll.purpose} (${req.reason}): ${res.roll.notation} → [${res.roll.dice.join(', ')}] = ${res.total} vs ${res.opposed !== undefined ? `oponente ${res.opposed}` : `CD ${req.dc}`} → ${res.success ? 'ÉXITO' : 'FALLO'}${crit}`, { rollId: res.roll.id });
      return s;
    }
    case 'travel': {
      if (s.combat && !s.combat.over) return err('No puedes viajar en mitad de un combate.');
      const opt = travelOptions(s).find(o => o.dest === action.dest);
      if (!opt) return err('No conoces un camino hacia ese lugar desde aquí.');
      const walkHours = opt.km / (3.75 * ({ calzada: 1, camino: 0.85, sendero: 0.7, mar: 1.5 }[opt.road]));
      const days = Math.max(1, Math.ceil(walkHours / 10));
      const elapsed = walkHours + (days - 1) * 14;
      const hasFood = countItem(s.inventory, 'racion') >= days;
      if (hasFood) removeItem(s.inventory, 'racion', days);
      else { removeItem(s.inventory, 'racion', countItem(s.inventory, 'racion')); s.character.statuses.push({ id: 'agotado', turns: 999 }); }
      advanceTime(s, elapsed);
      const dest = locationById(action.dest)!;
      push(s, 'system', `Viajas a ${dest.name} por ${opt.road} (${opt.km} km, ${Math.round(elapsed)} h).${hasFood ? ` Consumes ${days} ración(es).` : ' No tenías raciones suficientes: llegas agotado.'}`);
      // Encuentro en el camino, según peligro (no artificial: depende de ruta y hora)
      const enc = withRng(s, rng => {
        const night = s.world.hour >= 20 || s.world.hour < 6;
        if (rng.float() >= encounterChance(opt.danger, night)) return null;
        const pool = [...new Set([...loc.encounters, ...dest.encounters])].filter(id => { const c = creatureById(id)!; return c.category !== 'legendaria' && c.level <= s.character.level + 2 && !c.phases; });
        if (!pool.length) return null;
        const id = pool[Math.floor(rng.float() * pool.length)];
        const n = creatureById(id)!.level <= 1 ? 1 + Math.floor(rng.float() * 3) : 1;
        return Array(n).fill(id) as string[];
      });
      s.locationId = dest.id; s.discovered[dest.id] = 'visitado';
      for (const r of routesFrom(dest.id)) if (!['guarida-hoz', 'claro-madre', 'galeria-sellada'].includes(r.dest)) s.discovered[r.dest] ??= 'rumor';
      fireWorldEvents(s);
      if (enc) {
        const cr = creatureById(enc[0])!;
        s.pendingEncounter = { creatures: enc, text: `En el camino a ${dest.name} te topas con ${enc.length > 1 ? enc.length + ' × ' : ''}${cr.name}. ${cr.description}` };
        push(s, 'system', `⚠ Encuentro: ${s.pendingEncounter.text}`);
      } else push(s, 'system', `Llegas a ${dest.name}. ${dest.description}`);
      return s;
    }
    case 'encounter': {
      const enc = s.pendingEncounter; if (!enc) return s;
      s.pendingEncounter = undefined;
      if (action.choice === 'luchar') { beginCombat(s, enc.creatures, 'jugador'); return s; }
      const ch = s.character; const cr = creatureById(enc.creatures[0])!;
      const req: CheckRequest = action.choice === 'evitar'
        ? { skill: 'sigilo', ability: 'DES', dc: 10 + cr.level + (enc.creatures.length - 1), reason: `Evitar a ${cr.name}`, playerAction: 'evitar', disadvantage: !!(ch.equipment.armor && itemById(ch.equipment.armor)?.armor?.stealthPenalty) }
        : { skill: 'persuasion', ability: 'CAR', dc: cr.canParley ? 13 : 25, reason: `Parlamentar con ${cr.name}`, playerAction: 'parlamentar' };
      const res = withRng(s, rng => resolveCheck(rng, ch, req));
      push(s, 'roll', `${res.roll.purpose} (${req.reason}): [${res.roll.dice.join(', ')}] = ${res.total} vs CD ${req.dc} → ${res.success ? 'ÉXITO' : 'FALLO'}`, { rollId: res.roll.id });
      if (res.success) {
        push(s, 'system', action.choice === 'evitar' ? 'Os alejáis sin ser vistos.' : `${cr.name} acepta dejaros pasar.`);
        if (action.choice === 'parlamentar') grantXp(s, Math.floor(cr.xp / 2) * enc.creatures.length, 'encuentro resuelto sin combate');
      } else beginCombat(s, enc.creatures, action.choice === 'evitar' ? 'enemigo' : undefined);
      return s;
    }
    case 'rest': {
      if (s.combat && !s.combat.over) return err('No puedes descansar en combate.');
      if (action.kind === 'corto') { shortRest(s.character); advanceTime(s, 1); push(s, 'system', 'Descansas una hora.'); }
      else {
        const inn = loc.services.includes('posada');
        if (inn) { const cost = 50 * 10; if (s.coins < cost) return err(`Una noche en la posada cuesta ${formatCoins(cost)}.`); s.coins -= cost; }
        else if (!removeItem(s.inventory, 'racion', 1)) return err('Necesitas una ración para acampar.');
        longRest(s.character);
        s.character.statuses = s.character.statuses.filter(x => x.id !== 'agotado');
        for (const c of Object.values(s.companions)) if (c.inParty) { c.hp = c.maxHp; c.statuses = []; const d = companionById(COMPANIONS.find(x => s.companions[x.id] === c)!.id)!; c.mana = classById(d.classId)!.baseMana; }
        // Descanso largo: hasta la mañana siguiente (07:00) si es tarde; si no, 8 horas.
        advanceTime(s, s.world.hour >= 12 ? 24 - s.world.hour + 7 : 8);
        push(s, 'system', inn ? 'Pasas la noche en la posada (5 p).' : 'Acampas y duermes al raso.');
        fireWorldEvents(s);
      }
      return s;
    }
    case 'search': {
      const hidden = loc.secrets.filter(x => !s.secretsFound.includes(x.id));
      advanceTime(s, 1);
      if (!hidden.length) { push(s, 'system', 'Buscas durante una hora, pero no encuentras nada nuevo.'); return s; }
      const sec = hidden[0];
      const res = withRng(s, rng => resolveCheck(rng, s.character, { skill: sec.skill, ability: 'SAB', dc: sec.findDc, reason: `Explorar ${loc.name}`, playerAction: 'buscar' }));
      push(s, 'roll', `${res.roll.purpose}: [${res.roll.dice.join(', ')}] = ${res.total} → ${res.success ? 'ÉXITO' : 'FALLO'}`, { rollId: res.roll.id });
      if (res.success) {
        applyProposal(s, { type: 'secret', secret: sec.id }, { xpGiven: 0, coinsGiven: 0 });
        push(s, 'system', `🔎 Descubres algo: ${sec.text}`);
        grantXp(s, 50 * s.character.level, 'descubrimiento');
        if (sec.id === 'sv-claro') s.discovered['claro-madre'] = 'rumor';
        if (sec.id === 'kd-runa') s.discovered['galeria-sellada'] = 'rumor';
        if (sec.id === 'rb-velo') s.discovered['guarida-hoz'] = 'rumor';
      } else push(s, 'system', 'No encuentras nada… aunque tienes la sensación de que aquí hay algo más.');
      return s;
    }
    case 'buy': {
      const npc = npcById(action.npc);
      if (!npc?.merchant || npc.locationId !== s.locationId || !npc.merchant.stock.includes(action.itemId)) return err('Ese comerciante no vende eso aquí.');
      if (s.npcs[npc.id] && !s.npcs[npc.id].alive) return err('Ese comerciante ya no está.');
      const price = buyPrice(s, npc.id, action.itemId);
      if (s.coins < price) return err(`No tienes suficiente dinero (${formatCoins(price)}).`);
      s.coins -= price; addItem(s.inventory, action.itemId, 1); ensureNpc(s, npc.id).met = true;
      push(s, 'system', `Compras ${itemById(action.itemId)!.name} a ${npc.name} por ${formatCoins(price)}.`);
      return s;
    }
    case 'sell': {
      const npc = npcById(action.npc);
      if (!npc?.merchant || npc.locationId !== s.locationId) return err('No hay comprador.');
      const it = itemById(action.itemId); if (!it) return s;
      const price = sellPrice(s, npc.id, it.id);
      if (!price) return err('Nadie compraría eso.');
      if (Object.values(s.character.equipment).includes(it.id) && countItem(s.inventory, it.id) <= 1) return err('Desequípalo antes de venderlo.');
      if (!removeItem(s.inventory, it.id, 1)) return err('No lo tienes.');
      s.coins += price; push(s, 'system', `Vendes ${it.name} por ${formatCoins(price)}.`);
      return s;
    }
    case 'equip': {
      const it = itemById(action.itemId);
      if (!it || !countItem(s.inventory, it.id)) return err('No tienes ese objeto.');
      if (s.combat && !s.combat.over) return err('No puedes cambiar de equipo en combate.');
      const eq = s.character.equipment;
      if (it.weapon) { eq.weapon = it.id; if (it.weapon.twoHanded) eq.shield = undefined; }
      else if (it.armor) eq.armor = it.id;
      else if (it.shield) { if (eq.weapon && itemById(eq.weapon)?.weapon?.twoHanded) return err('Tu arma requiere ambas manos.'); eq.shield = it.id; }
      else return err('No se puede equipar.');
      push(s, 'system', `Equipas: ${it.name}.`); return s;
    }
    case 'unequip': s.character.equipment[action.slot] = undefined; return s;
    case 'use-item': {
      const it = itemById(action.itemId);
      if (!it?.use || !removeItem(s.inventory, it.id, 1)) return err('No puedes usar eso.');
      const ch = s.character;
      withRng(s, rng => {
        if (it.use!.heal) { const r = roll(rng, it.use!.heal, it.name); ch.hp = Math.min(ch.maxHp, ch.hp + r.total); push(s, 'system', `Usas ${it.name}: +${r.total} PV.`); }
        else push(s, 'system', `Usas ${it.name}.`);
      });
      if (it.use.mana) ch.mana = Math.min(ch.maxMana, ch.mana + it.use.mana);
      if (it.use.stamina) ch.stamina = Math.min(ch.maxStamina, ch.stamina + it.use.stamina);
      if (it.use.cure) ch.statuses = ch.statuses.filter(x => !it.use!.cure!.includes(x.id));
      if (it.use.grant) ch.statuses.push({ id: it.use.grant, turns: it.use.turns ?? 3 });
      return s;
    }
    case 'drop-item': {
      if (Object.values(s.character.equipment).includes(action.itemId) && countItem(s.inventory, action.itemId) <= 1) return err('Desequípalo primero.');
      if (itemById(action.itemId)?.kind === 'clave') return err('Es demasiado importante para tirarlo.');
      removeItem(s.inventory, action.itemId, 1); return s;
    }
    case 'craft': {
      const r = RECIPES.find(x => x.id === action.recipeId); if (!r) return s;
      if (r.station && !countItem(s.inventory, r.station)) return err(`Necesitas: ${itemById(r.station)!.name}.`);
      for (const i of r.inputs) if (countItem(s.inventory, i.itemId) < i.qty) return err(`Faltan materiales: ${itemById(i.itemId)!.name} ×${i.qty}.`);
      const res = withRng(s, rng => resolveCheck(rng, s.character, { skill: r.skill, ability: 'SAB', dc: r.dc, reason: `Fabricar ${r.name}`, playerAction: 'fabricar' }));
      push(s, 'roll', `${res.roll.purpose} (Fabricar ${r.name}): [${res.roll.dice.join(', ')}] = ${res.total} vs CD ${r.dc} → ${res.success ? 'ÉXITO' : 'FALLO'}`, { rollId: res.roll.id });
      advanceTime(s, 2);
      if (res.success) { for (const i of r.inputs) removeItem(s.inventory, i.itemId, i.qty); addItem(s.inventory, r.output, r.qty); push(s, 'system', `Fabricas ${r.name}${r.qty > 1 ? ' ×' + r.qty : ''}.`); }
      else { removeItem(s.inventory, r.inputs[0].itemId, 1); push(s, 'system', `El intento falla y echas a perder ${itemById(r.inputs[0].itemId)!.name}.`); }
      return s;
    }
    case 'recruit': {
      const def = companionById(action.companion); const st = s.companions[action.companion];
      if (!def || !st || st.recruited || !st.alive) return err('No es posible.');
      if (def.locationId !== s.locationId) return err(`${def.name} no está aquí.`);
      if (st.left) return err(`${def.name} no quiere volver a viajar contigo.`);
      if (st.lastTry === s.world.day) return err(`${def.name} ya te ha dado su respuesta hoy.`);
      const res = withRng(s, rng => resolveCheck(rng, s.character, { skill: def.recruit.skill, ability: 'CAR', dc: def.recruit.dc, reason: `Convencer a ${def.name}`, playerAction: 'reclutar' }));
      st.lastTry = s.world.day;
      push(s, 'roll', `${res.roll.purpose} (Convencer a ${def.name}): [${res.roll.dice.join(', ')}] = ${res.total} vs CD ${def.recruit.dc} → ${res.success ? 'ÉXITO' : 'FALLO'}`, { rollId: res.roll.id });
      if (res.success) {
        st.recruited = true; st.inParty = true; st.approval = 10;
        s.quests[def.personalQuest] ??= { stage: 'inicio', status: 'activa', history: [{ day: s.world.day, stage: 'inicio' }] };
        push(s, 'system', `🤝 ${def.name} se une a tu grupo. Nueva misión personal: ${questById(def.personalQuest)!.name}.`);
      } else push(s, 'system', `${def.name} no está convencido. (${def.recruit.condition})`);
      return s;
    }
    case 'party': {
      const st = s.companions[action.companion]; const def = companionById(action.companion);
      if (!st?.recruited || !st.alive || st.left || !def) return s;
      if (action.inParty && st.waitingAt && st.waitingAt !== s.locationId) return err(`${def.name} te espera en ${locationById(st.waitingAt!)!.name}.`);
      st.inParty = action.inParty;
      st.waitingAt = action.inParty ? undefined : s.locationId;
      push(s, 'system', action.inParty ? `${def.name} vuelve al grupo.` : `${def.name} se queda esperando en ${loc.name}.`);
      return s;
    }
    case 'combat': {
      if (!s.combat || s.combat.over) return s;
      const res = withRng(s, rng => { const r = playerAction(s, rng, action.action); syncBack(s); return r; });
      if (!res.ok) { s.combat.log.push(`⚠ ${res.error}`); return s; }
      if (s.combat.over) finishCombat(s);
      return s;
    }
    case 'combat-close': s.combat = undefined; return s;
    case 'specialize': {
      const cls = classById(s.character.classId)!; const sp = cls.specializations.find(x => x.id === action.id);
      if (!sp || s.character.level < sp.level || s.character.specialization) return err('No puedes elegir esa especialización.');
      s.character.specialization = sp.id; push(s, 'system', `Especialización elegida: ${sp.name}.`); return s;
    }
    case 'memory-update': {
      if (action.upTo <= s.memory.summarizedUpTo) return s;
      s.memory.summary = action.summary.slice(0, 3000); s.memory.summarizedUpTo = action.upTo;
      for (const id of action.closeThreads) { const t = s.memory.threads.find(x => x.id === id); if (t) t.open = false; }
      return s;
    }
    case 'note': s.journal.push({ day: s.world.day, kind: 'nota', text: action.text.slice(0, 500) }); return s;
    case 'start-combat-debug': beginCombat(s, action.enemies); return s;
  }
}

export const describeStatus = (id: string) => statusName(id);
export { companionCombatStats };
