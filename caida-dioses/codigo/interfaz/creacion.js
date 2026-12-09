// ─────────────────────────────────────────────────────────────
// INTERFAZ: CREACIÓN DEL PERSONAJE
// Cuatro pasos: raza → clase → atributos → nombre.
// Las elecciones se guardan en un borrador en memoria; solo al
// pulsar «Crear personaje» se pide el cambio a la partida.
// A la derecha, la ficha se va construyendo en vivo.
// ─────────────────────────────────────────────────────────────

import { avatar } from './graficos.js';
import { h } from './dom.js';
import { dibujarFicha } from './ficha.js';
import {
  repartoInicial, puntosGastados, puedeCambiar, atributosFinales, textoModificador,
  problemasCreacion, NOMBRE_MAX,
} from '../sistemas/personaje.js';

const PASOS = ['Raza', 'Clase', 'Atributos', 'Nombre'];

export function montarCreacion({ contenedor, catalogo, alCrear }) {
  const { atributos } = catalogo;
  const borrador = { paso: 0, raza: null, clase: null, reparto: repartoInicial(atributos), nombre: '', error: '' };

  const textoBonos = (bonos) =>
    Object.entries(bonos ?? {})
      .map(([id, v]) => `${v > 0 ? '+' : '−'}${Math.abs(v)} ${atributos.lista.find((a) => a.id === id).abreviatura}`)
      .join('  ');

  const nombreAtributo = (id) => atributos.lista.find((a) => a.id === id).nombre;

  function puedeAvanzar(paso = borrador.paso) {
    if (paso === 0) return Boolean(borrador.raza);
    if (paso === 1) return Boolean(borrador.clase);
    return true;
  }

  function ir(paso) {
    borrador.paso = Math.max(0, Math.min(PASOS.length - 1, paso));
    borrador.error = '';
    dibujar();
    contenedor.querySelector('.paso-titulo')?.focus();
  }

  // ── Paso 1 y 2: tarjetas de elección ─────────────────────────
  function tarjetas(orden, datos, clave, detalle) {
    const elegido = borrador[clave];
    const rejilla = h('div', { class: 'tarjetas', role: 'radiogroup', 'aria-label': clave === 'raza' ? 'Razas' : 'Clases' },
      orden.map((id) => {
        const x = datos[id];
        return h('button', {
          type: 'button', class: 'tarjeta', role: 'radio', 'aria-checked': String(elegido === id), dataset: { id },
          onclick: () => { borrador[clave] = id; dibujar(); },
        },
        avatar(clave === 'raza' ? { raza: id, clase: borrador.clase ?? 'explorador' } : { raza: borrador.raza ?? 'humano', clase: id }, catalogo, { tam: 64, clase: 'tarjeta-avatar' }),
        h('strong', {}, x.nombre),
        h('span', { class: 'tarjeta-resumen' }, x.resumen),
        h('span', { class: 'tarjeta-extra' }, detalle(x)));
      }),
    );
    const sel = elegido ? datos[elegido] : null;
    const explicacion = sel
      ? h('div', { class: 'explicacion' },
        h('p', {}, sel.trasfondo),
        h('ul', { class: 'rasgos' }, (sel.rasgos ?? []).map((r) => h('li', {}, h('strong', {}, r.nombre), h('p', {}, r.descripcion)))))
      : h('p', { class: 'nota' }, 'Elige una opción para ver su historia y sus rasgos.');
    return [rejilla, explicacion];
  }

  function pasoRaza() {
    return tarjetas(catalogo.ordenRazas, catalogo.razas, 'raza', (r) => textoBonos(r.bonos));
  }

  function pasoClase() {
    return tarjetas(catalogo.ordenClases, catalogo.clases, 'clase', (c) =>
      `d${c.dadoGolpe} de vida · ${c.atributosClave.map(nombreAtributo).join(' y ')}${c.magia ? ' · magia' : ''}`);
  }

  // ── Paso 3: reparto de puntos ────────────────────────────────
  function pasoAtributos() {
    const { presupuesto } = atributos.reparto;
    const restantes = presupuesto - puntosGastados(borrador.reparto, atributos);
    const finales = borrador.raza ? atributosFinales({ raza: borrador.raza, reparto: borrador.reparto }, catalogo) : null;
    const clase = catalogo.clases[borrador.clase];
    const raza = catalogo.razas[borrador.raza];

    const cambiar = (id, delta) => {
      if (!puedeCambiar(borrador.reparto, id, delta, atributos)) return;
      borrador.reparto = { ...borrador.reparto, [id]: borrador.reparto[id] + delta };
      dibujar();
    };

    return [
      h('div', { class: 'puntos' },
        h('span', { class: 'puntos-valor', id: 'puntos-restantes' }, String(restantes)),
        h('span', {}, `puntos por repartir de ${presupuesto}. Cada atributo va de ${atributos.reparto.minimo} a ${atributos.reparto.maximo}; los valores altos cuestan más.`)),
      h('div', { class: 'botones' },
        clase ? h('button', { type: 'button', id: 'reparto-sugerido', onclick: () => { borrador.reparto = { ...clase.repartoSugerido }; dibujar(); } },
          `Reparto sugerido para ${clase.nombre.toLowerCase()}`) : null,
        h('button', { type: 'button', onclick: () => { borrador.reparto = repartoInicial(atributos); dibujar(); } }, 'Empezar de cero')),
      h('table', { class: 'reparto' },
        h('thead', {}, h('tr', {},
          h('th', { scope: 'col' }, 'Atributo'), h('th', { scope: 'col' }, 'Reparto'),
          h('th', { scope: 'col' }, raza ? raza.nombre : 'Raza'), h('th', { scope: 'col' }, 'Final'), h('th', { scope: 'col' }, 'Mod.'))),
        h('tbody', {}, atributos.lista.map(({ id, nombre, descripcion }) => {
          const bono = raza?.bonos?.[id] ?? 0;
          const clave = clase?.atributosClave.includes(id);
          return h('tr', { dataset: { atributo: id } },
            h('th', { scope: 'row' }, h('span', { class: 'atr-nombre' }, nombre, clave ? h('em', {}, ' clave') : null), h('small', {}, descripcion)),
            h('td', { class: 'ajuste' },
              h('button', { type: 'button', class: 'menos', 'aria-label': `Bajar ${nombre}`, disabled: !puedeCambiar(borrador.reparto, id, -1, atributos), onclick: () => cambiar(id, -1) }, '−'),
              h('output', {}, String(borrador.reparto[id])),
              h('button', { type: 'button', class: 'mas', 'aria-label': `Subir ${nombre}`, disabled: !puedeCambiar(borrador.reparto, id, 1, atributos), onclick: () => cambiar(id, 1) }, '+')),
            h('td', { class: 'num' }, bono ? (bono > 0 ? `+${bono}` : `−${Math.abs(bono)}`) : '—'),
            h('td', { class: 'num final' }, finales ? String(finales[id].valor) : '—'),
            h('td', { class: 'num' }, finales ? textoModificador(finales[id].mod) : '—'));
        }))),
    ];
  }

  // ── Paso 4: nombre y confirmación ────────────────────────────
  function pasoNombre() {
    const restantes = atributos.reparto.presupuesto - puntosGastados(borrador.reparto, atributos);
    const entrada = h('input', { id: 'nombre-personaje', maxlength: NOMBRE_MAX, autocomplete: 'off', value: borrador.nombre });
    entrada.addEventListener('input', () => { borrador.nombre = entrada.value; actualizarVistaPrevia(); });
    entrada.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') crear(); });
    return [
      h('label', { for: 'nombre-personaje', class: 'etiqueta' }, 'Nombre del personaje'),
      entrada,
      restantes > 0 ? h('p', { class: 'aviso-suave' }, `Te quedan ${restantes} puntos sin repartir. Puedes crear el personaje igualmente, pero se perderán.`) : null,
      h('p', { class: 'error', id: 'error-creacion' }, borrador.error),
    ];
  }

  function crear() {
    const problemas = problemasCreacion(borrador, catalogo);
    if (problemas.length) {
      borrador.error = problemas.join('. ');
      contenedor.querySelector('#error-creacion').textContent = borrador.error;
      return;
    }
    alCrear({ nombre: borrador.nombre, raza: borrador.raza, clase: borrador.clase, reparto: borrador.reparto });
  }

  // ── Dibujo general ───────────────────────────────────────────
  let vistaPrevia;

  function actualizarVistaPrevia() {
    if (!vistaPrevia) return;
    if (!borrador.raza || !borrador.clase) {
      vistaPrevia.replaceChildren(h('p', { class: 'nota' }, 'La ficha aparecerá aquí en cuanto elijas raza y clase.'));
      return;
    }
    const provisional = { nombre: borrador.nombre.trim() || 'Sin nombre', raza: borrador.raza, clase: borrador.clase, reparto: borrador.reparto, nivel: 1, experiencia: 0, pv: null };
    vistaPrevia.replaceChildren(dibujarFicha(provisional, catalogo, { compacta: true }));
  }

  function dibujar() {
    const contenidoPaso = [pasoRaza, pasoClase, pasoAtributos, pasoNombre][borrador.paso]();
    const ultimo = borrador.paso === PASOS.length - 1;

    const indicador = h('ol', { class: 'indicador' },
      PASOS.map((nombre, i) => h('li', { 'aria-current': i === borrador.paso ? 'step' : null },
        h('button', {
          type: 'button',
          disabled: PASOS.slice(0, i).some((_, j) => !puedeAvanzar(j)), // los pasos anteriores deben estar hechos
          onclick: () => ir(i),
        }, h('span', {}, String(i + 1)), nombre))));

    const navegacion = h('div', { class: 'nav-pasos' },
      borrador.paso > 0 ? h('button', { type: 'button', id: 'paso-anterior', onclick: () => ir(borrador.paso - 1) }, 'Anterior') : h('span'),
      ultimo
        ? h('button', { type: 'button', class: 'principal', id: 'crear-personaje', onclick: crear }, 'Crear personaje')
        : h('button', { type: 'button', class: 'principal', id: 'paso-siguiente', disabled: !puedeAvanzar(), onclick: () => ir(borrador.paso + 1) }, 'Siguiente'));

    vistaPrevia = h('aside', { class: 'vista-previa', 'aria-label': 'Vista previa de la ficha' });

    contenedor.replaceChildren(
      h('div', { class: 'creacion' },
        h('div', { class: 'creacion-pasos' },
          indicador,
          h('h2', { class: 'paso-titulo', tabindex: '-1' }, ['Elige tu raza', 'Elige tu clase', 'Reparte tus atributos', 'Ponle nombre'][borrador.paso]),
          contenidoPaso,
          navegacion),
        vistaPrevia),
    );
    actualizarVistaPrevia();
  }

  dibujar();
}
