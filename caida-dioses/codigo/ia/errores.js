// ─────────────────────────────────────────────────────────────
// ERRORES DE LA IA
// Lo que puede fallar al pedirle algo a Claude, explicado para el
// jugador. Lo usan el director (narración) y las conversaciones.
// Nunca se reintenta solo: el jugador decide.
// ─────────────────────────────────────────────────────────────

export const SIN_PERMISO = ['not_granted', 'sampling_disabled', 'not_declared', 'capability_disabled', 'capability_removed'];

/** Traduce un error de la plataforma a un aviso para el jugador. apagar: ya no hay IA en esta sesión. */
export function explicarError(e, {
  accion = 'Narrar', respaldo = 'se narra con plantillas', que = 'narrar', rechazo = 'Claude no ha narrado esta escena: se muestra la versión de plantillas.',
} = {}) {
  const code = e?.code ?? 'upstream_error';
  if (SIN_PERMISO.includes(code)) return { apagar: true, texto: `Claude no tiene permiso para ${que} en esta partida: ${respaldo}.` };
  if (code === 'rate_limited') return { texto: `Claude está ocupado o has llegado a tu límite de uso. Prueba más tarde con «${accion}».` };
  if (code === 'session_expired') return { texto: `Tu sesión de Claude ha caducado: vuelve a entrar y pulsa «${accion}».` };
  if (code === 'refused' || code === 'empty_completion') return { texto: rechazo };
  if (code === 'cancelled') return { texto: '' };
  return { texto: `Falló la conexión con Claude. Puedes reintentarlo con «${accion}».` };
}
