// ─────────────────────────────────────────────────────────────
// INTERFAZ: VISTA «COMBATE»
// Fuera de combate: estado del personaje y combates de entrenamiento
// (los de verdad salen en el mapa).
// En combate: enemigos según su distancia, acciones del turno y el
// registro con cada tirada. Las reglas están en sistemas/combate.js:
// esta pantalla solo pregunta qué se puede hacer y lo muestra.
// ─────────────────────────────────────────────────────────────

import { vistaAnterior } from './vistas.js';
import { avatar } from './graficos.js';
import { dadoRodante } from './dado.js';
import { h } from './dom.js';
import { calcularFicha } from '../sistemas/personaje.js';
import {
  iniciarCombate, actuar, cerrarCombate, opcionesJugador, turnoActual, defensaEnCombate, ESTADOS,
} from '../sistemas/combate.js';
import { habilidadesDe, usosMaximos, usosRestantes, progresoNivel, descansar } from '../sistemas/progreso.js';

/** Un dado dibujado: forma según sus caras, dorado si es 20 natural, rojo si es 1. */
export function dibujarDado(d, { grande = false } = {}) {
  const clases = ['dado', `d${d.c}`];
  if (grande) clases.push('grande');
  if (d.c === 20 && d.v === 20) clases.push('critico');
  if (d.c === 20 && d.v === 1) clases.push('pifia');
  if (d.x) clases.push('descartado');
  return h('span', { class: clases.join(' '), title: `d${d.c}: ${d.v}${d.x ? ' (no cuenta)' : ''}` }, h('b', {}, String(d.v)));
}

const NOMBRE_RESULTADO = { victoria: '¡Victoria!', derrota: 'Derrota', huida: 'Has escapado' };

