// Misiones, compañeros y la Llamada del Pastor. El narrador propone; aquí se valida y se aplica (mutando el clon).
import { CLUES, CROSS, STAGES, THREAT_GRACE, THREAT_NAME, THREAT_PER_CLUE, THREAT_PER_DAY, VIAS, clueById, viaById, type ViaId } from '../data/threat';
import { RANKS, SENDAS, sendaById, type SendaId } from '../data/sendas';
import { locationById } from '../data/map';
import type { Bible } from './bibleTypes';
import { sendaRank } from './character';
import { gainXp } from './sendas';
import { grantLoot } from './loot';
import type { StoryEvent } from './storyTypes';
import type { CampaignState, Companion, Quest } from '../state/types';
import type { LibreState } from './libreTypes';

type S = CampaignState;

export const MAX_COMPANIONS = 3;
export const MAX_ERRANDS = 5;
export const CLUES_NEEDED = 3;

function note(l: LibreState, role: 'motor' | 'evento', text: string) {
  l.chronicle.push({ id: l.nextId++, day: l.day, franja: l.franja, role, text });
}
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/** La senda que más pesa en el personaje (la especialidad o, si aún no la hay, la más alta). */
export function mainSenda(s: S): SendaId {
  const c = s.character.sendas ?? {};
  return [...SENDAS].sort((a, b) => (c[b.id] ?? 0) - (c[a.id] ?? 0))[0].id;
}

// ------------------------------------------------------------------ La Llamada

export const threatStage = (s: S) => (s.threat ? STAGES.filter(x => s.threat!.level >= x.at).length : 0);
/** Peligro extra en los caminos según lo avanzada que esté la Llamada. */
export const threatDanger = (s: S) => (s.threat?.resolved ? 0 : STAGES.slice(0, s.threat?.stage ?? 0).reduce((n, x) => Math.max(n, x.danger), 0));

function quest(s: S, id: string) { return s.quests?.find(q => q.id === id); }

function ensureLlamada(s: S) {
  if (quest(s, 'llamada')) return;
  s.quests = [...(s.quests ?? []), {
    id: 'llamada', kind: 'amenaza', title: THREAT_NAME, status: 'activa', day: s.libre?.day,
    steps: [
      { text: `Averigua qué llama a las bestias (pistas: 0/${CLUES_NEEDED})`, done: false },
      { text: 'Encuentra la forma de detenerlo que va contigo', done: false },
      { text: 'Detén la Llamada antes de que la Niebla lo decida', done: false },
    ],
  }];
}

/** Lo que persigues se cruza con la Llamada: un paso nuevo en tu misión personal, según tu senda. */
function crossPersonal(s: S) {
  const q = quest(s, 'personal'); if (!q || q.status !== 'activa' || q.steps.some(x => x.text.startsWith('La Llamada se cruza'))) return;
  const step = { text: `La Llamada se cruza en tu camino: ${CROSS[mainSenda(s)]}`, done: false };
  const at = q.steps.findIndex(x => !x.done);
  q.steps.splice(at < 0 ? q.steps.length : Math.max(at, q.steps.length - 1), 0, step);
}

function syncLlamada(s: S) {
  const q = quest(s, 'llamada'); const t = s.threat; if (!q || !t) return;
  q.steps[0].text = `Averigua qué llama a las bestias (pistas: ${Math.min(t.clues.length, CLUES_NEEDED)}/${CLUES_NEEDED})`;
  q.steps[0].done = t.clues.length >= CLUES_NEEDED;
  q.steps[1].done = VIAS.some(v => v.id !== 'niebla' && !viaWhyNot(s, v.id, null));
  if (t.resolved) { q.steps.forEach(x => (x.done = t.resolved !== 'niebla')); q.status = t.resolved === 'niebla' ? 'fallida' : 'cumplida'; q.result = viaById(t.resolved)!.name; }
}

/** Sube las etapas alcanzadas: cada una es un suceso del mundo que el narrador cuenta. */
function stageCheck(s: S) {
  const t = s.threat!; const l = s.libre!;
  while (t.stage < threatStage(s)) {
    const st = STAGES[t.stage++];
    l.unnarrated.push(`amenaza:${st.id}`);
    note(l, 'evento', `${st.name}. ${st.text.split('.')[0]}.`);
    if (st.id === 'inquietas') ensureLlamada(s);
    if (st.id === 'fiebre') crossPersonal(s);
    if (st.id === 'despertar') t.awokeDay = l.day;
  }
  syncLlamada(s);
}

/** Un día más: la Llamada crece. Tras el Despertar, si nadie hace nada, decide la Niebla. */
export function threatTick(s: S, events: StoryEvent[]) {
  const t = s.threat; if (!t || t.resolved) return;
  t.level = Math.min(200, t.level + THREAT_PER_DAY);
  stageCheck(s);
  if (t.awokeDay && s.libre!.day - t.awokeDay >= THREAT_GRACE) resolve(s, 'niebla', events);
}

