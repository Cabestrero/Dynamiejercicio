import { gearName } from '../data/rarity';
import { START_MONEY } from '../data/shops';
// Creación por trasfondo: el jugador cuenta quién es, el narrador lo convierte en ficha y el motor la valida.
// Todo lo que llega del narrador se sanea aquí: si algo no cuadra, se corrige en vez de fallar.
import { ATTRIBUTES, EYE_COLORS, HAIR_COLORS, HAIR_STYLES, MARKS, ORIGINS, SKILLS, SKIN_TONES, originById, tonoById, type AttrId, type OriginId, type SkillId, type TonoId } from '../data/creation';
import { STARTING_ARROWS, weaponById, type WeaponFamily } from '../data/combat';
import { STARTING_WEAPONS } from '../data/unlocks';
import { LOCATIONS, locationById } from '../data/map';
import { SENDAS, type SendaId } from '../data/sendas';
import { START_BESTIARY, START_CODEX } from '../data/world';
import { allowedTonos, attrMod, defenseFor, maxBreathFor, maxHpFor, preparationsFor, type Appearance, type Attributes, type Bond, type Character } from './character';
import { applyPerks } from './sendas';
import { Rng } from './rng';
import { unlock } from './progress';
import { beginLibre } from './libre';
import { SAVE_VERSION, type CampaignState } from '../state/types';
import type { StoryEvent } from './storyTypes';

export const BACKSTORY_AGE_MIN = 15;
export const BACKSTORY_AGE_MAX = 19;
/** Experiencia inicial en la senda principal (Aprendiz) y en la secundaria. */
export const PRIMARY_XP = 8;
export const SECONDARY_XP = 4;

/** Lugar natural de cada origen cuando el trasfondo no dice otro. */
export const ORIGIN_PLACE: Record<OriginId, string> = { kirasame: 'tsuyuno', hjaldmark: 'skarvik', ceniza: 'los-bajos', velas: 'brecha', vael: 'academia', mirr: 'puerta-silencio' };
/** Origen cultural de cada región (las que no tienen origen propio toman el más cercano). */
const REGION_ORIGIN: Record<string, OriginId> = { kirasame: 'kirasame', hjaldmark: 'hjaldmark', vaskar: 'hjaldmark', aurelia: 'ceniza', ishmer: 'ceniza', velas: 'velas', vael: 'vael', mirr: 'mirr' };

/** `rolls`: las seis puntuaciones tiradas (4d6 quitando el dado más bajo), de mayor a menor. */
export interface BackstoryInput { name: string; age: number; origin?: OriginId | null; text: string; rolls: number[] }

/** Ficha propuesta, ya saneada. El jugador la ve antes de empezar. */
export interface Draft {
  name: string; age: number; origin: OriginId; place: string;
  trasfondo: string; apariencia: string;
  attributes: Attributes; tono: TonoId; weapon: WeaponFamily; skills: SkillId[];
  ideal: string; bonds: Bond[]; item: string; wound: { name: string; text: string };
  hilo: string; saberes: string[];
  primary: SendaId; secondary: SendaId | null;
  pregunta?: string;
  rolls: number[];
  /** Los pasos de tu misión personal (lo que te mueve). */
  etapas: string[];
  /** Quien viaja contigo desde el principio, si tu historia lo trae (un perro, una hermana…). */
  companion: { name: string; role: string; kind: 'persona' | 'bestia' } | null;
}

export function validateBackstoryInput(i: BackstoryInput): string[] {
  const errs: string[] = [];
  const name = i.name.trim();
  if (name.length < 2 || name.length > 24) errs.push('El nombre debe tener entre 2 y 24 caracteres.');
  if (!Number.isInteger(i.age) || i.age < BACKSTORY_AGE_MIN || i.age > BACKSTORY_AGE_MAX) errs.push(`La edad debe estar entre ${BACKSTORY_AGE_MIN} y ${BACKSTORY_AGE_MAX}.`);
  if (i.text.trim().length < 20) errs.push('Cuenta un poco más de quién eres (al menos una frase).');
  if (i.text.length > 2000) errs.push('El trasfondo es demasiado largo (máximo 2000 caracteres).');
  return errs;
}

const str = (v: unknown, max: number, fallback = '') => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : fallback);
const isSkill = (v: unknown): v is SkillId => typeof v === 'string' && SKILLS.some(k => k.id === v);
const isSenda = (v: unknown): v is SendaId => typeof v === 'string' && SENDAS.some(x => x.id === v);

