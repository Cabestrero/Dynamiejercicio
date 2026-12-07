// Tipos del CANON de Aethoria. Estos datos son estáticos, independientes de la interfaz
// y del estado de campaña. El estado de campaña sólo guarda IDs que apuntan aquí.

export type Ability = 'FUE' | 'DES' | 'CON' | 'INT' | 'SAB' | 'CAR';
export const ABILITIES: Ability[] = ['FUE', 'DES', 'CON', 'INT', 'SAB', 'CAR'];
export const ABILITY_NAMES: Record<Ability, string> = {
  FUE: 'Fuerza', DES: 'Destreza', CON: 'Constitución', INT: 'Inteligencia', SAB: 'Sabiduría', CAR: 'Carisma',
};

export type SkillId =
  | 'atletismo' | 'acrobacias' | 'sigilo' | 'juegoDeManos' | 'arcanos' | 'historia' | 'investigacion'
  | 'naturaleza' | 'religion' | 'percepcion' | 'perspicacia' | 'supervivencia' | 'medicina'
  | 'tratoAnimales' | 'persuasion' | 'engano' | 'intimidacion' | 'interpretacion' | 'comercio';

export interface SkillDef { id: SkillId; name: string; ability: Ability }

export type DamageType =
  | 'cortante' | 'perforante' | 'contundente' | 'fuego' | 'frio' | 'rayo' | 'acido'
  | 'necrotico' | 'radiante' | 'psiquico' | 'veneno' | 'arcano';

export type StatusId =
  | 'envenenado' | 'aturdido' | 'ardiendo' | 'asustado' | 'derribado' | 'cegado'
  | 'sangrando' | 'bendecido' | 'protegido' | 'oculto' | 'agotado' | 'hechizado' | 'congelado';

export interface StatusDef { id: StatusId; name: string; description: string; harmful: boolean }

export type Biome = 'ciudad' | 'aldea' | 'bosque' | 'montana' | 'costa' | 'ruinas' | 'camino' | 'fortaleza' | 'desierto' | 'subterraneo';

// ---------- Mundo ----------
export interface Continent {
  id: string; name: string; summary: string; traits: string[]; climate: string;
  knownPlaces: string[]; /** canon reservado al DM */ secret?: string;
  mapShape: string; mapLabel: [number, number];
}

export interface Era {
  id: string; order: number; name: string; span: string; summary: string;
  events: { year: string; text: string }[];
  figures: { name: string; role: string }[];
  conflicts: string[]; legacy: string;
}

export interface Race {
  id: string; name: string; plural: string; physical: string; lifespan: string;
  cultures: string; traditions: string; languages: string[]; territories: string[];
  politics: string; relations: string; suggestedClasses: string[];
  bonuses: Partial<Record<Ability, number>>; traits: { name: string; text: string }[];
  speed: number; playable: boolean; diversity: string;
  resist?: DamageType[]; darkvision?: boolean;
}

export interface Deity {
  id: string; name: string; domain: string; symbol: string; temples: string;
  clergy: string; orders: string[]; beliefs: string; cults: string;
  conflicts: string; presence: string[]; absent: string[];
}

export interface Spell {
  id: string; name: string; discipline: string; tier: number; manaCost: number;
  minLevel: number; requires?: string; effect: SpellEffect; description: string;
  consequence?: string; range: 'cuerpo' | 'corta' | 'larga'; combat: boolean;
}

export type SpellEffect =
  | { kind: 'damage'; dice: string; type: DamageType; save?: Ability; area?: boolean; status?: StatusId }
  | { kind: 'heal'; dice: string; ally?: boolean }
  | { kind: 'status'; status: StatusId; save?: Ability; turns: number; ally?: boolean }
  | { kind: 'utility'; note: string };

export interface MagicDiscipline {
  id: string; name: string; source: string; requirements: string; costs: string;
  specializations: string[]; limitations: string; progression: string;
  interactions: string; perception: string;
}

export interface PoliticalPower {
  id: string; name: string; territories: string[]; government: string; leaders: string[];
  army: string; resources: string[]; diplomacy: Record<string, string>;
  conflicts: string[]; goals: string[]; secret?: string;
}

export interface Organization {
  id: string; name: string; description: string; goals: string[]; ranks: string[];
  headquarters: string; services: string; enemies: string[]; secret?: string;
}

// ---------- Bestiario ----------
export type CreatureCategory = 'bestia' | 'monstruo' | 'no-muerto' | 'magica' | 'legendaria' | 'humanoide';

export interface CreatureAttack {
  name: string; bonus: number; damage: string; type: DamageType; range: 'cuerpo' | 'corta' | 'larga';
  status?: { id: StatusId; save: Ability; dc: number; turns: number }; area?: boolean;
}

