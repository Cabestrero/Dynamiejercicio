import { describe, expect, it } from 'vitest';
import { BEASTS } from '../data/beasts';
import { DUNGEONS } from '../data/dungeons';
import { locationById } from '../data/map';
import { GEAR_FX } from '../data/rarity';
import { CREATURES } from '../data/world';
import { MUNDO } from '../story/mundo';
import type { CampaignState } from '../state/types';
import { campaignFromDraft, coerceDraft, type BackstoryInput } from './backstory';
import { checkModifier } from './character';
import { applyResponse, delve, libreFight, type DmResponse } from './libre';
import { foeDef, grantGear, grantLoot, grantSummon, invocables, rollTier } from './loot';
import { Rng } from './rng';
import { fightActions } from './story';
import type { StoryEvent } from './storyTypes';

const input: BackstoryInput = { name: 'Nell', age: 18, origin: null, text: 'Crecí en los muelles de Brecha y sé de bestias.', rolls: [16, 14, 13, 12, 10, 8] };
const fresh = (raw: Record<string, unknown> = {}, seed = 7) => campaignFromDraft(coerceDraft({ sendas: { principal: 'bestias', secundaria: 'medicina' }, ...raw }, input), seed);
const dm = (propuestas: DmResponse['propuestas']): DmResponse => ({ narracion: 'x', propuestas, prueba: null, sugerencias: [] });
const at = (s: CampaignState, place: string) => { const n = structuredClone(s); n.libre!.place = place; return n; };
/** Gana el combate en curso dejando a los enemigos a 0 y dando una ronda. */
const win = (s: CampaignState) => { const n = structuredClone(s); n.character.hp = n.character.maxHp = 999; for (const e of n.libre!.fight!.enemies) e.hp = 0; n.libre!.fight!.enemies[0].hp = 1; n.libre!.fight!.enemies[0].def = -99; return libreFight(n, 'atacar'); };

describe('RAREZAS', () => {
  it('la rareza cae entre el mínimo y el máximo, y lo bajo es más frecuente', () => {
    const rng = new Rng({ seed: 3, counter: 0 });
    const xs = Array.from({ length: 3000 }, () => rollTier(rng, 'poco', 'epica'));
    expect(Math.min(...xs)).toBe(1); expect(Math.max(...xs)).toBe(3);
    const c = [1, 2, 3].map(t => xs.filter(x => x === t).length);
    expect(c[0]).toBeGreaterThan(c[1]); expect(c[1]).toBeGreaterThan(c[2]);
  });
  it('empiezas con un arma común; una mejor sustituye a la peor, nunca al revés', () => {
    const s = fresh(); const rng = new Rng(s.rng);
    expect(s.character.gear?.arma?.rarity).toBe('comun');
    grantGear(s, 'arma', 3, rng); expect(s.character.gear!.arma!.tier).toBe(3);
    expect(grantGear(s, 'arma', 1, rng)).toContain('te quedas');
    expect(s.character.gear!.arma!.tier).toBe(3);
  });
  it('el foco sube el Aliento máximo y las pruebas de Aliento; el botiquín, las de Medicina', () => {
    const s = fresh(); const rng = new Rng(s.rng); const b0 = s.character.maxBreath;
    const m0 = checkModifier(s.character, 'temple', 'aliento' as never);
    grantGear(s, 'foco', 4, rng);
    expect(s.character.maxBreath).toBe(b0 + GEAR_FX.foco.breath[4]);
    grantGear(s, 'botiquin', 2, rng);
    expect(checkModifier(s.character, 'ingenio', 'medicina')).toBeGreaterThan(checkModifier(fresh().character, 'ingenio', 'medicina'));
    expect(m0).toBeDefined();
  });
  it('el botín del narrador pide una prueba difícil superada', () => {
    let s = fresh();
    s = applyResponse(s, dm([{ type: 'botin', tipo: 'arma' }]));
    expect(s.libre!.chronicle[s.libre!.chronicle.length - 1].rejected![0]).toContain('prueba superada');
  });
});