/** A la manera clásica: seis tiradas de 4d6 quitando el dado más bajo (3–18), ordenadas de mayor a menor. */
export function rollScores(seed: number): number[] {
  const rng = new Rng({ seed: (seed ^ 0x5a17c0de) >>> 0, counter: 0 });
  return Array.from({ length: 6 }, () => { const d = [rng.die(6), rng.die(6), rng.die(6), rng.die(6)].sort((a, b) => a - b); return d[1] + d[2] + d[3]; }).sort((a, b) => b - a);
}
/** Tirada pobre (suma de modificadores ≤ 0 o ninguna puntuación por encima de 13): se puede volver a tirar. */
export const poorRoll = (rolls: number[]) => rolls.reduce((n, x) => n + attrMod(x), 0) <= 0 || Math.max(...rolls) <= 13;

/**
 * Coloca las puntuaciones tiradas según lo que pidió el narrador: se ordenan los atributos por el valor
 * que propuso y se les dan las tiradas de mayor a menor. Así nunca inventa puntuaciones.
 */
export function fixAttributes(raw: Partial<Record<string, unknown>>, rolls: number[]): Attributes {
  const want = (id: AttrId) => { const v = Number(raw[id]); return Number.isFinite(v) ? v : -Infinity; };
  const order = ATTRIBUTES.map((x, i) => ({ id: x.id, v: want(x.id), i })).sort((p, q) => q.v - p.v || p.i - q.i);
  const sorted = [...rolls].sort((a, b) => b - a);
  return Object.fromEntries(order.map((o, k) => [o.id, sorted[k] ?? 10])) as Attributes;
}

/** El jugador intercambia dos puntuaciones. */
export function swapAttributes(a: Attributes, x: AttrId, y: AttrId): Attributes {
  return { ...a, [x]: a[y], [y]: a[x] };
}

export function appearanceFor(seed: number): Appearance {
  const pick = <T,>(xs: readonly T[], k: number) => xs[Math.abs(Math.floor(seed / k)) % xs.length];
  return { hair: pick(HAIR_STYLES, 1).id, hairColor: pick(HAIR_COLORS, 7), eyes: pick(EYE_COLORS, 13), skin: pick(SKIN_TONES, 31), mark: pick(MARKS, 61).id };
}

/** Convierte la respuesta del narrador en una ficha válida (corrigiendo lo que haga falta). */
export function coerceDraft(raw: unknown, input: BackstoryInput): Draft {
  const j = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const place = typeof j.lugar === 'string' && locationById(j.lugar) ? j.lugar : null;
  const askedOrigin = typeof j.origen === 'string' && originById(j.origen) ? (j.origen as OriginId) : null;
  const origin: OriginId = input.origin ?? askedOrigin ?? (place ? REGION_ORIGIN[locationById(place)!.region] : null) ?? 'ceniza';
  const tonos = allowedTonos(origin);
  const tono = tonos.includes(j.tono as TonoId) ? (j.tono as TonoId) : tonos[0];
  const weapons = STARTING_WEAPONS[origin];
  const weapon = weapons.includes(j.arma as WeaponFamily) ? (j.arma as WeaponFamily) : weapons[0];
  const attrs = fixAttributes((j.atributos && typeof j.atributos === 'object' ? j.atributos : {}) as Record<string, unknown>, input.rolls);
  const o = originById(origin)!;
  const skills = [...new Set([...o.skills, tonoById(tono)!.skill, ...(Array.isArray(j.habilidades) ? j.habilidades.filter(isSkill) : [])])].slice(0, 6) as SkillId[];
  const sendas = (j.sendas && typeof j.sendas === 'object' ? j.sendas : {}) as Record<string, unknown>;
  const primary: SendaId = isSenda(sendas.principal) ? sendas.principal : 'armas';
  const secondary: SendaId | null = isSenda(sendas.secundaria) && sendas.secundaria !== primary ? sendas.secundaria : null;
  const bonds: Bond[] = (Array.isArray(j.vinculos) ? j.vinculos : []).slice(0, 4).flatMap(v => {
    const b = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
    const npc = str(b.nombre, 30); if (!npc) return [];
    const value = Math.max(-100, Math.min(100, Math.round(Number(b.valor) || 0)));
    return [{ npc, role: str(b.papel, 60, 'alguien de tu pasado'), value, about: str(b.nota, 200) || undefined }];
  });
  const herida = (j.herida && typeof j.herida === 'object' ? j.herida : {}) as Record<string, unknown>;
  return {
    name: input.name.trim(), age: input.age, origin,
    place: place ?? ORIGIN_PLACE[origin],
    trasfondo: str(j.trasfondo, 1500, input.text.trim().slice(0, 1500)),
    apariencia: str(j.apariencia, 300),
    attributes: attrs, tono, weapon, skills,
    ideal: str(j.ideal, 120, 'Nadie más pagará por lo que yo pueda evitar.'),
    bonds, item: str(j.objeto, 80, 'Una muda de ropa y unas monedas'),
    wound: { name: str(herida.nombre, 40, 'Lo que dejaste atrás'), text: str(herida.texto, 200, 'Hay algo de lo que no hablas.') },
    hilo: str(j.hilo, 200, 'Encontrar tu sitio en las Tierras Amuralladas.'),
    saberes: (Array.isArray(j.saberes) ? j.saberes : []).map(x => str(x, 120)).filter(Boolean).slice(0, 4),
    primary, secondary,
    pregunta: str(j.pregunta, 300) || undefined,
    rolls: [...input.rolls],
    etapas: (Array.isArray(j.etapas) ? j.etapas : []).map(x => str(x, 160)).filter(Boolean).slice(0, 4),
    companion: (() => { const c = (j.companero && typeof j.companero === 'object' ? j.companero : null) as Record<string, unknown> | null; const nm = c && str(c.nombre, 30); return nm ? { name: nm, role: str(c!.papel, 60, 'te acompaña'), kind: c!.tipo === 'bestia' ? 'bestia' as const : 'persona' as const } : null; })(),
  };
}

