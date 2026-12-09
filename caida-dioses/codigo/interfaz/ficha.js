// ─────────────────────────────────────────────────────────────
// INTERFAZ: FICHA DEL PERSONAJE
// Dibuja la ficha a partir de calcularFicha(). Cada número muestra
// de dónde sale, para poder comprobarlo a mano.
// `compacta` se usa como vista previa durante la creación.
// ─────────────────────────────────────────────────────────────

import { avatar } from './graficos.js';
import { h } from './dom.js';
import { calcularFicha, textoModificador } from '../sistemas/personaje.js';
import { NOMBRE_RANURA, RANURAS } from '../sistemas/objetos.js';
import { habilidadesDe, usosMaximos, usosRestantes, progresoNivel } from '../sistemas/progreso.js';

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

/** «1d8 +3», o solo el número si no hay dado (puñetazos). */
export function textoDano(arma) {
  if (!arma.dano.dados) return String(arma.dano.valor);
  return `${arma.dano.dados}${arma.dano.valor ? ` ${conSigno(arma.dano.valor)}` : ''}`;
}

/** Ataque y daño de un arma en una sola cifra. */
function cifraArma(a, id, etiqueta = 'Arma') {
  const dano = textoDano(a);
  return h('div', { class: 'cifra cifra-arma', dataset: { cifra: id } },
    h('span', { class: 'cifra-etiqueta' }, `${etiqueta}: ${a.nombre}`),
    h('span', { class: 'cifra-valor' }, conSigno(a.ataque.valor), h('small', {}, ` · ${dano}`)),
    h('span', { class: 'desglose' }, `Ataque: ${textoDesglose(a.ataque.partes)}`),
    a.dano.partes.length ? h('span', { class: 'desglose' }, a.dano.dados ? `Daño ${a.tipoDano}: ${a.dano.dados} ${a.dano.partes.map((x) => `${x.valor >= 0 ? '+' : '−'} ${Math.abs(x.valor)} ${x.texto}`).join(' ')}` : `Daño ${a.tipoDano}: ${textoDesglose(a.dano.partes)} (mínimo 1)`) : null,
    a.extras.length ? h('span', { class: 'desglose' }, `Además: ${a.extras.join(', ')}`) : null,
    a.competente ? null : h('span', { class: 'desglose aviso' }, 'Sin competencia con esta arma'),
  );
}

export function dibujarFicha(personaje, catalogo, { compacta = false } = {}) {
  const f = calcularFicha(personaje, catalogo);
  const pvActual = Math.min(personaje.pv ?? f.pvMax.valor, f.pvMax.valor);

  const cabecera = h('header', { class: 'ficha-cabecera' },
    avatar(personaje, catalogo, { tam: compacta ? 72 : 104, clase: 'ficha-avatar' }),
    h('div', {},
      h('h3', {}, personaje.nombre || 'Sin nombre'),
      h('p', {}, `${f.raza.nombre} · ${f.clase.nombre} · nivel ${f.nivel}`)),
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
    cifraArma(f.arma, 'arma'),
    f.armaSecundaria ? cifraArma(f.armaSecundaria, 'arma-secundaria', 'Segunda arma') : null,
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
      h('dt', {}, 'Experiencia'), h('dd', { dataset: { dato: 'experiencia' } }, (() => {
        const p = progresoNivel(personaje, catalogo);
        return p.maximo ? `${p.actual} (nivel máximo)` : `${p.actual} / ${p.hasta} para nivel ${personaje.nivel + 1}`;
      })()),
    ),
  );

  const equipo = h('section', { class: 'ficha-bloque' },
    h('h4', {}, 'Equipo'),
    h('dl', { class: 'ficha-datos' },
      RANURAS.flatMap((r) => {
        const e = f.equipo.find((x) => x.ranura === r);
        return [h('dt', {}, NOMBRE_RANURA[r]), h('dd', {}, e ? h('span', { class: `rareza-${e.inst.rareza}` }, e.nombre) : '—')];
      }),
      h('dt', {}, 'Oro'), h('dd', {}, String(personaje.oro ?? 0)),
      h('dt', {}, 'Carga'), h('dd', { class: f.carga.sobrecargado ? 'aviso' : '' }, `${f.carga.peso} / ${f.carga.capacidad} kg${f.carga.sobrecargado ? ' (sobrecargado)' : ''}`),
      f.resistencias.length ? [h('dt', {}, 'Resistencias'), h('dd', {}, f.resistencias.join(', '))] : null,
    ),
    h('p', {}, h('a', { href: '#inventario' }, 'Abrir inventario →')),
  );

  const habilidades = h('section', { class: 'ficha-bloque' },
    h('h4', {}, 'Habilidades de combate'),
    h('ul', { class: 'rasgos' }, habilidadesDe(personaje, catalogo).map((x) => {
      const quedan = usosRestantes(personaje, x);
      return h('li', {},
        h('strong', {}, x.nombre),
        h('span', { class: 'origen' }, quedan === null ? 'a voluntad' : `${quedan}/${usosMaximos(x, personaje.nivel)} usos`),
        h('p', {}, x.descripcion));
    })),
    h('p', {}, h('a', { href: '#combate' }, 'Ir a combate →')),
  );

  const historia = h('section', { class: 'ficha-bloque ancho' },
    h('h4', {}, 'Origen'),
    h('p', {}, h('strong', {}, `${f.raza.plural}. `), f.raza.trasfondo),
    h('p', {}, h('strong', {}, `${f.clase.nombre}. `), f.clase.trasfondo),
  );

  return h('div', { class: 'ficha' }, cabecera, vida, atributos, cifras, h('div', { class: 'ficha-bloques' }, equipo, habilidades, rasgos, competencias, historia));
}
