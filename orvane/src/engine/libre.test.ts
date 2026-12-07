import { describe, expect, it } from 'vitest';
import { newCampaign } from '../state/store';
import type { CreationInput } from './character';
import { applyResponse, beginLibre, coerceDm, libreFight, needsWorldTurn, rollPending, type DmResponse } from './libre';
import { fightActions } from './story';
import type { CampaignState } from '../state/types';
import { libreContext, playerPrompt, worldPrompt } from '../narrative/libreDirector';

const aya = (): CreationInput => ({
  origin: 'kirasame', name: 'Aya', age: 15,
  appearance: { hair: 'corto', hairColor: '#1c1a1f', eyes: '#2f5f8a', skin: '#e8c39e', mark: 'ninguna' },
  attributes: { fuerza: 3, agilidad: 3, aguante: 2, ingenio: 3, sentidos: 3, temple: 2 },
  tono: 'trueno', weapon: 'arco', freeSkills: ['deduccion', 'percepcion', 'medicina'], ideal: 'Entender es el primer paso para salvar.',
});
const dm = (narracion: string, propuestas: DmResponse['propuestas'] = [], prueba: DmResponse['prueba'] = null): DmResponse => ({ narracion, propuestas, prueba, sugerencias: [] });
const start = (seed = 4) => beginLibre(newCampaign(aya(), seed));
const lastNarr = (s: CampaignState) => [...s.libre!.chronicle].reverse().find(e => e.role === 'narrador')!;
/** Gana o pierde el combate en curso atacando cada ronda. */
function fightOut(s: CampaignState) {
  let n = s; let g = 0;
  while (n.libre!.fight && g++ < 60) { const a = fightActions(n).find(x => !x.disabled)!; n = libreFight(n, a.id); }
  return n;
}

