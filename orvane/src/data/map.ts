// El mapa completo de las Tierras Amuralladas: lugares a los que se puede viajar y las rutas que los unen.
// Las coordenadas están en el mismo lienzo que las regiones de data/world.ts (1000 × 700).
import type { SendaId } from './sendas';

export type LocationKind = 'ciudad' | 'aldea' | 'puerto' | 'fortaleza' | 'ruina' | 'salvaje' | 'santuario';
export type Service = 'posada' | 'mercado' | 'sanador' | 'herrero' | 'biblioteca' | 'arena' | 'barco';

export interface MapLocation {
  id: string; region: string; name: string; kind: LocationKind;
  at: [number, number];
  desc: string;
  /** 1 seguro … 5 mortal: probabilidad de encuentros al llegar y dureza de lo que vive allí. */
  danger: 1 | 2 | 3 | 4 | 5;
  /** Se ve en el mapa aunque no hayas estado en la región. */
  public?: boolean;
  services: Service[];
  /** Sendas que alguien de aquí puede enseñarte (la práctica rinde el doble). */
  trains: SendaId[];
}

export const LOCATIONS: MapLocation[] = [
  // Hjaldmark
  { id: 'skarvik', region: 'hjaldmark', name: 'Skarvik', kind: 'puerto', at: [520, 128], danger: 2, public: true, services: ['posada', 'mercado', 'herrero', 'barco'], trains: ['armas'],
    desc: 'El puerto del Jarl: drakkares, casas largas de turba, un mercado de pieles y ámbar y una sala de hidromiel donde se cierran tratos con sangre.' },
  { id: 'campamento-cuervo', region: 'hjaldmark', name: 'Campamento del Cuervo', kind: 'fortaleza', at: [430, 190], danger: 2, services: ['herrero'], trains: ['armas'],
    desc: 'Empalizada, tiendas de cuero y un estandarte con un cuervo blanco. La Compañía del Cuervo vende su acero a quien pague.' },
  { id: 'fuerte-ketil', region: 'hjaldmark', name: 'Fuerte de Ketil', kind: 'fortaleza', at: [620, 172], danger: 3, services: ['posada'], trains: [],
    desc: 'Granjas de siervos de deuda alrededor de un fuerte de piedra. Aquí se paga lo que debieron tus padres.' },
  { id: 'santuario-hvit', region: 'hjaldmark', name: 'Santuario del Hvit', kind: 'santuario', at: [720, 140], danger: 2, services: ['sanador'], trains: ['bestias', 'aliento'],
    desc: 'Piedras talladas junto a la fuente del río Hvit. El godi enseña a hablar con los cuervos y a escuchar el Aliento.' },
  { id: 'borde-niebla-norte', region: 'hjaldmark', name: 'El Borde Blanco', kind: 'salvaje', at: [360, 108], danger: 5, services: [], trains: [],
    desc: 'Donde el hielo se encuentra con la Niebla. Serpientes pálidas, barcos varados y silencio.' },
  // Vaskar
  { id: 'brasaforja', region: 'vaskar', name: 'Brasaforja', kind: 'ciudad', at: [262, 250], danger: 2, public: true, services: ['posada', 'mercado', 'herrero', 'sanador'], trains: ['trazado', 'medicina'],
    desc: 'La ciudad del Gremio de Artífices: muralla de ladrillo negro, cien hornos, talleres y contratos. Aquí se cura con ciencia y se fabrica lo imposible.' },
  { id: 'ruinas-alba', region: 'vaskar', name: 'Ruinas de la Orden del Alba', kind: 'ruina', at: [170, 300], danger: 4, services: [], trains: ['aliento'],
    desc: 'Torres caídas de una de las Nueve Órdenes. Centinelas de estelita todavía patrullan y los Ecos susurran entre las piedras.' },
  { id: 'claro-ciervos', region: 'vaskar', name: 'El Claro de los Ciervos', kind: 'salvaje', at: [150, 368], danger: 3, services: [], trains: ['bestias'],
    desc: 'Donde cayó un fragmento del Anillo. La hierba brilla de noche y a veces aparece un ciervo de cornamenta luminosa.' },
  { id: 'campamento-tormenteros', region: 'vaskar', name: 'Campamento de los Tormenteros', kind: 'aldea', at: [210, 428], danger: 3, services: ['posada', 'sanador'], trains: ['bestias', 'medicina'],
    desc: 'Nómadas que viven entre tormenta y tormenta, con tiendas que se desmontan en minutos y plantas que solo crecen bajo tierra.' },
  // Mirr
  { id: 'puerta-silencio', region: 'mirr', name: 'La Puerta del Silencio', kind: 'santuario', at: [420, 250], danger: 3, services: ['biblioteca'], trains: ['trazado'],
    desc: 'Un arco de piedra en el límite de Mirr. Detrás, gente de piedra hasta donde alcanza la vista. Alguien deja velas encendidas cada noche.' },
  { id: 'valdren', region: 'mirr', name: 'Valdren', kind: 'ruina', at: [340, 340], danger: 3, services: [], trains: ['medicina'],
    desc: 'Una ciudad entera de piedra: el mercado detenido a media mañana, la escuela, el taller de un alquimista.' },
  { id: 'cantera-lagrimas', region: 'mirr', name: 'La Cantera de las Lágrimas', kind: 'salvaje', at: [306, 276], danger: 4, services: [], trains: [],
    desc: 'Una cantera donde las estatuas lloran. Los carroñeros vienen a llevarse las pequeñas para venderlas en Aurelia.' },
  // Aurelia
  { id: 'aurelia', region: 'aurelia', name: 'Aurelia', kind: 'ciudad', at: [536, 312], danger: 1, public: true, services: ['posada', 'mercado', 'herrero', 'sanador', 'biblioteca', 'arena'], trains: ['armas', 'trazado'],
    desc: 'La capital: anillos de mármol, las estatuas de los Doce Anillos, guardias en cada esquina y espejos-eco que retransmiten las noticias.' },
  { id: 'los-bajos', region: 'aurelia', name: 'Los Bajos', kind: 'ciudad', at: [498, 350], danger: 3, services: ['posada', 'mercado', 'sanador'], trains: ['sombra', 'medicina'],
    desc: 'Los barrios sin sol bajo la capital: refugiados de Ishmer, túneles, papeles falsos y gente que no pregunta.' },
  { id: 'crater', region: 'aurelia', name: 'El Cráter de Estelita', kind: 'ruina', at: [596, 250], danger: 4, services: [], trains: [],
    desc: 'La arena de los Juegos de la Ascensión: un cráter enorme con gradas talladas. Fuera de los Juegos, vigilado y cerrado.' },
  { id: 'muelles-hvit', region: 'aurelia', name: 'Los Muelles del Hvit', kind: 'puerto', at: [470, 236], danger: 2, services: ['posada', 'mercado', 'barco'], trains: [],
    desc: 'El puerto fluvial de la capital: grúas, aduanas, barcazas que bajan del norte.' },
  { id: 'valle-doce', region: 'aurelia', name: 'El Valle de los Doce', kind: 'aldea', at: [598, 392], danger: 1, services: ['posada', 'sanador'], trains: ['medicina'],
    desc: 'Granjas y molinos que alimentan la capital. En el hospicio del Cuenco curan a quien llegue, sin preguntar.' },
  // Kirasame
  { id: 'tsuyuno', region: 'kirasame', name: 'Tsuyuno', kind: 'aldea', at: [790, 330], danger: 3, services: ['posada', 'sanador'], trains: ['bestias'],
    desc: 'Aldea de té en la ladera, bajo la lluvia eterna. Cada puerta tiene un farol de estelita que nunca se apaga de noche.' },
  { id: 'amagiri', region: 'kirasame', name: 'Amagiri', kind: 'ciudad', at: [702, 380], danger: 2, public: true, services: ['posada', 'mercado', 'herrero', 'arena'], trains: ['armas', 'bestias'],
    desc: 'Ciudad amurallada de tejados negros. Aquí está el puesto de la Orden de los Vigías y se celebra cada año el Examen.' },
  { id: 'paso-grullas', region: 'kirasame', name: 'El Paso de las Grullas', kind: 'salvaje', at: [744, 296], danger: 4, services: [], trains: [],
    desc: 'Un desfiladero con un puente colgante sobre un río crecido. De noche, los Huecos bajan de las rocas.' },
  { id: 'kuroyama', region: 'kirasame', name: 'Bosque de Kuroyama', kind: 'salvaje', at: [764, 432], danger: 3, services: ['posada'], trains: ['bestias', 'sombra'],
    desc: 'Bambú, niebla y un pueblo de leñadores con una posada de baños calientes. Zorros de lluvia y lobos cenicientos.' },
  { id: 'muro-este', region: 'kirasame', name: 'El Muro Este', kind: 'fortaleza', at: [852, 236], danger: 5, services: [], trains: [],
    desc: 'Una fortaleza imperial en el borde de la Niebla. Oficialmente, un puesto de vigilancia. Nadie que entra en él vuelve a escribir.' },
  // Ishmer
  { id: 'ishmer-vieja', region: 'ishmer', name: 'Ishmer la Vieja', kind: 'ruina', at: [352, 468], danger: 4, services: [], trains: ['aliento'],
    desc: 'La ciudad quemada en la Purga: calles de ceniza, campanas fundidas y huellas de manos en las paredes.' },
  { id: 'cenizal', region: 'ishmer', name: 'El Cenizal', kind: 'fortaleza', at: [298, 514], danger: 3, services: ['posada', 'sanador', 'herrero'], trains: ['sombra', 'aliento'],
    desc: 'El refugio de la Hermandad de la Ceniza: una ciudad excavada bajo un campo de ceniza, con armas, mapas y rabia.' },
  { id: 'paso-desertores', region: 'ishmer', name: 'El Paso de los Desertores', kind: 'salvaje', at: [432, 420], danger: 3, services: [], trains: ['sombra'],
    desc: 'Un paso entre colinas grises por donde huyen los que no tienen papeles. Contrabandistas y patrullas imperiales.' },
  // Vael
  { id: 'academia', region: 'vael', name: 'La Academia de Vael', kind: 'ciudad', at: [578, 492], danger: 1, public: true, services: ['biblioteca', 'sanador', 'arena'], trains: ['trazado', 'aliento', 'medicina'],
    desc: 'El castillo-universidad sobre los restos de un dios caído: cuatro Casas, una biblioteca con secciones que no salen en los planos.' },
  { id: 'puerto-vael', region: 'vael', name: 'El puerto de Vael', kind: 'puerto', at: [552, 516], danger: 1, services: ['posada', 'mercado', 'barco'], trains: [],
    desc: 'Un pueblo de pescadores y libreros a los pies de la Academia. Los barcos llegan cada tres días.' },
  // Mil Velas
  { id: 'brecha', region: 'velas', name: 'Brecha', kind: 'puerto', at: [560, 606], danger: 3, public: true, services: ['posada', 'mercado', 'herrero', 'arena', 'barco'], trains: ['armas', 'sombra'],
    desc: 'La isla de la Torre del Desafío: cien pisos de combates uno contra uno, apuestas y fama. Huele a brea y a dinero.' },
  { id: 'deriva', region: 'velas', name: 'Deriva, el mercado flotante', kind: 'ciudad', at: [654, 622], danger: 2, services: ['posada', 'mercado', 'sanador', 'barco'], trains: ['sombra', 'medicina'],
    desc: 'Cien barcos atados entre sí. Se compra de todo, también lo que no se debería.' },
  { id: 'templo-flotante', region: 'velas', name: 'El templo flotante', kind: 'santuario', at: [478, 612], danger: 1, services: ['sanador'], trains: ['bestias', 'aliento'],
    desc: 'Un templo sobre balsas donde se celebra el Rito de la Vela para los niños del archipiélago y se bendicen los barcos.' },
  { id: 'faro-fin', region: 'velas', name: 'El Faro del Fin', kind: 'salvaje', at: [748, 598], danger: 5, services: [], trains: [],
    desc: 'El último faro antes de la Niebla. Rayas gigantes planean en la bruma y los barcos que siguen recto no vuelven.' },
];
export const locationById = (id: string) => LOCATIONS.find(l => l.id === id);