export interface BossPhase { atHpPct: number; name: string; text: string; addAttack?: CreatureAttack; defBonus?: number }

export interface Creature {
  id: string; name: string; category: CreatureCategory; level: number; hp: number; def: number;
  speed: number; abilities: Record<Ability, number>; attacks: CreatureAttack[];
  resist?: DamageType[]; vulnerable?: DamageType[]; immune?: DamageType[];
  behavior: 'agresivo' | 'cauto' | 'territorial' | 'cobarde' | 'tactico' | 'inteligente';
  morale: number; // 0..1: fracción de vida a la que intenta huir/negociar (0 = nunca)
  canParley: boolean; xp: number; loot?: { itemId: string; chance: number; qty?: number }[];
  coins?: string; description: string; habitat: string; phases?: BossPhase[];
  personality?: string; motivation?: string;
}

// ---------- Objetos ----------
export type ItemKind = 'arma' | 'armadura' | 'escudo' | 'consumible' | 'material' | 'herramienta' | 'tesoro' | 'clave';

export interface Item {
  id: string; name: string; kind: ItemKind; price: number; // en cobres
  weight: number; description: string;
  weapon?: { damage: string; type: DamageType; ability: 'FUE' | 'DES' | 'FIN'; range: 'cuerpo' | 'corta' | 'larga'; twoHanded?: boolean };
  armor?: { def: number; maxDex?: number; stealthPenalty?: boolean };
  shield?: { def: number };
  use?: { heal?: string; mana?: number; stamina?: number; cure?: StatusId[]; grant?: StatusId; turns?: number };
  tags?: string[];
}

export interface Recipe { id: string; name: string; output: string; qty: number; inputs: { itemId: string; qty: number }[]; skill: SkillId; dc: number; station?: string }

// ---------- Personaje ----------
export interface ClassAbility { id: string; name: string; level: number; cost: { stamina?: number; mana?: number }; description: string; effect: AbilityEffect }

export type AbilityEffect =
  | { kind: 'attack'; bonusDamage?: string; advantage?: boolean; status?: StatusId; statusTurns?: number }
  | { kind: 'heal'; dice: string; selfOnly?: boolean }
  | { kind: 'buff'; status: StatusId; turns: number; ally?: boolean }
  | { kind: 'defend'; defBonus: number }
  | { kind: 'summon'; creatureId: string };

export interface CharacterClass {
  id: string; name: string; description: string; hitDie: number; primary: Ability[];
  saves: Ability[]; skillChoices: SkillId[]; skillCount: number;
  baseStamina: number; baseMana: number; startingItems: string[]; startingCoins: number;
  abilities: ClassAbility[]; spells: string[]; disciplines: string[];
  specializations: { id: string; name: string; level: number; text: string }[];
}

export interface Background { id: string; name: string; description: string; skills: SkillId[]; item: string; hook: string }

// ---------- Región ----------
export interface NPC {
  id: string; name: string; race: string; role: string; locationId: string;
  publicDesc: string; personality: string; wants: string; secret: string;
  faction?: string; merchant?: { shopType: 'general' | 'armas' | 'alquimia' | 'magia' | 'puerto'; stock: string[] };
  startingAttitude: number; // -100..100
}

export interface Location {
  id: string; name: string; region: string; type: Biome; map: [number, number];
  description: string; population?: string; resources: string[]; conflicts: string[];
  services: string[]; npcs: string[]; priceMod: Record<string, number>; // por ItemKind o tag
  secrets: { id: string; text: string; findDc: number; skill: SkillId; reward?: string }[];
  encounters: string[]; // ids de criaturas típicas (no aparecen artificialmente: sólo si se buscan o por evento)
  startDiscovered?: boolean; danger: number; // 0..5
}

export interface Route { from: string; to: string; km: number; road: 'calzada' | 'camino' | 'sendero' | 'mar'; danger: number; note: string }

export interface QuestStage { id: string; text: string; next?: string[]; end?: 'exito' | 'fracaso' | 'alternativo'; xp?: number }
export interface Quest {
  id: string; name: string; giver?: string; locationId: string; summary: string;
  stages: QuestStage[]; dmNotes: string; personal?: string; // id de compañero
}

export interface CompanionDef {
  id: string; name: string; race: string; classId: string; level: number; locationId: string;
  history: string; personality: string; goals: string; abilities: Record<Ability, number>;
  likes: string[]; dislikes: string[]; recruit: { skill: SkillId; dc: number; condition: string };
  leaveBelow: number; personalQuest: string; relationships: Record<string, string>;
  weapon: string; armor?: string; portrait: { skin: string; hair: string; accent: string };
}

export interface WorldEvent {
  id: string; day: number; title: string; text: string; region: string; public: boolean;
  priceShift?: { locationId: string; key: string; mult: number };
}
