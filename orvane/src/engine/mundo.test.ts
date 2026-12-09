import { describe, expect, it } from 'vitest';
import { ATTRIBUTES } from '../data/creation';
import { LOCATIONS, ROUTES, locationById, shortestPath } from '../data/map';
import { FACTIONS } from '../data/factions';
import { RANK_XP, SENDAS } from '../data/sendas';
import { STARTING_WEAPONS } from '../data/unlocks';
import { libreContext, worldPrompt } from '../narrative/libreDirector';
import type { CampaignState } from '../state/types';
import { campaignFromDraft, coerceDraft, fixAttributes, localDraft, poorRoll, rollScores, swapAttributes, validateBackstoryInput, type BackstoryInput } from './backstory';
import { sendaRank } from './character';
import { applyResponse, rollPending, travel, type DmResponse } from './libre';
import { standing } from './open';
import { checkXp, gainXp, sendaCap, specialty } from './sendas';
import { fightActions } from './story';

const input: BackstoryInput = { name: 'Nell', age: 18, origin: null, text: 'Crecí en los muelles de Brecha remendando redes. Mi tío me enseñó a robar sin que se note y a curar cortes con hierbas.', rolls: [16, 14, 13, 12, 10, 8] };
const dm = (propuestas: DmResponse['propuestas'], narracion = 'Pasa algo.'): DmResponse => ({ narracion, propuestas, prueba: null, sugerencias: [] });
const fresh = (raw: unknown = {}, seed = 7) => campaignFromDraft(coerceDraft(raw, input), seed);
const xp = (s: CampaignState, id: Parameters<typeof gainXp>[1], n: number) => gainXp(structuredClone(s), id, n, []);

describe('MAPA', () => {
  it('las rutas unen lugares que existen y todo se alcanza desde Aurelia', () => {
    for (const [a, b, d] of ROUTES) { expect(locationById(a), a).toBeTruthy(); expect(locationById(b), b).toBeTruthy(); expect(d).toBeGreaterThanOrEqual(0); }
    for (const l of LOCATIONS) expect(shortestPath('aurelia', l.id), l.id).not.toBeNull();
    expect(new Set(LOCATIONS.map(l => l.id)).size).toBe(LOCATIONS.length);
  });
  it('el camino más corto suma días reales y no encadena rutas de cero días gratis', () => {
    expect(shortestPath('aurelia', 'aurelia')!.days).toBe(0);
    expect(shortestPath('tsuyuno', 'paso-grullas')!.days).toBe(1);
    const p = shortestPath('academia', 'brecha')!;
    expect(p.stops).toEqual(['academia', 'puerto-vael', 'brecha']);
    expect(p.days).toBe(2);
  });
});

