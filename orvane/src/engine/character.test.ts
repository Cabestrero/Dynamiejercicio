import { describe, expect, it } from 'vitest';
import { attrMod, createCharacter, upgradeAttributes, validateCreation, type CreationInput } from './character';
import { tonoMatchup } from '../data/creation';
import { newCampaign } from '../state/store';
import { exportCampaign, importCampaign } from '../state/persistence';

const aya = (over: Partial<CreationInput> = {}): CreationInput => ({
  origin: 'kirasame', name: 'Aya', age: 15,
  appearance: { hair: 'corto', hairColor: '#1c1a1f', eyes: '#2f5f8a', skin: '#e8c39e', mark: 'ninguna' },
  attributes: { fuerza: 14, agilidad: 16, aguante: 14, ingenio: 18, sentidos: 16, temple: 14 },
  tono: 'trueno', weapon: 'arco', freeSkills: ['deduccion', 'percepcion', 'medicina'], ideal: 'Entender es el primer paso para salvar.', ...over,
});

describe('Creación del personaje (CREACION.md)', () => {
  it('reproduce la ficha de ejemplo del documento', () => {
    const { character: c, bonds, knowledge, item } = createCharacter(aya());
    // Aguante 14 → 18 de Vida; Aliento 6 + 2 + 2; Defensa 10 + 3; Preparativos 1 + 4.
    expect([c.maxHp, c.maxBreath, c.defenseBase, c.preparations]).toEqual([18, 10, 13, 5]);
    expect(Object.keys(c.skills).sort()).toEqual(['combate', 'deduccion', 'medicina', 'percepcion', 'reflejos', 'supervivencia'].sort());
    expect(Object.values(c.skills).every(v => v === 2)).toBe(true);
    expect(c.movements.map(m => m.id)).toEqual(['forma-genzo']); // Destello llega con el Rito
    expect(bonds.find(b => b.npc === 'Mio')?.value).toBe(70);
    expect(knowledge).toHaveLength(3);
    expect(item).toMatch(/Farol/);
  });

  it('usa el modificador clásico y convierte las partidas antiguas sin cambiar sus tiradas', () => {
    expect([3, 8, 9, 10, 11, 12, 15, 18].map(attrMod)).toEqual([-4, -1, -1, 0, 0, 1, 2, 4]);
    expect(upgradeAttributes({ fuerza: 2, agilidad: 3, aguante: 2, ingenio: 4, sentidos: 3, temple: 1 })).toEqual({ fuerza: 14, agilidad: 16, aguante: 14, ingenio: 18, sentidos: 16, temple: 12 });
    expect(upgradeAttributes({ fuerza: 14, agilidad: 3, aguante: 9, ingenio: 18, sentidos: 16, temple: 12 })).toBeNull();
  });

  it('rechaza puntuaciones fuera de 3–18', () => {
    expect(validateCreation(aya({ attributes: { fuerza: 20, agilidad: 12, aguante: 14, ingenio: 18, sentidos: 16, temple: 12 } })).length).toBeGreaterThan(0);
    expect(validateCreation(aya({ attributes: { fuerza: 2, agilidad: 12, aguante: 12, ingenio: 12, sentidos: 12, temple: 12 } })).join()).toMatch(/entre 3 y 18/);
  });

  it('no deja elegir entrenamientos repetidos ni Tonos ocultos', () => {
    expect(validateCreation(aya({ freeSkills: ['combate', 'percepcion', 'medicina'] })).join()).toMatch(/repite/);
    expect(validateCreation(aya({ tono: 'vacio' })).join()).toMatch(/Tono/);
    expect(validateCreation(aya({ name: ' ' })).length).toBeGreaterThan(0);
    expect(validateCreation(aya({ age: 18 })).length).toBeGreaterThan(0);
    expect(() => createCharacter(aya({ ideal: '' }))).toThrow();
  });

  it('el ciclo de Tonos es coherente', () => {
    expect(tonoMatchup('ceniza', 'cefiro')).toBe('ventaja');
    expect(tonoMatchup('cefiro', 'ceniza')).toBe('desventaja');
    expect(tonoMatchup('marea', 'ceniza')).toBe('ventaja');
    expect(tonoMatchup('ceniza', 'roca')).toBeNull();
  });

  it('la partida se exporta e importa sin perder nada', () => {
    const g = newCampaign(aya(), 1234);
    expect(g.knowledge.map(k => k.source)).toEqual(['origen', 'origen', 'origen']);
    const back = importCampaign(exportCampaign(g));
    expect(back).toEqual(g);
    expect(() => importCampaign('{"format":"orvane-save","state":{}}')).toThrow();
  });
});

