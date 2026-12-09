// Las sendas: en qué te vas convirtiendo. Suben con lo que haces de verdad (pruebas, combates, práctica),
// no con puntos que se reparten. Solo dos pueden pasar de Iniciado, y solo una llega a Maestro: así te especializas.
import type { SkillId } from './creation';

export type SendaId = 'armas' | 'aliento' | 'bestias' | 'medicina' | 'trazado' | 'sombra';

export type PerkEffect =
  | { t: 'unlock'; id: string }
  | { t: 'hp'; n: number } | { t: 'breath'; n: number } | { t: 'def'; n: number } | { t: 'prep'; n: number }
  | { t: 'text' };

export interface Perk { name: string; text: string; fx: PerkEffect[] }
export interface Senda {
  id: SendaId; name: string; short: string; desc: string;
  /** Pruebas de estas habilidades cuentan para esta senda (y reciben su bonificación). */
  skills: SkillId[];
  color: string;
  /** Lo que se gana al llegar a cada rango (1 a 5). */
  perks: [Perk, Perk, Perk, Perk, Perk];
}

export const RANKS = ['Profano', 'Aprendiz', 'Iniciado', 'Adepto', 'Maestro', 'Leyenda'] as const;
/** Experiencia necesaria para cada rango (0 a 5). */
export const RANK_XP = [0, 8, 20, 40, 70, 110];
/** Cuántas sendas pueden pasar de cada rango: especializarse es elegir. */
export const MAX_ABOVE = { iniciado: 2, adepto: 1 } as const;

