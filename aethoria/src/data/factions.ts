import type { Organization, PoliticalPower } from './types';

export const POWERS: PoliticalPower[] = [
  {
    id: 'valtherion', name: 'Imperio de Valtherion', territories: ['Eldoria central', 'Costa del Estrecho', 'vasallaje nominal de Valdoria'],
    government: 'Monarquía imperial con Senado de Casas.', leaders: ['Emperador Lucan VII', 'Canciller Ivara Moss'],
    army: 'Legiones profesionales (≈40.000), caballería pesada, magos de batalla del Círculo.',
    resources: ['Grano', 'Acero', 'Moneda imperial', 'Rutas terrestres'],
    diplomacy: { arvandor: 'Fría', ironhold: 'Aliada comercial', drakmor: 'Hostil', liria: 'Tensa', valdoria: 'Señor feudal nominal' },
    conflicts: ['Escaramuzas fronterizas con Drakmor', 'Guerra arancelaria con Liria'],
    goals: ['Reunificar el antiguo imperio', 'Asegurar la sucesión de Valdoria a su favor'],
    secret: 'La canciller Moss planea casar a la princesa Aelis con un sobrino del emperador y tiene un agente en la corte de Aldoria.',
  },
  {
    id: 'arvandor', name: 'Reino Élfico de Arvandor', territories: ['Bosque de Elarion', 'Ciudad de Arvandor'],
    government: 'Monarquía electiva y Consejo de Hojas Ancianas.', leaders: ['Reina Ithilwen', 'Anciano Caelor'],
    army: 'Arqueros y guardabosques (≈6.000), magos naturales, alianza con cortes feéricas.',
    resources: ['Madera viva', 'Hierbas raras', 'Conocimiento antiguo'],
    diplomacy: { valtherion: 'Fría', ironhold: 'Rencor histórico', drakmor: 'Neutral', liria: 'Cordial' },
    conflicts: ['Disputa por Silvaran con Valdoria', 'Tala ilegal en Elarion'],
    goals: ['Mantener el aislamiento', 'Recuperar las reliquias de Silvaran', 'Vigilar el despertar Vhal'],
    secret: 'Arvandor está construida sobre una ciudad Vhal y el Consejo sabe que "algo" bajo sus raíces empezó a vibrar en 409 D.F.',
  },
  {
    id: 'ironhold', name: 'Ciudades Enanas de Ironhold', territories: ['Ironhold', 'Kar-Dum (federada)', 'Montañas de Drakhar'],
    government: 'Consejo de Clanes con un Gran Thane elegido cada 50 años.', leaders: ['Gran Thane Durgan Pechohierro'],
    army: 'Infantería pesada (≈12.000), ingenieros de asedio.',
    resources: ['Hierro', 'Mithral escaso', 'Gemas', 'Ingeniería'],
    diplomacy: { valtherion: 'Aliada comercial', arvandor: 'Rencor', drakmor: 'Respeto pragmático', liria: 'Comercial' },
    conflicts: ['Galerías perdidas', 'Competencia con la Liga Mercantil'],
    goals: ['Recuperar galerías cerradas', 'Controlar el precio del hierro'],
  },
  {
    id: 'drakmor', name: 'Confederación de Drakmor', territories: ['Estepas', 'Gharak-Tor', 'Cumbres Ígneas'],
    government: 'Consejo de Hogueras de los clanes.', leaders: ['Gran Voz Mharga Dos-Lunas'],
    army: 'Jinetes de estepa y guerreros de clan (≈20.000 movilizables).',
    resources: ['Caballos', 'Obsidiana', 'Pieles', 'Pacto con dragones'],
    diplomacy: { valtherion: 'Hostil', arvandor: 'Neutral', ironhold: 'Pragmática', liria: 'Comercial creciente' },
    conflicts: ['Frontera con Valtherion', 'Clanes disidentes que rechazan el Pacto de Ceniza'],
    goals: ['Reconocimiento como nación', 'Abrir comercio marítimo vía Meridia'],
  },
  {
    id: 'liria', name: 'Ciudades Libres de Liria', territories: ['Liria', 'Costa de las Velas', 'influencia en Meridia'],
    government: 'República de ciudades con Signoría rotatoria.', leaders: ['Signora Belisa Orven'],
    army: 'Milicias ciudadanas y flota mercante armada; mercenarios.',
    resources: ['Flota', 'Banca', 'Vidrio', 'Libros'],
    diplomacy: { valtherion: 'Tensa', arvandor: 'Cordial', ironhold: 'Comercial', drakmor: 'Comercial creciente' },
    conflicts: ['Aranceles imperiales', 'Piratería en el Estrecho'],
    goals: ['Mantener la independencia', 'Hacer de Meridia un puerto libre'],
  },
];

