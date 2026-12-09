import { describe, expect, it } from 'vitest';
import { ORIGINS, SKILLS, type OriginId } from '../data/creation';
import { CODEX, CREATURES } from '../data/world';
import { UNLOCKS, STARTING_WEAPONS } from '../data/unlocks';
import { newCampaign } from '../state/store';
import { bibleFor, bibleOf } from '../story/libres';
import type { CampaignState } from '../state/types';
import { allowedTonos, grantedSkills, type CreationInput } from './character';
import { applyResponse, beginLibre, beginNextAct, libreFight, nextActAvailable, type DmResponse } from './libre';
import { fightActions } from './story';
import { libreContext, playerPrompt, systemFor } from '../narrative/libreDirector';

const input = (origin: OriginId): CreationInput => {
  const tono = allowedTonos(origin)[0];
  const granted = grantedSkills(origin, tono);
  return {
    origin, name: 'Ari', age: 16,
    appearance: { hair: 'corto', hairColor: '#1c1a1f', eyes: '#2f5f8a', skin: '#e8c39e', mark: 'ninguna' },
    attributes: { fuerza: 16, agilidad: 16, aguante: 14, ingenio: 16, sentidos: 16, temple: 14 },
    tono, weapon: STARTING_WEAPONS[origin][0], freeSkills: SKILLS.map(k => k.id).filter(k => !granted.includes(k)).slice(0, 3), ideal: 'Entender antes de juzgar.',
  };
};
const dm = (narracion: string, propuestas: DmResponse['propuestas'] = []): DmResponse => ({ narracion, propuestas, prueba: null, sugerencias: [] });
const pass = { check: { ok: true, dc: 25 } };
const start = (o: OriginId, seed = 5) => beginLibre(newCampaign(input(o), seed));
function fightOut(s: CampaignState) {
  let n = s; let g = 0;
  while (n.libre!.fight && g++ < 80) { const a = fightActions(n).find(x => !x.disabled)!; n = libreFight(n, a.id); }
  return n;
}
/** Deja pasar el tiempo de franja en franja, resolviendo cualquier combate, hasta que el prólogo pueda cerrarse. */
function runToEnd(s: CampaignState, extra: DmResponse['propuestas'] = []) {
  let n = applyResponse(s, dm('…', extra), pass);
  for (let i = 0; i < 40 && !bibleOf(n)!.canEnd(n, n.libre!); i++) {
    n = fightOut(n);
    n = applyResponse(n, dm('Pasa el tiempo.', [{ type: 'tiempo', franjas: 1 }]));
  }
  return fightOut(n);
}

