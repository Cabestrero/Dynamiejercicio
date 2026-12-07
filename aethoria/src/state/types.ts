// Estado estructurado de campaña: TODO lo que se guarda. Sólo contiene IDs del canon y valores numéricos.
import type { Ability, SkillId, StatusId } from '../data/types';
import type { RngState, RollRecord } from '../engine/rng';

export const SAVE_VERSION = 1;

export interface ActiveStatus { id: StatusId; turns: number; source?: string }

export interface Appearance { description: string; skin: string; hair: string; accent: string }

export interface Character {
  name: string; raceId: string; classId: string; backgroundId: string; appearance: Appearance;
  level: number; xp: number; abilities: Record<Ability, number>;
  hp: number; maxHp: number; stamina: number; maxStamina: number; mana: number; maxMana: number;
  skills: SkillId[]; saves: Ability[]; statuses: ActiveStatus[]; specialization?: string;
  equipment: { weapon?: string; armor?: string; shield?: string };
  spells: string[]; deity?: string;
}

export interface InventoryEntry { itemId: string; qty: number }

export type Discovery = 'rumor' | 'visitado';

export interface QuestState { stage: string; status: 'activa' | 'completada' | 'fallida' | 'alternativa'; history: { day: number; stage: string }[] }

export interface NpcState { attitude: number; met: boolean; alive: boolean; memories: { day: number; text: string }[] }

export interface CompanionState {
  recruited: boolean; inParty: boolean; approval: number; alive: boolean; left: boolean;
  hp: number; maxHp: number; stamina: number; mana: number; level: number; statuses: ActiveStatus[];
  memories: { day: number; text: string; delta: number }[];
  lastTry?: number; waitingAt?: string;
}

export interface Decision { day: number; summary: string; tags: string[] }

export interface JournalEntry { day: number; text: string; kind: 'nota' | 'mision' | 'descubrimiento' | 'evento' | 'rumor' | 'combate' }

export type NarrativeRole = 'dm' | 'player' | 'system' | 'roll' | 'npc';
export interface NarrativeEntry { id: number; role: NarrativeRole; text: string; speaker?: string; day: number; rollId?: number }

export interface CheckRequest {
  skill?: SkillId; ability: Ability; dc: number; reason: string; advantage?: boolean; disadvantage?: boolean;
  /** Si es una tirada enfrentada contra un NPC/criatura, su modificador (fijado por el motor si existe en datos). */
  contestMod?: number; save?: boolean; playerAction: string;
}

export interface CheckResult {
  request: CheckRequest; roll: RollRecord; total: number; success: boolean; critical: 'exito' | 'fracaso' | null;
  margin: number; opposed?: number;
}

// ---------- Combate ----------
export type Zone = 'vanguardia' | 'retaguardia';
export interface Combatant {
  uid: string; side: 'aliado' | 'enemigo'; kind: 'pc' | 'companion' | 'creature' | 'summon';
  refId: string; name: string; hp: number; maxHp: number; def: number; initiative: number; speed: number;
  zone: Zone; statuses: ActiveStatus[]; defendBonus: number; cover: boolean; phase: number; fled: boolean;
  usedOnce: string[];
}
export interface CombatState {
  id: string; round: number; order: string[]; turnIdx: number; combatants: Combatant[];
  log: string[]; over?: 'victoria' | 'derrota' | 'huida' | 'pacto'; locationId: string;
  movedThisTurn: boolean; xpEarned: number;
}

export interface WorldState {
  day: number; hour: number; firedEvents: string[];
  priceShifts: { locationId: string; key: string; mult: number }[];
}

/** Memoria a largo plazo del DM: sobrevive a que los mensajes antiguos salgan del contexto. */
export interface CampaignMemory {
  summary: string;                    // crónica resumida (la reescribe Claude periódicamente)
  summarizedUpTo: number;             // id de la última entrada de narrativa incluida en el resumen
  facts: { id: number; day: number; text: string; about?: string }[];          // hechos establecidos: no contradecir
  cast: { name: string; role: string; locationId?: string; note: string; day: number }[]; // personajes inventados en escena
  threads: { id: number; day: number; text: string; open: boolean }[];         // promesas, planes, cabos sueltos
}

export const emptyMemory = (): CampaignMemory => ({ summary: '', summarizedUpTo: 0, facts: [], cast: [], threads: [] });

export interface CampaignState {
  version: number; id: string; createdAt: string; updatedAt: string;
  rng: RngState;
  character: Character;
  inventory: InventoryEntry[]; coins: number; // en cobres
  locationId: string; discovered: Record<string, Discovery>; secretsFound: string[];
  quests: Record<string, QuestState>;
  npcs: Record<string, NpcState>;
  companions: Record<string, CompanionState>;
  reputation: Record<string, number>;
  decisions: Decision[]; journal: JournalEntry[]; narrative: NarrativeEntry[];
  world: WorldState;
  pendingCheck?: CheckRequest;
  lastCheck?: CheckResult;
  combat?: CombatState;
  suggestions?: string[];
  memory: CampaignMemory;
  pendingEncounter?: { creatures: string[]; text: string };
  combatHistory: { day: number; summary: string }[];
  rollLog: RollRecord[];
  defeated: Record<string, number>;
  rejected: { day: number; proposal: string; reason: string }[];
  dead?: boolean;
  nextId: number;
}