describe('CREACIÓN POR TRASFONDO', () => {
  it('valida nombre, edad (15-19) y que haya algo de historia', () => {
    expect(validateBackstoryInput(input)).toEqual([]);
    expect(validateBackstoryInput({ ...input, age: 20 }).length).toBe(1);
    expect(validateBackstoryInput({ ...input, age: 14, name: 'X', text: 'hola' }).length).toBe(3);
  });
  it('tira 4d6 quitando el más bajo: seis puntuaciones de 3 a 18, siempre las mismas con la misma semilla', () => {
    for (let seed = 1; seed < 200; seed++) {
      const r = rollScores(seed);
      expect(r).toHaveLength(6);
      for (const x of r) { expect(x).toBeGreaterThanOrEqual(3); expect(x).toBeLessThanOrEqual(18); }
      expect([...r].sort((a, b) => b - a)).toEqual(r);
      expect(rollScores(seed)).toEqual(r);
    }
    const all = Array.from({ length: 2000 }, (_, i) => rollScores(i + 1)).flat();
    expect(all.reduce((a, b) => a + b, 0) / all.length).toBeGreaterThan(11.6); // media clásica ≈ 12,2
    expect(all.reduce((a, b) => a + b, 0) / all.length).toBeLessThan(12.8);
    expect(poorRoll([13, 12, 11, 10, 9, 8])).toBe(true);
    expect(poorRoll([16, 14, 13, 12, 10, 8])).toBe(false);
  });
  it('coloca exactamente las tiradas según lo que pide el narrador, haga lo que haga', () => {
    const rolls = input.rolls;
    for (const raw of [{}, { fuerza: 99, agilidad: 99, aguante: 99 }, { fuerza: 'x', temple: -3 }, { ingenio: 18, sentidos: 3, temple: 17, fuerza: 4 }]) {
      const a = fixAttributes(raw, rolls);
      expect(ATTRIBUTES.map(x => a[x.id]).sort((p, q) => q - p)).toEqual(rolls);
    }
    const a = fixAttributes({ ingenio: 18, temple: 17, sentidos: 3 }, rolls);
    expect([a.ingenio, a.temple, a.sentidos]).toEqual([16, 14, 13]); // lo que no pide queda por debajo
    expect(swapAttributes(a, 'ingenio', 'sentidos')).toMatchObject({ ingenio: 13, sentidos: 16 });
  });
  it('sanea una respuesta rara: origen, Tono, arma, lugar y sendas válidos', () => {
    const d = coerceDraft({ origen: 'atlantis', lugar: 'luna', tono: 'vacio', arma: 'espada', sendas: { principal: 'medicina', secundaria: 'medicina' }, habilidades: ['medicina', 'nada'], vinculos: [{ nombre: 'Tío Bram', papel: 'tío', valor: 500 }] }, { ...input, origin: 'velas' });
    expect(d.origin).toBe('velas');
    expect(d.place).toBe('brecha');
    expect(d.tono).not.toBe('vacio');
    expect(STARTING_WEAPONS.velas).toContain(d.weapon);
    expect(d.primary).toBe('medicina'); expect(d.secondary).toBeNull();
    expect(d.skills).toContain('medicina');
    expect(d.bonds[0]).toMatchObject({ npc: 'Tío Bram', value: 100 });
  });
  it('sin narrador lee el texto: muelles → Mil Velas; robar y curar → sombra y medicina', () => {
    const d = localDraft(input);
    expect(d.origin).toBe('velas');
    expect(d.place).toBe('brecha');
    expect([d.primary, d.secondary].sort()).toEqual(['medicina', 'sombra']);
  });
  it('la partida empieza en el mundo abierto, en su lugar, con el Rito hecho y la senda principal de Aprendiz', () => {
    const s = fresh({ lugar: 'amagiri', origen: 'kirasame', sendas: { principal: 'armas', secundaria: 'bestias' } });
    expect(s.chapter.id).toBe('mundo');
    expect(s.storyMode).toBe('libre');
    expect(s.libre!.place).toBe('amagiri');
    expect(s.visited).toContain('kirasame');
    expect(s.unlocks).toContain('rito');
    expect(s.character.movements.length).toBeGreaterThan(0);
    expect(sendaRank(s.character, 'armas')).toBe(1);
    expect(s.character.perks).toContain('armas:1');
    expect(s.character.maxHp).toBe(4 + s.character.attributes.aguante + 2); // Guardia firme
    expect(s.libre!.chronicle[0].role).toBe('narrador');
  });
});

describe('SENDAS', () => {
  it('suben con la experiencia y aplican sus ventajas una sola vez', () => {
    let s = fresh({ sendas: { principal: 'aliento' } });
    expect(s.unlocks).toContain('rito');
    s = xp(s, 'aliento', RANK_XP[2]);
    expect(sendaRank(s.character, 'aliento')).toBe(2);
    expect(s.unlocks).toContain('tecnicas');
    const br = s.character.maxBreath;
    s = xp(s, 'aliento', 1);
    expect(s.character.maxBreath).toBe(br);
  });
  it('solo dos sendas pasan de Iniciado: la tercera se queda en el tope', () => {
    let s = fresh();
    s = xp(s, 'armas', RANK_XP[3]); s = xp(s, 'trazado', RANK_XP[3]);
    expect(sendaCap(s, 'sombra')).toBe(2);
    s = xp(s, 'sombra', 999);
    expect(sendaRank(s.character, 'sombra')).toBe(2);
    expect(s.character.sendas!.sombra).toBe(RANK_XP[3] - 1);
    expect(['armas', 'trazado']).toContain(specialty(s));
  });
  it('las pruebas dan experiencia a la senda de su habilidad', () => {
    let s = fresh({ sendas: { principal: 'armas' } });
    const before = s.character.sendas!.sombra ?? 0;
    s = applyResponse(s, { narracion: 'Te escondes.', propuestas: [], sugerencias: [], prueba: { attr: 'agilidad', skill: 'sigilo', dc: 12, motivo: 'esconderte' } }, { playerText: 'me escondo' });
    const r = rollPending(s);
    expect(r.s.character.sendas!.sombra).toBe(before + checkXp(r.check.ok, 12, r.roll.crit));
  });
  it('practicar sube la senda una vez por franja, el doble con maestro', () => {
    let s = fresh({ lugar: 'academia', origen: 'vael', sendas: { principal: 'armas' } });
    const t0 = s.character.sendas!.trazado ?? 0;
    s = applyResponse(s, dm([{ type: 'practica', senda: 'trazado' }]));
    expect(s.character.sendas!.trazado).toBe(t0 + 4);
    s = applyResponse(s, dm([{ type: 'practica', senda: 'trazado' }]));
    expect(s.character.sendas!.trazado).toBe(t0 + 4);
  });
  it('con Medicina se puede curar en combate', () => {
    const s = fresh({ sendas: { principal: 'medicina' } });
    const f = { ...s, libre: { ...s.libre!, fight: { round: 1, enemies: [{ id: 'x', name: 'X', hp: 5, max: 5, def: 10, atk: 2, dmg: '1d4' }], ward: 0, used: [], advantage: null, ally: null } } } as unknown as CampaignState;
    f.character = { ...f.character, hp: 3 };
    expect(fightActions(f).find(a => a.id === 'curar')?.disabled).toBeUndefined();
    expect(fightActions(fresh({ sendas: { principal: 'armas' } }) as CampaignState).find(a => a.id === 'curar')).toBeUndefined();
  });
});

