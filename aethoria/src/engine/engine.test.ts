import { describe, expect, it } from 'vitest';
import { Rng, verifyDice } from './rng';
import { parseDice, roll } from './dice';
import { resolveCheck, normalizeDc, rollD20 } from './checks';
import { createCharacter, defense, validatePointBuy, applyXp, CreationInput } from './character';
import { formatCoins, splitCoins } from './economy';
import { validateProposal } from './validate';
import { newCampaign, reduce } from '../state/game';
import { exportCampaign, importCampaign } from '../state/persistence';
import { localDm } from '../narrative/localDM';
import { ITEMS } from '../data/items';
import { NPCS, LOCATIONS, ROUTES } from '../data/valdoria';
import { QUESTS, COMPANIONS } from '../data/quests';
import { BESTIARY } from '../data/bestiary';
import { CLASSES } from '../data/classes';

const baseInput = (over: Partial<CreationInput> = {}): CreationInput => ({
  name: 'Aren', raceId: 'humano', classId: 'guerrero', backgroundId: 'soldado',
  appearance: { description: 'Alto', skin: '#c90', hair: '#321', accent: '#555' },
  baseScores: { FUE: 15, DES: 14, CON: 13, INT: 12, SAB: 10, CAR: 8 }, skills: ['atletismo', 'percepcion'], ...over,
});

describe('RNG verificable', () => {
  it('es determinista y verificable con semilla e índice', () => {
    const a = new Rng({ seed: 42, counter: 0 }); const b = new Rng({ seed: 42, counter: 0 });
    const ra = roll(a, '3d6+2', 'x'); const rb = roll(b, '3d6+2', 'x');
    expect(ra.dice).toEqual(rb.dice);
    expect(verifyDice(42, ra.id, [6, 6, 6])).toEqual(ra.dice);
    expect(ra.total).toBe(ra.dice.reduce((x, y) => x + y, 0) + 2);
  });
  it('produce una distribución razonable de d20', () => {
    const r = new Rng({ seed: 7, counter: 0 }); const counts = Array(21).fill(0);
    for (let i = 0; i < 20000; i++) counts[r.die(20)]++;
    for (let f = 1; f <= 20; f++) expect(counts[f]).toBeGreaterThan(800);
    expect(counts[0]).toBe(0);
  });
  it('ventaja conserva el mayor y desventaja el menor', () => {
    const r = new Rng({ seed: 1, counter: 0 });
    for (let i = 0; i < 50; i++) {
      const a = rollD20(r, 0, 't', { advantage: true }); expect(a.natural).toBe(Math.max(...a.rec.dice));
      const d = rollD20(r, 0, 't', { disadvantage: true }); expect(d.natural).toBe(Math.min(...d.rec.dice));
    }
  });
});

describe('Dados y pruebas', () => {
  it('parsea notación', () => {
    expect(parseDice('2d6+3')).toEqual({ count: 2, sides: 6, mod: 3 });
    expect(parseDice('d20')).toEqual({ count: 1, sides: 20, mod: 0 });
    expect(() => parseDice('banana')).toThrow();
  });
  it('normaliza CD a la escala oficial', () => {
    expect(normalizeDc(14)).toBe(13); expect(normalizeDc(18)).toBe(16); expect(normalizeDc(30)).toBe(25); expect(normalizeDc(3)).toBe(5);
  });
  it('20 natural siempre es éxito y 1 natural siempre fallo', () => {
    const { character } = createCharacter(baseInput());
    let sawCrit = false, sawFumble = false;
    for (let seed = 0; seed < 400; seed++) {
      const res = resolveCheck(new Rng({ seed, counter: 0 }), character, { ability: 'FUE', dc: 25, reason: '', playerAction: '' });
      if (res.roll.kept === 20) { expect(res.success).toBe(true); sawCrit = true; }
      const res2 = resolveCheck(new Rng({ seed, counter: 0 }), character, { ability: 'FUE', dc: 5, reason: '', playerAction: '' });
      if (res2.roll.kept === 1) { expect(res2.success).toBe(false); sawFumble = true; }
    }
    expect(sawCrit && sawFumble).toBe(true);
  });
});

