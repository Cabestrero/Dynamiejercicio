// ─────────────────────────────────────────────────────────────
// INTERFAZ: VISTA «MUNDO»
// Lo que el mundo piensa de ti y lo que pasa en él: tu reputación
// con cada facción, los sucesos de cada continente y lo que se
// cuenta de ti por los caminos. Solo muestra: las reglas están en
// sistemas/facciones.js y sistemas/sucesos.js.
// ─────────────────────────────────────────────────────────────

import { h } from './dom.js';
import { describirFacciones } from '../sistemas/facciones.js';
import { describirSucesos } from '../sistemas/sucesos.js';
import { gente } from '../sistemas/memoria.js';

export function montarVistaMundo({ contenedor, catalogo: c, juego, eventos, autoguardado }) {
  function dibujar() {
    const estado = juego.leer();
    if (!autoguardado.activo || !estado.jugador) {
      contenedor.replaceChildren(h('h2', {}, 'Mundo'),
        h('p', {}, 'Todavía no hay personaje. ', h('a', { href: '#personaje' }, 'Empieza o continúa una partida'), '.'));
      return;
    }
    const ACTITUD = { enemigo: 'hostil', hostil: 'hostil', neutral: 'neutral', amistoso: 'amigable', aliado: 'leal' };
    const min = -100;
    const facciones = describirFacciones(estado, c).map((f) => {
      const pct = Math.round(((f.valor - min) / (100 - min)) * 100);
      return h('li', { class: `rep-${f.nivel}`, dataset: { faccion: f.id } },
        h('strong', {}, f.nombre), ' · ', h('span', { class: `actitud actitud-${ACTITUD[f.nivel] ?? f.nivel}` }, `${f.nivelNombre} (${f.valor > 0 ? '+' : ''}${f.valor})`),
        h('p', { class: 'nota' }, f.descripcion),
        h('div', { class: 'barra-rep', 'aria-hidden': 'true' }, h('span', { style: `width:${pct}%` })));
    });

    const sucesos = describirSucesos(estado, c);
    const cronica = (estado.cronica ?? []).slice().reverse().slice(0, 20);
    const conocidos = gente(estado).slice(0, 30);

    contenedor.replaceChildren(
      h('header', { class: 'inv-cabecera' }, h('div', {}, h('h2', {}, 'El mundo'),
        h('p', { class: 'nota' }, 'Lo que piensan de ti, lo que pasa en cada continente y lo que se cuenta por los caminos.'))),
      h('div', { class: 'misiones-rejilla' },
        h('section', { class: 'inv-bloque', id: 'facciones' },
          h('h3', {}, 'Reputación'),
          h('ul', { class: 'lista-facciones' }, facciones),
          h('p', { class: 'nota' }, 'Sube cumpliendo encargos y ayudando a la gente; baja si atacas a los suyos o fallas lo prometido. Con buena reputación te tratan mejor y algunos te dejan pasar sin pelear; con muy mala, ni te hablan.')),
        h('section', { class: 'inv-bloque', id: 'sucesos' },
          h('h3', {}, 'Lo que pasa ahora'),
          sucesos.length
            ? h('ul', { class: 'lista-cronica' }, sucesos.map((x) => h('li', { dataset: { suceso: x.id } },
              h('strong', {}, `${x.nombre} en ${x.continenteNombre}`), h('br'), x.descripcion, ' ',
              h('small', {}, x.quedan > 1 ? `(quedan ${x.quedan} días)` : '(último día)'))))
            : h('p', { class: 'nota' }, 'Todo está en calma… por ahora. Cada pocos días pueden pasar cosas en cada continente.'),
          h('h3', {}, 'Lo que se cuenta'),
          cronica.length
            ? h('ul', { class: 'lista-cronica', id: 'cronica' }, cronica.map((n) => h('li', { class: `cronica-${n.tipo}` },
              h('small', {}, `Día ${n.dia} · ${c.continentes[n.continente]?.nombre ?? ''} `), n.texto)))
            : h('p', { class: 'nota' }, 'Aún nadie habla de ti. Lo que hagas (bueno o malo) correrá de boca en boca.')),
        h('section', { class: 'inv-bloque', id: 'conocidos' },
          h('h3', {}, 'Gente que conoces'),
          conocidos.length
            ? h('ul', { class: 'lista-cronica' }, conocidos.map((p) => h('li', { dataset: { conocido: p.id } },
              h('strong', {}, p.nombre), ` ${[p.oficio, p.lugar].filter(Boolean).join(', ')} `,
              h('small', {}, p.primera === p.ultima ? `(día ${p.primera})` : `(días ${p.primera} a ${p.ultima})`),
              p.notas.length ? h('ul', { class: 'notas-conocido' }, p.notas.map((t) => h('li', {}, t))) : null)))
            : h('p', { class: 'nota' }, 'Aún no has hablado con nadie. Quien te conozca se acordará de lo que hiciste con él.'))));
  }

  eventos.escuchar('estado:cambiado', dibujar);
  eventos.escuchar('estado:reemplazado', dibujar);
  eventos.escuchar('guardado:listo', dibujar);
  dibujar();
}
