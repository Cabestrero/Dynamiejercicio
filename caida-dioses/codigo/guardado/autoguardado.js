// ─────────────────────────────────────────────────────────────
// AUTOGUARDADO
// Guarda en la ranura "auto" unos segundos después del último cambio
// (si hay muchos cambios seguidos, una sola escritura) y al ocultar
// la página. Solo se activa cuando el jugador empieza o carga una
// partida: abrir el juego NUNCA pisa el autoguardado anterior.
// ─────────────────────────────────────────────────────────────

import { serializar } from './paquete.js';

export function activarAutoguardado({ juego, eventos, gestor, espera = 4000, ranura = 'auto' }) {
  let activo = false;
  let temporizador = null;
  let ultimaHuella = null;
  let situacion = 'inactivo';

  const cambiarSituacion = (s, detalle = '') => {
    situacion = s;
    eventos.emitir('autoguardado:situacion', { situacion: s, descripcion: detalle || s });
  };

  async function guardarYa() {
    clearTimeout(temporizador);
    temporizador = null;
    if (!activo) return;
    const estado = juego.leer();
    const { huella } = serializar(estado);
    if (huella === ultimaHuella) { cambiarSituacion('al día'); return; } // nada nuevo
    cambiarSituacion('guardando');
    try {
      await gestor.guardar(ranura, estado);
      ultimaHuella = huella;
      cambiarSituacion('al día');
    } catch (error) {
      cambiarSituacion('error', error.message);
    }
  }

  function programar() {
    if (!activo) return;
    clearTimeout(temporizador);
    cambiarSituacion('pendiente');
    temporizador = setTimeout(guardarYa, espera);
  }

  eventos.escuchar('estado:cambiado', programar);
  eventos.escuchar('estado:reemplazado', (datos) => {
    activo = true;
    ultimaHuella = datos.desdeRanura === ranura ? serializar(juego.leer()).huella : null;
    if (ultimaHuella) cambiarSituacion('al día');
    else programar();
  });

  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden' && temporizador) guardarYa();
    });
  }

  return {
    guardarYa,
    get situacion() { return situacion; },
    get activo() { return activo; },
  };
}
