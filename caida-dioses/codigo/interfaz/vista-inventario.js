// ─────────────────────────────────────────────────────────────
// INTERFAZ: VISTA «INVENTARIO»
// Muestra lo que lleva el personaje y deja equipar, quitar, usar y
// tirar. Las reglas están en sistemas/inventario.js: aquí solo se
// pregunta y se muestra. Cada acción pasa por juego.cambiar(), así
// que se guarda sola y no puede dejar la partida a medias.
// ─────────────────────────────────────────────────────────────

import { icono } from './graficos.js';
import { h, botonConfirmar } from './dom.js';
import { textoDano } from './ficha.js';
import { calcularFicha, problemasPersonaje } from '../sistemas/personaje.js';
import {
  RANURAS, NOMBRE_RANURA, NOMBRE_TIPO, baseDe, nombreObjeto, lineaObjeto, propiedadesDe,
  valorObjeto, pesoObjeto, esEquipable, tieneRasgo, generarObjeto,
} from '../sistemas/objetos.js';
import {
  buscarObjeto, ranuraDe, comprobarEquipar, explicarEquipar, equipar, quitarRanura,
  tirarObjeto, usarObjeto, darEquipoInicial, recibirObjeto,
} from '../sistemas/inventario.js';

const FILTROS = [
  { id: 'todo', nombre: 'Todo', tipos: null },
  { id: 'armas', nombre: 'Armas', tipos: ['arma'] },
  { id: 'defensa', nombre: 'Armaduras y escudos', tipos: ['armadura', 'escudo'] },
  { id: 'accesorios', nombre: 'Accesorios', tipos: ['accesorio'] },
  { id: 'consumibles', nombre: 'Consumibles', tipos: ['consumible'] },
  { id: 'varios', nombre: 'Varios', tipos: ['varios'] },
];

const NOMBRE_RASGO = {
  ligera: 'ligera', sutil: 'sutil (Fuerza o Destreza)', dos_manos: 'a dos manos', pesada: 'pesada',
  arrojadiza: 'arrojadiza', alcance: 'alcance',
};

const ORDEN_TIPO = ['arma', 'armadura', 'escudo', 'accesorio', 'consumible', 'varios'];

const conSigno = (v) => (v >= 0 ? `+${v}` : `−${Math.abs(v)}`);