/** Rutas: [desde, hasta, días, cómo]. Son de ida y vuelta. */
export const ROUTES: [string, string, number, 'camino' | 'barco'][] = [
  ['skarvik', 'campamento-cuervo', 2, 'camino'], ['skarvik', 'fuerte-ketil', 2, 'camino'], ['fuerte-ketil', 'santuario-hvit', 2, 'camino'],
  ['campamento-cuervo', 'borde-niebla-norte', 2, 'camino'], ['skarvik', 'muelles-hvit', 4, 'barco'], ['campamento-cuervo', 'puerta-silencio', 3, 'camino'],
  ['brasaforja', 'ruinas-alba', 2, 'camino'], ['ruinas-alba', 'claro-ciervos', 1, 'camino'], ['claro-ciervos', 'campamento-tormenteros', 2, 'camino'],
  ['brasaforja', 'cantera-lagrimas', 1, 'camino'], ['campamento-tormenteros', 'cenizal', 3, 'camino'],
  ['puerta-silencio', 'cantera-lagrimas', 2, 'camino'], ['cantera-lagrimas', 'valdren', 1, 'camino'], ['puerta-silencio', 'muelles-hvit', 2, 'camino'],
  ['valdren', 'ishmer-vieja', 3, 'camino'],
  ['aurelia', 'los-bajos', 0, 'camino'], ['aurelia', 'muelles-hvit', 1, 'camino'], ['aurelia', 'crater', 1, 'camino'], ['aurelia', 'valle-doce', 1, 'camino'],
  ['los-bajos', 'paso-desertores', 2, 'camino'], ['valle-doce', 'amagiri', 3, 'camino'], ['crater', 'paso-grullas', 3, 'camino'],
  ['amagiri', 'paso-grullas', 2, 'camino'], ['paso-grullas', 'tsuyuno', 1, 'camino'], ['amagiri', 'kuroyama', 2, 'camino'], ['tsuyuno', 'kuroyama', 2, 'camino'],
  ['paso-grullas', 'muro-este', 2, 'camino'],
  ['paso-desertores', 'ishmer-vieja', 1, 'camino'], ['ishmer-vieja', 'cenizal', 1, 'camino'],
  ['valle-doce', 'puerto-vael', 2, 'barco'], ['puerto-vael', 'academia', 0, 'camino'], ['puerto-vael', 'brecha', 2, 'barco'],
  ['brecha', 'deriva', 1, 'barco'], ['brecha', 'templo-flotante', 1, 'barco'], ['deriva', 'faro-fin', 2, 'barco'], ['kuroyama', 'deriva', 3, 'barco'],
  ['templo-flotante', 'cenizal', 3, 'barco'],
];

