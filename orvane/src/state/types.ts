import type { RngState } from '../engine/rng';
import type { Bond, Character, Knowledge } from '../engine/character';
import type { StoryState } from '../engine/storyTypes';
import type { LibreState } from '../engine/libreTypes';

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
  /** Capítulo actual. De momento, solo el prólogo del origen. */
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
}