describe('Personaje', () => {
  it('valida la compra de puntos', () => {
    expect(validatePointBuy({ FUE: 15, DES: 15, CON: 15, INT: 15, SAB: 8, CAR: 8 })).toMatch(/puntos/);
    expect(validatePointBuy({ FUE: 15, DES: 14, CON: 13, INT: 12, SAB: 10, CAR: 8 })).toBeNull();
  });
  it('crea un guerrero con equipo y defensa coherentes', () => {
    const { character, inventory, coins } = createCharacter(baseInput());
    expect(character.abilities.FUE).toBe(16);
    expect(character.equipment.weapon).toBe('espada-larga');
    expect(defense(character)).toBe(10 + 4 + 2 + 2); // escamas (DES máx +2) + escudo
    expect(inventory.length).toBeGreaterThan(3); expect(coins).toBe(1500);
  });
  it('rechaza competencias no permitidas', () => {
    expect(() => createCharacter(baseInput({ skills: ['arcanos', 'sigilo'] }))).toThrow();
  });
  it('sube de nivel con la XP', () => {
    const { character } = createCharacter(baseInput());
    const r = applyXp(character, 1000); expect(character.level).toBe(3); expect(r.levels).toBe(2);
  });
});

describe('Economía', () => {
  it('convierte monedas', () => {
    expect(splitCoins(1_234_567)).toEqual({ platino: 1, oro: 23, plata: 45, cobre: 67 });
    expect(formatCoins(10_050)).toBe('1 o 50 c');
  });
  it('compra y vende con precios regionales', () => {
    let s = newCampaign(baseInput(), 99);
    const before = s.coins;
    s = reduce(s, { type: 'buy', npc: 'garrick', itemId: 'daga' });
    expect(s.coins).toBeLessThan(before);
    expect(s.inventory.find(i => i.itemId === 'daga')).toBeTruthy();
    const c2 = s.coins; s = reduce(s, { type: 'sell', npc: 'garrick', itemId: 'daga' });
    expect(s.coins).toBeGreaterThan(c2);
  });
});

describe('Validador de propuestas del DM', () => {
  const s = newCampaign(baseInput(), 5);
  const ctx = { xpGiven: 0, coinsGiven: 0 };
  it('rechaza objetos inexistentes, saltos de misión y XP excesiva', () => {
    expect(validateProposal(s, { type: 'item', itemId: 'espada-vorpal', qty: 1 }, ctx).ok).toBe(false);
    expect(validateProposal(s, { type: 'quest', quest: 'q-pozos', stage: 'resuelto' }, ctx).ok).toBe(false);
    expect(validateProposal(s, { type: 'xp', amount: 9999 }, ctx).ok).toBe(false);
    expect(validateProposal(s, { type: 'combat', enemies: ['dragon-vharkas'] }, ctx).ok).toBe(false);
    expect(validateProposal(s, { type: 'damage', amount: 5 }, ctx).ok).toBe(false);
  });
  it('acepta propuestas legales', () => {
    expect(validateProposal(s, { type: 'quest', quest: 'q-pozos', stage: 'inicio' }, ctx).ok).toBe(true);
    expect(validateProposal(s, { type: 'attitude', npc: 'nessa', delta: 10 }, ctx).ok).toBe(true);
    expect(validateProposal(s, { type: 'damage', amount: 5 }, { ...ctx, checkFailed: true }).ok).toBe(true);
  });
  it('una respuesta narrativa no cambia los números sin validación', () => {
    const after = reduce(s, { type: 'dm-response', followup: false, playerAction: 'x', source: 'test', response: {
      narration: 'Te dan un tesoro.', proposals: [{ type: 'coins', amount: 99_999_999 }, { type: 'item', itemId: 'inventado', qty: 1 }], suggestions: [] } });
    expect(after.coins).toBe(s.coins);
    expect(after.rejected.length).toBe(2);
  });
});

