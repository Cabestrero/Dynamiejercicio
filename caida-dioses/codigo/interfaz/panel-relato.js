// ─────────────────────────────────────────────────────────────
// INTERFAZ: PANEL DEL RELATO
// La columna narrativa: la última escena contada por el director
// (Claude o plantillas) y el diario con las anteriores. Se ve sobre
// el mapa y el combate. El texto de la IA se pone siempre como
// texto, nunca como HTML.
// ─────────────────────────────────────────────────────────────

import { h } from './dom.js';
import { describirMomento } from '../sistemas/tiempo.js';
import { cambiarNarrador } from '../sistemas/relato.js';
import { textoVisible, textoEscena } from '../ia/plantillas.js';
import { sitioEscena } from '../ia/contexto.js';

const MODOS = [['auto', 'Automático'], ['pedir', 'Solo cuando lo pida'], ['no', 'Sin IA (plantillas)']];

export function montarPanelRelato({ contenedor, catalogo: c, juego, eventos, autoguardado, director }) {
  let diarioAbierto = false;

  const cabeceraEscena = (estado, e) => {
    const sitio = sitioEscena(estado, e, c);
    return `${describirMomento({ dia: e.dia, hora: e.hora })}${sitio ? ` · ${sitio.lugar ?? sitio.terreno}` : ''}`;
  };

  function dibujar() {
    const estado = juego.leer();
    if (!autoguardado.activo || !estado.jugador || !estado.relato.length) {
      contenedor.hidden = true;
      contenedor.replaceChildren();
      return;
    }
    contenedor.hidden = false;
    const d = director.info();
    const modo = estado.ajustes.narrador;
    const ultima = estado.relato.at(-1);
    const escribiendo = d.narrando?.id === ultima.id;
    const conIA = modo !== 'no' && d.disponible !== 'no';

    let texto = textoVisible(ultima, c);
    if (escribiendo && d.narrando.texto) texto = d.narrando.texto;
    const autor = ultima.narracion ? 'Claude' : 'plantillas';

    const chip = modo === 'no' ? 'Narrador: plantillas'
      : d.disponible === 'no' ? 'Narrador: plantillas (sin IA)'
        : escribiendo ? 'Claude está escribiendo…' : d.disponible === 'si' ? 'Narrador: Claude' : 'Narrador: Claude (sin comprobar)';

    const botones = [];
    if (escribiendo) {
      botones.push(h('button', { type: 'button', id: 'parar-narracion', onclick: () => director.detener() }, 'Parar'));
    } else if (conIA) {
      botones.push(h('button', {
        type: 'button', id: 'narrar', class: ultima.narracion ? '' : 'principal',
        onclick: () => director.narrar(ultima.id),
      }, ultima.narracion ? 'Narrar de nuevo' : 'Narrar con Claude'));
    }

    const anteriores = estado.relato.slice(0, -1).reverse();
    contenedor.replaceChildren(...[
      h('div', { class: 'relato-cabeza' },
        h('h2', {}, 'Relato'),
        h('span', { class: `chip-narrador${escribiendo ? ' activo' : ''}`, id: 'estado-narrador', role: 'status' }, chip),
        h('label', { class: 'modo-narrador' }, 'Narrador ',
          h('select', {
            id: 'modo-narrador',
            onchange: (ev) => { try { juego.cambiar('Ajustes del narrador', (b) => cambiarNarrador(b, ev.target.value)); } catch { /* sin partida */ } },
          }, MODOS.map(([v, n]) => h('option', { value: v, selected: v === modo }, n))))),
      h('article', { class: `escena${escribiendo ? ' escribiendo' : ''}`, id: 'escena-actual', dataset: { escena: String(ultima.id), autor } },
        h('p', { class: 'escena-cuando' }, cabeceraEscena(estado, ultima)),
        texto.split('\n\n').map((p) => h('p', { class: 'escena-texto' }, p)),
        escribiendo && !d.narrando.texto ? h('p', { class: 'nota' }, 'Claude está pensando la escena…') : null),
      d.motivo ? h('p', { class: 'nota aviso-narrador', id: 'aviso-narrador' }, d.motivo) : null,
      botones.length ? h('div', { class: 'botones' }, botones) : null,
      anteriores.length ? h('details', {
        class: 'diario', id: 'diario', open: diarioAbierto, ontoggle: (ev) => { diarioAbierto = ev.target.open; },
      },
      h('summary', {}, `Diario (${anteriores.length} escenas anteriores)`),
      h('ol', {}, anteriores.map((e) => h('li', { title: e.narracion ? 'Narrado por Claude' : 'Narrado con plantillas' },
        h('p', { class: 'escena-cuando' }, cabeceraEscena(estado, e)),
        h('p', {}, e.narracion ?? textoEscena(e, c)))))) : null,
    ].filter(Boolean));
  }

  eventos.escuchar('estado:cambiado', dibujar);
  eventos.escuchar('estado:reemplazado', dibujar);
  eventos.escuchar('director:cambio', dibujar);
  dibujar();
}