import { techniqueCost, techniqueDifficulty, techniqueSlots, validateTechnique, bondSlots, type TechniqueDesign } from './technique';
import { infusionFor } from '../data/combat';
import { migrate } from '../state/persistence';

describe('Armas, Técnicas y Lazos (ARMAS_TECNICAS_LAZOS.md)', () => {
  const c = createCharacter(aya()).character;
  const relampago: TechniqueDesign = { name: 'Relámpago bajo el aguacero', weapon: 'arco', effects: ['golpe', 'control'], potency: 0, form: 'distancia', restriction: 2, restrictionText: 'Solo bajo la lluvia' };

  it('el arma inicial es común, con Maestría 1, y solo de las que permite el origen', () => {
    expect(c.weapon).toEqual({ family: 'arco', material: 'comun', mastery: 1, cracks: 0 });
    expect(c.arrows).toBe(20);
    expect(createCharacter(aya({ weapon: 'baston' })).character.arrows).toBe(0);
    expect(validateCreation(aya({ weapon: 'espada' })).join()).toMatch(/historia/);
    expect(validateCreation(aya({ weapon: 'catapulta' as never })).join()).toMatch(/arma/);
  });

  it('la Infusión depende del Tono y del arma', () => {
    expect(infusionFor('trueno', 'espada').name).toBe('Hoja de rayo');
    expect(infusionFor('trueno', 'arco').name).toBe('Flecha relámpago');
    expect(infusionFor('ceniza', 'lanza').name).toBe('Hoja ardiente');
  });

  it('reproduce la técnica de ejemplo: coste 4, dificultad 14', () => {
    expect(techniqueCost(relampago)).toBe(4);
    expect(techniqueDifficulty(relampago)).toBe(14);
    expect(validateTechnique(c, relampago)).toEqual([]);
  });

  it('limita técnicas por Aliento, por huecos y por reglas de diseño', () => {
    expect(techniqueSlots(c)).toBe(4); // 1 + (+4 + +2) / 2
    expect(bondSlots(c)).toBe(3);      // 1 + modificador de Temple 14
    const huge = { ...relampago, effects: ['control', 'apoyo'] as TechniqueDesign['effects'], potency: 3, form: 'area-grande' as const, restriction: 0 as const };
    expect(validateTechnique(c, huge).join()).toMatch(/Aliento/);
    expect(validateTechnique(c, relampago, 4).join()).toMatch(/límite/);
    expect(validateTechnique(c, { ...relampago, weapon: 'espada' }).join()).toMatch(/familia/);
    expect(validateTechnique(c, { ...relampago, restrictionText: '' }).join()).toMatch(/restricción/);
    expect(validateTechnique(c, { ...relampago, effects: [] }).join()).toMatch(/efecto/);
    expect(techniqueCost({ ...relampago, effects: ['percepcion'], form: 'personal', restriction: 3 })).toBe(1); // mínimo 1
  });

  it('las partidas antiguas se migran con arma, técnicas y lazos vacíos', () => {
    const g = newCampaign(aya(), 7);
    const old = JSON.parse(JSON.stringify(g));
    delete old.character.weapon; delete old.character.techniques; delete old.character.lazos; delete old.character.arrows;
    delete old.unlocks; delete old.unlockLog; delete old.codex; delete old.visited; delete old.bestiary;
    const m = migrate(old);
    expect(m.character.weapon.family).toBe('espada');
    expect(m.unlocks).toEqual(['arma:espada']); expect(m.codex.length).toBeGreaterThan(5);
    expect(m.character.techniques).toEqual([]); expect(m.character.lazos).toEqual([]);
  });
});

