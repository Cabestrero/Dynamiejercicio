// La amenaza del mundo abierto: La Llamada del Pastor.
// Bajo el Cráter de Estelita duerme el Eco mayor del dios de las bestias. El Imperio lo alimenta desde hace siglos
// con los ganadores de los Juegos y extrae su estelita. Este año despierta: llama a toda criatura viva, la fiebre gris
// baja con el agua del cráter y la Niebla se mueve. Avanza sola con los días; las pistas la frenan.
import type { SendaId } from './sendas';

export const THREAT_NAME = 'La Llamada del Pastor';
/** Lo que sube cada día y lo que frena cada pista. */
export const THREAT_PER_DAY = 2;
export const THREAT_PER_CLUE = 6;
/** Días de margen tras el Despertar antes de que la Niebla lo decida por ti. */
export const THREAT_GRACE = 30;

export interface ThreatStage { at: number; id: string; name: string; text: string; danger: number }
export const STAGES: ThreatStage[] = [
  { at: 10, id: 'inquietas', name: 'Las bestias inquietas', danger: 0,
    text: 'Por todas las Tierras Amuralladas los animales se comportan raro: los perros aúllan hacia el este a la vez, los pájaros vuelan en círculos sobre Aurelia y los Lazos de los Vigías dejan de obedecer durante unos segundos, todos a la misma hora.' },
  { at: 30, id: 'fiebre', name: 'La fiebre gris', danger: 0,
    text: 'En los Bajos de Aurelia aparece la fiebre gris: la piel se vuelve como ceniza y los enfermos hablan dormidos con la voz de un animal. El Imperio cierra los pozos y culpa a los Vacíos.' },
  { at: 50, id: 'manadas', name: 'Las manadas', danger: 1,
    text: 'Manadas enteras abandonan los bosques y caminan hacia el Cráter sin comer ni dormir. Quien se cruza en su camino, muere. Los caminos son más peligrosos en todas partes.' },
  { at: 75, id: 'niebla', name: 'La Niebla se mueve', danger: 1,
    text: 'La Niebla avanza: el Borde Blanco y el Faro del Fin quedan dentro. Por las noches, todos los que tienen un Lazo oyen la misma voz: «Volved al rebaño».' },
  { at: 100, id: 'despertar', name: 'El Despertar', danger: 2,
    text: 'El Pastor despierta bajo el Cráter. La estelita de toda Aurelia late como un corazón. Los Huecos marchan contra el Muro Este y las bestias contra las ciudades. O alguien lo detiene en el Cráter, o la Niebla se lo come todo.' },
];

export interface Clue { id: string; name: string; text: string; where: string[] }
/** Pistas: cada una frena la Llamada y abre una forma de acabar con ella. Se encuentran en sus lugares. */
export const CLUES: Clue[] = [
  { id: 'ciervos', name: 'El camino de los ciervos', where: ['claro-ciervos', 'kuroyama', 'paso-grullas'],
    text: 'Los ciervos de luz no huyen al azar: todos van en línea recta hacia el Cráter de Estelita, y luego se paran a una legua, como si algo les cerrara el paso.' },
  { id: 'crater', name: 'La estelita que late', where: ['crater'],
    text: 'La estelita del Cráter late cada ochenta respiraciones. Los mineros lo saben y tienen orden de no decirlo. Bajo la arena de los Juegos hay una galería sellada.' },
  { id: 'fiebre', name: 'El agua gris', where: ['los-bajos', 'valle-doce'],
    text: 'La fiebre gris no se contagia: se bebe. Llega por el acueducto que baja del Cráter. Quien bebe agua de lluvia no enferma.' },
  { id: 'archivo', name: 'El Pastor de los Siete', where: ['academia', 'ruinas-alba'],
    text: 'En un tratado prohibido: de los siete dioses muertos, uno guardaba a las bestias. Su mente rota no murió; la encerraron bajo un cráter y la alimentan con campeones para que siga dormida.' },
  { id: 'imperio', name: 'Los libros de la Corona', where: ['aurelia', 'muelles-hvit'],
    text: 'Los libros de cuentas de la Corona: toneladas de estelita «del cráter» cada año, y una partida aparte llamada «el diezmo del Pastor», pagada con los ganadores de los Juegos.' },
  { id: 'voz', name: 'La voz del rebaño', where: ['santuario-hvit', 'templo-flotante', 'claro-ciervos'],
    text: 'La voz que oyen las bestias no ordena: llama. Tiene miedo y hambre. Responde a quien le habla como a un igual, no como a un amo.' },
];
export const clueById = (id: string) => CLUES.find(c => c.id === id);

