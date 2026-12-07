import type { RngState } from '../engine/rng';
import type { Bond, Character, Knowledge } from '../engine/character';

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
  nextId: number;
}