describe('FACCIONES', () => {
  it('entrar pide reputación, senda y estar donde están; enfría a los rivales', () => {
    let s = fresh({ lugar: 'aurelia', origen: 'ceniza', sendas: { principal: 'armas' } });
    expect(() => applyResponse(s, dm([{ type: 'unirse', faccion: 'imperio' }]))).not.toThrow();
    expect(standing(applyResponse(s, dm([{ type: 'unirse', faccion: 'imperio' }])), 'imperio').rank).toBe(0); // sin reputación
    s = applyResponse(s, dm([{ type: 'reputacion', faccion: 'imperio', delta: 10 }, { type: 'reputacion', faccion: 'imperio', delta: 10 }]));
    expect(standing(s, 'imperio').rep).toBe(20);
    s = applyResponse(s, dm([{ type: 'unirse', faccion: 'imperio' }]));
    expect(standing(s, 'imperio').rank).toBe(1);
    expect(s.inventory).toContain('Papeles imperiales');
    expect(standing(s, 'hermandad').rep).toBe(-15);
    expect(standing(s, 'velas').rep).toBe(-15);
  });
  it('la reputación se mueve de 10 en 10 como mucho', () => {
    const s = applyResponse(fresh(), dm([{ type: 'reputacion', faccion: 'gremio', delta: 80 }]));
    expect(standing(s, 'gremio').rep).toBe(10);
  });
  it('todas las facciones están en lugares que existen y sus rangos piden cada vez más', () => {
    for (const f of FACTIONS) {
      for (const p of f.presence) expect(locationById(p), `${f.id}:${p}`).toBeTruthy();
      expect(f.ranks[0].rep).toBeLessThan(f.ranks[1].rep); expect(f.ranks[1].rep).toBeLessThan(f.ranks[2].rep);
      for (const r of f.rivals) expect(FACTIONS.some(x => x.id === r)).toBe(true);
    }
  });
});

describe('VIAJE', () => {
  it('viajar cuesta días, cambia de lugar, marca la región y deja la llegada para el narrador', () => {
    for (let seed = 1; seed < 30; seed++) {
      const s = fresh({ lugar: 'aurelia', origen: 'ceniza' }, seed);
      const n = travel(s, 'valle-doce');
      expect(n.libre!.day * 4 + ['alba', 'mañana', 'tarde', 'noche'].indexOf(n.libre!.franja)).toBeGreaterThan(s.libre!.day * 4 + ['alba', 'mañana', 'tarde', 'noche'].indexOf(s.libre!.franja));
      expect(n.libre!.place).toBe('valle-doce');
      if (n.libre!.fight) expect(n.libre!.unnarrated.some(x => x.startsWith('viaje:valle-doce:'))).toBe(true);
      else expect(n.libre!.unnarrated).toContain('llegada:valle-doce');
    }
  });
  it('los lugares peligrosos traen encuentros alguna vez, y el narrador lo sabe', () => {
    let fights = 0;
    for (let seed = 1; seed < 40; seed++) {
      const n = travel(fresh({ lugar: 'paso-grullas', origen: 'kirasame' }, seed), 'muro-este');
      if (n.libre!.fight) { fights++; expect(worldPrompt({ ...n, libre: { ...n.libre!, fight: undefined } })).toContain('ENCUENTRO EN EL CAMINO'); }
    }
    expect(fights).toBeGreaterThan(0);
  });
  it('no se viaja en mitad de un combate ni a un lugar que no existe', () => {
    const s = fresh();
    expect(() => travel(s, 'atlantis')).toThrow();
    const f = { ...s, libre: { ...s.libre!, fight: { round: 1, enemies: [], ward: 0, used: [] } } } as unknown as CampaignState;
    expect(() => travel(f, 'aurelia')).toThrow();
  });
});

describe('NARRADOR DEL MUNDO ABIERTO', () => {
  it('el contexto lleva sendas, facciones, rutas y trasfondo, pero no la lista entera de lugares', () => {
    const s = fresh({ lugar: 'aurelia', origen: 'ceniza', trasfondo: 'Te criaste en los Bajos.' });
    const c = libreContext(s);
    for (const k of ['SENDAS', 'FACCIONES', 'RUTAS desde aquí', 'TRASFONDO', 'HILO PERSONAL']) expect(c).toContain(k);
    expect(c).not.toContain('Otros lugares');
    expect(c).not.toContain('[faro-fin]');
    expect(c.length).toBeLessThan(9000);
    expect(SENDAS.every(x => c.includes(x.name))).toBe(true);
  });
});
