import { locationById, ROUTES, SECRET_LOCATION_UNLOCKS } from '../data/valdoria';
import type { CampaignState } from '../state/types';

export const KM_PER_DAY = 30;
export const ROAD_SPEED: Record<string, number> = { calzada: 1, camino: 0.85, sendero: 0.7, mar: 1.5 };

export function routesFrom(locationId: string) {
  return ROUTES.filter(r => r.from === locationId || r.to === locationId).map(r => ({ ...r, dest: r.from === locationId ? r.to : r.from }));
}

/** Destinos viajables: conectados y conocidos (al menos por rumor). Los lugares secretos requieren descubrirse. */
export function travelOptions(state: CampaignState) {
  return routesFrom(state.locationId).filter(r => state.discovered[r.dest]).map(r => ({
    ...r, hours: Math.round((r.km / (KM_PER_DAY * ROAD_SPEED[r.road])) * 10 * 10) / 10,
    rations: Math.max(1, Math.ceil(r.km / (KM_PER_DAY * ROAD_SPEED[r.road]))),
  }));
}

export const isSecretLocation = (id: string) => id in SECRET_LOCATION_UNLOCKS;

/** Probabilidad de que el viaje tenga un encuentro: depende del peligro del camino, no aparece "porque sí". */
export function encounterChance(danger: number, night: boolean) { return Math.min(0.6, danger * 0.1 + (night ? 0.1 : 0)); }

export function advanceTime(state: CampaignState, hours: number) {
  const total = state.world.hour + hours;
  state.world.day += Math.floor(total / 24);
  state.world.hour = Math.round((total % 24) * 10) / 10;
}

export const timeLabel = (h: number) => h < 6 ? 'Madrugada' : h < 12 ? 'Mañana' : h < 14 ? 'Mediodía' : h < 20 ? 'Tarde' : 'Noche';
export const locationName = (id: string) => locationById(id)?.name ?? id;
