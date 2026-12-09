import { describe, expect, it } from 'vitest';
import { newCampaign } from '../state/store';
import type { CreationInput } from './character';
import { beginStory, choicesFor, choose, currentNode, fightAct, fightActions, num } from './story';
import { desenlace } from '../story/kirasame';
import type { CampaignState } from '../state/types';

const aya = (over: Partial<CreationInput> = {}): CreationInput => ({
  origin: 'kirasame', name: 'Aya', age: 15,
  appearance: { hair: 'corto', hairColor: '#1c1a1f', eyes: '#2f5f8a', skin: '#e8c39e', mark: 'ninguna' },
  attributes: { fuerza: 14, agilidad: 16, aguante: 14, ingenio: 18, sentidos: 16, temple: 14 },
  tono: 'trueno', weapon: 'arco', freeSkills: ['deduccion', 'percepcion', 'medicina'], ideal: 'Entender es el primer paso para salvar.', ...over,
});

/** Elige la primera opción disponible de la lista (o falla si ninguna está). */
function pick(s: CampaignState, ...ids: string[]): CampaignState {
  const avail = choicesFor(s).map(c => c.id);
  const id = ids.find(i => avail.includes(i));
  if (!id) throw new Error(`En ${s.story!.node} no está ninguna de [${ids}]; hay [${avail}]`);
  return choose(s, id);
}
function fight(s: CampaignState): CampaignState {
  let n = s; let guard = 0;
  while (currentNode(n)?.fight && guard++ < 40) {
    const acts = fightActions(n).filter(a => !a.disabled);
    const a = acts.find(x => x.id === 'mov:forma-genzo') ?? acts.find(x => x.id === 'atacar') ?? acts[0];
    n = fightAct(n, a.id);
  }
  return n;
}
function hasta(s: CampaignState, seed = 7, path: 'bueno' | 'malo' = 'bueno'): CampaignState {
  let n = beginStory(s);
  n = pick(n, 'genzo'); n = pick(n, 'preguntar'); n = pick(n, 'respirar'); n = pick(n, 'genzo'); n = pick(n, 'empezar');
  if (path === 'bueno') { n = pick(n, 'faroles'); n = pick(n, 'registro'); n = pick(n, 'tobei'); n = pick(n, 'propio', 'genzo'); }
  else { n = pick(n, 'mio'); n = pick(n, 'genzo'); n = pick(n, 'registro'); n = pick(n, 'velar'); }
  expect(choicesFor(n).map(c => c.id)).toEqual(['pensar']); // sin tiempo, solo queda pensar
  n = pick(n, 'pensar');
  if (path === 'bueno') { n = pick(n, 'familias'); n = pick(n, 'sayo'); n = pick(n, 'templo'); n = pick(n, 'faroles'); }
  else { n = pick(n, 'genzo'); n = pick(n, 'campana'); }
  while (num(n, 'prep') > 0) n = pick(n, 'campana', 'genzo', 'trampa', 'noche');
  if (n.story!.node === 'k3-prep') n = pick(n, 'noche');
  n = pick(n, 'luchar'); n = fight(n); n = pick(n, 'mirar');
  void seed;
  return n;
}

describe('Prólogo de Kirasame', () => {
  it('el camino del ingenio salva a todos', () => {
    let n = hasta(newCampaign(aya(), 7));
    expect(n.story!.node).toBe('k5-decision');
    expect(n.unlocks).toEqual(expect.arrayContaining(['rito', 'infusion']));
    expect(n.character.movements.map(m => m.id)).toContain('destello');
    n = pick(n, 'nombre'); n = pick(n, 'kiri', 'cuaderno');
    expect(n.story!.node).toBe('k5-carta');
    expect(currentNode(n)!.end).toBe(true);
    expect(desenlace(n)).toEqual({ sayo: true, oda: true, nivel: 'completo' });
    expect(n.bonds.find(b => b.npc === 'Genzō')!.fallen).toBe(true);
    expect(n.bonds.find(b => b.npc === 'Sayo')!.fallen).toBeFalsy();
    expect(n.codex).toContain('huecos-personas');
    expect(n.inventory).toContain('Espada rota de Genzō');
    expect(n.unlocks).toContain('arma:espada'); // entrenó con Genzō
    expect(n.character.hp).toBe(n.character.maxHp);
  });

  it('una deducción errada y atacar deja el peor desenlace', () => {
    let n = hasta(newCampaign(aya(), 11), 11, 'malo');
    n = pick(n, 'atacar'); n = pick(n, 'cuaderno', 'kiri');
    expect(desenlace(n).nivel).toBe('peor');
    expect(n.bonds.find(b => b.npc === 'Sayo')!.fallen).toBe(true);
    expect(n.character.wounds.map(w => w.id)).toContain('farol-apagado');
  });

  it('huir salva a Sayo aunque no estuviera preparada', () => {
    let n = hasta(newCampaign(aya(), 11), 11, 'malo');
    n = pick(n, 'huir');
    expect(desenlace(n).sayo).toBe(true);
  });

  it('el zorro alimentado se convierte en el primer Lazo', () => {
    let n = hasta(newCampaign(aya(), 7));
    n = pick(n, 'nombre');
    n.story!.flags.zorro = 2;
    const breath = n.character.maxBreath;
    n = pick(n, 'ame');
    expect(n.unlocks).toContain('lazos');
    expect(n.character.lazos).toHaveLength(1);
    expect(n.character.lazos[0]).toMatchObject({ name: 'Ame', creature: 'zorro-lluvia', alive: true });
    expect(n.character.maxBreath).toBe(breath + 1);
  });

  it('es determinista: misma semilla, misma historia', () => {
    const a = hasta(newCampaign(aya(), 99)), b = hasta(newCampaign(aya(), 99));
    expect(a.story!.rolls.map(r => r.total)).toEqual(b.story!.rolls.map(r => r.total));
    expect(a.character.hp).toBe(b.character.hp);
  });

  it('no acepta decisiones que no tocan', () => {
    const n = beginStory(newCampaign(aya(), 7));
    expect(() => choose(n, 'familias')).toThrow();
    expect(() => fightAct(n, 'atacar')).toThrow();
  });

  it('los demás orígenes muestran que su prólogo está en preparación', () => {
    const n = beginStory(newCampaign(aya({ origin: 'vael', weapon: 'baston', freeSkills: ['deduccion', 'percepcion', 'medicina'] }), 7));
    expect(currentNode(n)!.end).toBe(true);
  });
});