export function montarVistaCombate({ contenedor, catalogo: c, juego, eventos, autoguardado }) {
  let seleccion = null;
  let aviso = { texto: '', clase: '' };
  let lineasVistas = 0; // para saber qué tiradas son nuevas y animarlas
  let practicaAbierta = false;

  function hacer(descripcion, fn) {
    try {
      const r = juego.cambiar(descripcion, fn);
      aviso = typeof r === 'string' ? { texto: r, clase: 'bien' } : { texto: '', clase: '' };
    } catch (error) {
      aviso = { texto: error.message, clase: 'mal' };
    }
    dibujar();
  }

  const barra = (actual, maximo, clase = '') => h('div', { class: `barra ${clase}` },
    h('i', { style: `width:${Math.max(0, Math.min(100, (100 * actual) / Math.max(1, maximo)))}%` }));

  const chipsEstados = (l) => (l.estados.length
    ? h('ul', { class: 'chips' }, l.estados.map((e) => h('li', { title: ESTADOS[e.id]?.descripcion ?? '' },
      ESTADOS[e.id]?.nombre ?? e.id, e.rondas ? ` (${e.rondas})` : '')))
    : null);

  // ── Fuera de combate ─────────────────────────────────────────
  function dibujarPreparacion(estado) {
    const j = estado.jugador;
    const f = calcularFicha(j, c);
    const p = progresoNivel(j, c);
    const habilidades = habilidadesDe(j, c);
    const enMundo = Boolean(estado.mundo.continente);
    const cansado = j.pv < f.pvMax.valor || habilidades.some((x) => usosRestantes(j, x) !== usosMaximos(x, j.nivel));

    const panel = h('section', { class: 'inv-bloque combate-estado' },
      h('h3', { class: 'con-avatar' }, avatar(j, c, { tam: 48 }), `${j.nombre} · nivel ${j.nivel}`),
      h('div', { class: 'medidor', dataset: { dato: 'pv' } },
        h('span', {}, 'Vida'), h('b', {}, `${j.pv} / ${f.pvMax.valor}`), barra(j.pv, f.pvMax.valor, 'vida')),
      h('div', { class: 'medidor', dataset: { dato: 'xp' } },
        h('span', {}, 'Experiencia'),
        h('b', {}, p.maximo ? `${p.actual} (nivel máximo)` : `${p.actual} / ${p.hasta}`),
        p.maximo ? null : barra(p.actual - p.desde, p.hasta - p.desde, 'xp')),
      h('h4', {}, 'Habilidades de combate'),
      h('ul', { class: 'habilidades' }, habilidades.map((x) => {
        const quedan = usosRestantes(j, x);
        return h('li', { dataset: { habilidad: x.id } },
          h('strong', {}, x.nombre), ' ',
          h('span', { class: 'usos' }, quedan === null ? 'a voluntad' : `${quedan} / ${usosMaximos(x, j.nivel)} usos`),
          h('span', { class: 'coste' }, x.coste === 'adicional' ? ' · acción adicional' : ''),
          h('p', {}, x.descripcion));
      })),
      enMundo
        ? h('p', { class: 'nota', id: 'nota-descanso' }, cansado
          ? 'Para recuperarte, descansa en el mapa: en una posada, en un santuario o acampando.'
          : 'Estás descansado.')
        : h('div', { class: 'acciones' },
          h('button', {
            type: 'button', id: 'descansar', disabled: !cansado,
            onclick: () => hacer('Descansar', (b) => descansar(b, c)),
          }, `Descansar ${c.reglas.descanso.horas} horas`),
          h('span', { class: 'nota' }, cansado ? 'Recupera toda la vida y los usos de las habilidades.' : 'Estás descansado.')));

    const tarjetas = c.ordenEncuentros.map((id) => {
      const e = c.encuentros[id];
      const [min, max] = e.nivel;
      const dificultad = j.nivel > max ? ['facil', 'Fácil'] : j.nivel >= min ? ['adecuado', 'Adecuado'] : j.nivel >= min - 1 ? ['peligroso', 'Peligroso'] : ['mortal', 'Mortal'];
      const xp = e.enemigos.reduce((s, g) => s + c.enemigos[g.id].xp * g.cantidad, 0);
      return h('li', { class: `encuentro dificultad-${dificultad[0]}`, dataset: { encuentro: id } },
        h('div', { class: 'encuentro-cabecera' },
          h('strong', {}, e.nombre),
          h('span', { class: 'etiqueta-dificultad' }, dificultad[1])),
        h('p', { class: 'nota' }, `Niveles ${min === max ? min : `${min}–${max}`} · ${xp} de experiencia`),
        h('p', {}, e.descripcion),
        h('p', { class: 'enemigos-lista' }, e.enemigos.map((g) => `${g.cantidad} × ${c.enemigos[g.id].nombre}`).join(', ')),
        h('button', {
          type: 'button', class: 'principal', dataset: { luchar: id },
          onclick: () => { seleccion = null; hacer(`Entrenamiento: ${e.nombre}`, (b, azar) => iniciarCombate(b, id, azar, c, { origen: 'practica' })); },
        }, 'Entrenar'));
    });

    contenedor.replaceChildren(...[
      h('header', { class: 'inv-cabecera' }, h('h2', {}, 'Combate')),
      h('p', { class: 'nota' }, 'Los combates de verdad ocurren al viajar por el ', h('a', { href: '#aventura' }, 'aventura'),
        ' y al explorar ruinas y mazmorras. Perder no es la muerte: despiertas horas después con 1 PV y algo menos de oro.'),
      h('p', { class: `mensaje ${aviso.clase}`, role: 'status', id: 'mensaje-combate' }, aviso.texto),
      j.pv < f.pvMax.valor / 2 ? h('p', { class: 'mensaje mal' }, 'Estás malherido: conviene descansar antes de luchar.') : null,
      h('div', { class: 'preparacion' },
        panel,
        h('section', { class: 'inv-bloque' },
          h('details', { class: 'practica', id: 'practica', open: practicaAbierta, ontoggle: (ev) => { practicaAbierta = ev.target.open; } },
            h('summary', {}, 'Entrenamiento'),
            h('p', { class: 'nota' }, 'Combates de práctica contra cualquier encuentro del juego. No dan experiencia ni botín, y perder no tiene consecuencias.'),
            h('ul', { class: 'encuentros' }, tarjetas)))),
    ].filter(Boolean));
  }

  // ── En combate ───────────────────────────────────────────────
  function dibujarCombate(estado) {
    const k = estado.combate;
    const j = estado.jugador;
    const f = calcularFicha(j, c);
    const turno = turnoActual(estado);
    const enemigos = Object.values(k.luchadores).filter((l) => l.bando === 'enemigo');
    const vivos = enemigos.filter((l) => !l.fuera);
    if (!vivos.some((l) => l.id === seleccion)) {
      seleccion = (vivos.find((l) => l.distancia === 'cuerpo') ?? vivos[0])?.id ?? null;
    }

    const tarjetaEnemigo = (l) => {
      const base = c.enemigos[l.base];
      return h('li', {},
        h('button', {
          type: 'button', class: `enemigo${l.fuera ? ' fuera' : ''}${turno === l.id ? ' activo' : ''}`,
          dataset: { enemigo: l.id }, 'aria-pressed': String(l.id === seleccion), disabled: Boolean(l.fuera),
          onclick: () => { seleccion = l.id; dibujar(); },
        },
        h('span', { class: 'enemigo-nombre' }, l.nombre, base.jefe ? h('span', { class: 'insignia jefe' }, 'Jefe') : null),
        l.fuera
          ? h('span', { class: 'nota' }, l.fuera === 'muerto' ? 'Caído' : 'Ha huido')
          : [
            h('span', { class: 'enemigo-datos' }, `PV ${l.pv} / ${l.pvMax} · Defensa ${base.defensa}`),
            barra(l.pv, l.pvMax, 'enemiga'),
            chipsEstados(l),
          ]));
    };

    const zona = (titulo, lista, clase) => h('section', { class: `zona ${clase}` },
      h('h4', {}, titulo),
      lista.length ? h('ul', { class: 'enemigos' }, lista.map(tarjetaEnemigo)) : h('p', { class: 'nota' }, 'Nadie'));

    const yo = k.luchadores.jugador;
    const r = k.recursos;
    const tarjetaJugador = h('section', { class: `zona tu${turno === 'jugador' ? ' activo' : ''}` },
      h('h4', {}, 'Tú'),
      h('div', { class: 'jugador-combate' },
        h('strong', { class: 'con-avatar' }, avatar(j, c, { tam: 44 }), j.nombre),
        h('span', { class: 'enemigo-datos', dataset: { dato: 'pv-combate' } }, `PV ${j.pv} / ${f.pvMax.valor} · Defensa ${defensaEnCombate(estado, c)}`),
        barra(j.pv, f.pvMax.valor, 'vida'),
        chipsEstados(yo),
        r ? h('ul', { class: 'recursos', 'aria-label': 'Lo que te queda este turno' },
          [['movimiento', 'Movimiento'], ['accion', 'Acción'], ['adicional', 'Adicional']].map(([id, n]) =>
            h('li', { class: r[id] ? 'libre' : 'gastado' }, n))) : null));

    const campo = h('div', { class: 'campo' },
      tarjetaJugador,
      zona('Junto a ti', enemigos.filter((l) => !l.fuera && l.distancia === 'cuerpo'), 'cerca'),
      zona('Lejos', enemigos.filter((l) => !l.fuera && l.distancia === 'lejos'), 'lejos'),
      enemigos.some((l) => l.fuera) ? zona('Fuera de combate', enemigos.filter((l) => l.fuera), 'caidos') : null);

    const orden = h('ol', { class: 'orden', 'aria-label': 'Orden de turnos' }, k.orden.map((id) => {
      const l = k.luchadores[id];
      return h('li', { class: `${id === turno ? 'actual' : ''}${l.fuera ? ' fuera' : ''}` }, `${l.nombre} (${l.iniciativa})`);
    }));

    let panel;
    if (k.resultado) {
      panel = dibujarResultado(k.resultado);
    } else if (turno === 'jugador') {
      const objetivo = seleccion ? k.luchadores[seleccion] : null;
      const todas = opcionesJugador(estado, c).filter((o) => !o.accion.objetivo || o.accion.objetivo === seleccion);
      const boton = (o) => h('button', {
        type: 'button', class: `opcion${o.accion.tipo === 'fin_turno' ? ' principal' : ''}`, disabled: Boolean(o.motivo),
        title: o.motivo ?? o.detalle, dataset: { accion: o.accion.tipo, id: o.accion.id ?? o.accion.uid ?? o.accion.mano ?? '' },
        onclick: () => hacer(o.texto, (b, azar) => { actuar(b, o.accion, azar, c); }),
      }, h('span', {}, o.corto), o.motivo || o.detalle ? h('small', {}, o.motivo ?? o.detalle) : null);
      const grupo = (id, titulo) => {
        const lista = todas.filter((o) => o.grupo === id);
        return lista.length ? h('section', { class: 'grupo-acciones', dataset: { grupo: id } }, h('h4', {}, titulo), h('div', { class: 'botones' }, lista.map(boton))) : null;
      };
      panel = h('section', { class: 'inv-bloque acciones-combate' },
        h('h3', {}, 'Tu turno'),
        h('p', { class: 'objetivo' }, 'Objetivo: ', objetivo ? h('strong', {}, objetivo.nombre) : 'ninguno', h('span', { class: 'nota' }, ' (pulsa un enemigo para cambiarlo)')),
        grupo('movimiento', 'Movimiento'),
        grupo('accion', 'Acción'),
        grupo('adicional', 'Acción adicional'),
        h('div', { class: 'botones fin' }, todas.filter((o) => o.grupo === 'turno').map(boton)));
    } else {
      panel = h('section', { class: 'inv-bloque acciones-combate' }, h('p', { class: 'nota' }, 'Turno de los enemigos…'));
    }

    const registro = h('section', { class: 'inv-bloque registro-combate' },
      h('h3', {}, 'Lo que ha pasado'),
      h('ol', { reversed: true, id: 'registro-combate' },
        k.registro.slice(-80).reverse().map((x) => h('li', { class: x.clase },
          x.dados ? h('span', { class: 'dados-linea' }, x.dados.map((d) => dibujarDado(d))) : null,
          x.texto))));

    // Tirada destacada: la última con dados (si es nueva, se anima).
    if (k.registro.length < lineasVistas) lineasVistas = 0; // combate nuevo
    const nuevas = k.registro.slice(lineasVistas).filter((x) => x.dados);
    const destacada = nuevas.find((x) => x.clase === 'jugador') ?? nuevas.at(-1) ?? [...k.registro].reverse().find((x) => x.dados);
    const esNueva = nuevas.includes(destacada);
    lineasVistas = k.registro.length;
    const tirada = destacada ? h('section', { class: `inv-bloque tirada${esNueva ? ' nueva' : ''}`, id: 'ultima-tirada', 'aria-live': 'polite' },
      h('h3', {}, 'Última tirada'),
      h('div', { class: 'dados-grandes' }, destacada.dados.map((d, i) => (d.c === 20 && !d.x
        ? dadoRodante(d.v, { clave: `combate:${k.nombre}:${k.ronda}:${k.registro.indexOf(destacada)}:${i}:${d.v}`, animar: esNueva, grupo: 'combate', tam: 72 })
        : dibujarDado(d, { grande: d.c === 20 })))),
      h('p', { class: `${destacada.clase} espera-combate` }, destacada.texto)) : null;

    contenedor.replaceChildren(...[
      h('header', { class: 'inv-cabecera' },
        h('h2', {}, k.nombre),
        h('p', { class: 'ronda' }, k.resultado ? 'Combate terminado' : `Ronda ${k.ronda}`)),
      orden,
      aviso.texto ? h('p', { class: `mensaje ${aviso.clase}`, role: 'status', id: 'mensaje-combate' }, aviso.texto) : null,
      campo,
      h('div', { class: 'combate-inferior' }, h('div', { class: 'columna-acciones' }, tirada, panel), registro),
    ].filter(Boolean));
  }

  function dibujarResultado(r) {
    const datos = [];
    if (r.practica) {
      datos.push(h('li', {}, 'Entrenamiento: sin experiencia ni botín, y sin consecuencias.'));
    } else if (r.tipo === 'victoria') {
      if (r.despejado) datos.push(h('li', { class: 'subida' }, `${r.despejado} queda despejado.`));
      datos.push(h('li', {}, `Experiencia: +${r.xp}`));
      if (r.oro) datos.push(h('li', {}, `Oro: +${r.oro}`));
      for (const o of r.objetos) datos.push(h('li', {}, o.tesoro ? 'Tesoro: ' : 'Botín: ', h('span', { class: `rareza-${o.rareza}` }, o.nombre)));
      for (const n of r.niveles) datos.push(h('li', { class: 'subida' }, `¡Subes a nivel ${n}! Más vida, y tus habilidades mejoran.`));
    } else if (r.tipo === 'derrota') {
      datos.push(h('li', {}, `Despiertas ${r.horas} horas después con 1 PV.`));
      if (r.oroPerdido) datos.push(h('li', {}, `Te han quitado ${r.oroPerdido} de oro.`));
    } else {
      datos.push(h('li', {}, 'No ganas experiencia ni botín.'));
    }
    return h('section', { class: `inv-bloque resultado resultado-${r.tipo}`, id: 'resultado-combate' },
      h('h3', {}, NOMBRE_RESULTADO[r.tipo]),
      h('ul', {}, datos),
      h('button', {
        type: 'button', class: 'principal', id: 'cerrar-combate',
        onclick: () => {
          aviso = { texto: '', clase: '' };
          const origen = juego.leer().combate?.origen;
          hacer('Cerrar combate', (b) => { cerrarCombate(b); });
          if (['mapa', 'lugar', 'guardia'].includes(origen)) location.hash = `#${['aventura', 'mapa'].includes(vistaAnterior()) ? vistaAnterior() : 'aventura'}`;
        },
      }, 'Continuar'));
  }

  // ── Dibujo general ───────────────────────────────────────────
  function dibujar() {
    const estado = juego.leer();
    document.querySelector('[data-ir=combate]')?.classList.toggle('en-curso', Boolean(estado.combate && !estado.combate.resultado));
    if (!autoguardado.activo || !estado.jugador) {
      contenedor.replaceChildren(h('div', { class: 'inicio' },
        h('h2', {}, 'Combate'),
        h('p', {}, 'Todavía no hay personaje. ', h('a', { href: '#personaje' }, 'Empieza o continúa una partida'), ' para luchar.')));
      return;
    }
    if (estado.combate) dibujarCombate(estado);
    else dibujarPreparacion(estado);
  }

  eventos.escuchar('estado:reemplazado', () => {
    seleccion = null;
    aviso = { texto: '', clase: '' };
    lineasVistas = juego.leer().combate?.registro.length ?? 0; // al cargar, no animar lo ya pasado
    dibujar();
  });
  eventos.escuchar('estado:cambiado', dibujar);
  dibujar();
}
