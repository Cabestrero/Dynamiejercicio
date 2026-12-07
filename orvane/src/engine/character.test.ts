import { describe, expect, it } from 'vitest';
import { createCharacter, validateCreation, pointsSpent, type CreationInput } from './character';
import { tonoMatchup } from '../data/creation';
import { newCampaign } from '../state/store';
import { exportCampaign, importCampaign } from '../state/persistence';

const aya = (over: Partial<CreationInput> = {}): CreationInput => ({
  origin: 'kirasame', name: 'Aya', age: 15,
  appearance: { hair: 'corto', hairColor: '#1c1a1f', eyes: '#2f5f8a', skin: '#e8c39e', mark: 'ninguna' },
  attributes: { fuerza: 2, agilidad: 3, aguante: 2, ingenio: 4, sentidos: 3, temple: 2 },
  tono: 'trueno', weapon: 'espada', freeSkills: ['deduccion', 'percepcion', 'medicina'], ideal: 'Entender es el primer paso para salvar.', ...over,
});

describe('Creación del personaje (CREACION.md)', () => {
  it('reproduce la ficha de ejemplo del documento', () => {
    const { character: c, bonds, knowledge, item } = createCharacter(aya());
    expect(pointsSpent(c.attributes)).toBe(10);
    expect([c.maxHp, c.maxBreath, c.defenseBase, c.preparations]).toEqual([14, 8, 13, 4]);
    expect(Object.keys(c.skills).sort()).toEqual(['combate', 'deduccion', 'medicina', 'percepcion', 'reflejos', 'supervivencia'].sort());
    expect(Object.values(c.skills).every(v => v === 2)).toBe(true);
    expect(c.movements.map(m => m.id)).toEqual(['destello', 'forma-genzo']);
    expect(bonds.find(b => b.npc === 'Mio')?.value).toBe(70);
    expect(knowledge).toHaveLength(3);
    expect(item).toMatch(/Farol/);
  });

  it('rechaza repartos ilegales de puntos', () => {
    expect(validateCreation(aya({ attributes: { fuerza: 5, agilidad: 1, aguante: 2, ingenio: 4, sentidos: 3, temple: 1 } })).length).toBeGreaterThan(0);
    expect(validateCreation(aya({ attributes: { fuerza: 1, agilidad: 1, aguante: 1, ingenio: 1, sentidos: 1, temple: 1 } })).join()).toMatch(/10 puntos/);
  });

  it('no deja elegir entrenamientos repetidos, Tonos ocultos ni orígenes en diseño', () => {
    expect(validateCreation(aya({ freeSkills: ['combate', 'percepcion', 'medicina'] })).join()).toMatch(/repite/);
    expect(validateCreation(aya({ tono: 'vacio' })).join()).toMatch(/Tono/);
    expect(validateCreation(aya({ origin: 'mirr' })).join()).toMatch(/jugable/);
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
  const relampago: TechniqueDesign = { name: 'Relámpago bajo el aguacero', weapon: 'espada', effects: ['golpe', 'control'], potency: 0, form: 'distancia', restriction: 2, restrictionText: 'Solo bajo la lluvia' };

  it('el arma inicial es acero común con Maestría 1, y el arco trae flechas', () => {
    expect(c.weapon).toEqual({ family: 'espada', material: 'comun', mastery: 1, cracks: 0 });
    expect(c.arrows).toBe(0);
    expect(createCharacter(aya({ weapon: 'arco' })).character.arrows).toBe(20);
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
    expect(techniqueSlots(c)).toBe(3); // (4 + 2) / 2
    expect(bondSlots(c)).toBe(2);      // Temple 2
    const huge = { ...relampago, effects: ['control', 'apoyo'] as TechniqueDesign['effects'], potency: 3, form: 'area-grande' as const, restriction: 0 as const };
    expect(validateTechnique(c, huge).join()).toMatch(/Aliento/);
    expect(validateTechnique(c, relampago, 3).join()).toMatch(/límite/);
    expect(validateTechnique(c, { ...relampago, weapon: 'arco' }).join()).toMatch(/familia/);
    expect(validateTechnique(c, { ...relampago, restrictionText: '' }).join()).toMatch(/restricción/);
    expect(validateTechnique(c, { ...relampago, effects: [] }).join()).toMatch(/efecto/);
    expect(techniqueCost({ ...relampago, effects: ['percepcion'], form: 'personal', restriction: 3 })).toBe(1); // mínimo 1
  });

  it('las partidas antiguas se migran con arma, técnicas y lazos vacíos', () => {
    const g = newCampaign(aya(), 7);
    const old = JSON.parse(JSON.stringify(g));
    delete old.character.weapon; delete old.character.techniques; delete old.character.lazos; delete old.character.arrows;
    const m = migrate(old);
    expect(m.character.weapon.family).toBe('espada');
    expect(m.character.techniques).toEqual([]); expect(m.character.lazos).toEqual([]);
  });
});