// ------------------------------------------------------------------ Sin narrador: lectura por palabras clave

const SENDA_WORDS: Record<SendaId, string[]> = {
  armas: ['espada', 'lanza', 'pelea', 'luch', 'soldado', 'guerr', 'mercenari', 'hacha', 'arco', 'caza', 'golpe', 'arena', 'fuerte'],
  aliento: ['magia', 'tono', 'aliento', 'vela', 'llama', 'medit', 'espírit', 'espirit', 'rito', 'voz', 'sueñ'],
  bestias: ['bestia', 'animal', 'lobo', 'caball', 'perro', 'pájaro', 'pajaro', 'criatura', 'ciervo', 'pastor', 'cuervo', 'halcón', 'halcon'],
  medicina: ['medic', 'cura', 'sanad', 'hierba', 'herbol', 'enferm', 'herida', 'veneno', 'remedio', 'botic'],
  trazado: ['libro', 'estudi', 'leer', 'escrib', 'académ', 'academ', 'cálcul', 'calcul', 'invent', 'mecan', 'ciencia', 'mapa', 'trazad'],
  sombra: ['ladr', 'robar', 'calle', 'sombra', 'escond', 'mentir', 'engañ', 'espía', 'espia', 'contrabando', 'bajos', 'huérfan', 'huerfan'],
};
const SENDA_ATTRS: Record<SendaId, AttrId[]> = { armas: ['fuerza', 'aguante'], aliento: ['temple', 'sentidos'], bestias: ['sentidos', 'temple'], medicina: ['ingenio', 'sentidos'], trazado: ['ingenio', 'temple'], sombra: ['agilidad', 'sentidos'] };
const SENDA_SKILLS: Record<SendaId, SkillId[]> = { armas: ['combate', 'atletismo'], aliento: ['intuicion', 'percepcion'], bestias: ['naturaleza', 'supervivencia'], medicina: ['medicina', 'naturaleza'], trazado: ['trazado', 'historia'], sombra: ['sigilo', 'engano'] };
const ORIGIN_WORDS: Record<OriginId, string[]> = {
  kirasame: ['kirasame', 'lluvia', 'té', 'tsuyuno', 'amagiri', 'muro'], hjaldmark: ['norte', 'hjaldmark', 'jarl', 'nieve', 'fiordo', 'skarvik'],
  ceniza: ['aurelia', 'capital', 'imperio', 'bajos', 'ishmer', 'purga'], velas: ['mar', 'barco', 'isla', 'pirata', 'velas', 'puerto', 'marin'],
  vael: ['vael', 'academia', 'beca', 'biblioteca'], mirr: ['mirr', 'piedra', 'valdren', 'silencio'],
};