export function addClue(s: S, id: string, place: string): string {
  const c = clueById(id); const t = s.threat;
  if (!c || !t) throw new Error(`pista desconocida: ${id}`);
  if (t.clues.includes(id)) throw new Error(`ya tienes la pista «${c.name}»`);
  if (!c.where.includes(place)) throw new Error(`«${c.name}» no se descubre aquí (sino en ${c.where.map(w => locationById(w)?.name ?? w).join(', ')})`);
  t.clues.push(id);
  t.level = Math.max(0, t.level - THREAT_PER_CLUE);
  s.knowledge = [...s.knowledge, { id: s.nextId++, text: `${c.name}: ${c.text}`, source: 'pista' }];
  ensureLlamada(s); syncLlamada(s);
  return `Pista: ${c.name} (la Llamada se frena)`;
}

/** Por qué no puedes acabar con la Llamada de esta forma ahora (null si puedes). `place` null: sin mirar dónde estás. */
export function viaWhyNot(s: S, id: ViaId, place: string | null): string | null {
  const v = viaById(id); const t = s.threat;
  if (!v || v.id === 'niebla' || !t) return 'Esa salida no existe.';
  if (t.resolved) return 'La Llamada ya acabó.';
  if (t.clues.length < CLUES_NEEDED) return `Te faltan pistas (${t.clues.length}/${CLUES_NEEDED}).`;
  if (!t.clues.includes(v.clue)) return `Te falta la pista «${clueById(v.clue)!.name}».`;
  const best = Math.max(...v.senda.map(x => sendaRank(s.character, x)));
  if (best < 3 && !(best >= 2 && t.clues.length >= 5)) return `Necesitas ${RANKS[3]} en ${v.senda.map(x => sendaById(x)!.name).join(' o ')} (o ${RANKS[2]} y cinco pistas).`;
  if (v.id === 'destruir' && !t.heraldo) return 'Antes tienes que vencer al Heraldo del Pastor.';
  if (place && !v.where.includes(place)) return `Tiene que ser en ${v.where.map(w => locationById(w)?.name ?? w).join(' o ')}.`;
  return null;
}

export function resolve(s: S, id: ViaId, events: StoryEvent[]): S {
  const t = s.threat!; let n = s;
  t.resolved = id;
  n.libre!.unnarrated.push(`desenlace:${id}`);
  if (id !== 'niebla') { n = gainXp(n, mainSenda(n), 10, events); grantLoot(n, 'legendaria', 'legendaria', events); }
  syncLlamada(n);
  return n;
}

// ------------------------------------------------------------------ Misiones

export function addQuest(s: S, title: string, steps: string[], giver: string | undefined, kind: Quest['kind'] = 'encargo'): Quest {
  const active = (s.quests ?? []).filter(q => q.kind === 'encargo' && q.status === 'activa');
  if (kind === 'encargo' && active.length >= MAX_ERRANDS) throw new Error(`ya llevas ${MAX_ERRANDS} encargos: cierra alguno antes`);
  const clean = steps.map(x => x.trim().slice(0, 160)).filter(Boolean).slice(0, 5);
  if (!title.trim() || !clean.length) throw new Error('una misión necesita título y pasos');
  const q: Quest = { id: kind === 'personal' ? 'personal' : `e${s.nextId++}`, kind, title: title.trim().slice(0, 80), steps: clean.map(text => ({ text, done: false })), status: 'activa', giver: giver?.slice(0, 40), day: s.libre?.day };
  s.quests = [...(s.quests ?? []), q];
  return q;
}

export function stepQuest(s: S, id: string, events: StoryEvent[]): { s: S; text: string } {
  const q = quest(s, id); let n = s;
  if (!q) throw new Error(`misión desconocida: ${id}`);
  if (q.kind === 'amenaza') throw new Error('los pasos de la Llamada los marca el motor');
  if (q.status !== 'activa') throw new Error(`«${q.title}» ya está cerrada`);
  const st = q.steps.find(x => !x.done); if (!st) throw new Error('no le quedan pasos');
  st.done = true;
  n = gainXp(n, mainSenda(n), 3, events);
  if (q.steps.every(x => x.done)) {
    q.status = 'cumplida'; n = gainXp(n, mainSenda(n), 6, events);
    // Recompensa: un encargo largo da mejor botín; tu misión personal, lo mejor que hay fuera de la Llamada.
    const got = q.kind === 'personal' ? grantLoot(n, 'rara', 'epica', events) : grantLoot(n, q.steps.length >= 3 ? 'poco' : 'comun', 'rara', events);
    const pay = q.kind === 'encargo' ? 10 * q.steps.length : 0; if (pay) n.money = (n.money ?? 0) + pay;
    return { s: n, text: `Misión cumplida: ${q.title}. Recompensa: ${got}${pay ? ` y ${pay} coronas` : ''}` };
  }
  return { s: n, text: `${q.title}: ${cap(st.text.slice(0, 60))}${st.text.length > 60 ? '…' : ''}` };
}

