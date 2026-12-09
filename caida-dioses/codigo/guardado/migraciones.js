// ─────────────────────────────────────────────────────────────
// MIGRACIONES
// Cuando el juego crezca, la forma de la partida cambiará (nuevos
// campos, campos renombrados...). Cada vez que eso pase:
//   1. se sube VERSION_ESTADO en nucleo/estado.js,
//   2. se añade aquí una función que convierte la versión anterior
//      en la nueva.
// Así una partida guardada hace meses sigue cargando: se convierte
// paso a paso (1→2→3...) hasta la versión actual.
// ─────────────────────────────────────────────────────────────

import { VERSION_ESTADO } from '../nucleo/estado.js';

/**
 * Clave = versión de origen. Cada función recibe una copia del estado
 * en esa versión y devuelve el estado en la versión siguiente.
 * Ejemplo para el futuro:
 *   1: (e) => { e.jugador ??= null; e.version = 2; return e; },
 */
export const MIGRACIONES = {};

export function migrar(estado, { hasta = VERSION_ESTADO, migraciones = MIGRACIONES } = {}) {
  if (!estado || !Number.isInteger(estado.version)) {
    throw new Error('La partida no indica su versión: no se puede cargar');
  }
  if (estado.version > hasta) {
    throw new Error(
      `Esta partida es de una versión más nueva del juego (formato v${estado.version}; este juego usa v${hasta}).`,
    );
  }
  let actual = structuredClone(estado);
  const pasos = [];
  while (actual.version < hasta) {
    const desde = actual.version;
    const paso = migraciones[desde];
    if (!paso) throw new Error(`No hay conversión desde el formato v${desde}`);
    actual = paso(actual);
    if (actual?.version !== desde + 1) {
      throw new Error(`La conversión desde v${desde} no dejó la partida en v${desde + 1}`);
    }
    pasos.push(`v${desde} → v${desde + 1}`);
  }
  return { estado: actual, pasos };
}