describe('Biblias de los seis prólogos', () => {
  const codex = new Set(CODEX.flatMap(c => [c.id, ...(c.layers ?? []).map(l => l.id)]));
  const creatures = new Set(CREATURES.map(c => c.id));
  for (const o of ORIGINS) {
    it(`${o.id}: todo lo que nombra existe`, () => {
      const b = bibleFor(o.id)!;
      expect(b).toBeTruthy();
      const places = new Set(b.places.map(p => p.id));
      const npcs = new Set(b.npcs.map(n => n.id));
      const flags = new Set(b.flags.map(f => f.id));
      const events = new Set(b.events.map(e => e.id));
      expect(places.has(b.start.place)).toBe(true);
      for (const n of b.npcs) expect(places.has(n.where), `${n.id} en ${n.where}`).toBe(true);
      for (const n of b.npcs.filter(x => x.bond)) expect(o.bonds.map(x => x.npc)).toContain(n.bond);
      for (const bond of o.bonds) expect(b.npcs.map(x => x.bond)).toContain(bond.npc);
      for (const f of b.flags) {
        for (const r of f.requires ?? []) expect(flags.has(r), `${f.id} requiere ${r}`).toBe(true);
        for (const e of [f.until, f.after].filter(Boolean)) expect(events.has(e!), `${f.id}: ${e}`).toBe(true);
      }
      for (const h of b.hitos) expect(UNLOCKS.some(u => u.id === h.id), h.id).toBe(true);
      for (const c of b.codex) expect(codex.has(c), c).toBe(true);
      for (const c of b.study) expect(creatures.has(c), c).toBe(true);
      for (const z of b.lazos) expect(creatures.has(z.creature), z.creature).toBe(true);
      for (const id of [...b.met, ...b.allies.map(a => a.npc)]) expect(npcs.has(id), id).toBe(true);
      for (const e of Object.values(b.afterFight ?? {})) expect(events.has(e)).toBe(true);
      expect(places.size).toBe(b.places.length);
      expect(flags.size).toBe(b.flags.length);
    });

    it(`${o.id}: empieza, el mundo sigue sin ti y el prólogo puede cerrarse`, () => {
      const s = start(o.id);
      expect(s.libre!.chronicle[0].text.length).toBeGreaterThan(100);
      expect(libreContext(s)).toContain('[SOLO NARRADOR]');
      const end = runToEnd(s);
      const b = bibleFor(o.id)!;
      expect(b.canEnd(end, end.libre!)).toBe(true);
      expect(end.libre!.events).toEqual(expect.arrayContaining(b.events.filter(e => e.day < 99).map(e => e.id)));
      const out = b.outcome(end, end.libre!);
      expect(out.title).toBeTruthy();
      const fin = applyResponse(end, dm('Fin.', [{ type: 'fin', texto: 'Sigues.' }]));
      expect(fin.libre!.ended).toBeTruthy();
    });
  }
});

