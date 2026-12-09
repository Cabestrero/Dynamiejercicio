// Modo narrador libre: el jugador escribe lo que quiera y el narrador (Claude) cuenta qué pasa.
// La IA nunca toca el estado: narra, pide pruebas y PROPONE cambios; el motor (engine/libre.ts) valida y aplica.
import type { CheckSpec } from './dice';
import type { RollRecord } from './rng';
import type { FightState } from './storyTypes';

export type Franja = 'mañana' | 'tarde' | 'anochecer' | 'noche';
export const FRANJAS: Franja[] = ['mañana', 'tarde', 'anochecer', 'noche'];

export interface NpcState { attitude: number; alive: boolean; where?: string; memories: string[]; met: boolean }

export interface ChronicleEntry {
  id: number;
  role: 'jugador' | 'narrador' | 'tirada' | 'motor' | 'evento';
  text: string;
  speaker?: string;
  day: number; franja: Franja;
  /** Cambios aplicados por el motor tras esta entrada (para mostrarlos). */
  applied?: string[];
  rejected?: string[];
  roll?: RollRecord;
}

export interface PendingCheck { spec: CheckSpec; reason: string; playerText: string; senda?: string }

export interface LibreState {
  day: number;
  franja: Franja;
  place: string;
  npcs: Record<string, NpcState>;
  /** Marcas del mundo que el motor entiende (preparativos, quién está a salvo, pistas…). */
  flags: Record<string, boolean>;
  /** Relojes de amenaza: avanzan con el tiempo aunque el jugador no haga nada. */
  clocks: Record<string, number>;
  /** Eventos del mundo que ya ocurrieron. */
  events: string[];
  facts: { id: number; text: string }[];
  threads: { id: number; text: string; open: boolean }[];
  cast: { name: string; role: string; note?: string }[];
  chronicle: ChronicleEntry[];
  summary: string;
  summarizedUpTo: number;
  pending?: PendingCheck;
  fight?: FightState;
  /** Por qué empezó el combate (para que el narrador cuente el después). */
  fightReason?: string;
  suggestions: string[];
  ended?: { text: string };
  nextId: number;
  /** Tiradas del protagonista (bandeja de dados). */
  rolls: RollRecord[];
  /** Turnos seguidos en la misma franja (el tiempo pasa solo si se alarga). */
  turnsHere: number;
  /** Sucesos o finales de combate que el narrador aún no ha contado. */
  unnarrated: string[];
}
