import type { RngState } from '../engine/rng';
import type { FactionId } from '../data/factions';
import type { Bond, Character, Knowledge } from '../engine/character';
import type { StoryState } from '../engine/storyTypes';
import type { ChronicleEntry, LibreState, NpcState } from '../engine/libreTypes';

/** Un capítulo ya cerrado: lo que el siguiente necesita recordar. */
export interface PastChapter {
  act: number; title: string; outcome: { title: string; lines: string[] };
  flags: Record<string, boolean>; npcs: Record<string, NpcState>; summary: string; chronicle: ChronicleEntry[];
}

export const SAVE_VERSION = 1;

/** Estado completo de una partida de Orvane. Todo lo numérico lo cambia solo el motor. */
export interface CampaignState {
  version: number;
  id: string;
  createdAt: string;
  updatedAt: string;
  rng: RngState;
  character: Character;
  bonds: Bond[];
  /** Hechos que el personaje SABE. Los planes y preparativos solo pueden apoyarse en estos. */
  knowledge: Knowledge[];
  inventory: string[];
  /** Capítulo actual: «mundo» (mundo abierto), prologo-<origen> o acto1-<origen>. */
  chapter: { id: string; scene: number };
  /** Desbloqueos (poderes y armas). Ver data/unlocks.ts. */
  unlocks: string[];
  unlockLog: { id: string; reason: string; at: string }[];
  /** Entradas y capas del Códice conocidas. */
  codex: string[];
  /** Regiones visitadas (el resto se ve en el mapa como «de oídas»). */
  visited: string[];
  /** Nivel de estudio de cada criatura (1 vista, 2 estudiada, 3 comprendida). */
  bestiary: Record<string, number>;
  nextId: number;
  /** Prólogo en curso: escena, marcas y diario. Lo cambia solo engine/story.ts. */
  story?: StoryState;
  /** Cómo se juega el prólogo: con escenas escritas o con el narrador libre. */
  storyMode?: 'guiado' | 'libre';
  /** Prólogo con narrador libre. Lo cambia solo engine/libre.ts. */
  libre?: LibreState;
  /** Capítulos ya jugados (el prólogo, cuando se pasa al Acto I). */
  past?: PastChapter[];
  /** Mundo abierto: el trasfondo escrito entre el jugador y el narrador. */
  backstory?: string;
  /** Lo que mueve al personaje (hilo personal). */
  hilo?: string;
  /** Lugar del mapa donde empieza (data/map.ts). */
  startPlace?: string;
  /** Reputación y rango con cada facción (data/factions.ts). */
  factions?: Partial<Record<FactionId, { rep: number; rank: number }>>;
  /** Misiones: la personal (del trasfondo), la Llamada y los encargos. */
  quests?: Quest[];
  /** Quien viaja contigo (personas y bestias). Luchan a tu lado. */
  companions?: Companion[];
  /** La amenaza del mundo abierto (data/threat.ts). */
  threat?: ThreatState;
  /** Mazmorra en la que estás (y el piso al que llegas) y las que ya has vaciado. */
  delve?: { id: string; floor: number };
  cleared?: string[];
  /** Dinero, en coronas. */
  money?: number;
}

export interface QuestStep { text: string; done: boolean }
export interface Quest {
  id: string; kind: 'personal' | 'amenaza' | 'encargo';
  title: string; steps: QuestStep[];
  status: 'activa' | 'cumplida' | 'fallida';
  giver?: string; result?: string; day?: number;
}
export interface Companion {
  id: string; name: string; role: string; kind: 'persona' | 'bestia';
  dmg: string; npc?: string; since: number;
}
export interface ThreatState { level: number; stage: number; clues: string[]; resolved?: string; heraldo?: boolean; awokeDay?: number }