export function montarVistaInventario({ contenedor, catalogo: c, juego, eventos, autoguardado }) {
  let seleccion = null;
  let filtro = 'todo';
  let herramientasAbiertas = false;
  let aviso = { texto: '', clase: '' };

  const avisar = (texto, clase = 'bien') => { aviso = { texto, clase }; };

  /** Ejecuta una acción sobre el jugador y muestra el resultado o el error. */
  function hacer(descripcion, fn) {
    try {
      const texto = juego.cambiar(descripcion, (b, azar) => {
        if (b.combate && !b.combate.resultado) throw new Error('Estás en combate: usa tus objetos desde la pestaña Combate.');
        return fn(b.jugador, azar, b);
      });
      avisar(typeof texto === 'string' ? texto : `${descripcion}: hecho.`);
    } catch (error) {
      avisar(error.message, 'mal');
    }
    dibujar();
  }

  // ── Comparación antes / después ──────────────────────────────
  function comparar(jugador, cambio) {
    const copia = structuredClone(jugador);
    try { cambio(copia); } catch { return null; }
    const a = calcularFicha(jugador, c);
    const d = calcularFicha(copia, c);
    const dano = (f) => textoDano(f.arma);
    const filas = [
      ['Defensa', a.defensa.valor, d.defensa.valor],
      ['Iniciativa', a.iniciativa.valor, d.iniciativa.valor, true],
      ['Ataque', a.arma.ataque.valor, d.arma.ataque.valor, true],
      ['Daño', dano(a), dano(d)],
      ['PV máximos', a.pvMax.valor, d.pvMax.valor],
      ...c.atributos.lista.map(({ id, abreviatura }) => [abreviatura, a.atributos[id].valor, d.atributos[id].valor]),
    ].filter(([, x, y]) => x !== y);
    const extras = (f) => [...f.arma.extras, ...f.resistencias.map((r) => `resiste ${r}`)].join(', ');
    if (extras(a) !== extras(d)) filas.push(['Efectos', extras(a) || '—', extras(d) || '—']);
    if (!filas.length) return h('p', { class: 'nota' }, 'No cambia ninguna cifra de la ficha.');
    return h('table', { class: 'comparacion' },
      h('thead', {}, h('tr', {}, h('th', {}, ''), h('th', {}, 'Ahora'), h('th', {}, 'Después'))),
      h('tbody', {}, filas.map(([n, x, y, signo]) => {
        const mejor = typeof x === 'number' ? (y > x ? 'sube' : 'baja') : '';
        const ver = (v) => (signo && typeof v === 'number' ? conSigno(v) : String(v));
        return h('tr', {}, h('th', {}, n), h('td', {}, ver(x)), h('td', { class: mejor }, ver(y)));
      })));
  }

  // ── Piezas ───────────────────────────────────────────────────
  function nombreConRareza(inst, extra = {}) {
    return h('span', { class: `rareza-${inst.rareza}`, ...extra }, nombreObjeto(inst, c));
  }

  function dibujarRanuras(jugador) {
    return h('section', { class: 'inv-bloque', 'aria-label': 'Equipo puesto' },
      h('h3', {}, 'Equipo puesto'),
      h('ul', { class: 'ranuras-equipo' }, RANURAS.map((r) => {
        const inst = jugador.equipo[r] ? buscarObjeto(jugador, jugador.equipo[r]) : null;
        return h('li', { dataset: { ranura: r } },
          h('span', { class: 'ranura-nombre' }, NOMBRE_RANURA[r]),
          inst
            ? h('button', { type: 'button', class: 'enlace con-icono', onclick: () => { seleccion = inst.uid; dibujar(); } }, icono(inst, c, { tam: 24 }), nombreConRareza(inst))
            : h('span', { class: 'vacia' }, 'vacía'),
          inst ? h('button', { type: 'button', class: 'pequeno', dataset: { quitar: r }, onclick: () => hacer(`Quitar ${nombreObjeto(inst, c)}`, (j) => { quitarRanura(j, r, c); return `Te quitas ${nombreObjeto(inst, c)}.`; }) }, 'Quitar') : null,
        );
      })));
  }

  function dibujarLista(jugador) {
    const f = FILTROS.find((x) => x.id === filtro);
    const objetos = jugador.inventario
      .filter((o) => !f.tipos || f.tipos.includes(baseDe(o, c).tipo))
      .sort((a, b) => {
        const ta = ORDEN_TIPO.indexOf(baseDe(a, c).tipo) - ORDEN_TIPO.indexOf(baseDe(b, c).tipo);
        if (ta) return ta;
        const ra = c.ordenRarezas.indexOf(b.rareza) - c.ordenRarezas.indexOf(a.rareza);
        return ra || nombreObjeto(a, c).localeCompare(nombreObjeto(b, c), 'es');
      });

    return h('section', { class: 'inv-bloque', 'aria-label': 'Mochila' },
      h('h3', {}, `Mochila (${jugador.inventario.length})`),
      h('div', { class: 'filtros', role: 'group', 'aria-label': 'Filtrar' },
        FILTROS.map((x) => h('button', {
          type: 'button', class: 'pequeno', 'aria-pressed': String(x.id === filtro), dataset: { filtro: x.id },
          onclick: () => { filtro = x.id; dibujar(); },
        }, x.nombre))),
      objetos.length
        ? h('ul', { class: 'lista-objetos' }, objetos.map((o) => {
          const ranura = ranuraDe(jugador, o.uid);
          return h('li', {},
            h('button', {
              type: 'button', class: 'objeto', dataset: { uid: o.uid }, 'aria-current': o.uid === seleccion ? 'true' : null,
              onclick: () => { seleccion = o.uid; dibujar(); },
            },
            icono(o, c, { tam: 30 }),
            nombreConRareza(o, { class: `rareza-${o.rareza} objeto-nombre` }),
            o.cantidad > 1 ? h('span', { class: 'cantidad' }, `×${o.cantidad}`) : null,
            ranura ? h('span', { class: 'insignia' }, 'Equipado') : null,
            h('span', { class: 'objeto-linea' }, lineaObjeto(o, c))));
        }))
        : h('p', { class: 'nota' }, jugador.inventario.length ? 'No hay nada de este tipo.' : 'La mochila está vacía.'));
  }

  function dibujarDetalle(jugador) {
    const inst = seleccion ? buscarObjeto(jugador, seleccion) : null;
    if (!inst) {
      return h('section', { class: 'inv-bloque detalle' },
        h('h3', {}, 'Detalle'),
        h('p', { class: 'nota' }, 'Elige un objeto para ver qué hace y compararlo con lo que llevas.'));
    }
    const b = baseDe(inst, c);
    const rareza = c.rarezas[inst.rareza];
    const ranura = ranuraDe(jugador, inst.uid);
    const leyenda = inst.unico ? c.legendarios[inst.unico] : null;
    const nombre = nombreObjeto(inst, c);

    const datos = [];
    if (b.tipo === 'arma') {
      datos.push(['Daño', `${b.dano}${b.versatil ? ` (${b.versatil} a dos manos)` : ''} ${b.tipoDano}`]);
      datos.push(['Tipo', `${b.categoria}, ${b.modo === 'distancia' ? 'a distancia' : 'cuerpo a cuerpo'}`]);
      if (b.rasgos?.length) datos.push(['Rasgos', b.rasgos.map((r) => NOMBRE_RASGO[r] ?? r).join(', ')]);
    }
    if (b.tipo === 'armadura') {
      datos.push(['Defensa', `${b.defensa}${b.categoria === 'ligera' ? ' + Destreza' : b.categoria === 'media' ? ' + Destreza (máx. +2)' : ''}`]);
      datos.push(['Tipo', `armadura ${b.categoria}`]);
    }
    if (b.tipo === 'escudo') datos.push(['Defensa', `+${b.defensa}`]);
    if (b.fuerzaMinima) datos.push(['Pide', `Fuerza ${b.fuerzaMinima} (si no, −2 a la iniciativa)`]);
    if (b.tipo === 'consumible' && b.cura) datos.push(['Cura', b.cura]);
    datos.push(['Peso', `${pesoObjeto(inst, c)} kg${inst.cantidad > 1 ? ` (${b.peso} c/u)` : ''}`]);
    datos.push(['Valor', `${valorObjeto(inst, c)} de oro`]);

    const props = propiedadesDe(inst, c);
    const acciones = [];
    let comparacion = null;

    if (esEquipable(b)) {
      if (ranura) {
        acciones.push(h('button', { type: 'button', id: 'accion-quitar', onclick: () => hacer(`Quitar ${nombre}`, (j) => { quitarRanura(j, ranura, c); return `Te quitas ${nombre}.`; }) }, 'Quitar'));
        comparacion = comparar(jugador, (j) => quitarRanura(j, ranura, c));
      } else {
        const r = comprobarEquipar(jugador, inst.uid, c);
        acciones.push(h('button', {
          type: 'button', class: 'principal', id: 'accion-equipar', disabled: !r.ok,
          onclick: () => hacer(`Equipar ${nombre}`, (j) => { const en = equipar(j, inst.uid, c); return `${nombre} equipado en ${NOMBRE_RANURA[en].toLowerCase()}.`; }),
        }, 'Equipar'));
        if (b.tipo === 'arma' && tieneRasgo(b, 'ligera')) {
          const r2 = comprobarEquipar(jugador, inst.uid, c, 'manoSecundaria');
          acciones.push(h('button', {
            type: 'button', id: 'accion-secundaria', disabled: !r2.ok, title: r2.ok ? '' : r2.motivo,
            onclick: () => hacer(`Equipar ${nombre} en la mano secundaria`, (j) => { equipar(j, inst.uid, c, 'manoSecundaria'); return `${nombre} en la mano secundaria.`; }),
          }, 'En la mano secundaria'));
        }
        acciones.push(h('p', { class: r.ok ? 'nota' : 'nota aviso' }, explicarEquipar(jugador, inst.uid, c)));
        if (r.ok) comparacion = comparar(jugador, (j) => equipar(j, inst.uid, c));
      }
    }
    if (b.tipo === 'consumible') {
      acciones.push(h('button', { type: 'button', class: 'principal', id: 'accion-usar', disabled: !b.cura || jugador.pv >= calcularFicha(jugador, c).pvMax.valor, onclick: () => hacer(`Usar ${b.nombre}`, (j, azar) => usarObjeto(j, inst.uid, azar, c).texto) }, 'Usar'));
    }
    if (inst.cantidad > 1) {
      acciones.push(botonConfirmar('Tirar uno', () => hacer(`Tirar ${b.nombre}`, (j) => { tirarObjeto(j, inst.uid, c, 1); return `Tiras 1 × ${b.nombre}.`; })));
    }
    acciones.push(botonConfirmar(inst.cantidad > 1 ? 'Tirar todos' : 'Tirar', () => hacer(`Tirar ${nombre}`, (j) => { tirarObjeto(j, inst.uid, c); return `Tiras ${nombre}.`; })));

    return h('section', { class: `inv-bloque detalle marco-${inst.rareza}` },
      h('h3', { class: 'con-icono' }, icono(inst, c, { tam: 44 }), nombreConRareza(inst)),
      h('p', { class: 'detalle-sub' },
        h('span', { class: `rareza-${inst.rareza} etiqueta-rareza` }, rareza.nombre),
        ` · ${NOMBRE_TIPO[b.tipo]}${inst.unico ? ` · basado en ${b.nombre.toLowerCase()}` : ''}${ranura ? ` · equipado en ${NOMBRE_RANURA[ranura].toLowerCase()}` : ''}`),
      leyenda ? h('p', { class: 'historia' }, leyenda.historia) : null,
      h('dl', { class: 'ficha-datos' }, datos.flatMap(([k, v]) => [h('dt', {}, k), h('dd', {}, v)])),
      props.length || (b.tipo !== 'consumible' && rareza.encantamiento)
        ? h('div', { class: 'propiedades' },
          h('h4', {}, 'Magia'),
          h('ul', {},
            ['arma', 'armadura', 'escudo'].includes(b.tipo) && rareza.encantamiento
              ? h('li', {}, h('strong', {}, `+${rareza.encantamiento}`), ` ${b.tipo === 'arma' ? 'al ataque y al daño' : 'a la defensa'}`)
              : null,
            props.map((p) => h('li', {},
              h('strong', {}, p.nombre), ' ', p.descripcion,
              p.efecto.tipo === 'especial' ? h('span', { class: 'etapa' }, ' (se aplicará en combate, etapa 4)') : null))))
        : null,
      b.descripcion ? h('p', { class: 'nota' }, b.descripcion) : null,
      comparacion ? h('div', { class: 'comparar' }, h('h4', {}, ranura ? 'Si te lo quitas' : 'Si te lo equipas'), comparacion) : null,
      h('div', { class: 'acciones' }, acciones));
  }

  function dibujarHerramientas() {
    const rareza = h('select', { id: 'prueba-rareza', 'aria-label': 'Rareza' },
      h('option', { value: '' }, 'Rareza al azar'),
      c.ordenRarezas.map((id) => h('option', { value: id }, c.rarezas[id].nombre)));
    const tipo = h('select', { id: 'prueba-tipo', 'aria-label': 'Tipo' },
      h('option', { value: '' }, 'Tipo al azar'),
      ['arma', 'armadura', 'escudo', 'accesorio', 'consumible'].map((t) => h('option', { value: t }, NOMBRE_TIPO[t])));

    const generar = (veces) => hacer(veces > 1 ? `Generar ${veces} objetos de prueba` : 'Generar objeto de prueba', (j, azar) => {
      const nombres = [];
      for (let i = 0; i < veces; i++) {
        const o = generarObjeto(azar, c, { rareza: rareza.value || undefined, tipo: tipo.value || undefined });
        const uid = recibirObjeto(j, o, c);
        nombres.push(`${nombreObjeto(buscarObjeto(j, uid), c)} (${c.rarezas[o.rareza].nombre.toLowerCase()})`);
        if (veces === 1) seleccion = uid;
      }
      return `Recibes: ${nombres.join(', ')}.`;
    });

    const d = h('details', { class: 'herramientas', open: herramientasAbiertas },
      h('summary', {}, 'Herramientas de prueba'),
      h('p', { class: 'nota' }, 'Mientras no hay combate ni tiendas, esto sirve para probar el botín. Usa el azar de la partida: con la misma semilla salen los mismos objetos.'),
      h('div', { class: 'fila' }, rareza, tipo,
        h('button', { type: 'button', id: 'generar-objeto', onclick: () => generar(1) }, 'Generar objeto'),
        h('button', { type: 'button', id: 'generar-diez', onclick: () => generar(10) }, 'Generar 10')),
      h('div', { class: 'fila' },
        h('button', { type: 'button', id: 'mas-oro', onclick: () => hacer('Recibir 100 de oro', (j) => { j.oro += 100; return 'Recibes 100 de oro.'; }) }, '+100 oro'),
        h('button', { type: 'button', id: 'recibir-dano', onclick: () => hacer('Recibir 5 de daño', (j) => { j.pv = Math.max(1, j.pv - 5); return `Te quedan ${j.pv} PV.`; }) }, 'Recibir 5 de daño')));
    d.addEventListener('toggle', () => { herramientasAbiertas = d.open; });
    return d;
  }

  // ── Dibujo general ───────────────────────────────────────────
  function dibujar() {
    const estado = juego.leer();
    const j = estado.jugador;
    if (!autoguardado.activo || !j) {
      contenedor.replaceChildren(h('div', { class: 'inicio' },
        h('h2', {}, 'Inventario'),
        h('p', {}, 'Todavía no hay personaje. ', h('a', { href: '#personaje' }, 'Empieza o continúa una partida'), ' para ver su equipo.')));
      return;
    }
    const problemas = problemasPersonaje(j, c);
    if (problemas.length) {
      contenedor.replaceChildren(h('p', { class: 'mensaje mal' }, `El personaje no encaja con los datos actuales: ${problemas.join('. ')}`));
      return;
    }
    if (seleccion && !buscarObjeto(j, seleccion)) seleccion = null;
    const f = calcularFicha(j, c);

    contenedor.replaceChildren(...[
      h('header', { class: 'inv-cabecera' },
        h('h2', {}, `Inventario de ${j.nombre}`),
        h('dl', { class: 'inv-resumen' },
          h('div', { dataset: { dato: 'oro' } }, h('dt', {}, 'Oro'), h('dd', {}, String(j.oro))),
          h('div', { dataset: { dato: 'carga' }, class: f.carga.sobrecargado ? 'aviso' : '' }, h('dt', {}, 'Carga'), h('dd', {}, `${f.carga.peso} / ${f.carga.capacidad} kg`)),
          h('div', { dataset: { dato: 'pv' } }, h('dt', {}, 'Vida'), h('dd', {}, `${j.pv} / ${f.pvMax.valor}`)),
          h('div', { dataset: { dato: 'defensa' } }, h('dt', {}, 'Defensa'), h('dd', {}, String(f.defensa.valor))),
          h('div', { dataset: { dato: 'ataque' } }, h('dt', {}, 'Ataque'), h('dd', {}, `${conSigno(f.arma.ataque.valor)} · ${textoDano(f.arma)}`)))),
      estado.combate && !estado.combate.resultado
        ? h('p', { class: 'mensaje mal', id: 'aviso-combate' }, 'Estás en combate: no puedes cambiar de equipo ahora. ', h('a', { href: '#combate' }, 'Volver al combate →'))
        : null,
      f.carga.sobrecargado ? h('p', { class: 'mensaje mal' }, 'Llevas más peso del que puedes: −2 a la iniciativa hasta que tires algo.') : null,
      j.equipoInicialRecibido ? null : h('div', { class: 'equipo-inicial' },
        h('p', {}, `Este personaje se creó antes de que existiera el inventario. Puede recibir ahora el equipo inicial de ${c.clases[j.clase].nombre.toLowerCase()}.`),
        h('button', { type: 'button', class: 'principal', id: 'recibir-equipo', onclick: () => hacer('Recibir equipo inicial', (jj) => { darEquipoInicial(jj, c); return 'Has recibido tu equipo inicial.'; }) }, 'Recibir equipo inicial')),
      h('p', { class: `mensaje ${aviso.clase}`, role: 'status', id: 'mensaje-inventario' }, aviso.texto),
      h('div', { class: 'inventario' },
        h('div', { class: 'inv-columna' }, dibujarRanuras(j), dibujarLista(j)),
        dibujarDetalle(j)),
      dibujarHerramientas(),
    ].filter(Boolean));
  }

  eventos.escuchar('estado:reemplazado', () => { seleccion = null; aviso = { texto: '', clase: '' }; dibujar(); });
  eventos.escuchar('estado:cambiado', dibujar);
  dibujar();
}
