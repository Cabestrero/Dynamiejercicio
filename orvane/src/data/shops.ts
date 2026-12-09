// Dinero y tiendas. Una sola moneda: la corona (de cobre, de plata, da igual: se cuentan en coronas).
// Cada lugar tiene las tiendas de sus servicios; algunos lugares tienen además una tienda propia.
import type { GearSlot } from './rarity';

export const COIN = 'coronas';
export const START_MONEY = 20;

export type ShopKind = 'mercado' | 'herrero' | 'sanador' | 'posada' | 'biblioteca' | 'negro' | 'criador';
export interface ShopDef {
  id: string; kind: ShopKind; name: string; text: string;
  /** Rareza más alta que puede tener en venta (0 común … 3 épica). */
  maxTier: number;
  /** Multiplicador de precios del sitio (Aurelia cara, los Bajos barato). */
  markup?: number;
  slots?: (GearSlot | 'invocable')[];
}

/** Tiendas que salen de los servicios de cualquier lugar. */
export const SERVICE_SHOPS: Record<string, Omit<ShopDef, 'id'>> = {
  mercado: { kind: 'mercado', name: 'Mercado', text: 'Puestos de todo un poco. Aquí también te compran lo que no necesitas.', maxTier: 1, slots: ['arma', 'botiquin'] },
  herrero: { kind: 'herrero', name: 'Herrería', text: 'Armas, flechas y reparaciones.', maxTier: 2, slots: ['arma'] },
  sanador: { kind: 'sanador', name: 'Sanador', text: 'Te curan por un precio y venden lo que hace falta para curar a otros.', maxTier: 2, slots: ['botiquin'] },
  posada: { kind: 'posada', name: 'Posada', text: 'Cama, comida caliente y rumores.', maxTier: 0 },
  biblioteca: { kind: 'biblioteca', name: 'Librería', text: 'Tratados, mapas y focos para el Aliento.', maxTier: 1, slots: ['foco'] },
};

/** Tiendas propias de algunos lugares (además de las de sus servicios). */
export const SPECIAL_SHOPS: Record<string, ShopDef[]> = {
  deriva: [{ id: 'deriva-negro', kind: 'negro', name: 'El Mercado Negro', text: 'En la barcaza sin bandera se vende lo que no se puede vender. Caro, raro y sin preguntas.', maxTier: 3, markup: 1.3, slots: ['arma', 'foco', 'botiquin', 'invocable'] }],
  brasaforja: [{ id: 'brasaforja-gremio', kind: 'herrero', name: 'La Forja del Gremio', text: 'La mejor forja de las Tierras: acero de fiordo y vetas de estelita.', maxTier: 3, markup: 1.1, slots: ['arma'] }],
  academia: [{ id: 'academia-tienda', kind: 'biblioteca', name: 'La Tienda de la Academia', text: 'Focos tallados por los maestros de Trazado.', maxTier: 3, slots: ['foco'] }],
  kuroyama: [{ id: 'kuroyama-criador', kind: 'criador', name: 'La cabaña del criador', text: 'Un viejo que cría bestias y vende sellos a quien sabe tratarlas.', maxTier: 1, slots: ['invocable'] }],
  'campamento-tormenteros': [{ id: 'tormenteros-criador', kind: 'criador', name: 'Los corrales de los Tormenteros', text: 'Bestias de las llanuras, domadas a medias.', maxTier: 2, slots: ['invocable'] }],
  'valle-doce': [{ id: 'valle-cuenco', kind: 'sanador', name: 'La botica del Cuenco', text: 'Los del Cuenco venden barato a quien cura.', maxTier: 2, markup: 0.8, slots: ['botiquin'] }],
};

/** Precios relativos de cada lugar (por defecto, 1). */
export const PLACE_MARKUP: Record<string, number> = { aurelia: 1.25, 'los-bajos': 0.8, deriva: 0.9, 'muelles-hvit': 0.9, academia: 1.1 };

/** Precio base del equipo y de los sellos por rareza. */
export const GEAR_PRICE = [12, 45, 140, 380, 900];
export const SUMMON_PRICE = [20, 60, 170, 420, 1000];
/** Lo que te dan por un trofeo de bestia según su rareza. */
export const TROPHY_PRICE = [4, 12, 35, 90, 200];

export interface Good { id: string; name: string; price: number; text: string; kinds: ShopKind[]; arrows?: number }
/** Mercancía corriente: siempre hay. */
export const GOODS: Good[] = [
  { id: 'unguento', name: 'Ungüento de hierbas', price: 8, text: 'En combate: curas 1d6 y se gasta.', kinds: ['mercado', 'sanador', 'negro'] },
  { id: 'flechas', name: 'Flechas (10)', price: 5, text: 'Diez flechas más para el arco.', kinds: ['mercado', 'herrero'], arrows: 10 },
  { id: 'cuerda', name: 'Cuerda de cáñamo', price: 3, text: 'Veinte varas de cuerda buena.', kinds: ['mercado'] },
  { id: 'antorcha', name: 'Antorchas', price: 2, text: 'Para las cuevas y las mazmorras.', kinds: ['mercado', 'posada'] },
  { id: 'capa', name: 'Capa de viaje', price: 10, text: 'Abriga y no deja pasar la lluvia.', kinds: ['mercado'] },
  { id: 'mapa', name: 'Mapa de la región', price: 12, text: 'Caminos y atajos de esta región.', kinds: ['biblioteca', 'mercado'] },
  { id: 'tratado', name: 'Tratado de bestias', price: 15, text: 'Lo que se sabe de las criaturas de las Tierras.', kinds: ['biblioteca', 'criador'] },
  { id: 'ganzuas', name: 'Juego de ganzúas', price: 18, text: 'No preguntes de dónde ha salido.', kinds: ['negro'] },
  { id: 'veneno', name: 'Frasco de veneno', price: 25, text: 'Unas gotas en la hoja.', kinds: ['negro'] },
  { id: 'farol', name: 'Farol de estelita', price: 60, text: 'En combate, una vez: los Huecos retroceden.', kinds: ['negro', 'biblioteca'] },
];

/** Servicios que se pagan en el momento. */
export interface Service { id: string; name: string; price: number; text: string; kinds: ShopKind[] }
export const SERVICES: Service[] = [
  { id: 'dormir', name: 'Dormir en la posada', price: 4, text: 'Pasas la noche: recuperas toda la Vida y el Aliento.', kinds: ['posada'] },
  { id: 'curar', name: 'Que te curen', price: 10, text: 'Recuperas toda la Vida ahora mismo.', kinds: ['sanador'] },
  { id: 'reparar', name: 'Reparar el arma', price: 15, text: 'Quita las grietas del arma.', kinds: ['herrero'] },
];
