import { describe, expect, it } from 'vitest';
import { newCampaign } from '../state/store';
import type { CreationInput } from './character';
import { applyFree, freeContext, sanitize } from './free';
import { buildPrompt, localInterpret } from '../narrative/director';
import { choicesFor, choose, num, on } from './story';
import { beginStory } from './story';
import type { CampaignState } from '../state/types';

const aya = (): CreationInput => ({
  origin: 'kirasame', name: 'Aya', age: 15,
  appearance: { hair: 'corto', hairColor: '#1c1a1f', eyes: '#2f5f8a', skin: '#e8c39e', mark: 'ninguna' },
  attributes: { fuerza: 2, agilidad: 3, aguante: 2, ingenio: 4, sentidos: 3, temple: 2 },
  tono: 'trueno', weapon: 'arco', freeSkills: ['deduccion', 'percepcion', 'medicina'], ideal: 'Entender es el primer paso para salvar.',
});
const go = (s: CampaignState, ...ids: string[]) => ids.reduce((n, id) => choose(n, id), s);
const toHub = (seed = 3) => go(beginStory(newCampaign(aya(), seed)), 'genzo', 'preguntar', 'respirar', 'genzo', 'empezar');

describe('Acciones libres', () => {
  it('en la investigación una idea propia gasta un momento y puede dar una pista', () => {
    const s = toHub();
    const ctx = freeContext(s);
    expect(ctx.onlyChoices).toBe(false);
    expect(ctx.grants.map(g => g.id)).toContain('vigias');
    const it = sanitize(s, {
      tipo: 'accion', resumen: 'Preguntar a la viuda Haru por su hijo',
      exito: { texto: ['Haru te habla de Tetsu, que se fue al Examen y no volvió.'], efectos: [{ t: 'pista', id: 'vigias' }, { t: 'pista', id: 'casas' }, { t: 'vinculo', npc: 'Sayo', delta: 50 }, { t: 'poder', id: 'x' }] },
    });
    expect(it.tipo).toBe('accion');
    if (it.tipo !== 'accion') return;
    expect(it.exito.efectos).toEqual([{ t: 'pista', id: 'vigias' }, { t: 'vinculo', npc: 'Sayo', delta: 8 }]); // una pista, vínculo acotado, nada inventado
    const n = applyFree(s, it, 'Voy a ver a la viuda Haru');
    expect(num(n, 'momentos')).toBe(1);
    expect(on(n, 'pista_vigias')).toBe(true);
    expect(n.story!.log[n.story!.log.length - 1].choice).toBe('«Voy a ver a la viuda Haru»');
    expect(n.story!.libres).toHaveLength(1);
    expect(n.story!.node).toBe('k3-hub');
  });

  it('una prueba fallida no da la pista; los dados son deterministas', () => {
    const s = toHub(5);
    const raw = { tipo: 'accion', resumen: 'Trepar al tejado', prueba: { attr: 'agilidad', skill: 'atletismo', dc: 40 },
      exito: { texto: ['Lo ves todo.'], efectos: [{ t: 'pista', id: 'voz' }] }, fallo: { texto: ['Resbalas.'], efectos: [{ t: 'vida', delta: -9 }, { t: 'pista', id: 'voz' }] } };
    const it = sanitize(s, raw);
    if (it.tipo !== 'accion') throw new Error();
    expect(it.prueba!.dc).toBe(20);
    const a = applyFree(s, it, 'Trepo'), b = applyFree(s, it, 'Trepo');
    expect(a.rng).toEqual(b.rng);
    expect(a.character.hp).toBe(b.character.hp);
    const ok = a.story!.log[a.story!.log.length - 1].events[0].good;
    if (!ok) { expect(on(a, 'pista_voz')).toBe(false); expect(a.character.hp).toBe(a.character.maxHp - 4); }
  });

  it('rechaza lo que el motor no admite', () => {
    const s = toHub();
    expect(() => sanitize(s, { tipo: 'accion', prueba: { attr: 'magia', dc: 10 }, exito: { texto: ['x'] } })).toThrow(/Atributo/);
    expect(() => sanitize(s, { tipo: 'opcion', id: 'no-existe' })).toThrow(/no está disponible/);
    expect(() => sanitize(s, { tipo: 'maniobra', efecto: 'aturdir', prueba: { attr: 'agilidad', dc: 12 } })).toThrow(/combate/);
    expect(() => sanitize(s, { foo: 1 })).toThrow();
  });

  it('en una decisión irreversible solo vale reinterpretarla como una opción', () => {
    const s = go(toHub(), 'pensar');
    expect(s.story!.node).toBe('k3-deducir');
    expect(freeContext(s).onlyChoices).toBe(true);
    expect(() => sanitize(s, { tipo: 'accion', exito: { texto: ['x'] } })).toThrow();
    const it = sanitize(s, { tipo: 'opcion', id: 'familias', texto: ['Lo dices despacio, contando las casas con los dedos.'] });
    const n = applyFree(s, it, 'Creo que va a por las familias de los que no volvieron, y nos toca a nosotros');
    expect(n.story!.node).toBe('k3-prep');
    const e = n.story!.log[n.story!.log.length - 1];
    expect(e.choice).toMatch(/^«Creo que va/);
    expect(e.result[0]).toBe('Lo dices despacio, contando las casas con los dedos.');
  });

  it('el intérprete local reconoce acciones parecidas a las opciones', () => {
    const s = toHub();
    expect(localInterpret(s, 'Examino los faroles arañados de cerca')).toMatchObject({ tipo: 'opcion', id: 'faroles' });
    expect(localInterpret(s, 'Bailo una jota')).toMatchObject({ tipo: 'imposible' });
  });

  it('en combate, una maniobra ocupa el turno y se resuelve con dados', () => {
    let s = go(toHub(), 'faroles', 'registro', 'tobei', 'genzo', 'pensar', 'familias');
    while (num(s, 'prep') > 0) s = choose(s, choicesFor(s).find(c => c.id !== 'noche')!.id);
    s = go(s, 'noche', 'luchar');
    expect(freeContext(s).mode).toBe('combate');
    const it = sanitize(s, { tipo: 'maniobra', resumen: 'Barro a los ojos', prueba: { attr: 'agilidad', dc: 10 }, efecto: 'aturdir', exito: 'Le das en la cara.', fallo: 'Se aparta.' });
    const n = applyFree(s, it, 'Le tiro barro a los ojos');
    expect(n.story!.fight?.round ?? 99).not.toBe(1);
    expect(n.story!.fight!.lines.join(' ')).toMatch(/Barro a los ojos/);
  });

  it('el encargo al narrador incluye la escena, las opciones y lo que puede conseguir', () => {
    const p = buildPrompt(toHub(), 'Voy a ver a Haru');
    expect(p).toContain('Dos días');
    expect(p).toContain('id "faroles"');
    expect(p).toContain('"vigias"');
    expect(p).toContain('«Voy a ver a Haru»');
  });
});