export type ViaId = 'domar' | 'sellar' | 'destruir' | 'curar' | 'exponer' | 'niebla';
export interface Via { id: ViaId; name: string; senda: SendaId[]; clue: string; where: string[]; text: string; ending: string }
/** Formas de acabar con la Llamada. Cada senda tiene la suya: por eso tu especialidad te arrastra a ella. */
export const VIAS: Via[] = [
  { id: 'domar', name: 'Hablarle como a un igual', senda: ['bestias'], clue: 'voz', where: ['crater'],
    text: 'Bestias Adepto, la pista de la voz, en el Cráter.',
    ending: 'Bajaste a la galería sellada y le hablaste al Pastor como se le habla a una bestia herida. Te escuchó. El rebaño volvió a sus bosques, y en tu mano quedó una marca que ninguna otra persona viva tiene: la del Lazo con un Eco mayor.' },
  { id: 'sellar', name: 'Sellarlo de nuevo', senda: ['trazado', 'aliento'], clue: 'archivo', where: ['crater', 'santuario-hvit'],
    text: 'Trazado o Aliento Adepto, el tratado del Pastor, en el Cráter o en el Santuario del Hvit.',
    ending: 'Trazaste el círculo que nadie había vuelto a trazar en cuatrocientos años. El Pastor volvió a dormirse, y esta vez sin campeones: el círculo no necesita sangre. La Corona perdió su diezmo y no sabe quién se lo ha quitado.' },
  { id: 'destruir', name: 'Matar lo que queda del dios', senda: ['armas'], clue: 'crater', where: ['crater'],
    text: 'Armas Adepto, la pista de la estelita, en el Cráter, y vencer al Heraldo del Pastor.',
    ending: 'Venciste al Heraldo y clavaste el acero en el corazón de estelita. El Pastor se apagó para siempre, y con él todos los Lazos del mundo durante un día entero. Algunas criaturas no volvieron.' },
  { id: 'curar', name: 'Cortar el agua', senda: ['medicina'], clue: 'fiebre', where: ['los-bajos', 'crater'],
    text: 'Medicina Adepto, la pista del agua gris, en los Bajos o en el Cráter.',
    ending: 'Cortaste el acueducto y curaste la fiebre con agua de lluvia y paciencia. Sin el pueblo enfermo de su lado, el Pastor se debilitó y volvió al sueño. Los Bajos te llaman por tu nombre.' },
  { id: 'exponer', name: 'Contarlo todo', senda: ['sombra'], clue: 'imperio', where: ['aurelia'],
    text: 'Sombra Adepto, los libros de la Corona, en Aurelia.',
    ending: 'Los espejos-eco de Aurelia emitieron los libros de la Corona en todas las plazas. No hubo más Juegos ni más diezmo. El Pastor, sin campeones, se fue apagando. El Imperio pone precio a tu cabeza.' },
  { id: 'niebla', name: 'La Niebla', senda: [], clue: '', where: [], text: 'Nadie lo detuvo a tiempo.',
    ending: 'Nadie lo detuvo. La Niebla cubrió Aurelia en una noche y las bestias no volvieron a obedecer a nadie. Sobreviviste, como sobreviven los que quedan fuera de las historias.' },
];
export const viaById = (id: string) => VIAS.find(v => v.id === id);

/** Cómo choca la Llamada con lo que persigues, según tu senda principal: la razón por la que no puedes mirar a otro lado. */
export const CROSS: Record<SendaId, string> = {
  bestias: 'las criaturas oyen al Pastor y dejan de responder a cualquier otra llamada. Si quieres dominar a las bestias, tendrás que callarlo o hablar más alto que él.',
  armas: 'la leva se lleva a todo el que sabe sostener un arma, y los maestros de esgrima marchan al Muro Este. Si quieres seguir aprendiendo, tendrás que ir donde está la guerra.',
  aliento: 'el Aliento de todos tiembla a la misma hora, como si algo lo bebiera desde abajo. No puedes avanzar en tu Tono mientras eso siga ahí.',
  medicina: 'la fiebre gris llena los hospitales y nadie sabe curarla. Lo que quieres aprender está en esos enfermos.',
  trazado: 'los círculos de la Academia se rompen solos cerca del Cráter. La respuesta a lo que estudias está bajo él.',
  sombra: 'la Corona busca a quien sabe demasiado, y tú empiezas a saber demasiado. Lo que buscas pasa por sus archivos.',
};