import { unlock, canUnlock, discover, study, visitRegion, has } from './progress';
import { CODEX } from '../data/world';

describe('Desbloqueo progresivo y mundo', () => {
  const g0 = newCampaign(aya(), 99);

  it('al empezar solo se tiene el arma inicial; lo demás está sellado', () => {
    expect(g0.unlocks).toEqual(['arma:arco']);
    for (const id of ['rito', 'infusion', 'tecnicas', 'lazos', 'fusion', 'arma:espada']) expect(has(g0, id)).toBe(false);
  });

  it('el Rito enseña el Movimiento del Tono y abre la Infusión y las Técnicas', () => {
    expect(canUnlock(g0, 'infusion')).toMatch(/Rito/);
    const g1 = unlock(g0, 'rito', 'La llama chisporroteó en el templo de Tsuyuno');
    expect(g1.character.movements[0].id).toBe('destello');
    expect(g1.unlockLog[g1.unlockLog.length - 1].reason).toMatch(/Tsuyuno/);
    expect(g0.character.movements).toHaveLength(1); // inmutable
    const g2 = unlock(g1, 'infusion', 'Genzō');
    expect(has(g2, 'infusion')).toBe(true);
    expect(() => unlock(g2, 'infusion', 'otra vez')).toThrow(/Ya lo tienes/);
    expect(() => unlock(g2, 'magia-infinita', 'x')).toThrow();
  });

  it('la Fusión exige Temple 16 y dos Lazos vivos', () => {
    const g = unlock(g0, 'lazos', 'Rito de Llamada');
    expect(canUnlock(g, 'fusion')).toMatch(/Temple/);
  });

  it('el Códice y el Bestiario solo crecen con descubrimientos válidos', () => {
    expect(g0.codex).toContain('huecos');
    expect(g0.codex).not.toContain('huecos-personas'); // las verdades nunca se saben al empezar
    const allLayers = CODEX.flatMap(c => c.layers ?? []).map(l => l.id);
    expect(g0.codex.some(id => allLayers.includes(id))).toBe(false);
    expect(discover(g0, 'huecos-personas').codex).toContain('huecos-personas');
    expect(() => discover(g0, 'inventado')).toThrow();
    expect(study(g0, 'zorro-lluvia', 2).bestiary['zorro-lluvia']).toBe(2);
    expect(study(g0, 'hueco-menor', 1).bestiary['hueco-menor']).toBe(2); // no se olvida
    expect(visitRegion(g0, 'aurelia').visited).toEqual(['kirasame', 'aurelia']);
  });

  it('los seis orígenes son jugables, cada uno con su arma, su Movimiento y su mundo', async () => {
    const { ORIGINS } = await import('../data/creation');
    const { STARTING_WEAPONS } = await import('../data/unlocks');
    const { START_CODEX, CODEX, START_BESTIARY, creatureById, START_REGION, regionById } = await import('../data/world');
    const entryIds = new Set(CODEX.flatMap(e => [e.id, ...(e.layers ?? []).map(l => l.id)]));
    for (const o of ORIGINS) {
      const free = (['percepcion', 'deduccion', 'medicina', 'atletismo', 'persuasion'] as const).filter(s => !o.skills.includes(s)).slice(0, 3);
      const input = aya({ origin: o.id, weapon: STARTING_WEAPONS[o.id][0], tono: o.forcedTono ?? 'trueno', freeSkills: [...free] });
      const errs = validateCreation(input);
      if (o.id === 'ceniza') expect(validateCreation({ ...input, tono: 'trueno' }).join()).toMatch(/Tono/);
      expect(errs, o.id).toEqual([]);
      const g = newCampaign(input, 7);
      expect(g.character.movements.map(m => m.id)).toEqual([o.extraMovement!.id]);
      expect(o.prologue).toHaveLength(5);
      expect(regionById(START_REGION[o.id])).toBeTruthy();
      for (const id of START_CODEX[o.id]) expect(entryIds.has(id), `${o.id}: ${id}`).toBe(true);
      for (const id of Object.keys(START_BESTIARY[o.id])) expect(creatureById(id), id).toBeTruthy();
    }
  });
});
