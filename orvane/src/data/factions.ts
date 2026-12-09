// Grupos a los que puedes unirte. Entrar y ascender depende de lo que piensan de ti (reputación)
// y de en qué te has convertido (tus sendas). Algunos son enemigos entre sí: no se puede servir a los dos.
import type { SendaId } from './sendas';

export type FactionId = 'imperio' | 'vigias' | 'academia' | 'gremio' | 'hermandad' | 'cuervo' | 'velas' | 'cuenco' | 'silentes';

export interface FactionRank {
  name: string;
  /** Reputación mínima. */
  rep: number;
  /** Rango mínimo en alguna de estas sendas. */
  senda: { any: SendaId[]; rank: number } | null;
  /** Lo que ganas al llegar. */
  gain: string;
  /** Objeto que te dan (si alguno). */
  item?: string;
  /** Desbloqueo que te enseñan. */
  unlock?: string;
}

export interface Faction {
  id: FactionId; name: string; short: string;
  desc: string;
  /** Dónde se le puede pedir entrar o ascender. */
  presence: string[];
  rivals: FactionId[];
  /** Se ve en la lista aunque no sepas nada de ella. */
  public: boolean;
  codex?: string;
  ranks: [FactionRank, FactionRank, FactionRank];
}

export const FACTIONS: Faction[] = [
  { id: 'vigias', name: 'La Orden de los Vigías', short: 'Vigías', public: true, codex: 'vigias', presence: ['amagiri', 'tsuyuno', 'paso-grullas'], rivals: ['hermandad'],
    desc: 'Cazan Huecos y protegen las aldeas de la frontera. Disciplina, camaradería… y muchos no saben que cazan personas.',
    ranks: [
      { name: 'Aspirante', rep: 15, senda: { any: ['armas', 'bestias'], rank: 1 }, gain: 'Puedes presentarte al Examen de Vigía y entrenar en el puesto de Amagiri.' },
      { name: 'Vigía de Bronce', rep: 40, senda: { any: ['armas', 'bestias'], rank: 2 }, gain: 'Licencia de Bronce: puedes cazar Huecos con permiso imperial y entrar en cualquier fortaleza de la frontera.', item: 'Placa de Bronce de los Vigías', unlock: 'arma:espada' },
      { name: 'Vigía de Plata', rep: 70, senda: { any: ['armas', 'bestias'], rank: 3 }, gain: 'Mandas una patrulla y tienes acceso a los archivos de la Orden.', item: 'Farol de estelita de la Orden' },
    ] },
  { id: 'academia', name: 'La Academia de Vael', short: 'Academia', public: true, codex: 'vael', presence: ['academia', 'puerto-vael'], rivals: [],
    desc: 'Saber: Trazado, Formas, historia y Pactos. Mentores, rivales y bibliotecas secretas, bajo la mirada del Emperador.',
    ranks: [
      { name: 'Oyente', rep: 15, senda: { any: ['trazado', 'aliento', 'medicina'], rank: 1 }, gain: 'Puedes asistir a clases y usar la biblioteca común.' },
      { name: 'Alumno de una Casa', rep: 40, senda: { any: ['trazado', 'aliento', 'medicina'], rank: 2 }, gain: 'Perteneces a una de las cuatro Casas y puedes competir en el Torneo.', item: 'Insignia de Casa' },
      { name: 'Adjunto', rep: 70, senda: { any: ['trazado', 'aliento', 'medicina'], rank: 3 }, gain: 'Acceso a las secciones restringidas de la biblioteca.' },
    ] },
  { id: 'gremio', name: 'El Gremio de Artífices', short: 'Gremio', public: true, presence: ['brasaforja'], rivals: [],
    desc: 'Progreso sin magia: la ciencia que cura, construye y libera. Algunos quieren armas capaces de matar Ecos.',
    ranks: [
      { name: 'Aprendiz del Gremio', rep: 15, senda: { any: ['trazado', 'medicina'], rank: 1 }, gain: 'Puedes trabajar en un taller y usar sus hornos.' },
      { name: 'Oficial', rep: 40, senda: { any: ['trazado', 'medicina'], rank: 2 }, gain: 'Tu propio banco de trabajo y una parte de lo que inventes.', item: 'Caja de herramientas de artífice' },
      { name: 'Maestro artífice', rep: 70, senda: { any: ['trazado', 'medicina'], rank: 3 }, gain: 'Voto en el Gremio y acceso a sus contratos con el Imperio.' },
    ] },
  { id: 'imperio', name: 'La Corona Áurea', short: 'Imperio', public: true, codex: 'imperio', presence: ['aurelia', 'muelles-hvit', 'crater', 'muro-este'], rivals: ['hermandad', 'velas'],
    desc: 'Orden y supervivencia: mantiene vivos a millones. Fabrica Huecos, sacrifica jóvenes y miente sobre casi todo.',
    ranks: [
      { name: 'Recluta de la Guardia', rep: 15, senda: { any: ['armas', 'trazado', 'sombra'], rank: 1 }, gain: 'Uniforme, paga y papeles en regla.', item: 'Papeles imperiales' },
      { name: 'Agente de la Corona', rep: 40, senda: { any: ['armas', 'trazado', 'sombra'], rank: 2 }, gain: 'Puedes detener, requisar y pedir informes.', unlock: 'arma:espada' },
      { name: 'Inquisidor', rep: 70, senda: { any: ['armas', 'trazado', 'sombra'], rank: 3 }, gain: 'Cazas Tonos prohibidos. Ves los expedientes sellados.' },
    ] },
  { id: 'hermandad', name: 'La Hermandad de la Ceniza', short: 'Hermandad', public: false, codex: 'hermandad', presence: ['cenizal', 'los-bajos', 'ishmer-vieja'], rivals: ['imperio', 'vigias'],
    desc: 'Quieren derribar el Imperio y revelar la verdad. Tienen razón en casi todo y están dispuestos a quemar el mundo para demostrarlo.',
    ranks: [
      { name: 'Ceniza', rep: 15, senda: { any: ['sombra', 'aliento', 'armas'], rank: 1 }, gain: 'Contactos en los Bajos y un sitio donde esconderte.' },
      { name: 'Brasa', rep: 40, senda: { any: ['sombra', 'aliento', 'armas'], rank: 2 }, gain: 'Misiones contra el Imperio y armas de la Hermandad.', unlock: 'arma:dagas' },
      { name: 'Llama', rep: 70, senda: { any: ['sombra', 'aliento', 'armas'], rank: 3 }, gain: 'Te sientas a la mesa de Kaeda, la Viuda Gris.' },
    ] },
  { id: 'cuervo', name: 'La Compañía del Cuervo', short: 'Cuervo', public: true, codex: 'compania-cuervo', presence: ['campamento-cuervo', 'skarvik'], rivals: [],
    desc: 'Mercenarios del norte. Venden su acero a quien pague, pero cuidan de los suyos como de un clan.',
    ranks: [
      { name: 'Escudero', rep: 10, senda: { any: ['armas'], rank: 1 }, gain: 'Comida, techo y un sitio en la línea.' },
      { name: 'Hermano de escudo', rep: 35, senda: { any: ['armas'], rank: 2 }, gain: 'Parte del botín y voz en el consejo.', unlock: 'arma:lanza' },
      { name: 'Sargento', rep: 65, senda: { any: ['armas'], rank: 3 }, gain: 'Mandas tu propia lanza de diez.' },
    ] },
  { id: 'velas', name: 'Las Mil Velas', short: 'Velas', public: true, codex: 'codigo-vela', presence: ['brecha', 'deriva', 'templo-flotante'], rivals: ['imperio'],
    desc: 'Libertad y cruzar la Niebla. Ningún capitán manda sobre otro. Sueños, aventura, traiciones y contrabando de Ecos.',
    ranks: [
      { name: 'Grumete', rep: 10, senda: null, gain: 'Puedes enrolarte en cualquier barco del Código.' },
      { name: 'Marinero del Código', rep: 35, senda: { any: ['armas', 'sombra', 'bestias'], rank: 2 }, gain: 'Tu voto cuenta en cubierta y el Código te protege.' },
      { name: 'Capitán', rep: 65, senda: { any: ['armas', 'sombra', 'bestias', 'trazado'], rank: 3 }, gain: 'Un barco propio, si lo consigues, y un asiento en el Consejo de Deriva.' },
    ] },
  { id: 'cuenco', name: 'Los del Cuenco', short: 'Cuenco', public: true, presence: ['valle-doce', 'los-bajos', 'campamento-tormenteros'], rivals: [],
    desc: 'Sanadores itinerantes que curan a cualquiera, sin preguntar de dónde viene. Ni el Imperio ni la Hermandad se atreven a tocarlos.',
    ranks: [
      { name: 'Portador del cuenco', rep: 10, senda: { any: ['medicina'], rank: 1 }, gain: 'Te reciben en cualquier hospicio y aprendes de sus sanadores.', item: 'Cuenco de madera' },
      { name: 'Sanador', rep: 35, senda: { any: ['medicina'], rank: 2 }, gain: 'Nadie en las Tierras te negará el paso si vas a curar.', item: 'Bolsa de hierbas del Cuenco' },
      { name: 'Mano del Cuenco', rep: 65, senda: { any: ['medicina'], rank: 3 }, gain: 'Conoces los remedios que no se escriben.' },
    ] },
  { id: 'silentes', name: 'Los Silentes', short: 'Silentes', public: false, presence: ['puerta-silencio'], rivals: [],
    desc: 'Guardan la verdad hasta que el mundo esté listo. Saben casi todo. Borran memorias para proteger el secreto.',
    ranks: [
      { name: 'Testigo', rep: 30, senda: { any: ['trazado', 'aliento', 'sombra'], rank: 2 }, gain: 'Te dejan leer lo que guardan, una página cada vez.' },
      { name: 'Guardián', rep: 60, senda: { any: ['trazado', 'aliento', 'sombra'], rank: 3 }, gain: 'Sabes lo que pasó en el Abandono.' },
      { name: 'Silente', rep: 85, senda: { any: ['trazado', 'aliento', 'sombra'], rank: 4 }, gain: 'Decides qué se olvida.' },
    ] },
];
export const factionById = (id: string) => FACTIONS.find(f => f.id === id);
