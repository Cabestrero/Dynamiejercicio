import { describe, expect, it } from 'vitest';
import { CLUES, STAGES, THREAT_GRACE, VIAS } from '../data/threat';
import { libreContext, systemFor, worldPrompt } from '../narrative/libreDirector';
import { MUNDO } from '../story/mundo';
import type { CampaignState } from '../state/types';
import { campaignFromDraft, coerceDraft, type BackstoryInput } from './backstory';
import { advance, applyResponse, travel, type DmResponse } from './libre';
import { MAX_COMPANIONS, MAX_ERRANDS, threatTick, viaWhyNot } from './quests';
import { gainXp } from './sendas';
import type { StoryEvent } from './storyTypes';

const input: BackstoryInput = { name: 'Nell', age: 18, origin: null, text: 'Crecí en los muelles de Brecha. Quiero domar a las bestias como hacían los antiguos.', rolls: [16, 14, 13, 12, 10, 8] };
const dm = (propuestas: DmResponse['propuestas']): DmResponse => ({ narracion: 'Pasa algo.', propuestas, prueba: null, sugerencias: [] });
const fresh = (raw: Record<string, unknown> = {}, seed = 7) => campaignFromDraft(coerceDraft({ sendas: { principal: 'bestias', secundaria: 'medicina' }, hilo: 'Dominar a las bestias', etapas: ['Encontrar a alguien que sepa de Lazos', 'Ganarte su confianza', 'Hacer tu primer Lazo'], ...raw }, input), seed);
const last = (s: CampaignState) => s.libre!.chronicle[s.libre!.chronicle.length - 1];
const days = (s: CampaignState, n: number) => { let x = structuredClone(s); for (let i = 0; i < n; i++) { const ev: StoryEvent[] = []; x = advance(x, 4, ev); } return x; };
const at = (s: CampaignState, place: string) => ({ ...s, libre: { ...s.libre!, place } }) as CampaignState;

describe('LA LLAMADA DEL PASTOR', () => {
  it('la partida empieza con la amenaza dormida, tu misión personal y el compañero que trae tu historia', () => {
    const s = fresh({ companero: { nombre: 'Tizón', papel: 'tu perro', tipo: 'bestia' } });
    expect(s.threat).toEqual({ level: 0, stage: 0, clues: [] });
    const p = s.quests!.find(q => q.id === 'personal')!;
    expect(p.title).toBe('Dominar a las bestias');
    expect(p.steps.map(x => x.text)).toEqual(['Encontrar a alguien que sepa de Lazos', 'Ganarte su confianza', 'Hacer tu primer Lazo']);
    expect(s.companions).toEqual([expect.objectContaining({ name: 'Tizón', kind: 'bestia', dmg: '1d4' })]);
    expect(fresh().companions).toEqual([]);
  });

  it('crece con los días: las etapas abren la misión de la Llamada y la cruzan con la tuya según tu senda', () => {
    const s = fresh();
    const a = days(s, 5); // nivel 10
    expect(a.threat!.stage).toBe(1);
    expect(a.libre!.unnarrated).toContain('amenaza:inquietas');
    expect(a.quests!.some(q => q.id === 'llamada')).toBe(true);
    const b = days(a, 10); // nivel 30
    expect(b.threat!.stage).toBe(2);
    const cross = b.quests!.find(q => q.id === 'personal')!.steps.find(x => x.text.startsWith('La Llamada se cruza'))!;
    expect(cross.text).toContain('dominar a las bestias');
    expect(worldPrompt(b)).toContain('LA LLAMADA AVANZA');
  });

  it('tras el Despertar hay un plazo; si nadie hace nada, decide la Niebla', () => {
    const s = fresh(); s.threat!.level = 98;
    const ev: StoryEvent[] = [];
    s.libre!.day = 40; threatTick(s, ev);
    expect(s.threat!.stage).toBe(STAGES.length);
    expect(s.threat!.awokeDay).toBe(40);
    s.libre!.day = 40 + THREAT_GRACE; threatTick(s, ev);
    expect(s.threat!.resolved).toBe('niebla');
    expect(s.quests!.find(q => q.id === 'llamada')!.status).toBe('fallida');
    expect(MUNDO.canEnd(s, s.libre!)).toBe(true);
  });

  it('las pistas solo se descubren en su sitio y frenan la Llamada', () => {
    let s = fresh({ lugar: 'brecha' }); s.threat!.level = 40;
    s = applyResponse(s, dm([{ type: 'pista', id: 'fiebre' }]));
    expect(last(s).rejected![0]).toContain('no se descubre aquí');
    s = applyResponse(at(s, 'los-bajos'), dm([{ type: 'pista', id: 'fiebre' }]));
    expect(s.threat!.clues).toEqual(['fiebre']);
    expect(s.threat!.level).toBe(34);
    expect(s.knowledge.some(k => k.source === 'pista')).toBe(true);
    s = applyResponse(s, dm([{ type: 'pista', id: 'fiebre' }]));
    expect(last(s).rejected![0]).toContain('ya tienes');
    for (const c of CLUES) expect(c.where.length).toBeGreaterThan(0);
  });

  it('cada vía pide pistas, su pista, la senda y el lugar; el desenlace cierra la Llamada', () => {
    let s = fresh({ lugar: 'crater' });
    s.threat!.clues = ['ciervos', 'voz'];
    expect(viaWhyNot(s, 'domar', 'crater')).toContain('faltan pistas');
    s.threat!.clues.push('archivo');
    expect(viaWhyNot(s, 'domar', 'crater')).toContain('Necesitas');
    s = gainXp(s, 'bestias', 60, []);
    expect(viaWhyNot(s, 'domar', 'brecha')).toContain('Cráter');
    expect(viaWhyNot(s, 'domar', 'crater')).toBeNull();
    expect(viaWhyNot(s, 'curar', 'crater')).toContain('agua gris');
    expect(libreContext(s)).toContain('domar: POSIBLE AQUÍ');
    s = applyResponse(s, dm([{ type: 'desenlace', via: 'domar' }]));
    expect(s.threat!.resolved).toBe('domar');
    expect(s.libre!.unnarrated).toContain('desenlace:domar');
    expect(worldPrompt(s)).toContain('DESENLACE DE LA LLAMADA');
    expect(MUNDO.canEnd(s, s.libre!)).toBe(true);
    expect(MUNDO.outcome(s, s.libre!).lines.join(' ')).toContain(VIAS[0].ending.slice(0, 20));
  });

  it('matar al dios pide vencer antes al Heraldo', () => {
    const s = fresh({ lugar: 'crater', sendas: { principal: 'armas', secundaria: null } });
    s.threat!.clues = ['crater', 'voz', 'archivo'];
    const n = gainXp(s, 'armas', 60, []);
    expect(viaWhyNot(n, 'destruir', 'crater')).toContain('Heraldo');
    n.threat!.heraldo = true;
    expect(viaWhyNot(n, 'destruir', 'crater')).toBeNull();
  });

  it('los Juegos calman la Llamada a costa de alguien', () => {
    const s = fresh(); s.threat!.level = 60;
    const ev = MUNDO.events.find(e => e.id === 'juegos')!;
    ev.resolve!(s, s.libre!);
    expect(s.threat!.level).toBe(48);
  });

  it('el narrador del mundo abierto conoce las propuestas nuevas; los prólogos no', () => {
    const s = fresh();
    expect(systemFor(s)).toContain('pista{id}');
    expect(libreContext(s)).toContain('AMENAZA');
  });
});