describe('Los planes cambian el desenlace', () => {
  it('Hjaldmark: con la poterna, Gunnhild y Eskil protegido, se salvan todos los siervos', () => {
    let s = start('hjaldmark');
    s = applyResponse(s, dm('…', ['pista_guardia', 'pista_poterna', 'gunnhild_aliada', 'orm_borracho', 'eskil_protegido', 'plan_puertas'].map(id => ({ type: 'marca', id }))), pass);
    expect(s.libre!.flags.plan_puertas).toBe(true);
    const end = runToEnd(s);
    expect(end.libre!.npcs.eskil.alive).toBe(true);
    expect(bibleFor('hjaldmark')!.outcome(end, end.libre!).title).toMatch(/sin quemar/);
    // Sin plan, el granero arde.
    const bad = runToEnd(start('hjaldmark'));
    expect(bibleFor('hjaldmark')!.outcome(bad, bad.libre!).title).toMatch(/ardió|parte/);
  });

  it('Hjaldmark: Hrafn solo puede morir en la noche del cuchillo', () => {
    const s = applyResponse(start('hjaldmark'), dm('…', [{ type: 'muerte', npc: 'hrafn' }]));
    expect(s.libre!.npcs.hrafn.alive).toBe(true);
  });

  it('Ceniza: sin plan la llama se apaga y arrestan a Teodor; con la brasa, no', () => {
    const bad = runToEnd(start('ceniza'));
    expect(bad.libre!.npcs.teodor.alive).toBe(false);
    let s = start('ceniza');
    s = applyResponse(s, dm('…', ['lia_advertida', 'pista_calor', 'brasa_dedal'].map(id => ({ type: 'marca', id }))), pass);
    const good = runToEnd(s);
    expect(good.libre!.npcs.teodor.alive).toBe(true);
    expect(good.unlocks).not.toContain('rito'); // el narrador debe proponer el hito
    expect(bibleFor('ceniza')!.outcome(good, good.libre!).title).toMatch(/Engañaste/);
  });

  it('Ceniza: la brasa exige haber entendido antes cómo funciona la llama', () => {
    const s = applyResponse(start('ceniza'), dm('…', [{ type: 'marca', id: 'brasa_dedal' }]), pass);
    expect(s.libre!.flags.brasa_dedal).toBeFalsy();
  });

  it('Mil Velas: el mapa solo se descifra con sus tres claves; pagando con estelita no hay motín', () => {
    let s = start('velas');
    s = applyResponse(s, dm('…', [{ type: 'marca', id: 'mapa_descifrado' }]));
    expect(s.libre!.flags.mapa_descifrado).toBeFalsy();
    s = applyResponse(s, dm('…', ['pista_mareas', 'pista_lunas', 'pista_corriente', 'mapa_descifrado', 'pecio_localizado', 'estelita', 'deuda_pagada'].map(id => ({ type: 'marca', id }))), pass);
    expect(s.libre!.flags.deuda_pagada).toBe(true);
    const end = runToEnd(s);
    expect(end.libre!.npcs.anselm.alive).toBe(true);
    expect(bibleFor('velas')!.outcome(end, end.libre!).lines[0]).toMatch(/Pagaste/);
  });

  it('Vael: con los registros y el diario, nadie es expulsado', () => {
    let s = start('vael');
    s = applyResponse(s, dm('…', ['pista_registros', 'pista_diario'].map(id => ({ type: 'marca', id }))), pass);
    s = runToEnd(s);
    const t = applyResponse(s, dm('…', [{ type: 'marca', id: 'prueba_tercero' }]), pass);
    expect(t.libre!.flags.prueba_tercero).toBe(true);
    expect(bibleFor('vael')!.outcome(t, t.libre!).title).toMatch(/Demostraste/);
  });

  it('Mirr: la dosis exige las tres reglas de la piedra; sin cuidar a Elin, Kestrel se la lleva', () => {
    let s = start('mirr');
    s = applyResponse(s, dm('…', [{ type: 'marca', id: 'dosis' }]), pass);
    expect(s.libre!.flags.dosis).toBeFalsy();
    s = applyResponse(s, dm('…', ['estelita', 'pista_ceniza', 'pista_estelita', 'pista_resonancia', 'dosis'].map(id => ({ type: 'marca', id }))), pass);
    expect(s.libre!.flags.dosis).toBe(true);
    s = applyResponse(s, dm('Te vas al cráter.', [{ type: 'lugar', id: 'crater' }]));
    const end = runToEnd(s);
    expect(bibleFor('mirr')!.outcome(end, end.libre!).lines[1]).toMatch(/se llevó a Elin/);
    const t = applyResponse(end, dm('…', [{ type: 'marca', id: 'despertar_elin' }]));
    expect(t.libre!.flags.despertar_elin).toBe(true);
  });
});

/** Juega el prólogo hasta el final y lo cierra. */
const prologueDone = (o: OriginId, extra: DmResponse['propuestas'] = []) => applyResponse(runToEnd(start(o), extra), dm('Fin.', [{ type: 'fin', texto: 'Sigues.' }]));

