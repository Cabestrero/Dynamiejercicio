// ─────────────────────────────────────────────────────────────
// VISTAS
// Muestra una sección según el final de la dirección (#personaje,
// #taller). Así cada vista se puede enlazar y el botón Atrás funciona.
// ─────────────────────────────────────────────────────────────

let anterior = null;
/** La última vista de juego antes de la actual (para volver tras un combate). */
export const vistaAnterior = () => anterior;

export function activarVistas({ porDefecto, alCambiar }) {
  const vistas = [...document.querySelectorAll('[data-vista]')];
  const nombres = vistas.map((v) => v.dataset.vista);

  function mostrar() {
    const pedida = location.hash.slice(1);
    const actual = nombres.includes(pedida) ? pedida : porDefecto;
    const previa = document.body.dataset.vista;
    if (previa && previa !== actual && previa !== 'combate') anterior = previa;
    for (const v of vistas) v.hidden = v.dataset.vista !== actual;
    document.body.dataset.vista = actual; // el relato solo se ve en algunas vistas (CSS)
    for (const a of document.querySelectorAll('[data-ir]')) {
      if (a.dataset.ir === actual) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    }
    alCambiar?.(actual);
  }

  window.addEventListener('hashchange', mostrar);
  mostrar();
}
