import { describe, expect, it } from 'vitest';
import { LOCATIONS } from '../data/map';
import { START_MONEY, SPECIAL_SHOPS } from '../data/shops';
import type { CampaignState } from '../state/types';
import { campaignFromDraft, coerceDraft, type BackstoryInput } from './backstory';
import { applyResponse, libreFight, shopBuy, shopSell, type DmResponse } from './libre';
import { fightSpoils } from './loot';
import { canTrade, sellValue, shopsAt } from './shop';
import { fightActions } from './story';
import type { StoryEvent } from './storyTypes';

const input: BackstoryInput = { name: 'Nell', age: 18, origin: null, text: 'Crecí en los muelles de Brecha.', rolls: [16, 14, 13, 12, 10, 8] };
const fresh = (raw: Record<string, unknown> = {}) => campaignFromDraft(coerceDraft({ lugar: 'brecha', ...raw }, input), 7);
const at = (s: CampaignState, place: string, money?: number) => { const n = structuredClone(s); n.libre!.place = place; if (money != null) n.money = money; return n; };
const dm = (propuestas: DmResponse['propuestas']): DmResponse => ({ narracion: 'x', propuestas, prueba: null, sugerencias: [] });
const last = (s: CampaignState) => s.libre!.chronicle[s.libre!.chronicle.length - 1];

describe('DINERO', () => {
  it('se empieza con algo de dinero', () => expect(fresh().money).toBe(START_MONEY));
  it('el narrador cobra y paga con topes: no se paga lo que no se tiene', () => {
    let s = fresh();
    s = applyResponse(s, dm([{ type: 'dinero', delta: 500 }]));
    expect(s.money).toBe(START_MONEY + 30);
    s = applyResponse(s, dm([{ type: 'dinero', delta: 10 }]));
    expect(last(s).rejected![0]).toContain('ya cobró');
    s = applyResponse(s, dm([{ type: 'dinero', delta: -100 }]));
    expect(last(s).rejected![0]).toContain('no tiene');
    s = applyResponse(s, dm([{ type: 'dinero', delta: -20 }]));
    expect(s.money).toBe(START_MONEY + 10);
  });
  it('los bandidos llevan monedas y las bestias dejan trofeos que se venden', () => {
    const s = fresh(); const ev: StoryEvent[] = [];
    fightSpoils(s, ['bandido-1', 'bandido-2'], 'encuentro', ev);
    expect(s.money!).toBeGreaterThan(START_MONEY + 1);
    fightSpoils(s, ['oso-musgo-1'], 'alfa:oso-musgo', ev);
    expect(s.inventory).toContain('Trofeo: Oso de musgo');
    expect(sellValue('Trofeo: Oso de musgo')).toBeGreaterThan(sellValue('Trofeo: Jabalí férreo'));
  });
});

describe('TIENDAS', () => {
  it('cada lugar tiene las tiendas de sus servicios y las especiales están en lugares reales', () => {
    for (const p of Object.keys(SPECIAL_SHOPS)) expect(LOCATIONS.some(l => l.id === p), p).toBe(true);
    const s = fresh();
    expect(shopsAt(s, 'aurelia').map(x => x.kind)).toEqual(expect.arrayContaining(['mercado', 'herrero', 'sanador', 'posada', 'biblioteca']));
    expect(shopsAt(s, 'deriva').some(x => x.kind === 'negro')).toBe(true);
    expect(shopsAt(s, 'crater')).toEqual([]);
  });
  it('Aurelia es más cara que los Bajos', () => {
    const s = fresh();
    const price = (p: string) => shopsAt(s, p).find(x => x.kind === 'mercado')!.offers.find(o => o.id === 'unguento')!.price;
    expect(price('aurelia')).toBeGreaterThan(price('los-bajos'));
  });
  it('las existencias cambian con las semanas, no cada día', () => {
    const s = at(fresh(), 'deriva'); const names = (x: CampaignState) => shopsAt(x).find(y => y.kind === 'negro')!.offers.map(o => o.name).join('|');
    const d2 = structuredClone(s); d2.libre!.day = 3;
    expect(names(d2)).toBe(names(s));
    const weeks = new Set(Array.from({ length: 8 }, (_, w) => { const x = structuredClone(s); x.libre!.day = 1 + w * 7; return names(x); }));
    expect(weeks.size).toBeGreaterThan(1);
  });
  it('comprar cuesta dinero, el equipo se equipa y no se compra dos veces en la misma semana', () => {
    let s = at(fresh(), 'brasaforja', 2000);
    const forge = shopsAt(s).find(x => x.id === 'brasaforja-gremio')!;
    const o = forge.offers.find(x => x.kind === 'gear' && !x.disabled)!;
    s = shopBuy(s, forge.id, o.id);
    expect(s.money).toBe(2000 - o.price);
    expect(s.character.gear!.arma!.name).toBe(o.name);
    expect(() => shopBuy(s, forge.id, o.id)).toThrow();
    const poor = at(fresh(), 'brasaforja', 0);
    expect(() => shopBuy(poor, 'brasaforja-mercado', 'unguento')).toThrow(/No te llega/);
  });
  it('los ungüentos comprados curan en combate; dormir en la posada lo recupera todo', () => {
    let s = at(fresh(), 'brecha', 100);
    s = shopBuy(s, 'brecha-mercado', 'unguento');
    expect(s.inventory).toContain('Ungüento de hierbas');
    s.character.hp = 2; s.character.breath = 0;
    const day = s.libre!.day;
    const slept = shopBuy(s, 'brecha-posada', 'dormir');
    expect(slept.character.hp).toBe(slept.character.maxHp);
    expect(slept.libre!.day).toBe(day + 1);
    expect(slept.libre!.franja).toBe('mañana');
    let f = applyResponse(s, dm([{ type: 'combate', enemigos: [{ id: 'pirata', n: 1 }], motivo: 'x' }]));
    expect(fightActions(f).some(a => a.id === 'unguento')).toBe(true);
    f.libre!.fight!.enemies[0].atk = -99;
    f = libreFight(f, 'unguento');
    expect(f.inventory).not.toContain('Ungüento de hierbas');
  });
  it('se vende solo donde hay mercado, y no en combate', () => {
    let s = at(fresh(), 'brecha', 0);
    s.inventory = [...s.inventory, 'Trofeo: Oso de musgo'];
    expect(canTrade(s)).toBe(true);
    s = shopSell(s, 'Trofeo: Oso de musgo');
    expect(s.money).toBe(sellValue('Trofeo: Oso de musgo'));
    expect(() => shopSell(at(s, 'crater'), s.inventory[0])).toThrow(/mercado/);
  });
  it('cumplir un encargo paga', () => {
    let s = fresh();
    s = applyResponse(s, dm([{ type: 'mision', titulo: 'Recado', pasos: ['a', 'b'] }]));
    const id = s.quests!.find(q => q.title === 'Recado')!.id;
    const m0 = s.money!;
    s = applyResponse(s, dm([{ type: 'paso', mision: id }])); s = applyResponse(s, dm([{ type: 'paso', mision: id }]));
    expect(s.money).toBe(m0 + 20);
  });
});
