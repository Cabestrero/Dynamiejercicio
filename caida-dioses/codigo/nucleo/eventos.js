// ─────────────────────────────────────────────────────────────
// EVENTOS
// Un "tablón de anuncios" interno. Un sistema anuncia lo que ha
// pasado ("combate:terminado") y quien esté interesado reacciona,
// sin que los sistemas tengan que conocerse entre sí.
//
// Nombres de evento: "área:suceso", en minúsculas.
// Escuchar "*" recibe todos los eventos (útil para el registro).
// ─────────────────────────────────────────────────────────────

export function crearEventos({ alFallar } = {}) {
  const oyentes = new Map(); // nombre → Set de funciones

  function escuchar(nombre, fn) {
    if (typeof fn !== 'function') throw new Error('escuchar: falta la función');
    if (!oyentes.has(nombre)) oyentes.set(nombre, new Set());
    oyentes.get(nombre).add(fn);
    return () => oyentes.get(nombre)?.delete(fn); // para dejar de escuchar
  }

  function emitir(nombre, datos = {}) {
    const avisar = [...(oyentes.get(nombre) ?? []), ...(oyentes.get('*') ?? [])];
    for (const fn of avisar) {
      try {
        fn(datos, nombre);
      } catch (error) {
        // Un oyente que falla no debe romper a los demás.
        if (alFallar) alFallar(error, nombre);
        else console.error(`Error al atender el evento "${nombre}":`, error);
      }
    }
  }

  return { escuchar, emitir };
}
