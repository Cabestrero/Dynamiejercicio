// ─────────────────────────────────────────────────────────────
// GESTOR DE LA PARTIDA
// Es la única puerta para cambiar el estado. Cada cambio:
//   1. trabaja sobre una COPIA (borrador),
//   2. si algo falla, la partida queda exactamente como estaba
//      (incluida la suerte: no se "gastan" tiradas),
//   3. si sale bien, sustituye al estado y avisa con un evento.
// La interfaz y la IA nunca modifican el estado directamente.
// ─────────────────────────────────────────────────────────────

import { crearAzar } from './azar.js';
import { clonar, validarEstado } from './estado.js';

/** `trasCambio(borrador)`, si se da, se aplica al final de cada cambio (p. ej. revisar plazos que han vencido). */
export function crearJuego({ estado, eventos, trasCambio = null }) {
  let actual = comprobado(estado);

  return {
    /** Copia del estado para leer. Modificarla no afecta a la partida. */
    leer() {
      return clonar(actual);
    },

    /**
     * Aplica un cambio. `fn(borrador, azar)` modifica el borrador y
     * puede devolver un resultado (p. ej. una tirada).
     */
    cambiar(descripcion, fn) {
      const borrador = clonar(actual);
      const azar = crearAzar(borrador.azar);
      const resultado = fn(borrador, azar);
      trasCambio?.(borrador, azar);
      borrador.meta.cambios += 1;
      actual = comprobado(borrador); // si no es válido, lanza error y no se aplica
      eventos.emitir('estado:cambiado', { descripcion, resultado });
      return resultado;
    },

    /** Sustituye la partida entera (nueva partida o carga). */
    reemplazar(estadoNuevo, motivo = 'nueva partida', extra = {}) {
      actual = comprobado(clonar(estadoNuevo));
      eventos.emitir('estado:reemplazado', { ...extra, motivo, descripcion: motivo });
    },
  };
}

function comprobado(estado) {
  const problemas = validarEstado(estado);
  if (problemas.length) {
    throw new Error('Estado de partida no válido:\n- ' + problemas.join('\n- '));
  }
  return estado;
}
