import { describe, expect, it } from 'vitest';
import { createCharacter, validateCreation, pointsSpent, type CreationInput } from './character';
import { tonoMatchup } from '../data/creation';
import { newCampaign } from '../state/store';
import { exportCampaign, importCampaign } from '../state/persistence';

const aya = (over: Partial<CreationInput> = {}): CreationInput => ({
  origin: 'kirasame', name: 'Aya', age: 15,
  appearance: { hair: 'corto', hairColor: '#1c1a1f', eyes: '#2f5f8a', skin: '#e8c39e', mark: 'ninguna' },
  attributes: { fuerza: 2, agilidad: 3, aguante: 2, ingenio: 4, sentidos: 3, temple: 2 },
  tono: 'trueno', freeSkills: ['deduccion', 'percepcion', 'medicina'], ideal: 'Entender es el primer paso para salvar.', ...over,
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
