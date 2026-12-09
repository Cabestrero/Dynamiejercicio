// ─────────────────────────────────────────────────────────────
// AYUDANTE PARA CONSTRUIR LA PANTALLA
// h('p', { class: 'nota' }, 'texto', otroElemento)
// El texto SIEMPRE se inserta como texto, nunca como código HTML:
// así un nombre de personaje o una respuesta de la IA no pueden
// romper ni manipular la página.
// ─────────────────────────────────────────────────────────────

export function h(etiqueta, atributos = {}, ...hijos) {
  const el = document.createElement(etiqueta);
  for (const [clave, valor] of Object.entries(atributos ?? {})) {
    if (valor === false || valor === null || valor === undefined) continue;
    if (clave.startsWith('on') && typeof valor === 'function') el.addEventListener(clave.slice(2), valor);
    else if (clave === 'dataset') Object.assign(el.dataset, valor);
    else if (valor === true) el.setAttribute(clave, '');
    else el.setAttribute(clave, String(valor));
  }
  for (const hijo of hijos.flat(Infinity)) {
    if (hijo === null || hijo === undefined || hijo === false) continue;
    el.append(hijo instanceof Node ? hijo : document.createTextNode(String(hijo)));
  }
  return el;
}

/** Botón que pide un segundo clic para confirmar. */
export function botonConfirmar(texto, accion, { clase = 'peligro' } = {}) {
  const b = h('button', { type: 'button', class: clase }, texto);
  b.addEventListener('click', () => {
    if (b.dataset.confirmar) {
      delete b.dataset.confirmar;
      accion();
      return;
    }
    b.dataset.confirmar = '1';
    b.textContent = '¿Seguro? Pulsa otra vez';
    setTimeout(() => {
      if (!b.isConnected || !b.dataset.confirmar) return;
      delete b.dataset.confirmar;
      b.textContent = texto;
    }, 4000);
  });
  return b;
}
