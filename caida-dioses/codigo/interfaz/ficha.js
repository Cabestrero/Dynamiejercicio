// ─────────────────────────────────────────────────────────────
// INTERFAZ: FICHA DEL PERSONAJE
// Dibuja la ficha a partir de calcularFicha(). Cada número muestra
// de dónde sale, para poder comprobarlo a mano.
// `compacta` se usa como vista previa durante la creación.
// ─────────────────────────────────────────────────────────────

import { h } from './dom.js';
import { calcularFicha, textoModificador } from '../sistemas/personaje.js';

export function textoDesglose(partes) {
  return partes
    .map((x, i) => {
      if (i === 0) return `${x.valor} ${x.texto}`;
      return `${x.valor >= 0 ? '+' : '−'} ${Math.abs(x.valor)} ${x.texto}`;
    })
    .join(' ');
}

const conSigno = (v) => (v >= 0 ? `+${v}` : `−${Math.abs(v)}`);

function cifra(etiqueta, dato, { signo = false, id } = {}) {
  return h('div', { class: 'cifra', dataset: id ? { cifra: id } : {} },
    h('span', { class: 'cifra-etiqueta' }, etiqueta),
    h('span', { class: 'cifra-valor' }, signo ? conSigno(dato.valor) : String(dato.valor)),
    h('span', { class: 'desglose' }, textoDesglose(dato.partes)),
  );
}

export function dibujarFicha(personaje, catalogo, { compacta = false } = {}) {
  const f = calcularFicha(personaje, catalogo);
  const pvActual = Math.min(personaje.pv ?? f.pvMax.valor, f.pvMax.valor);

  const cabecera = h('header', { class: 'ficha-cabecera' },
    h('h3', {}, personaje.nombre || 'Sin nombre'),
    h('p', {}, `${f.raza.nombre} · ${f.clase.nombre} · nivel ${f.nivel}`),
  );

  const vida = h('div', { class: 'vida', role: 'meter', 'aria-valuemin': 0, 'aria-valuemax': f.pvMax.valor, 'aria-valuenow': pvActual, 'aria-label': 'Puntos de vida' },
    h('div', { class: 'vida-texto' }, h('span', {}, 'Puntos de vida'), h('b', {}, `${pvActual} / ${f.pvMax.valor}`)),
    h('div', { class: 'vida-barra' }, h('i', { style: `width:${(100 * pvActual) / f.pvMax.valor}%` })),
    h('span', { class: 'desglose' }, `Máximo: ${textoDesglose(f.pvMax.partes)}`),
  );

  const atributos = h('div', { class: 'atributos' },
    catalogo.atributos.lista.map(({ id, abreviatura, nombre }) => {
      const a = f.atributos[id];
      return h('div', { class: 'atributo', dataset: { atributo: id }, title: nombre },
        h('span', { class: 'atr-abrev' }, abreviatura),
        h('span', { class: 'atr-valor' }, String(a.valor)),
        h('span', { class: 'atr-mod' }, textoModificador(a.mod)),
        compacta ? null : h('span', { class: 'desglose' }, textoDesglose(a.partes)),
      );
    }),
  );

  const cifras = h('div', { class: 'cifras' },
    cifra('Defensa', f.defensa, { id: 'defensa' }),
    cifra('Iniciativa', f.iniciativa, { signo: true, id: 'iniciativa' }),
    cifra('Ataque cuerpo a cuerpo', f.ataqueCuerpo, { signo: true, id: 'ataque-cuerpo' }),
    cifra('Ataque a distancia', f.ataqueDistancia, { signo: true, id: 'ataque-distancia' }),
    f.poder ? cifra('Poder mágico', f.poder, { signo: true, id: 'poder' }) : null,
    h('div', { class: 'cifra', dataset: { cifra: 'competencia' } },
      h('span', { class: 'cifra-etiqueta' }, 'Competencia'),
      h('span', { class: 'cifra-valor' }, conSigno(f.competencia)),
      h('span', { class: 'desglose' }, `por ser nivel ${f.nivel}`),
    ),
  );

  if (compacta) return h('div', { class: 'ficha compacta' }, cabecera, vida, atributos, cifras);

  const rasgos = h('section', { class: 'ficha-bloque' },
    h('h4', {}, 'Rasgos'),
    h('ul', { class: 'rasgos' },
      f.rasgos.map((r) => h('li', {}, h('strong', {}, r.nombre), h('span', { class: 'origen' }, r.origen), h('p', {}, r.descripcion))),
    ),
  );

  const lista = (xs) => (xs.length ? xs.join(', ') : 'ninguna');
  const competencias = h('section', { class: 'ficha-bloque' },
    h('h4', {}, 'Competencias'),
    h('dl', { class: 'ficha-datos' },
      h('dt', {}, 'Armaduras'), h('dd', {}, lista(f.clase.armaduras)),
      h('dt', {}, 'Armas'), h('dd', {}, lista(f.clase.armas)),
      h('dt', {}, 'Dado de golpe'), h('dd', {}, `d${f.clase.dadoGolpe}`),
      h('dt', {}, 'Magia'), h('dd', {}, f.clase.magia ? `sí, con ${f.atributos[f.clase.magia].nombre}` : 'no'),
      h('dt', {}, 'Experiencia'), h('dd', {}, String(personaje.experiencia)),
    ),
  );

  const historia = h('section', { class: 'ficha-bloque ancho' },
    h('h4', {}, 'Origen'),
    h('p', {}, h('strong', {}, `${f.raza.plural}. `), f.raza.trasfondo),
    h('p', {}, h('strong', {}, `${f.clase.nombre}. `), f.clase.trasfondo),
  );

  return h('div', { class: 'ficha' }, cabecera, vida, atributos, cifras, h('div', { class: 'ficha-bloques' }, rasgos, competencias, historia));
}