describe('Viaje, mundo y combate', () => {
  it('viaja sólo por rutas conocidas y avanza el tiempo', () => {
    let s = newCampaign(baseInput(), 11);
    const bad = reduce(s, { type: 'travel', dest: 'kar-dum' });
    expect(bad.locationId).toBe('ravenbrook');
    s = reduce(s, { type: 'travel', dest: 'aldoria' });
    expect(s.locationId === 'aldoria').toBe(true);
    expect(s.discovered['kar-dum']).toBe('rumor');
  });
  it('los acontecimientos del mundo suceden con el paso de los días', () => {
    let s = newCampaign(baseInput(), 3);
    for (let i = 0; i < 10; i++) { s = reduce(s, { type: "rest", kind: "largo" }); s.coins += 1000; }
    expect(s.world.day).toBeGreaterThanOrEqual(4);
    expect(s.world.firedEvents).toContain('we-aranceles');
  });
  it('un combate completo termina con un resultado', () => {
    for (let seed = 0; seed < 30; seed++) {
      let s = newCampaign(baseInput(), seed);
      s = reduce(s, { type: 'start-combat-debug', enemies: ['bandido', 'bandido'] });
      for (let i = 0; i < 80 && s.combat && !s.combat.over; i++) {
        const target = s.combat.combatants.find(c => c.side === 'enemigo' && c.hp > 0 && !c.fled)!;
        s = reduce(s, { type: 'combat', action: { type: 'attack', target: target.uid } });
      }
      expect(s.combat?.over).toBeTruthy();
      expect(s.character.hp).toBeGreaterThan(0); // la derrota deja al PJ con 1 PV y consecuencias
    }
  });
  it('reclutar requiere estar en el lugar del compañero', () => {
    const s = reduce(newCampaign(baseInput(), 1), { type: 'recruit', companion: 'dagna' });
    expect(s.companions.dagna.recruited).toBe(false);
  });
});

describe('Persistencia', () => {
  it('exporta e importa JSON sin pérdidas', () => {
    const s = reduce(newCampaign(baseInput(), 77), { type: 'travel', dest: 'aldoria' });
    const back = importCampaign(exportCampaign(s));
    expect(back).toEqual(s);
  });
  it('rechaza JSON corrupto o ajeno', () => {
    expect(() => importCampaign('{"hola":1}')).toThrow();
    expect(() => importCampaign('no es json')).toThrow();
  });
});

describe('DM local (sin IA)', () => {
  it('propone pruebas válidas para acciones libres', () => {
    const s = newCampaign(baseInput(), 2);
    const r = localDm(s, 'Intento colarme sigilosamente en la bodega');
    expect(r.check?.skill).toBe('sigilo');
    const r2 = localDm(s, 'Hablo con Nessa sobre los pozos');
    expect(r2.narration.length).toBeGreaterThan(20);
  });
});

describe('Integridad del canon', () => {
  it('todas las referencias entre datos existen', () => {
    const itemIds = new Set(ITEMS.map(i => i.id)); const locIds = new Set(LOCATIONS.map(l => l.id));
    for (const n of NPCS) { expect(locIds.has(n.locationId)).toBe(true); for (const it of n.merchant?.stock ?? []) expect(itemIds.has(it)).toBe(true); }
    for (const l of LOCATIONS) { for (const e of l.encounters) expect(BESTIARY.some(b => b.id === e)).toBe(true); for (const n of l.npcs) expect(NPCS.some(x => x.id === n)).toBe(true); }
    for (const r of ROUTES) { expect(locIds.has(r.from)).toBe(true); expect(locIds.has(r.to)).toBe(true); }
    for (const q of QUESTS) for (const st of q.stages) for (const n of st.next ?? []) expect(q.stages.some(x => x.id === n)).toBe(true);
    for (const c of COMPANIONS) { expect(itemIds.has(c.weapon)).toBe(true); expect(QUESTS.some(q => q.id === c.personalQuest)).toBe(true); }
    for (const c of CLASSES) for (const it of c.startingItems) expect(itemIds.has(it)).toBe(true);
    for (const b of BESTIARY) for (const l of b.loot ?? []) expect(itemIds.has(l.itemId)).toBe(true);
  });
});