export const SENDAS: Senda[] = [
  { id: 'armas', name: 'Armas', short: 'Acero', color: '#d98b5f', skills: ['combate', 'atletismo', 'punteria', 'reflejos', 'intimidacion'],
    desc: 'El cuerpo y el acero: guardias, golpes, aguantar en pie. Sube luchando y entrenando.',
    perks: [
      { name: 'Guardia firme', text: '+2 de Vida máxima.', fx: [{ t: 'hp', n: 2 }] },
      { name: 'La Infusión', text: 'Llevas el Aliento al acero: tus armas golpean con tu Tono.', fx: [{ t: 'unlock', id: 'infusion' }] },
      { name: 'Ojo de veterano', text: '+1 de Defensa.', fx: [{ t: 'def', n: 1 }] },
      { name: 'Cuerpo de hierro', text: '+3 de Vida máxima.', fx: [{ t: 'hp', n: 3 }] },
      { name: 'Leyenda del acero', text: '+1 de Defensa y tu nombre se canta en las arenas.', fx: [{ t: 'def', n: 1 }] },
    ] },
  { id: 'aliento', name: 'Aliento', short: 'Magia', color: '#8fe0d2', skills: [],
    desc: 'La magia de los Tonos: sentir el Aliento, moverlo, darle forma. Sube meditando, estudiando y usando tus Movimientos.',
    perks: [
      { name: 'Sentir el Aliento', text: '+1 de Aliento máximo (y, si aún no lo habías pasado, el Rito de la Vela revela tu Tono).', fx: [{ t: 'unlock', id: 'rito' }, { t: 'breath', n: 1 }] },
      { name: 'Técnicas propias', text: 'Puedes inventar tus propias Formas en el cuaderno de técnicas.', fx: [{ t: 'unlock', id: 'tecnicas' }] },
      { name: 'Pozo hondo', text: '+2 de Aliento máximo.', fx: [{ t: 'breath', n: 2 }] },
      { name: 'Respirar el mundo', text: '+2 de Aliento máximo y sientes el Aliento de los demás.', fx: [{ t: 'breath', n: 2 }] },
      { name: 'Voz de los Ecos', text: '+2 de Aliento máximo. Los Ecos te oyen cuando hablas.', fx: [{ t: 'breath', n: 2 }] },
    ] },
  { id: 'bestias', name: 'Bestias', short: 'Lazos', color: '#9fd8a8', skills: ['naturaleza', 'rastreo', 'supervivencia'],
    desc: 'Rastrear, entender y ganarse a las criaturas, hasta llamarlas con un Lazo. Sube en lo salvaje.',
    perks: [
      { name: 'Rito de Llamada', text: 'Puedes forjar Lazos con criaturas pequeñas.', fx: [{ t: 'unlock', id: 'lazos' }] },
      { name: 'Lengua de bestias', text: 'Lazos con criaturas medianas. Las bestias no te atacan sin motivo.', fx: [{ t: 'text' }] },
      { name: 'Manada', text: 'Lazos con criaturas grandes.', fx: [{ t: 'text' }] },
      { name: 'Fusión', text: 'Puedes fusionarte con tus Lazos (si tienes Temple 16 y dos Lazos vivos).', fx: [{ t: 'unlock', id: 'fusion' }] },
      { name: 'Señor de bestias', text: 'Lazos con criaturas colosales.', fx: [{ t: 'text' }] },
    ] },
  { id: 'medicina', name: 'Medicina', short: 'Curar', color: '#6fb4e8', skills: ['medicina'],
    desc: 'Hierbas, vendas, venenos y la química del cuerpo. Sube curando y estudiando.',
    perks: [
      { name: 'Primeros auxilios', text: 'En combate puedes curarte (1 Aliento: 1d4 + tu rango).', fx: [{ t: 'text' }] },
      { name: 'Manos firmes', text: 'Descansar te cura el doble y sabes tratar heridas graves.', fx: [{ t: 'text' }] },
      { name: 'Antídotos', text: 'Reconoces venenos y preparas sus antídotos. +2 de Vida máxima.', fx: [{ t: 'hp', n: 2 }] },
      { name: 'Cirujano', text: 'Puedes salvar a alguien que se muere. +2 de Vida máxima.', fx: [{ t: 'hp', n: 2 }] },
      { name: 'La mano que devuelve', text: 'Lo que otros dan por perdido, tú lo intentas.', fx: [{ t: 'text' }] },
    ] },
  { id: 'trazado', name: 'Trazado', short: 'Saber', color: '#c9a46a', skills: ['trazado', 'artificio', 'historia', 'deduccion'],
    desc: 'Círculos de poder, mecanismos, libros y deducción. Sube estudiando, construyendo y resolviendo.',
    perks: [
      { name: 'Mente preparada', text: '+1 Preparativo antes de cada desafío.', fx: [{ t: 'prep', n: 1 }] },
      { name: 'Círculo de anclaje', text: 'Trazas círculos que protegen, atrapan o abren.', fx: [{ t: 'text' }] },
      { name: 'Artífice', text: 'Construyes herramientas y trampas con lo que hay. +1 Preparativo.', fx: [{ t: 'prep', n: 1 }] },
      { name: 'Erudito', text: 'Lees lenguas muertas y los círculos de las Órdenes.', fx: [{ t: 'text' }] },
      { name: 'El Nombre de las cosas', text: '+1 Preparativo. Entiendes cómo funciona casi todo.', fx: [{ t: 'prep', n: 1 }] },
    ] },
  { id: 'sombra', name: 'Sombra', short: 'Sigilo', color: '#a99ad6', skills: ['sigilo', 'engano', 'acrobacias', 'percepcion'],
    desc: 'Moverse sin ser visto, mentir bien, abrir lo cerrado. Sube en los tejados y en las mentiras.',
    perks: [
      { name: 'Pasos quedos', text: 'Si atacas sin ser visto, empiezas el combate con ventaja.', fx: [{ t: 'text' }] },
      { name: 'Escurridizo', text: '+1 de Defensa.', fx: [{ t: 'def', n: 1 }] },
      { name: 'Mil caras', text: 'Te haces pasar por otro con un par de detalles.', fx: [{ t: 'text' }] },
      { name: 'Fantasma', text: '+1 de Defensa. Nadie recuerda bien tu cara.', fx: [{ t: 'def', n: 1 }] },
      { name: 'La sombra del Anillo', text: 'Entras y sales de donde quieras.', fx: [{ t: 'text' }] },
    ] },
];
export const sendaById = (id: string) => SENDAS.find(s => s.id === id);
/** Senda a la que cuenta una habilidad. */
export const sendaOfSkill = (skill?: string) => (skill ? SENDAS.find(s => s.skills.includes(skill as SkillId))?.id : undefined);
