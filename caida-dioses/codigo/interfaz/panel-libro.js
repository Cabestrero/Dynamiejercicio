// ─────────────────────────────────────────────────────────────
// INTERFAZ: LIBRO DE LA CAMPAÑA
// En el margen de la Aventura: los capítulos de la crónica (los más
// recientes arriba) y los hitos del personaje.
// ─────────────────────────────────────────────────────────────

import { h } from './dom.js';
import { hitosTodos } from '../sistemas/memoria.js';

export function montarPanelLibro({ contenedor, catalogo: c, juego, eventos, autoguardado, cronista }) {
  let abiertos = 4;
  function dibujar() {
    const estado = juego.leer();
    const m = estado.memoria;
    const activo = autoguardado.activo && estado.jugador && estado.mundo.continente;
    contenedor.hidden = !activo;
    if (!activo) { contenedor.replaceChildren(); return; }
    const x = cronista.info();
    const caps = [...m.capitulos].reverse();
    const hitos = hitosTodos(estado, c).slice(-8).reverse();
    const conIA = estado.ajustes.narrador !== 'no';
    contenedor.replaceChildren(...[
      h('h2', {}, 'Libro de la campaña'),
      caps.length
        ? h('div', { class: 'capitulos-libro', id: 'capitulos' }, caps.slice(0, abiertos).map((k) => h('section', { class: 'capitulo-libro', dataset: { capitulo: k.n } },
          h('h3', {}, k.titulo ?? `Capítulo ${k.n}`),
          h('p', { class: 'nota' }, k.desde === k.hasta ? `Día ${k.desde}` : `Días ${k.desde} a ${k.hasta}`),
          h('p', {}, x.ocupado === k.n ? 'Claude está escribiendo este capítulo…' : (k.narracion ?? k.resumen)),
          !k.narracion && k.fuente && conIA && x.ocupado === null
            ? h('button', { type: 'button', class: 'pequeno', onclick: () => cronista.escribir(k.n) }, 'Escribirlo con Claude') : null)))
        : h('p', { class: 'nota' }, 'Cuando la aventura avance, aquí se irán cerrando los capítulos de tu historia. Así Claude recuerda lo que pasó hace mucho.'),
      caps.length > abiertos ? h('button', { type: 'button', class: 'enlace', onclick: () => { abiertos += 6; dibujar(); } }, 'Ver capítulos anteriores') : null,
      x.motivo ? h('p', { class: 'nota aviso-narrador' }, x.motivo) : null,
      hitos.length ? h('h3', {}, 'Hitos') : null,
      hitos.length ? h('ul', { class: 'hitos', id: 'hitos' }, hitos.map((t) => h('li', {}, h('span', { class: 'hito-dia' }, `Día ${t.dia}`), ' ', t.texto))) : null,
    ].filter(Boolean));
  }
  for (const ev of ['estado:cambiado', 'estado:reemplazado', 'cronista:cambio', 'guardado:listo']) eventos.escuchar(ev, dibujar);
  dibujar();
}
