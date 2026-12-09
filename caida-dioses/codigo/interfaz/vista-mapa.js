// ─────────────────────────────────────────────────────────────
// INTERFAZ: VISTA «MAPA»
// Dibuja el continente donde está el personaje con niebla de
// guerra, y ofrece lo que se puede hacer: moverse, viajar, y lo que
// haya en el lugar (posada, mercado, barco, explorar...).
// Las reglas están en sistemas/mundo.js: aquí solo se muestran.
// ─────────────────────────────────────────────────────────────

import { h } from './dom.js';
import { calcularFicha } from '../sistemas/personaje.js';
import { describirMomento } from '../sistemas/tiempo.js';
import { nombreObjeto, baseDe } from '../sistemas/objetos.js';
import { ranuraDe } from '../sistemas/inventario.js';
import {
  entrarEnMundo, mapaActual, descubiertas, lugarEn, describirLugar, mover, viajar, ruta, horasRuta, motivoCasilla,
  distanciaHex, nivelZona, radioVista, esDeNoche, peligroCasilla, precioPosada, descansarEnPosada,
  descansarEnTemplo, acampar, tienda, comprar, vender, precioVenta, viajesEnBarco, zarpar, explorarLugar,
} from '../sistemas/mundo.js';
import { trasMoverse } from '../sistemas/aventura.js';
import { describirSucesos } from '../sistemas/sucesos.js';
import { marcasDelMapa, describirCapitulo, enfrentarJefe } from '../sistemas/misiones.js';

const SVG = 'http://www.w3.org/2000/svg';
const R = 20; // radio del hexágono en el dibujo
const W = Math.sqrt(3) * R;
const PUNTOS = Array.from({ length: 6 }, (_, i) => {
  const a = (Math.PI / 180) * (60 * i - 30);
  return `${(R * Math.cos(a)).toFixed(2)},${(R * Math.sin(a)).toFixed(2)}`;
}).join(' ');

// Direcciones para los botones de movimiento (en el orden de las agujas del reloj).
const RUMBOS = [
  { nombre: 'Noroeste', corto: '↖', d: [[-1, -1], [0, -1]] },
  { nombre: 'Noreste', corto: '↗', d: [[0, -1], [1, -1]] },
  { nombre: 'Oeste', corto: '←', d: [[-1, 0], [-1, 0]] },
  { nombre: 'Este', corto: '→', d: [[1, 0], [1, 0]] },
  { nombre: 'Suroeste', corto: '↙', d: [[-1, 1], [0, 1]] },
  { nombre: 'Sureste', corto: '↘', d: [[0, 1], [1, 1]] },
];

function s(etiqueta, atributos = {}, ...hijos) {
  const el = document.createElementNS(SVG, etiqueta);
  for (const [k, v] of Object.entries(atributos)) if (v !== null && v !== undefined && v !== false) el.setAttribute(k, String(v));
  for (const hijo of hijos.flat()) if (hijo) el.append(hijo instanceof Node ? hijo : document.createTextNode(String(hijo)));
  return el;
}

const centro = (x, y) => [W * (x + 0.5 * (y & 1)) + W / 2, 1.5 * R * y + R];
const textoPeligro = (p) => (p === 0 ? 'ninguno' : p < 0.1 ? 'bajo' : p < 0.17 ? 'medio' : 'alto');

