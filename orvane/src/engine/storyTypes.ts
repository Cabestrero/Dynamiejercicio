// Tipos de la historia. El contenido (story/*.ts) solo DESCRIBE escenas, decisiones y efectos;
// el motor (engine/story.ts) tira los dados, aplica los efectos y valida los desbloqueos.
import type { CampaignState } from '../state/types';
import type { CheckSpec } from './dice';
import type { RollRecord } from './rng';

export type Flag = number | string | boolean;
type S = CampaignState;

export type Effect =
  | { t: 'bond'; npc: string; delta: number }
  | { t: 'flag'; key: string; value: Flag }
  | { t: 'add'; key: string; by: number }
  | { t: 'know'; text: string }
  | { t: 'item'; text: string }
  | { t: 'drop'; text: string }
  | { t: 'unlock'; id: string; reason: string }
  | { t: 'codex'; id: string }
  | { t: 'study'; id: string; level: 1 | 2 | 3 }
  | { t: 'visit'; id: string }
  | { t: 'hp'; delta: number }
  | { t: 'heal' }
  | { t: 'lazo'; creature: string; name: string }
  | { t: 'wound'; id: string; name: string; text: string }
  | { t: 'fallen'; npc: string };

export interface Choice {
  id: string;
  text: string;
  /** Pista breve bajo la opción (qué se arriesga, cuánto tiempo cuesta…). */
  detail?: string | ((s: S) => string);
  when?: (s: S) => boolean;
  check?: CheckSpec | ((s: S) => CheckSpec);
  effects?: Effect[] | ((s: S) => Effect[]);
  onSuccess?: Effect[] | ((s: S) => Effect[]);
  onFailure?: Effect[] | ((s: S) => Effect[]);
  /** Texto que se lee justo después de decidir. `ok` es el resultado de la tirada, si la hubo. */
  result?: string[] | ((s: S, ok?: boolean) => string[]);
  next: string | ((s: S, ok?: boolean) => string);
}

export interface EnemyDef { id: string; name: string; hp: number; def: number; atk: number; dmg: string }
export interface FightDef {
  enemies: (s: S) => EnemyDef[];
  /** Aliado que golpea al final de cada ronda desde la ronda indicada. */
  ally?: (s: S) => { name: string; dmg: string; from: number } | null;
  /** Ventaja en la primera ronda (aviso, emboscada preparada…). */
  firstRoundAdvantage?: (s: S) => string | null;
  win: string; lose: string;
}

export interface StoryNode {
  id: string;
  /** Número de escena del prólogo (1–5) y su título. */
  scene: number;
  title?: string;
  /** Ambiente visual: noche, interior, el Rito… */
  mood?: 'dia' | 'noche' | 'rito' | 'alba';
  text: string[] | ((s: S) => string[]);
  /** Panel lateral opcional (pistas, preparativos…). */
  aside?: (s: S) => { title: string; items: string[]; note?: string } | null;
  choices?: Choice[];
  fight?: FightDef;
  onEnter?: Effect[] | ((s: S) => Effect[]);
  /** Qué permite aquí una acción escrita por el jugador. Sin esto: solo efectos narrativos pequeños. */
  libre?: FreeSpec;
  end?: boolean;
}

/** Algo que una acción libre puede conseguir en esta escena (una pista, un preparativo…). */
export interface FreeGrant { id: string; key: string; value: Flag; text: string }
export interface FreeSpec {
  /** Toda acción libre debe hacer avanzar la escena por una de sus salidas (decisiones que no admiten rodeos). */
  mustAdvance?: boolean;
  /** Si ahora mismo se puede hacer algo libre SIN avanzar (avanzar siempre se puede). */
  when?: (s: S) => boolean;
  grants?: (s: S) => FreeGrant[];
  /** Lo que cuesta cada acción libre (un momento, un preparativo…). */
  cost?: Effect[] | ((s: S) => Effect[]);
  /** Acciones libres sin avanzar por visita (por defecto 2). */
  max?: number;
  /** Lo que se le explica al jugador y al narrador sobre esta escena. */
  hint?: string;
}

export interface Story {
  id: string; title: string; start: string; nodes: Record<string, StoryNode>;
  /** Resumen del mundo y la gente para el narrador de acciones libres. */
  context?: string;
}

export interface StoryEvent {
  kind: 'roll' | 'unlock' | 'bond' | 'know' | 'item' | 'drop' | 'codex' | 'study' | 'hp' | 'lazo' | 'wound' | 'fallen' | 'senda' | 'faccion';
  text: string; good?: boolean; roll?: RollRecord;
}
export interface LogEntry { node: string; choice?: string; result: string[]; events: StoryEvent[] }

export interface FightEnemy extends EnemyDef { max: number }
export interface FightState {
  enemies: FightEnemy[]; round: number; used: string[]; lines: string[]; ward: number;
  /** Aliado y ventaja inicial, fijados al empezar (así el combate no depende de la escena). */
  ally?: { name: string; dmg: string; from: number } | null;
  /** Compañeros de viaje (mundo abierto): cada uno golpea en su turno. */
  allies?: { name: string; dmg: string; from: number; until?: number }[];
  advantage?: string | null;
}

export interface StoryState {
  node: string;
  flags: Record<string, Flag>;
  /** Decisiones tomadas («nodo:opción»), para no repetirlas. */
  taken: string[];
  /** Nodos ya visitados (los efectos de entrada se aplican una sola vez). */
  entered: string[];
  log: LogEntry[];
  fight?: FightState;
  /** Últimas tiradas, para la bandeja de dados y el diario. */
  rolls: RollRecord[];
  /** Acciones escritas por el jugador, para que el narrador las recuerde. */
  libres?: { node: string; text: string; summary: string }[];
}
