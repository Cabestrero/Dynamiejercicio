// ─────────────────────────────────────────────────────────────
// INTERFAZ: BARRA DE ESTADO
// Una franja bajo las pestañas con lo que siempre quieres saber:
// quién eres, tu vida, tu oro, el momento y dónde estás.
// ─────────────────────────────────────────────────────────────

import { avatar } from './graficos.js';
import { h } from './dom.js';
import { calcularFicha } from '../sistemas/personaje.js';
import { describirMomento } from '../sistemas/tiempo.js';
import { lugarActual, mapaActual, esDeNoche } from '../sistemas/mundo.js';

export function montarBarraEstado({ contenedor, catalogo: c, juego, eventos, autoguardado }) {
  function dibujar() {
    const estado = juego.leer();
    const j = estado.jugador;
    contenedor.hidden = !(autoguardado.activo && j);
    if (contenedor.hidden) { contenedor.replaceChildren(); return; }
    const f = calcularFicha(j, c);
    const max = f.pvMax.valor;
    const pct = Math.max(0, Math.min(100, Math.round((j.pv / max) * 100)));
    let donde = 'Sin salir de viaje';
    if (estado.mundo.continente) {
      const l = lugarActual(estado, c);
      const mapa = mapaActual(estado, c);
      const { x, y } = estado.mundo.posicion;
      donde = `${l ? l.nombre : c.terrenos[mapa.terreno[y * mapa.ancho + x]].nombre} · ${c.continentes[mapa.id].nombre}`;
    }
    const noche = estado.mundo.continente && esDeNoche(estado.tiempo, c);
    contenedor.replaceChildren(...[
      avatar(j, c, { tam: 38, clase: 'be-avatar' }),
      h('span', { class: 'be-quien' }, h('strong', {}, j.nombre), ` ${c.razas[j.raza].nombre.toLowerCase()} ${c.clases[j.clase].nombre.toLowerCase()}, nivel ${j.nivel}`),
      h('span', { class: `be-vida${pct <= 35 ? ' baja' : ''}`, title: 'Puntos de vida', dataset: { dato: 'pv-mapa' } },
        h('span', { class: 'be-barra', 'aria-hidden': 'true' }, h('span', { style: `width:${pct}%` })),
        `PV ${j.pv} / ${max}`),
      h('span', { class: 'be-oro' }, `${j.oro} de oro`),
      h('span', { class: 'be-momento', dataset: { dato: 'momento' } }, `${noche ? '☾' : '☀'} ${describirMomento(estado.tiempo)}`),
      h('span', { class: 'be-donde' }, donde),
      estado.combate ? h('a', { href: '#combate', class: 'be-combate' }, '⚔ En combate') : null,
    ].filter(Boolean));
  }
  eventos.escuchar('estado:cambiado', dibujar);
  eventos.escuchar('estado:reemplazado', dibujar);
  eventos.escuchar('guardado:listo', dibujar);
  dibujar();
}