export function montarVistaMapa({ contenedor, catalogo: c, juego, eventos, autoguardado }) {
  let seleccion = null;
  let todo = false;
  let aviso = { texto: '', clase: '' };
  let equipoAbierto = false;

  function hacer(descripcion, fn) {
    try {
      const r = juego.cambiar(descripcion, fn);
      aviso = typeof r === 'string' ? { texto: r, clase: 'bien' } : { texto: '', clase: '' };
    } catch (error) {
      aviso = { texto: error.message, clase: 'mal' };
    }
    if (juego.leer().combate) location.hash = '#combate';
    dibujar();
  }

  // ── El dibujo del mapa ──────────────────────────────────────
  function dibujarSVG(estado, mapa) {
    const vistas = descubiertas(estado, mapa);
    const { x: px, y: py } = estado.mundo.posicion;
    const radio = radioVista(mapa, px, py, c);
    const camino = seleccion ? ruta(estado, seleccion, c) ?? [] : [];
    const enCamino = new Set(camino.map((p) => p.y * mapa.ancho + p.x));
    const capas = { suelo: [], simbolos: [] };
    for (let y = 0; y < mapa.alto; y++) {
      for (let x = 0; x < mapa.ancho; x++) {
        const i = y * mapa.ancho + x;
        const [cx, cy] = centro(x, y);
        const visto = vistas[i] === 1;
        const t = c.terrenos[mapa.terreno[i]];
        const clases = ['hex'];
        if (!visto) clases.push('niebla');
        else if (distanciaHex({ x, y }, { x: px, y: py }) > radio) clases.push('recuerdo');
        if (enCamino.has(i)) clases.push('ruta');
        if (seleccion && seleccion.x === x && seleccion.y === y) clases.push('elegida');
        capas.suelo.push(s('polygon', {
          points: PUNTOS, transform: `translate(${cx.toFixed(1)} ${cy.toFixed(1)})`, class: clases.join(' '),
          fill: visto ? t.color : null, 'data-x': x, 'data-y': y,
        }));
        const l = visto ? lugarEn(mapa, x, y) : null;
        if (l) {
          const d = describirLugar(estado, l, c);
          capas.simbolos.push(s('text', {
            x: cx.toFixed(1), y: (cy + 6).toFixed(1), class: `simbolo${d.despejado ? ' despejado' : ''}${d.visitado ? '' : ' nuevo'}`, 'text-anchor': 'middle',
          }, d.simbolo));
        }
      }
    }
    // Objetivos de misiones: se ven aunque la casilla siga en la niebla.
    for (const m of marcasDelMapa(estado, mapa.id, c)) {
      const [mx, my] = centro(m.x, m.y);
      capas.simbolos.push(s('text', {
        x: (mx + R * 0.45).toFixed(1), y: (my - R * 0.2).toFixed(1), class: `marca marca-${m.tipo}`, 'text-anchor': 'middle',
      }, s('title', {}, m.titulo), '★'));
    }
    const [jx, jy] = centro(px, py);
    const yo = s('g', { class: 'yo', transform: `translate(${jx.toFixed(1)} ${jy.toFixed(1)})` },
      s('circle', { r: R * 0.62, class: 'yo-halo' }), s('circle', { r: R * 0.34, class: 'yo-punto' }));

    const anchoTotal = W * (mapa.ancho + 0.5);
    const altoTotal = 1.5 * R * (mapa.alto - 1) + 2 * R;
    let caja;
    if (todo) caja = [0, 0, anchoTotal, altoTotal];
    else {
      const cw = W * 13; const ch = 1.5 * R * 9 + R;
      caja = [Math.max(0, Math.min(anchoTotal - cw, jx - cw / 2)), Math.max(0, Math.min(altoTotal - ch, jy - ch / 2)), cw, ch];
    }
    const svg = s('svg', {
      viewBox: caja.map((v) => v.toFixed(1)).join(' '), class: `mapa-svg${todo ? ' todo' : ''}`, role: 'img',
      'aria-label': `Mapa de ${mapa.nombre}. Usa los botones de movimiento o la lista de lugares para moverte.`, id: 'mapa-svg',
    }, s('g', {}, capas.suelo), s('g', { class: 'capa-simbolos' }, capas.simbolos), yo);
    svg.addEventListener('click', (ev) => {
      const p = ev.target.closest?.('polygon');
      if (!p) return;
      seleccion = { x: Number(p.dataset.x), y: Number(p.dataset.y) };
      aviso = { texto: '', clase: '' };
      dibujar();
    });
    return svg;
  }

  // ── Paneles ─────────────────────────────────────────────────
  function boton(texto, accion, attrs = {}) {
    return h('button', { type: 'button', ...attrs, onclick: accion }, texto);
  }

  function panelAqui(estado, mapa) {
    const { x, y } = estado.mundo.posicion;
    const t = c.terrenos[mapa.terreno[y * mapa.ancho + x]];
    const l = lugarEn(mapa, x, y);
    const d = l ? describirLugar(estado, l, c) : null;
    const j = estado.jugador;
    const def = c.continentes[mapa.id];
    const partes = [
      h('h3', {}, d ? `${d.simbolo} ${d.nombre}` : t.nombre),
      h('p', { class: 'nota' }, d ? `${d.tipoNombre} · ${t.nombre} · zona de nivel ${nivelZona(mapa, x, y, c)}` : `Zona de nivel ${nivelZona(mapa, x, y, c)} · peligro ${textoPeligro(peligroCasilla(estado, mapa, x, y, c))}`),
      d ? h('p', {}, d.descripcion) : h('p', {}, t.descripcion ?? ''),
    ];
    if (d?.tipo === 'santuario') partes.push(h('p', { class: 'lore' }, def.santuario));
    if (d?.proscrito) {
      partes.push(h('p', { class: 'mensaje mal' }, `La guardia te busca: hasta el día ${d.proscrito} nadie te atenderá aquí. Márchate y vuelve cuando se calmen las cosas.`));
      return h('section', { class: 'inv-bloque aqui', id: 'aqui' }, partes);
    }
    const marcas = marcasAqui(estado, mapa, x, y);
    if (marcas.length) partes.push(h('p', { class: 'marca-nota', id: 'objetivo-aqui' }, marcas.map((m) => `★ ${m.tipo === 'historia' ? 'Historia' : 'Encargo'}: ${m.titulo}`).join(' · ')));
    const cap = describirCapitulo(estado, c);
    const acciones = [];
    if (cap?.puedeEnfrentar) {
      const e = c.encuentros[cap.objetivo.encuentro];
      partes.push(h('p', { class: 'lore' }, `${e.descripcion} Es el final de la historia: si caes, despertarás lejos, pero podrás volver a intentarlo.`));
      acciones.push(boton(`Enfrentarse a ${e.nombre}`, () => hacer(e.nombre, (b, azar) => enfrentarJefe(b, azar, c)), { id: 'enfrentar-jefe', class: 'principal' }));
    }
    if (d?.servicios.includes('posada')) {
      const precio = precioPosada(estado, c);
      acciones.push(boton(`Dormir en la posada (${precio} de oro)`, () => hacer('Posada', (b) => descansarEnPosada(b, c)), { id: 'posada', disabled: j.oro < precio }));
    }
    if (d?.servicios.includes('templo')) acciones.push(boton('Descansar en el santuario', () => hacer('Santuario', (b) => descansarEnTemplo(b, c)), { id: 'templo' }));
    if (!d?.seguro) acciones.push(boton('Acampar (8 h)', () => hacer('Acampar', (b, azar) => acampar(b, azar, c)), { id: 'acampar', title: 'Gratis, pero algo puede encontrarte' }));
    if (d?.explorable) {
      const e = c.encuentros[d.encuentro];
      partes.push(h('p', { class: 'explorar-info' }, d.despejado
        ? 'Ya lo has limpiado. No queda nada de valor.'
        : `Dentro: ${e.nombre} (niveles ${e.nivel[0]}–${e.nivel[1]}). Tesoro: ${c.rarezas[d.tesoro].nombre.toLowerCase()}.`));
      acciones.push(boton(`Explorar ${d.tipoNombre.toLowerCase()}`, () => hacer(`Explorar ${d.nombre}`, (b, azar) => explorarLugar(b, azar, c)),
        { id: 'explorar', class: 'principal', disabled: d.despejado }));
    }
    partes.push(h('div', { class: 'botones' }, acciones));
    if (d?.servicios.includes('mercado')) partes.push(panelMercado(estado));
    if (d?.servicios.includes('barco')) partes.push(panelBarco(estado));
    return h('section', { class: 'inv-bloque aqui', id: 'aqui' }, partes);
  }

  function marcasAqui(estado, mapa, x, y) {
    return marcasDelMapa(estado, mapa.id, c).filter((m) => m.x === x && m.y === y);
  }

  function panelMercado(estado) {
    const j = estado.jugador;
    const lista = tienda(estado, c);
    const fila = (a) => h('li', {},
      h('span', {}, a.nombre), ' ',
      boton(`Comprar · ${a.precio}`, () => hacer(`Comprar ${a.nombre}`, (b) => comprar(b, a.id, c)), { dataset: { comprar: a.id }, disabled: j.oro < a.precio }));
    const basicos = lista.filter((a) => !['arma', 'armadura', 'escudo'].includes(a.tipo));
    const equipo = lista.filter((a) => ['arma', 'armadura', 'escudo'].includes(a.tipo));
    const vendibles = j.inventario.filter((o) => !ranuraDe(j, o.uid));
    return h('details', { class: 'mercado', id: 'mercado', open: true },
      h('summary', {}, 'Mercado'),
      h('h4', {}, 'Comprar'),
      h('ul', { class: 'lista-tienda' }, basicos.map(fila)),
      equipo.length ? h('details', { open: equipoAbierto, ontoggle: (ev) => { equipoAbierto = ev.target.open; } }, h('summary', {}, `Armas y armaduras (${equipo.length})`), h('ul', { class: 'lista-tienda' }, equipo.map(fila))) : null,
      h('h4', {}, 'Vender'),
      vendibles.length
        ? h('ul', { class: 'lista-tienda' }, vendibles.map((o) => h('li', {},
          h('span', { class: `rareza-${o.rareza}` }, nombreObjeto(o, c)), ' ',
          boton(`Vender · ${precioVenta(o, c)}`, () => hacer(`Vender ${baseDe(o, c).nombre}`, (b) => vender(b, o.uid, c)), { dataset: { vender: o.uid } }))))
        : h('p', { class: 'nota' }, 'No llevas nada que vender (lo que tienes puesto no se vende).'));
  }

  function panelBarco(estado) {
    const destinos = viajesEnBarco(estado, c);
    return h('section', { class: 'barco', id: 'barco' },
      h('h4', {}, 'Barcos'),
      h('ul', { class: 'lista-tienda' }, destinos.map((v) => h('li', {},
        h('span', {}, h('strong', {}, v.nombre), ` · ${v.apodo} · niveles ${v.nivel[0]}–${v.nivel[1]} · ${v.dias} días`,
          v.peligroso ? h('span', { class: 'aviso-nivel' }, ' · peligroso para tu nivel') : null),
        ' ',
        boton(`Zarpar · ${v.precio}`, () => hacer(`Barco a ${v.nombre}`, (b) => zarpar(b, v.id, c)), { dataset: { zarpar: v.id }, disabled: Boolean(v.motivo), title: v.motivo ?? '' })))));
  }

  function panelSeleccion(estado, mapa) {
    if (!seleccion) return h('section', { class: 'inv-bloque seleccion' }, h('p', { class: 'nota' }, 'Pulsa una casilla del mapa o un lugar de la lista para ver cómo llegar.'));
    const { x, y } = seleccion;
    const i = y * mapa.ancho + x;
    if (!descubiertas(estado, mapa)[i]) {
      const marcas = marcasAqui(estado, mapa, x, y);
      return h('section', { class: 'inv-bloque seleccion', id: 'seleccion' }, h('h3', {}, 'Tierra sin explorar'),
        marcas.length ? h('p', { class: 'marca-nota' }, marcas.map((m) => `★ ${m.titulo}`).join(' · ')) : null,
        h('p', { class: 'nota' }, 'Acércate para descubrir qué hay.'));
    }
    const t = c.terrenos[mapa.terreno[i]];
    const l = lugarEn(mapa, x, y);
    const d = l ? describirLugar(estado, l, c) : null;
    const pos = estado.mundo.posicion;
    const distancia = distanciaHex(pos, seleccion);
    const partes = [
      h('h3', {}, d ? `${d.simbolo} ${d.nombre}` : t.nombre),
      h('p', { class: 'nota' }, [
        d ? `${d.tipoNombre} · ` : '', t.nombre,
        t.transitable ? ` · ${t.horas} h por casilla · peligro ${textoPeligro(peligroCasilla(estado, mapa, x, y, c))} · nivel ${nivelZona(mapa, x, y, c)}` : '',
        d?.explorable ? (d.despejado ? ' · despejado' : ' · sin explorar') : '',
      ].join('')),
    ];
    const marcas = marcasAqui(estado, mapa, x, y);
    if (marcas.length) partes.push(h('p', { class: 'marca-nota' }, marcas.map((m) => `★ ${m.titulo}`).join(' · ')));
    const motivo = motivoCasilla(mapa, x, y, c);
    if (motivo) partes.push(h('p', { class: 'nota' }, motivo));
    else if (distancia === 0) partes.push(h('p', { class: 'nota' }, 'Estás aquí.'));
    else if (distancia === 1) {
      partes.push(boton(`Moverse aquí (${t.horas} h)`, () => hacer('Moverse', (b, azar) => trasMoverse(b, mover(b, x, y, azar, c), azar, c)), { id: 'ir', class: 'principal' }));
    } else {
      const pasos = ruta(estado, seleccion, c);
      partes.push(pasos
        ? boton(`Viajar aquí · ${pasos.length} casillas, unas ${horasRuta(estado, pasos, c)} h`, () => hacer('Viajar', (b, azar) => trasMoverse(b, viajar(b, seleccion, azar, c), azar, c)), { id: 'ir', class: 'principal' })
        : h('p', { class: 'nota' }, 'No conoces un camino hasta allí.'));
    }
    return h('section', { class: 'inv-bloque seleccion', id: 'seleccion' }, partes);
  }

  function rosa(estado, mapa) {
    const { x, y } = estado.mundo.posicion;
    return h('div', { class: 'rosa', role: 'group', 'aria-label': 'Moverse a una casilla vecina' }, RUMBOS.map((r) => {
      const [dx, dy] = r.d[y & 1];
      const nx = x + dx; const ny = y + dy;
      const motivo = motivoCasilla(mapa, nx, ny, c);
      const t = motivo ? null : c.terrenos[mapa.terreno[ny * mapa.ancho + nx]];
      return h('button', {
        type: 'button', class: 'rumbo', dataset: { rumbo: r.nombre.toLowerCase() }, disabled: Boolean(motivo),
        title: motivo ?? `${r.nombre}: ${t.nombre} (${t.horas} h)`, 'aria-label': `${r.nombre}${t ? `: ${t.nombre}, ${t.horas} horas` : ''}`,
        onclick: () => { seleccion = null; hacer(`Moverse al ${r.nombre.toLowerCase()}`, (b, azar) => trasMoverse(b, mover(b, nx, ny, azar, c), azar, c)); },
      }, r.corto);
    }), h('span', { class: 'centro-rosa', 'aria-hidden': 'true' }));
  }

  function listaLugares(estado, mapa) {
    const vistas = descubiertas(estado, mapa);
    const conocidos = mapa.lugares.filter((l) => vistas[l.y * mapa.ancho + l.x])
      .map((l) => describirLugar(estado, l, c))
      .sort((a, b) => distanciaHex(estado.mundo.posicion, a) - distanciaHex(estado.mundo.posicion, b));
    const marcadas = new Set(marcasDelMapa(estado, mapa.id, c).map((m) => `${m.x},${m.y}`));
    return h('section', { class: 'inv-bloque lugares' },
      h('h3', {}, `Lugares conocidos (${conocidos.length} de ${mapa.lugares.length})`),
      h('ul', { class: 'lista-lugares' }, conocidos.map((d) => h('li', {},
        h('button', {
          type: 'button', dataset: { lugar: d.id }, 'aria-pressed': String(Boolean(seleccion && seleccion.x === d.x && seleccion.y === d.y)),
          onclick: () => { seleccion = { x: d.x, y: d.y }; aviso = { texto: '', clase: '' }; dibujar(); },
        },
        h('span', { class: 'simbolo-lista' }, d.simbolo),
        h('span', {}, h('strong', {}, d.nombre), marcadas.has(`${d.x},${d.y}`) ? h('span', { class: 'marca-lista', title: 'Objetivo de una misión' }, ' ★') : null, h('small', {}, ` ${d.tipoNombre} · nivel ${d.nivel}${d.despejado ? ' · despejado' : d.visitado ? '' : ' · sin visitar'}`)))))));
  }

  function leyenda(mapa) {
    const terrenos = [...new Set(mapa.terreno)].map((id) => c.terrenos[id]);
    return h('details', { class: 'leyenda' },
      h('summary', {}, 'Leyenda'),
      h('ul', {},
        terrenos.map((t) => h('li', {}, h('i', { style: `background:${t.color}` }), t.transitable ? `${t.nombre} · ${t.horas} h` : t.nombre)),
        Object.values(c.tiposLugar).map((t) => h('li', {}, h('b', {}, t.simbolo), t.nombre)),
        h('li', {}, h('b', { class: 'marca-historia' }, '★'), 'Objetivo de la historia'),
        h('li', {}, h('b', { class: 'marca-encargo' }, '★'), 'Objetivo de un encargo')));
  }

  // ── Dibujo general ──────────────────────────────────────────
  function dibujar() {
    const estado = juego.leer();
    if (!autoguardado.activo || !estado.jugador) {
      contenedor.replaceChildren(h('div', { class: 'inicio' },
        h('h2', {}, 'Mapa'),
        h('p', {}, 'Todavía no hay personaje. ', h('a', { href: '#personaje' }, 'Empieza o continúa una partida'), ' para viajar.')));
      return;
    }
    if (!estado.mundo.continente) {
      const def = c.continentes[c.continenteInicial];
      contenedor.replaceChildren(h('div', { class: 'inicio' },
        h('h2', {}, 'El viaje'),
        h('p', {}, `Tu historia empieza en ${def.nombre}, ${def.apodo.toLowerCase()}. ${def.descripcion}`),
        h('p', { class: `mensaje ${aviso.clase}`, role: 'status' }, aviso.texto),
        boton('Empezar el viaje', () => hacer('Empezar el viaje', (b) => entrarEnMundo(b, c)), { id: 'empezar-viaje', class: 'principal' })));
      return;
    }
    const mapa = mapaActual(estado, c);
    if (seleccion && (seleccion.x >= mapa.ancho || seleccion.y >= mapa.alto)) seleccion = null;
    const j = estado.jugador;
    const f = calcularFicha(j, c);
    const def = c.continentes[mapa.id];
    const raciones = j.inventario.filter((o) => o.base === 'raciones').reduce((a, o) => a + (o.cantidad ?? 1), 0);
    const noche = esDeNoche(estado.tiempo, c);

    const cabecera = h('header', { class: 'inv-cabecera mapa-cabecera' },
      h('div', {}, h('h2', {}, `${def.nombre} · ${def.apodo}`), h('p', { class: 'nota' }, `Continente de niveles ${def.nivel[0]}–${def.nivel[1]}. ${def.descripcion}`)),
      h('ul', { class: 'mapa-datos' },
        h('li', { dataset: { dato: 'momento' } }, noche ? '☾ ' : '☀ ', describirMomento(estado.tiempo)),
        h('li', { dataset: { dato: 'pv-mapa' } }, `PV ${j.pv} / ${f.pvMax.valor}`),
        h('li', { dataset: { dato: 'oro' } }, `${j.oro} de oro`),
        h('li', { dataset: { dato: 'raciones' }, class: raciones ? '' : 'falta' }, `${raciones} raciones`)));

    const combate = estado.combate
      ? h('p', { class: 'mensaje mal' }, 'Estás en combate. ', h('a', { href: '#combate' }, 'Volver al combate'))
      : null;

    const sucesos = describirSucesos(estado, c).filter((x) => x.continente === mapa.id);
    contenedor.replaceChildren(...[
      cabecera,
      sucesos.length ? h('div', { class: 'chips-sucesos', id: 'sucesos-mapa' }, sucesos.map((x) => h('span', {
        class: 'chip-suceso', title: x.descripcion,
      }, `${x.nombre} · ${x.quedan > 1 ? `${x.quedan} días` : 'último día'}`))) : null,
      noche ? h('p', { class: 'nota noche' }, 'Es de noche: viajar ahora es más peligroso.') : null,
      j.pv < f.pvMax.valor / 2 ? h('p', { class: 'mensaje mal' }, 'Estás malherido: busca una posada o acampa antes de seguir.') : null,
      combate,
      aviso.texto ? h('p', { class: `mensaje ${aviso.clase}`, role: 'status', id: 'mensaje-mapa' }, aviso.texto) : null,
      h('div', { class: 'mapa-rejilla' },
        h('div', { class: 'mapa-marco' },
          dibujarSVG(estado, mapa),
          h('div', { class: 'mapa-controles' },
            rosa(estado, mapa),
            boton(todo ? 'Ver alrededor' : 'Ver todo el continente', () => { todo = !todo; dibujar(); }, { id: 'ver-todo' })),
          leyenda(mapa)),
        h('div', { class: 'mapa-paneles' }, panelAqui(estado, mapa), panelSeleccion(estado, mapa), listaLugares(estado, mapa))),
    ].filter(Boolean));
  }

  eventos.escuchar('estado:reemplazado', () => { seleccion = null; aviso = { texto: '', clase: '' }; dibujar(); });
  eventos.escuchar('estado:cambiado', dibujar);
  dibujar();
}