describe('Acto I de los seis orígenes', () => {
  const codex = new Set(CODEX.flatMap(c => [c.id, ...(c.layers ?? []).map(l => l.id)]));
  const creatures = new Set(CREATURES.map(c => c.id));
  for (const o of ORIGINS) {
    it(`${o.id}: todo lo que nombra existe`, () => {
      const b = bibleFor(o.id, 1)!;
      expect(b).toBeTruthy();
      const places = new Set(b.places.map(p => p.id)); const npcs = new Set(b.npcs.map(n => n.id));
      const flags = new Set(b.flags.map(f => f.id)); const events = new Set(b.events.map(e => e.id));
      expect(places.has(b.start.place)).toBe(true);
      for (const n of b.npcs) expect(places.has(n.where), `${n.id} en ${n.where}`).toBe(true);
      for (const n of b.npcs.filter(x => x.bond)) expect(o.bonds.map(x => x.npc)).toContain(n.bond);
      for (const f of b.flags) {
        for (const r of f.requires ?? []) expect(flags.has(r), `${f.id} requiere ${r}`).toBe(true);
        for (const e of [f.until, f.after].filter(Boolean)) expect(events.has(e!), `${f.id}: ${e}`).toBe(true);
      }
      for (const h of b.hitos) expect(UNLOCKS.some(u => u.id === h.id), h.id).toBe(true);
      for (const c of b.codex) expect(codex.has(c), c).toBe(true);
      for (const c of b.study) expect(creatures.has(c), c).toBe(true);
      for (const z of b.lazos) expect(creatures.has(z.creature), z.creature).toBe(true);
      for (const id of [...b.met, ...b.allies.map(a => a.npc)]) expect(npcs.has(id), id).toBe(true);
      expect(places.size).toBe(b.places.length);
      expect(flags.size).toBe(b.flags.length);
    });

    it(`${o.id}: del prólogo cerrado al Acto I, y el Acto I llega a su final`, () => {
      const done = prologueDone(o.id);
      expect(nextActAvailable(done)).toBe(true);
      const a = beginNextAct(done);
      const b = bibleFor(o.id, 1)!;
      expect(bibleOf(a)).toBe(b);
      expect(a.past).toHaveLength(1);
      expect(a.unlocks).toContain('rito');
      expect(a.character.hp).toBe(a.character.maxHp);
      expect(a.libre!.summary).toContain('PRÓLOGO');
      expect(a.libre!.chronicle[0].text.length).toBeGreaterThan(100);
      // Quien murió en el prólogo sigue muerto.
      for (const [id, st] of Object.entries(done.libre!.npcs)) if (!st.alive && a.libre!.npcs[id]) expect(a.libre!.npcs[id].alive).toBe(false);
      for (const n of b.npcs) expect(b.places.some(p => p.id === a.libre!.npcs[n.id].where), n.id).toBe(true);
      const end = runToEnd(a);
      expect(b.canEnd(end, end.libre!)).toBe(true);
      expect(end.libre!.events).toEqual(expect.arrayContaining(b.events.filter(e => e.day < 99).map(e => e.id)));
      expect(b.outcome(end, end.libre!).lines.slice(-1)[0]).toMatch(/Acto II/);
      const fin = applyResponse(end, dm('Fin.', [{ type: 'fin', texto: 'Sigues.' }]));
      expect(fin.libre!.ended).toBeTruthy();
      expect(nextActAvailable(fin)).toBe(false);
      // El contexto del narrador es corto: menos de 4000 tokens aproximados al empezar.
      expect((systemFor(a) + playerPrompt(a, 'Miro alrededor.')).length).toBeLessThan(14000);
    });
  }

  it('No se puede saltar al Acto I sin cerrar el prólogo', () => {
    expect(() => beginNextAct(start('kirasame'))).toThrow();
  });

  it('Kirasame: con la carta entregada estás en la lista del Examen', () => {
    let a = beginNextAct(prologueDone('kirasame'));
    a = runToEnd(a);
    const t = applyResponse(a, dm('…', [{ type: 'marca', id: 'carta_entregada' }]));
    expect(bibleOf(t)!.outcome(t, t.libre!).title).toMatch(/lista del Examen/);
  });

  it('Ceniza: sin preparar nada, la leva se lleva a Teodor si no estás en casa', () => {
    let a = beginNextAct(prologueDone('ceniza'));
    a = applyResponse(a, dm('Te escondes.', [{ type: 'lugar', id: 'tuneles' }]));
    const end = runToEnd(a);
    expect(end.libre!.flags.teodor_detenido).toBe(true);
  });

  it('Mil Velas: ganar el piso diez cuenta para la Torre', () => {
    let a = beginNextAct(prologueDone('velas'));
    a = applyResponse(a, dm('…', [{ type: 'marca', id: 'inscrito' }, { type: 'lugar', id: 'torre' }]));
    const end = runToEnd(a);
    expect(bibleOf(end)!.outcome(end, end.libre!).title).toMatch(/piso|mapa|Torre/);
  });
});
