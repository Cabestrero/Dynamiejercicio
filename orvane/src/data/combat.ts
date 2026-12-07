// Armas, Infusiones y piezas de Técnicas propias. Fuente: docs/ARMAS_TECNICAS_LAZOS.md.
import type { AttrId, SkillId, TonoId } from './creation';

export type WeaponFamily = 'espada' | 'espadon' | 'lanza' | 'dagas' | 'arco' | 'guanteletes' | 'baston';

export interface WeaponDef {
  id: WeaponFamily; name: string; attack: AttrId[]; skill: SkillId; range: 'corto' | 'cuerpo' | 'largo-cuerpo' | 'distancia';
  damage: string; trait: string; maneuvers: [string, string, string?];
}

export const WEAPONS: WeaponDef[] = [
  { id: 'espada', name: 'Espada', attack: ['fuerza', 'agilidad'], skill: 'combate', range: 'cuerpo', damage: '1d8',
    trait: 'Versátil: ataca y para (+2 Defensa si no atacas con ella).', maneuvers: ['Parada y respuesta', 'Corte doble', 'Desarme'] },
  { id: 'espadon', name: 'Espadón', attack: ['fuerza'], skill: 'combate', range: 'cuerpo', damage: '2d6',
    trait: 'Golpes lentos y demoledores: actúa último.', maneuvers: ['Barrido', 'Romper guardia'] },
  { id: 'lanza', name: 'Lanza', attack: ['fuerza'], skill: 'combate', range: 'largo-cuerpo', damage: '1d8',
    trait: 'Ataca primero al que se acerca; mantiene a raya.', maneuvers: ['Mantener distancia', 'Ensartar'] },
  { id: 'dagas', name: 'Dagas gemelas', attack: ['agilidad'], skill: 'combate', range: 'corto', damage: '1d4 ×2',
    trait: 'Dos ataques débiles por turno; letales por la espalda.', maneuvers: ['Tajo y huida', 'Golpe furtivo'] },
  { id: 'arco', name: 'Arco', attack: ['agilidad'], skill: 'punteria', range: 'distancia', damage: '1d8',
    trait: 'Puede apuntar (un turno para ganar ventaja). Necesita flechas.', maneuvers: ['Disparo apuntado', 'Doble flecha', 'Clavar'] },
  { id: 'guanteletes', name: 'Guanteletes', attack: ['fuerza'], skill: 'combate', range: 'cuerpo', damage: '1d6',
    trait: 'Nunca te desarman; puedes agarrar.', maneuvers: ['Presa', 'Golpe al aire'] },
  { id: 'baston', name: 'Bastón', attack: ['agilidad', 'ingenio'], skill: 'combate', range: 'cuerpo', damage: '1d6',
    trait: 'Defensivo, y canaliza mejor el Trazado.', maneuvers: ['Molinete', 'Barrer piernas'] },
];
export const weaponById = (id: string) => WEAPONS.find(w => w.id === id);
export const STARTING_ARROWS = 20;

export const RANGE_NAME = { corto: 'cuerpo a cuerpo corto', cuerpo: 'cuerpo a cuerpo', 'largo-cuerpo': 'cuerpo a cuerpo largo', distancia: 'distancia larga' } as const;

/** Infusión de cada Tono: una versión para cuerpo a cuerpo y otra para flechas. */
export const INFUSIONS: Record<TonoId, { melee: [string, string]; arrow: [string, string] }> = {
  ceniza: { melee: ['Hoja ardiente', '+1d6 de fuego; puede prender al enemigo.'], arrow: ['Flecha de brasa', 'Estalla al impactar y daña a los que están junto al objetivo.'] },
  cefiro: { melee: ['Filo de viento', 'El corte alcanza a un enemigo a media distancia.'], arrow: ['Flecha de céfiro', 'Doble alcance; puede curvarse y saltarse una cobertura.'] },
  roca: { melee: ['Filo de peso', 'Ignora 2 de armadura; si aciertas, el enemigo pierde su postura.'], arrow: ['Flecha de piedra', 'Perfora escudos y madera; clava al suelo a criaturas pequeñas.'] },
  trueno: { melee: ['Hoja de rayo', 'Si aciertas, el enemigo queda Aturdido (pierde su reacción).'], arrow: ['Flecha relámpago', 'No se puede esquivar: el enemigo no suma su Agilidad a la Defensa.'] },
  marea: { melee: ['Hoja fluida', 'Tras atacar, recuperas la guardia (+2 Defensa hasta tu turno).'], arrow: ['Flecha de marea', 'Enreda al objetivo (Ralentizado) o cura 1d6 a un aliado.'] },
  vacio: { melee: ['Hoja hueca', 'Absorbe la Infusión enemiga o el efecto de un Don al chocar.'], arrow: ['Flecha muda', 'Apaga luz, fuego y ruido allí donde cae.'] },
  alba: { melee: ['Hoja del alba', 'Daña a los Huecos sin importar su naturaleza.'], arrow: ['Flecha del alba', 'Ilumina y revela lo oculto donde cae.'] },
};
export function infusionFor(tono: TonoId, weapon: WeaponFamily) {
  const [name, text] = weapon === 'arco' ? INFUSIONS[tono].arrow : INFUSIONS[tono].melee;
  return { name, text };
}
export const INFUSION_COST = { breve: 1, sostenida: 3 } as const;

// ---------- Técnicas propias ----------
export type EffectId = 'golpe' | 'control' | 'movimiento' | 'defensa' | 'apoyo' | 'percepcion';
export const EFFECTS: { id: EffectId; name: string; cost: number; text: string }[] = [
  { id: 'golpe', name: 'Golpe', cost: 2, text: '+1d6 de daño' },
  { id: 'control', name: 'Control', cost: 3, text: 'Aplica un estado: Aturdido, Ralentizado, Derribado o Cegado' },
  { id: 'movimiento', name: 'Movimiento', cost: 2, text: 'Desplazarte o reposicionar a alguien' },
  { id: 'defensa', name: 'Defensa', cost: 3, text: '+3 Defensa o anular un ataque' },
  { id: 'apoyo', name: 'Apoyo', cost: 3, text: 'Curar 1d6 o dar ventaja a un aliado' },
  { id: 'percepcion', name: 'Percepción', cost: 2, text: 'Sentir algo oculto: Aliento, Huecos, mentiras' },
];
export type FormId = 'personal' | 'distancia' | 'area' | 'area-grande';
export const FORMS: { id: FormId; name: string; cost: number }[] = [
  { id: 'personal', name: 'Personal', cost: 0 }, { id: 'distancia', name: 'A distancia', cost: 1 },
  { id: 'area', name: 'Área pequeña', cost: 2 }, { id: 'area-grande', name: 'Área grande', cost: 4 },
];
export type RestrictionLevel = 0 | 1 | 2 | 3;
export const RESTRICTIONS: { level: RestrictionLevel; name: string; discount: number; example: string }[] = [
  { level: 0, name: 'Sin restricción', discount: 0, example: '' },
  { level: 1, name: 'Leve', discount: 1, example: 'Solo si he recibido daño este combate' },
  { level: 2, name: 'Seria', discount: 2, example: 'Solo bajo la lluvia · solo si grito su nombre' },
  { level: 3, name: 'Severa', discount: 3, example: 'Solo una vez al día · solo protegiendo a otro' },
];
export const POTENCY_STEP = 2;
export const MAX_POTENCY = 3;
