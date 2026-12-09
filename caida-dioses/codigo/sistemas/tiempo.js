// ─────────────────────────────────────────────────────────────
// SISTEMA: TIEMPO
// Primer sistema, y modelo para todos los demás: funciones que
// reciben el BORRADOR del estado (dentro de juego.cambiar) y lo
// modifican siguiendo reglas. No dibujan nada ni llaman a la IA.
// En la etapa 5 se ampliará con estaciones, viajes y calendario.
// ─────────────────────────────────────────────────────────────

export const HORAS_DIA = 24;

/** Avanza el reloj. Devuelve cuántos días nuevos han empezado. */
export function avanzarHoras(borrador, horas) {
  if (!Number.isInteger(horas) || horas < 0) {
    throw new Error('avanzarHoras: las horas deben ser un entero positivo');
  }
  const total = borrador.tiempo.hora + horas;
  const diasNuevos = Math.floor(total / HORAS_DIA);
  borrador.tiempo.hora = total % HORAS_DIA;
  borrador.tiempo.dia += diasNuevos;
  return diasNuevos;
}

export function describirMomento({ dia, hora }) {
  const franja =
    hora < 6 ? 'madrugada' : hora < 12 ? 'mañana' : hora < 14 ? 'mediodía' : hora < 20 ? 'tarde' : 'noche';
  return `Día ${dia}, ${String(hora).padStart(2, '0')}:00 (${franja})`;
}