export const ORGANIZATIONS: Organization[] = [
  {
    id: 'gremio', name: 'Gremio de Aventureros', headquarters: 'Aldoria (Casa del Gremio)',
    description: 'Registra aventureros, publica contratos y media pagos. Neutral en política… en teoría.',
    goals: ['Mantener el monopolio de contratos', 'Acceso a las ruinas Vhal'], ranks: ['Cobre', 'Hierro', 'Plata', 'Oro', 'Platino'],
    services: 'Tablón de contratos, tasación de botín, seguro de rescate.', enemies: ['Hermandad del Velo (competencia en encargos turbios)'],
    secret: 'El maestre del Gremio vende mapas de ruinas a la Liga Mercantil.',
  },
  {
    id: 'circulo', name: 'Círculo Arcano', headquarters: 'Academia de Aldoria y Sareth Vael',
    description: 'Regula el uso de la magia, otorga licencias y forma magos.',
    goals: ['Controlar la magia peligrosa', 'Estudiar las ruinas Vhal en exclusiva'], ranks: ['Aprendiz', 'Iniciado', 'Adepto', 'Maestro', 'Archimago'],
    services: 'Licencias, identificación de objetos, venta de pergaminos.', enemies: ['Nigromantes sin licencia', 'Desveladores'],
    secret: 'El Círculo sabe que Thar-Ven "absorbe" magia arcana y lo ha ocultado al rey.',
  },
  {
    id: 'alba', name: 'Orden del Alba', headquarters: 'Capilla Mayor de Aldoria',
    description: 'Orden militante de Aurelion: caza no muertos y protege caminos.',
    goals: ['Erradicar la nigromancia', 'Proteger a los débiles', 'Influir en la corte'], ranks: ['Escudero', 'Hermano', 'Caballero', 'Comendador'],
    services: 'Curación en templo, escolta, bendiciones.', enemies: ['Nigromantes', 'Los Retenidos'],
    secret: 'Una facción interna simpatiza con los Ardientes y quiere "purificar" Silvaran.',
  },
  {
    id: 'velo', name: 'Hermandad del Velo', headquarters: 'Desconocida (células en Meridia y Aldoria)',
    description: 'Red de ladrones, informantes y contrabandistas con un código propio.',
    goals: ['Comerciar con secretos', 'Proteger a sus miembros', 'Debilitar a la Liga Mercantil'], ranks: ['Sombra', 'Mano', 'Velo', 'Silencio'],
    services: 'Información, falsificación, contrabando.', enemies: ['Liga Mercantil', 'Guardia real'],
    secret: 'El "Silencio" que dirige la Hermandad en Valdoria es Nessa Tallow, tabernera en Ravenbrook.',
  },
  {
    id: 'liga', name: 'Liga Mercantil', headquarters: 'Lonja de Meridia',
    description: 'Asociación de casas comerciales que controla puertos y rutas de caravanas.',
    goals: ['Monopolios comerciales', 'Influir en la sucesión de Valdoria'], ranks: ['Socio menor', 'Factor', 'Consejero', 'Maestre'],
    services: 'Crédito, transporte, compraventa al por mayor.', enemies: ['Hermandad del Velo', 'Ciudades de Liria (a veces)'],
    secret: 'La Liga acapara grano de Ravenbrook para subir el precio aprovechando los pozos amargos.',
  },
];

export const FACTION_IDS = [...POWERS.map(p => p.id), ...ORGANIZATIONS.map(o => o.id), 'valdoria'];
export const factionName = (id: string) =>
  POWERS.find(p => p.id === id)?.name ?? ORGANIZATIONS.find(o => o.id === id)?.name ?? (id === 'valdoria' ? 'Corona de Valdoria' : id);