export interface Route { to: string; days: number; by: 'camino' | 'barco' }
/** Rutas directas desde un lugar. */
export function routesFrom(id: string): Route[] {
  return ROUTES.flatMap(([a, b, days, by]) => (a === id ? [{ to: b, days, by }] : b === id ? [{ to: a, days, by }] : []));
}

/** Camino más corto (en días) entre dos lugares, con las escalas. Null si no hay. */
export function shortestPath(from: string, to: string): { days: number; stops: string[] } | null {
  if (from === to) return { days: 0, stops: [from] };
  const dist = new Map<string, number>([[from, 0]]); const prev = new Map<string, string>();
  const open = new Set(LOCATIONS.map(l => l.id));
  while (open.size) {
    let cur: string | null = null;
    for (const id of open) if (dist.has(id) && (cur === null || dist.get(id)! < dist.get(cur)!)) cur = id;
    if (cur === null) break;
    open.delete(cur);
    if (cur === to) break;
    // Cada etapa cuesta al menos medio día de verdad: así las rutas de «0 días» no se encadenan gratis.
    for (const r of routesFrom(cur)) { const d = dist.get(cur)! + Math.max(r.days, 0.25); if (d < (dist.get(r.to) ?? Infinity)) { dist.set(r.to, d); prev.set(r.to, cur); } }
  }
  if (!dist.has(to)) return null;
  const stops = [to]; while (stops[0] !== from) stops.unshift(prev.get(stops[0])!);
  const days = stops.slice(1).reduce((n, id, i) => n + (routesFrom(stops[i]).find(r => r.to === id)?.days ?? 0), 0);
  return { days, stops };
}
