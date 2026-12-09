// La «biblia» de un prólogo libre: lo que el narrador necesita saber y las reglas que el motor hace cumplir.
// No hay escenas fijas: hay un lugar, gente con sus propios planes, un reloj de amenaza y lo que está en juego.
import type { CampaignState } from '../state/types';
import type { Franja, LibreState } from './libreTypes';
import type { Effect, EnemyDef } from './storyTypes';

type S = CampaignState;

export interface BiblePlace { id: string; name: string; desc: string; /** Fuera de la aldea: los sucesos de la aldea pasan sin ti. */ away?: boolean }
export interface BibleNpc {
  id: string; name: string; role: string;
  desc: string; personality: string; wants: string; fears: string;
  /** Solo para el narrador. */
  secret: string;
  where: string;
  /** Nombre en los vínculos del personaje, si lo hay. */
  bond?: string;
  /** Dónde empieza según cómo acabó el capítulo anterior (si no, `where`). */
  startWhere?: (s: S) => string;
}
/** Marca del mundo que el narrador puede proponer. El motor la entiende y le da consecuencias. */
export interface BibleFlag {
  id: string; text: string;
  /** Ya no se puede poner después de este evento (por ejemplo, prepararse antes del ataque). */
  until?: string;
  /** Solo tras una prueba superada de al menos esta dificultad en este mismo turno. */
  needs?: number;
  /** Solo después de este evento. */
  after?: string;
  /** Solo si ya están puestas estas otras marcas. */
  requires?: string[];
}
export interface BibleEvent {
  id: string; day: number; franja: Franja;
  /** Lo que el narrador debe contar (ocurre aunque el jugador no esté). */
  text: (s: S) => string;
  /** Efectos que aplica el motor al ocurrir. */
  effects?: (s: S) => Effect[];
  /** Cambios del mundo al ocurrir (marcas, muertes…), con su explicación para el diario. */
  resolve?: (s: S, l: LibreState) => string[];
  /** Combate que empieza si el protagonista está en la aldea. */
  fight?: (s: S) => { enemies: EnemyDef[]; ally: { name: string; dmg: string; from: number } | null; advantage: string | null; reason: string } | null;
}
export interface BibleHito { id: string; text: string; ok: (s: S, l: LibreState) => boolean; needs?: number; reason: string }
export interface BibleEnemy extends EnemyDef { where: string; max: number; ok: (l: LibreState) => boolean }

export interface Bible {
  origin: string;
  title: string;
  /** Lo que el narrador sabe del mundo, la gente y la verdad oculta. */
  world: string;
  tone: string;
  start: { day: number; franja: Franja; place: string; opening: (s: S) => string[]; suggestions: string[] };
  places: BiblePlace[];
  npcs: BibleNpc[];
  flags: BibleFlag[];
  events: BibleEvent[];
  hitos: BibleHito[];
  enemies: BibleEnemy[];
  lazos: { creature: string; ok: (s: S, l: LibreState) => boolean; needs: number; text: string }[];
  /** Quién puede morir a manos de la historia y cuándo (las muertes del ataque las decide el motor). */
  canDie: (s: S, l: LibreState, npc: string) => boolean;
  codex: string[];
  study: string[];
  /** Cuándo puede cerrarse el prólogo, y el resumen del desenlace. */
  canEnd: (s: S, l: LibreState) => boolean;
  /** Personajes que conoces al empezar (además de los que tienen vínculo). */
  met: string[];
  /** Quién puede luchar a tu lado si está contigo: id del personaje y su daño. */
  allies: { npc: string; dmg: string }[];
  /** Lo que se dispara al terminar un combate de cierto motivo (motivo → id del suceso). */
  afterFight?: Record<string, string>;
  /** Cómo se llama tu sitio, para «fuera de…» (la aldea, el barco, la ciudad…). */
  home: string;
  /** Quién puede morir por la historia, dicho para el narrador. */
  dieRule: string;
  /** Qué ves al perder un combate. */
  defeat: string;
  outcome: (s: S, l: LibreState) => { title: string; lines: string[] };
  /** Mundo abierto: viajes por el mapa, facciones y sendas (engine/open.ts). */
  open?: boolean;
  /** Dónde se empieza, si depende de la partida. */
  startPlace?: (s: S) => string;
  /** Contexto extra para el narrador. */
  context?: (s: S) => string;
}
