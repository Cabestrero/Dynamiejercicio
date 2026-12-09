// ─────────────────────────────────────────────────────────────
// SISTEMA: TRATO
// Lo que la partida recuerda de cada personaje (actitud, rebajas,
// favores...) y cómo afecta a los precios y a los servicios de un
// lugar. Está aparte de gente.js para que el mundo (posada, mercado,
// barco) pueda consultarlo sin depender de las conversaciones.
//
// Cada personaje se identifica con «<lugar>:<oficio>» (un lugar
// tiene como mucho un personaje de cada oficio).
// ─────────────────────────────────────────────────────────────

import { derivarSemilla, crearAzar } from '../nucleo/azar.js';
import { bonoActitud } from './facciones.js';

export const idPnj = (lugarId, oficio) => `${lugarId}:${oficio}`;

/** Oficio que atiende un servicio (posada → posadero...), o null. */
export function oficioDeServicio(servicio, c) {
  return c.gente.oficios.find((o) => o.servicio === servicio)?.id ?? null;
}

/** Día hasta el que el lugar te cierra sus puertas (sin incluir), o null. */
export function proscritoHasta(estado, lugarId) {
  const h = estado.mundo.lugares[lugarId]?.proscrito;
  return Number.isInteger(h) && h > estado.tiempo.dia ? h : null;
}

const oficioDeId = (pnjId) => pnjId.slice(pnjId.lastIndexOf(':') + 1);

/**
 * Actitud con la que alguien te recibe la primera vez: la de partida,
 * más si es de tu raza, más lo que su facción piensa de ti.
 */
export function actitudInicial(estado, pnjId, raza, c) {
  return c.gente.actitud.inicial + (raza && estado.jugador?.raza === raza ? c.gente.actitud.mismaRaza : 0)
    + (c.facciones ? bonoActitud(estado, oficioDeId(pnjId), c) : 0);
}

/** Actitud de hoy: lo negativo se va olvidando con los días. */
export function actitudActual(estado, pnjId, base, c) {
  const r = estado.gente?.[pnjId];
  if (!r) return base;
  if (r.actitud >= 0) return r.actitud;
  const dias = Math.max(0, estado.tiempo.dia - r.dia);
  return Math.min(0, r.actitud + dias * c.gente.actitud.recuperacionDiaria);
}

export function nivelActitud(actitud, c) {
  const niveles = c.gente.actitud.niveles;
  let elegido = niveles[0];
  for (const n of niveles) if (actitud >= n.desde) elegido = n;
  return elegido;
}

/** Rebaja vigente con ese personaje (0 a 1). */
export function descuentoVigente(estado, pnjId) {
  const d = estado.gente?.[pnjId]?.descuento;
  return d && d.hasta >= estado.tiempo.dia ? d.valor : 0;
}

/** Multiplicador del precio de un servicio en un lugar según cómo te llevas con quien lo atiende. */
export function factorTrato(estado, lugarId, servicio, c) {
  const oficio = oficioDeServicio(servicio, c);
  if (!oficio || !c.gente) return 1;
  const id = idPnj(lugarId, oficio);
  const nivel = nivelActitud(actitudActual(estado, id, actitudInicial(estado, id, null, c), c), c);
  return nivel.precio * (1 - descuentoVigente(estado, id));
}

// ── Quién hay en cada lugar ───────────────────────────────────

/** Oficios presentes en un tipo de lugar. */
export function oficiosDeLugar(tipoLugar, c) {
  return c.gente.oficios.filter((o) => o.lugares.includes(tipoLugar));
}

/** Genera (siempre igual) el personaje de un oficio en un lugar. */
export function generarPnj(semilla, continente, lugar, oficioId, c) {
  const oficio = c.gente.oficios.find((o) => o.id === oficioId);
  if (!oficio || !oficio.lugares.includes(lugar.tipo)) throw new Error(`En ${lugar.nombre} no hay ${oficioId}`);
  const az = crearAzar({ s: derivarSemilla(semilla, `pnj:${lugar.id}:${oficioId}`) });
  const genero = az.siguiente() < 0.5 ? 'f' : 'm';
  const raza = az.elegir(c.gente.razasPorContinente[continente] ?? c.ordenRazas);
  return {
    id: idPnj(lugar.id, oficioId),
    nombre: az.elegir(c.gente.nombres[genero]),
    genero,
    oficio: oficioId,
    oficioNombre: oficio.nombre[genero],
    raza,
    razaNombre: c.razas[raza]?.nombre ?? raza,
    rasgo: az.elegir(c.gente.rasgos),
    lugar: lugar.id,
    lugarNombre: lugar.nombre,
    tipoLugar: lugar.tipo,
  };
}

/** Suma (o resta) actitud a un personaje aunque no hayas hablado nunca con él. */
/** Cambia la actitud de alguien aunque no estés hablando con él. `raza`: la suya, para su actitud de partida. */
export function ajustarTrato(estado, pnjId, delta, c, raza = null) {
  const hoy = estado.tiempo.dia;
  const base = actitudInicial(estado, pnjId, raza, c);
  const r = estado.gente[pnjId] ?? { actitud: base, dia: hoy, charla: 0, regateo: 0, favor: 0, rumores: 0, descuento: null };
  r.actitud = Math.max(-100, Math.min(100, Math.round(actitudActual(estado, pnjId, r.actitud, c) + delta)));
  r.dia = hoy;
  estado.gente[pnjId] = r;
  return r.actitud;
}