describe('MISIONES', () => {
  it('los encargos se aceptan, avanzan paso a paso y dan experiencia; hay un tope', () => {
    let s = fresh();
    s = applyResponse(s, dm([{ type: 'mision', titulo: 'Las redes rotas', pasos: ['Hablar con el pescador', 'Traer cuerda'], de: 'Iskra' }]));
    const q = s.quests!.find(x => x.title === 'Las redes rotas')!;
    expect(q.giver).toBe('Iskra');
    const xp0 = s.character.sendas!.bestias;
    s = applyResponse(s, dm([{ type: 'paso', mision: q.id }]));
    s = applyResponse(s, dm([{ type: 'paso', mision: q.id }]));
    expect(s.quests!.find(x => x.id === q.id)!.status).toBe('cumplida');
    expect(s.character.sendas!.bestias!).toBeGreaterThan(xp0!);
    for (let i = 0; i < MAX_ERRANDS; i++) s = applyResponse(s, dm([{ type: 'mision', titulo: `E${i}`, pasos: ['x'] }]));
    s = applyResponse(s, dm([{ type: 'mision', titulo: 'Una más', pasos: ['x'] }]));
    expect(last(s).rejected![0]).toContain('encargos');
  });
  it('la Llamada no se marca a mano', () => {
    let s = days(fresh(), 5);
    s = applyResponse(s, dm([{ type: 'paso', mision: 'llamada' }]));
    expect(last(s).rejected![0]).toContain('motor');
  });
});

describe('COMPAÑEROS', () => {
  it('un personaje del mundo solo se une si está aquí y confía; luego te sigue y lucha', () => {
    let s = fresh({ lugar: 'brecha' });
    s = applyResponse(s, dm([{ type: 'companero', nombre: 'Iskra Vey' }]));
    expect(last(s).rejected![0]).toContain('confía');
    s.libre!.npcs.iskra.attitude = 40;
    s = applyResponse(s, dm([{ type: 'companero', nombre: 'Iskra' }]));
    expect(s.companions!.map(c => c.npc)).toEqual(['iskra']);
    const t = travel(s, 'puerto-vael');
    expect(t.libre!.npcs.iskra.where).toBe('puerto-vael');
    s = applyResponse(s, dm([{ type: 'combate', enemigos: [{ id: 'bestia-llamada', n: 1 }], motivo: 'prueba' }]));
    expect(s.libre!.fight?.allies?.map(a => a.name)).toContain('Iskra Vey');
  });
  it('como mucho tres; despedir o perder a alguien lo saca del grupo', () => {
    let s = fresh();
    for (const n of ['Ana', 'Bo', 'Cai']) s = applyResponse(s, dm([{ type: 'companero', nombre: n, papel: 'amigo', tipo: 'persona' }]));
    expect(s.companions).toHaveLength(MAX_COMPANIONS);
    s = applyResponse(s, dm([{ type: 'companero', nombre: 'Dan', tipo: 'persona' }]));
    expect(last(s).rejected![0]).toContain('despide');
    s = applyResponse(s, dm([{ type: 'despedir', nombre: 'bo', muere: true }]));
    expect(s.companions!.map(c => c.name)).toEqual(['Ana', 'Cai']);
  });
});
