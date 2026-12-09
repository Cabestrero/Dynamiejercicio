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
  const nivel = nivelActitud(actitudActual(estado, id, c.gente.actitud.inicial, c), c);
  return nivel.precio * (1 - descuentoVigente(estado, id));
}