export function closeQuest(s: S, id: string, ok: boolean, result: string, events: StoryEvent[] = []): string {
  const q = quest(s, id);
  if (!q) throw new Error(`misión desconocida: ${id}`);
  if (q.kind === 'amenaza') throw new Error('la Llamada solo se cierra con un desenlace');
  if (q.status !== 'activa') throw new Error(`«${q.title}» ya está cerrada`);
  q.status = ok ? 'cumplida' : 'fallida'; q.result = result.slice(0, 200) || undefined;
  if (ok) return `Cumplida: ${q.title}. Recompensa: ${grantLoot(s, 'comun', q.kind === 'personal' ? 'epica' : 'poco', events)}`;
  return `Fallida: ${q.title}`;
}

// ------------------------------------------------------------------ Compañeros

const BEAST_DMG = { pequena: '1d4', mediana: '1d6', grande: '1d8', colosal: '1d10' } as const;
const norm = (x: string) => x.trim().toLowerCase();

export function addCompanion(s: S, b: Bible, name: string, role: string, kind: 'persona' | 'bestia' | undefined): string {
  const l = s.libre!; const list = s.companions ?? [];
  if (list.length >= MAX_COMPANIONS) throw new Error(`ya viajan contigo ${MAX_COMPANIONS}: despide a alguien antes`);
  if (!name.trim()) throw new Error('¿quién?');
  if (list.some(c => norm(c.name) === norm(name))) throw new Error(`${name} ya va contigo`);
  const npc = b.npcs.find(m => norm(m.name) === norm(name) || m.id === norm(name) || norm(m.name).split(' ')[0] === norm(name));
  let c: Companion;
  if (npc) {
    const st = l.npcs[npc.id];
    if (!st?.alive) throw new Error(`${npc.name} ha muerto`);
    if (st.where !== l.place) throw new Error(`${npc.name} no está aquí`);
    const feel = npc.bond ? s.bonds.find(x => x.npc === npc.bond)?.value ?? st.attitude : st.attitude;
    if (feel < 25) throw new Error(`${npc.name} aún no confía en ti lo bastante (aprecio ${feel}, hace falta 25)`);
    c = { id: npc.id, name: npc.name, role: role || npc.role, kind: 'persona', dmg: b.allies.find(a => a.npc === npc.id)?.dmg ?? '1d6', npc: npc.id, since: l.day };
  } else {
    const lazo = s.character.lazos.find(z => z.alive && norm(z.name) === norm(name));
    const bond = s.bonds.find(x => norm(x.npc) === norm(name));
    if (bond?.fallen) throw new Error(`${bond.npc} ha muerto`);
    const k = lazo ? 'bestia' : kind ?? 'persona';
    c = { id: `c${s.nextId++}`, name: lazo?.name ?? bond?.npc ?? name.trim().slice(0, 30), role: (role || bond?.role || (lazo ? `tu Lazo (${lazo.creature})` : 'compañero de camino')).slice(0, 60), kind: k,
      dmg: lazo ? BEAST_DMG[lazo.size] : k === 'bestia' ? '1d4' : '1d6', since: l.day };
  }
  s.companions = [...list, c];
  return `${c.name} viaja contigo`;
}

export function dropCompanion(s: S, name: string, dies: boolean, events: StoryEvent[]): string {
  const list = s.companions ?? [];
  const c = list.find(x => norm(x.name) === norm(name) || x.id === name);
  if (!c) throw new Error(`${name} no va contigo`);
  s.companions = list.filter(x => x !== c);
  if (dies) {
    if (c.npc && s.libre!.npcs[c.npc]) s.libre!.npcs[c.npc].alive = false;
    const bond = s.bonds.find(x => norm(x.npc) === norm(c.name));
    if (bond && !bond.fallen) { bond.fallen = true; events.push({ kind: 'fallen', text: bond.npc }); }
    return `${c.name} ha muerto`;
  }
  return `${c.name} se separa de ti`;
}

/** Los compañeros luchan a tu lado desde la primera ronda. */
export const companionAllies = (s: S) => (s.companions ?? []).map(c => ({ name: c.name, dmg: c.dmg, from: 1 }));

/** Al viajar, los compañeros que son personajes del mundo se mueven contigo. */
export function companionsFollow(s: S) {
  for (const c of s.companions ?? []) if (c.npc && s.libre!.npcs[c.npc]) s.libre!.npcs[c.npc].where = s.libre!.place;
}

export { CLUES, STAGES, VIAS };