describe('Narrador libre', () => {
  it('empieza en las terrazas con la gente en su sitio', () => {
    const s = start();
    expect(s.storyMode).toBe('libre');
    expect(s.libre!.place).toBe('terrazas');
    expect(s.libre!.chronicle[0].text).toMatch(/Tsuyuno/);
    expect(s.libre!.npcs.genzo.where).toBe('bambu');
    expect(libreContext(s)).toContain('[SOLO NARRADOR]');
  });

  it('coerceDm rechaza respuestas sin narración o con atributos inventados', () => {
    expect(() => coerceDm({ narracion: '' })).toThrow();
    expect(() => coerceDm({ narracion: 'x', prueba: { attr: 'magia', dc: 10 } })).toThrow(/Atributo/);
    expect(coerceDm({ narracion: 'x', prueba: { attr: 'agilidad', dc: 99 } }).prueba!.dc).toBe(25);
  });

  it('cualquier acción se aplica: moverse, el tiempo y los sucesos del calendario', () => {
    let s = start();
    s = applyResponse(s, dm('Bajas al río.', [{ type: 'lugar', id: 'rio' }, { type: 'tiempo', franjas: 1 }]), { playerText: 'Voy al río' });
    expect(s.libre!.place).toBe('rio');
    expect(s.libre!.franja).toBe('anochecer');
    expect(s.libre!.events).toContain('cena');
    expect(needsWorldTurn(s)).toBe(true);
    expect(worldPrompt(s)).toContain('SUCESO «cena»');
    expect(s.libre!.chronicle.map(e => e.role)).toEqual(['narrador', 'jugador', 'narrador']);
  });

  it('si pide una prueba, nada cambia hasta el dado; las marcas exigentes necesitan éxito', () => {
    let s = start();
    s = applyResponse(s, dm('Te acercas al zorro…', [{ type: 'marca', id: 'zorro_salvado' }], { attr: 'ingenio', skill: 'medicina', dc: 11, motivo: 'Liberar al zorro' }), { playerText: 'Libero al zorro' });
    expect(s.libre!.pending).toBeTruthy();
    expect(s.libre!.flags.zorro_salvado).toBeFalsy();
    expect(lastNarr(s).rejected!.join()).toMatch(/espera/);
    const r = rollPending(s);
    expect(r.s.libre!.pending).toBeUndefined();
    expect(r.s.libre!.chronicle[r.s.libre!.chronicle.length - 1].role).toBe('tirada');
    const t = applyResponse(r.s, dm('…', [{ type: 'marca', id: 'zorro_salvado' }]), { check: r.check });
    expect(!!t.libre!.flags.zorro_salvado).toBe(r.check.ok);
    // sin prueba no vale
    const u = applyResponse(start(), dm('…', [{ type: 'marca', id: 'zorro_salvado' }]));
    expect(u.libre!.flags.zorro_salvado).toBeFalsy();
    expect(lastNarr(u).rejected!.join()).toMatch(/dificultad 9/);
  });

  it('el Rito solo llega cuando el mundo lo celebra', () => {
    let s = start();
    s = applyResponse(s, dm('…', [{ type: 'hito', id: 'rito' }]));
    expect(s.unlocks).not.toContain('rito');
    s = applyResponse(s, dm('Pasa la noche.', [{ type: 'tiempo', franjas: 3 }]));
    expect(s.libre!.day).toBe(2);
    expect(s.libre!.events).toContain('rito');
    s = applyResponse(s, dm('La llama prende sola.', [{ type: 'hito', id: 'rito' }]));
    expect(s.unlocks).toContain('rito');
  });

  it('sin preparativos, el ataque llega igual: Genzō y los Oda mueren; Sayo vive solo si ganas', () => {
    let s = start(9);
    s = applyResponse(s, dm('Pasan los días.', [{ type: 'tiempo', franjas: 8 }]));
    s = applyResponse(s, dm('Más días.', [{ type: 'tiempo', franjas: 8 }]));
    expect(s.libre!.events).toContain('ataque');
    expect(s.libre!.fight!.enemies).toHaveLength(3);
    // ya no se puede preparar nada
    const late = applyResponse(s, dm('…', [{ type: 'marca', id: 'sayo_a_salvo' }]));
    expect(late.libre!.flags.sayo_a_salvo).toBeFalsy();
    s = fightOut(s);
    expect(s.libre!.events).toContain('kenji');
    const won = !!s.libre!.flags.ataque_ganado;
    s = applyResponse(s, dm('Amanece.', [{ type: 'tiempo', franjas: 1 }]));
    expect(s.libre!.events).toContain('alba');
    expect(s.libre!.npcs.genzo.alive).toBe(false);
    expect(s.libre!.npcs.oda.alive).toBe(false);
    expect(s.libre!.npcs.sayo.alive).toBe(won);
    expect(s.bonds.find(b => b.npc === 'Genzō')!.fallen).toBe(true);
    s = applyResponse(s, dm('Fin.', [{ type: 'fin', texto: 'Te vas.' }]));
    expect(s.libre!.ended).toBeTruthy();
  });

  it('un plan propio cambia la noche: faroles, trampa, Sayo y los Oda a salvo, Genzō lejos', () => {
    let s = start(2);
    s = applyResponse(s, dm('…', [{ type: 'tiempo', franjas: 2 }]));
    s = applyResponse(s, dm('Organizas la aldea.', ['sayo_a_salvo', 'oda_a_salvo', 'faroles_arreglados', 'trampa', 'genzo_lejos', 'aviso'].map(id => ({ type: 'marca', id }))));
    s = applyResponse(s, dm('…', [{ type: 'tiempo', franjas: 8 }]));
    s = applyResponse(s, dm('…', [{ type: 'tiempo', franjas: 8 }]));
    const f = s.libre!.fight!;
    expect(f.enemies).toHaveLength(2);
    expect(f.enemies[0].hp).toBe(2);
    expect(f.ally).toBeNull();
    expect(f.advantage).toBeTruthy();
    s = fightOut(s);
    s = applyResponse(s, dm('Amanece.', [{ type: 'tiempo', franjas: 1 }]));
    expect(s.libre!.npcs.sayo.alive).toBe(true);
    expect(s.libre!.npcs.oda.alive).toBe(true);
    expect(s.libre!.npcs.genzo.alive).toBe(true);
  });

  it('si te vas de la aldea, la noche pasa sin ti', () => {
    let s = start(3);
    s = applyResponse(s, dm('Te vas por el camino.', [{ type: 'lugar', id: 'camino' }, { type: 'tiempo', franjas: 8 }]));
    s = applyResponse(s, dm('…', [{ type: 'tiempo', franjas: 8 }]));
    expect(s.libre!.events).toContain('ataque');
    expect(s.libre!.fight).toBeUndefined();
    s = applyResponse(s, dm('…', [{ type: 'tiempo', franjas: 1 }]));
    expect(s.libre!.npcs.sayo.alive).toBe(false);
  });

  it('las propuestas ilegales se rechazan con su motivo', () => {
    const s = applyResponse(start(), dm('…', [
      { type: 'muerte', npc: 'sayo' }, { type: 'combate', enemigos: [{ id: 'hueco-menor', n: 3 }] },
      { type: 'vida', delta: -5 }, { type: 'lugar', id: 'luna' }, { type: 'inventado' }, { type: 'vinculo', npc: 'Mio', delta: 40 },
    ]));
    const e = lastNarr(s);
    expect(e.rejected).toHaveLength(5);
    expect(s.bonds.find(b => b.npc === 'Mio')!.value).toBe(85); // 70 + 15 como máximo
    expect(s.libre!.npcs.sayo.alive).toBe(true);
    expect(s.libre!.fight).toBeUndefined();
  });

  it('el encargo al narrador incluye la acción y el calendario oculto', () => {
    const p = playerPrompt(start(), 'Le pregunto a Genzō por Kenji');
    expect(p).toContain('Le pregunto a Genzō por Kenji');
    expect(p).toContain('CALENDARIO DEL MUNDO');
    expect(p).toContain('sayo_a_salvo');
  });
});