describe('Memoria de la campaña', () => {
  it('registra hechos, personajes e hilos sin duplicar y cierra hilos existentes', async () => {
    const { applyProposal } = await import('./validate');
    const s = newCampaign(baseInput(), 7);
    const ctx = { xpGiven: 0, coinsGiven: 0 };
    const fact = { type: 'fact' as const, text: 'El molinero debe 5 oros a Aren', about: 'molinero' };
    expect(validateProposal(s, fact, ctx).ok).toBe(true);
    applyProposal(s, fact, ctx); applyProposal(s, fact, ctx);
    expect(s.memory.facts.length).toBe(1);
    expect(validateProposal(s, { type: 'fact', text: '' }, ctx).ok).toBe(false);

    applyProposal(s, { type: 'character', name: 'Mirel', role: 'contrabandista' }, ctx);
    applyProposal(s, { type: 'character', name: 'mirel', role: 'informante', note: 'traicionó a la guardia' }, ctx);
    expect(s.memory.cast.length).toBe(1);
    expect(s.memory.cast[0].role).toBe('informante');

    applyProposal(s, { type: 'thread', text: '¿Quién envenenó el pozo?' }, ctx);
    const id = s.memory.threads[0].id;
    expect(validateProposal(s, { type: 'thread', text: '', close: id }, ctx).ok).toBe(true);
    applyProposal(s, { type: 'thread', text: '', close: id }, ctx);
    expect(s.memory.threads[0].open).toBe(false);
    expect(validateProposal(s, { type: 'thread', text: '', close: id }, ctx).ok).toBe(false);
    expect(validateProposal(s, { type: 'thread', text: '', close: 99999 }, ctx).ok).toBe(false);
  });

  it('el resumen sólo avanza y la memoria aparece en el contexto del DM', async () => {
    const { buildContext } = await import('../narrative/prompt');
    const { needsSummary, SUMMARY_EVERY } = await import('../narrative/memory');
    let s = newCampaign(baseInput(), 9);
    for (let i = 0; i < SUMMARY_EVERY; i++) s.narrative.push({ id: s.nextId++, day: 1, role: 'dm', text: `escena ${i}` } as never);
    expect(needsSummary(s)).toBe(true);
    s.memory.threads.push({ id: 500, day: 1, text: 'Encontrar al hermano perdido', open: true });
    const upTo = s.narrative[s.narrative.length - 1].id;
    s = reduce(s, { type: 'memory-update', summary: 'Aren llegó a Valdoria. Situación actual: en la posada.', upTo, closeThreads: [500] });
    expect(s.memory.summary).toContain('Situación actual');
    expect(s.memory.threads[0].open).toBe(false);
    expect(needsSummary(s)).toBe(false);
    const stale = reduce(s, { type: 'memory-update', summary: 'viejo', upTo: upTo - 1, closeThreads: [] });
    expect(stale.memory.summary).toContain('Situación actual');
    s.memory.facts.push({ id: 900, day: 1, text: 'La llave de plata abre la cripta' });
    const ctxText = buildContext(s);
    expect(ctxText).toContain('MEMORIA DE LA CAMPAÑA');
    expect(ctxText).toContain('La llave de plata abre la cripta');
    expect(ctxText).toContain('Situación actual');
  });
});