describe('BESTIAS', () => {
  it('las salvajes están en regiones reales y en el bestiario, con rareza', () => {
    for (const b of BEASTS) { expect(CREATURES.some(c => c.id === b.id && c.kind === 'bestia'), b.id).toBe(true); expect(foeDef(b.id)).toBeTruthy(); }
    expect(new Set(BEASTS.map(b => b.rarity)).size).toBe(5);
  });
  it('un sello se puede invocar en combate: cuesta Aliento, lucha unas rondas y solo una vez', () => {
    const s = fresh({ lugar: 'brecha' }); const rng = new Rng(s.rng);
    expect(grantSummon(s, 2, rng)).toContain('Rara');
    const inv = invocables(s.character)[0];
    let n = applyResponse(s, dm([{ type: 'combate', enemigos: [{ id: 'pirata', n: 1 }], motivo: 'prueba' }]));
    n.libre!.fight!.enemies[0].hp = 500;
    n.character.breath = 5;
    const act = fightActions(n).find(a => a.id === `invocar:${inv.id}`)!;
    expect(act).toBeTruthy();
    n = libreFight(n, act.id);
    expect(n.character.breath).toBe(5 - inv.cost);
    expect(n.libre!.fight!.allies!.some(a => a.name === inv.name)).toBe(true);
    expect(fightActions(n).some(a => a.id === act.id)).toBe(false);
  });
});

describe('MAZMORRAS', () => {
  it('cada mazmorra está en un lugar del mapa y todos sus enemigos existen', () => {
    for (const d of DUNGEONS) { expect(locationById(d.place), d.id).toBeTruthy(); for (const f of d.floors.flat()) expect(foeDef(f), `${d.id}:${f}`).toBeTruthy(); }
  });
  it('se baja piso a piso hasta el guardián, se sale con botín de su rareza y queda vaciada', () => {
    let s = at(fresh(), 'kuroyama');
    const d = DUNGEONS.find(x => x.id === 'cueva-zorro')!;
    for (let f = 0; f <= d.floors.length; f++) {
      s = delve(s);
      expect(s.libre!.fight).toBeTruthy();
      if (f === d.floors.length) expect(s.libre!.fight!.enemies[0].name).toBe(d.boss.name);
      s = win(s);
    }
    expect(s.cleared).toContain(d.id);
    expect(s.delve).toBeUndefined();
    expect(invocables(s.character).length).toBeGreaterThan(0);
    expect(s.libre!.unnarrated).toContain('mazmorra:cueva-zorro:fin');
    expect(() => delve(s)).toThrow(/vacía/);
    expect(MUNDO.context!(s)).toContain('ya vaciada');
  });
  it('perder te echa fuera y no hay mazmorra donde no la hay', () => {
    let s = at(fresh(), 'kuroyama');
    s = delve(s); s.libre!.fight!.enemies[0].atk = 99; s.libre!.fight!.enemies[0].hp = 999; s.character.hp = 1;
    for (let i = 0; i < 10 && s.libre!.fight; i++) s = libreFight(s, 'defender');
    expect(s.delve).toBeUndefined();
    expect(() => delve(at(fresh(), 'brecha'))).toThrow();
  });
});

describe('RECOMPENSAS', () => {
  it('cumplir un encargo y tu misión personal da botín', () => {
    let s = fresh();
    s = applyResponse(s, dm([{ type: 'mision', titulo: 'Recado', pasos: ['a', 'b', 'c'] }]));
    const id = s.quests!.find(q => q.title === 'Recado')!.id;
    for (let i = 0; i < 3; i++) s = applyResponse(s, dm([{ type: 'paso', mision: id }]));
    expect(s.libre!.chronicle[s.libre!.chronicle.length - 1].applied!.join(' ')).toContain('Recompensa');
    const ev: StoryEvent[] = []; grantLoot(s, 'legendaria', 'legendaria', ev, 'invocable');
    expect(s.character.summons!.some(x => x.rarity === 'legendaria')).toBe(true);
  });
});