/** Ficha razonable sin Claude: lee palabras del trasfondo. */
export function localDraft(input: BackstoryInput): Draft {
  const t = input.text.toLowerCase();
  const score = (ws: string[]) => ws.reduce((n, w) => n + (t.includes(w) ? 1 : 0), 0);
  const ranked = SENDAS.map(x => ({ id: x.id, n: score(SENDA_WORDS[x.id]) })).sort((a, b) => b.n - a.n);
  const primary = ranked[0].n ? ranked[0].id : 'armas';
  const secondary = ranked[1].n ? ranked[1].id : null;
  // Un lugar del mapa nombrado en el texto manda sobre las palabras sueltas.
  const named = LOCATIONS.find(l => t.includes(l.name.toLowerCase().replace(/^(el|la|los|las) /, '').split(',')[0]));
  const origin = input.origin ?? (named ? REGION_ORIGIN[named.region] : null) ?? (ORIGINS.map(o => ({ id: o.id, n: score(ORIGIN_WORDS[o.id]) })).sort((a, b) => b.n - a.n).find(x => x.n)?.id ?? 'ceniza');
  const atributos: Record<string, number> = {};
  for (const id of SENDA_ATTRS[primary]) atributos[id] = (atributos[id] ?? 0) + 2;
  if (secondary) for (const id of SENDA_ATTRS[secondary]) atributos[id] = (atributos[id] ?? 0) + 1;
  return coerceDraft({
    trasfondo: input.text.trim(), atributos, habilidades: [...SENDA_SKILLS[primary], ...(secondary ? SENDA_SKILLS[secondary].slice(0, 1) : [])],
    sendas: { principal: primary, secundaria: secondary }, lugar: named && (!input.origin || REGION_ORIGIN[named.region] === input.origin) ? named.id : undefined,
  }, { ...input, origin });
}

// ------------------------------------------------------------------ De la ficha a la partida

export function campaignFromDraft(d: Draft, seed: number): CampaignState {
  const o = originById(d.origin)!;
  const a = { ...d.attributes };
  const skills: Character['skills'] = {};
  for (const k of d.skills) skills[k] = 2;
  const character: Character = {
    name: d.name, age: d.age, origin: d.origin, appearance: appearanceFor(seed),
    attributes: a, tono: d.tono, ideal: d.ideal, skills, movements: [],
    weapon: { family: d.weapon, material: 'comun', mastery: 1, cracks: 0 }, arrows: d.weapon === 'arco' ? STARTING_ARROWS : 0,
    techniques: [], lazos: [],
    gear: { arma: { name: gearName('arma', 0, seed, d.weapon), rarity: 'comun', tier: 0 } }, summons: [],
    hp: maxHpFor(a), maxHp: maxHpFor(a), breath: maxBreathFor(a), maxBreath: maxBreathFor(a),
    defenseBase: defenseFor(a), preparations: preparationsFor(a),
    wounds: [], pastWound: { ...d.wound },
    sendas: Object.fromEntries(SENDAS.map(x => [x.id, x.id === d.primary ? PRIMARY_XP : x.id === d.secondary ? SECONDARY_XP : 0])), perks: [],
  };
  const now = new Date().toISOString();
  let nextId = 1;
  const region = locationById(d.place)?.region ?? o.id;
  let s: CampaignState = {
    version: SAVE_VERSION, id: `orv-${(seed >>> 0).toString(36)}`, createdAt: now, updatedAt: now,
    rng: { seed, counter: 0 }, character, bonds: d.bonds,
    knowledge: d.saberes.map(text => ({ id: nextId++, text, source: 'trasfondo' })),
    inventory: [d.item], chapter: { id: 'mundo', scene: 0 }, nextId,
    unlocks: [`arma:${d.weapon}`], unlockLog: [{ id: `arma:${d.weapon}`, reason: 'Tu arma de siempre', at: now }],
    codex: [...START_CODEX[d.origin]], visited: [region], bestiary: { ...START_BESTIARY[d.origin] },
    backstory: [d.trasfondo, d.apariencia].filter(Boolean).join('\n'), hilo: d.hilo, startPlace: d.place, factions: {},
    threat: { level: 0, stage: 0, clues: [] },
    cleared: [], money: START_MONEY,
    quests: [{ id: 'personal', kind: 'personal', title: d.hilo, status: 'activa', day: 1,
      steps: (d.etapas.length >= 2 ? d.etapas : ['Averigua por dónde empezar: alguien en este lugar sabe algo', 'Sigue la primera pista hasta donde lleve', 'Consigue lo que te mueve']).map(text => ({ text, done: false })) }],
    companions: d.companion ? [{ id: 'c0', name: d.companion.name, role: d.companion.role, kind: d.companion.kind, dmg: d.companion.kind === 'bestia' ? '1d4' : '1d6', since: 1 }] : [],
  };
  // Ya pasaste el Rito de la Vela: conoces tu Tono y su primer Movimiento. Lo demás se gana jugando.
  s = unlock(s, 'rito', 'Pasaste el Rito de la Vela antes de que empiece esta historia');
  s = applyPerks(structuredClone(s), [] as StoryEvent[]);
  return beginLibre(s);
}

/** Lugares donde se puede empezar, para la elección del jugador. */
export const START_CHOICES = ORIGINS.map(o => ({ origin: o.id, place: ORIGIN_PLACE[o.id], name: locationById(ORIGIN_PLACE[o.id])!.name, region: locationById(ORIGIN_PLACE[o.id])!.region }));
export const START_PLACES = LOCATIONS.filter(l => l.danger <= 3);
export { weaponById };
