// ─────────────────────────────────────────────────────────────
// SISTEMA: AVENTURA (acciones libres)
// Lo que el jugador quiere hacer se reduce a una ACCIÓN de una lista
// cerrada, escrita como una clave:
//   ir:<lugar>  ir:<terreno>  ir:<rumbo>   viajar
//   buscar · explorar · acampar · descansar
//   hablar:<oficio> · opcion:<id> (de la situación pendiente)
//   zarpar:<continente> · jefe · historia
//   usar:<objeto> · esperar:<horas> · cazar
//   comprar:<objeto> · vender:<objeto>
//   intentar (cualquier otra cosa: ver sistemas/improvisar.js)
// La clave sale de un botón de sugerencia o de Claude, que interpreta
// lo que escribes. Este archivo comprueba que la clave tiene sentido
// AHORA y la ejecuta con las reglas de siempre (mundo, combate,
// misiones...). Claude nunca decide el resultado.
// ─────────────────────────────────────────────────────────────

import { calcularFicha } from './personaje.js';
import { avanzarHoras } from './tiempo.js';
import { valoresFormula, tirarFormula } from './progreso.js';
import { recibirObjeto } from './inventario.js';
import { objetoBasico } from './objetos.js';
import { anotarHecho } from './relato.js';
import {
  mapaActual, lugarActual, lugarEn, descubiertas, ruta, viajar, mover, distanciaHex, motivoCasilla, vecinos,
  describirLugar, precioPosada, descansarEnPosada, descansarEnTemplo, acampar, explorarLugar, viajesEnBarco, zarpar, esDeNoche,
  tienda, comprar, vender,
} from './mundo.js';
import { usarObjeto, ranuraDe } from './inventario.js';
import { improvisar, validarIntento } from './improvisar.js';
import { gentePresente, empezarConversacion, direccion } from './gente.js';
import { describirCapitulo, enfrentarJefe, continuarHistoria, marcasDelMapa } from './misiones.js';
import { situacionActual, describirSituacion, intentarSituacion, resolverOpcion, dejarSituacion } from './situaciones.js';

export const RUMBOS = ['norte', 'noreste', 'este', 'sureste', 'sur', 'suroeste', 'oeste', 'noroeste'];
// Dirección de cada rumbo en el dibujo (x a la derecha, y hacia abajo).
const VECTOR = {
  norte: [0, -1], noreste: [0.7, -0.7], este: [1, 0], sureste: [0.7, 0.7], sur: [0, 1], suroeste: [-0.7, 0.7], oeste: [-1, 0], noroeste: [-0.7, -0.7],
};
const PASOS_RUMBO = 3;

const centro = (x, y) => [x + 0.5 * (y & 1), y * 0.866];
/** «en la montaña» → «hacia la montaña». */
const hacia = (t) => t.en.replace(/^(en|entre|sobre)\s+/, 'hacia ');

// ── Qué se puede hacer ahora ──────────────────────────────────

function lugaresConocidos(estado, mapa) {
  const vistas = descubiertas(estado, mapa);
  const p = estado.mundo.posicion;
  return mapa.lugares.filter((l) => vistas[l.y * mapa.ancho + l.x] && !(l.x === p.x && l.y === p.y))
    .sort((a, b) => distanciaHex(p, a) - distanciaHex(p, b));
}

function textoIr(estado, l, c) {
  const d = distanciaHex(estado.mundo.posicion, l);
  return `Ir a ${l.nombre} (${c.tiposLugar[l.tipo].nombre.toLowerCase()}, ${d} casilla${d === 1 ? '' : 's'} al ${direccion(estado.mundo.posicion, l)})`;
}

/** Terrenos descubiertos cerca, distintos del de aquí: { id, x, y } del más cercano de cada uno. */
function terrenosCerca(estado, mapa, c, radio = 6) {
  const vistas = descubiertas(estado, mapa);
  const p = estado.mundo.posicion;
  const aqui = mapa.terreno[p.y * mapa.ancho + p.x];
  const mejor = new Map();
  for (let i = 0; i < mapa.terreno.length; i++) {
    if (!vistas[i]) continue;
    const t = mapa.terreno[i];
    if (t === aqui || !c.terrenos[t].transitable) continue;
    const q = { x: i % mapa.ancho, y: Math.floor(i / mapa.ancho) };
    const d = distanciaHex(p, q);
    if (d > radio) continue;
    if (!mejor.has(t) || d < mejor.get(t).d) mejor.set(t, { id: t, ...q, d });
  }
  return [...mejor.values()].sort((a, b) => a.d - b.d);
}

/**
 * Acciones con sentido ahora mismo, en orden de interés: { clave, texto }.
 * Sirven de sugerencias (las del juego, o la lista de la que elige Claude).
 */
export function candidatas(estado, c) {
  if (!estado.jugador || !estado.mundo.continente || estado.combate) return [];
  const lista = [];
  const add = (clave, texto) => { if (!lista.some((x) => x.clave === clave)) lista.push({ clave, texto }); };
  const sit = describirSituacion(estado, c);
  if (sit) for (const o of sit.opciones) add(`opcion:${o.id}`, o.texto);
  const mapa = mapaActual(estado, c);
  const l = lugarActual(estado, c);
  const d = l ? describirLugar(estado, l, c) : null;
  const cap = describirCapitulo(estado, c);
  if (cap?.puedeEnfrentar) add('jefe', `Enfrentarse a ${c.encuentros[cap.objetivo.encuentro].nombre}`);
  if (cap?.cumplido) add('historia', `Continuar la historia («${cap.titulo}»)`);
  if (d?.explorable && !d.despejado) add('explorar', `Explorar ${d.nombre}`);
  const j = estado.jugador;
  const herido = j.pv < calcularFicha(j, c).pvMax.valor * 0.6;
  const hayPosada = d?.servicios.includes('posada') && !d.proscrito;
  if (herido && hayPosada) add('descansar', `Dormir en la posada (${precioPosada(estado, c)} de oro)`);
  if (herido && d?.servicios.includes('templo')) add('descansar', 'Descansar en el santuario');
  if (herido) {
    const pocion = curativos(estado, c)[0];
    if (pocion) add(`usar:${pocion.base}`, `Beber ${c.objetos[pocion.base].nombre.toLowerCase()}`);
  }
  // Objetivos marcados en este continente.
  const conocidos = lugaresConocidos(estado, mapa);
  for (const m of marcasDelMapa(estado, mapa.id, c)) {
    const destino = lugarEn(mapa, m.x, m.y);
    if (destino && conocidos.includes(destino) && ruta(estado, destino, c)) add(`ir:${destino.id}`, `${textoIr(estado, destino, c)} ★`);
  }
  if (!sit) {
    for (const g of gentePresente(estado, c).filter((p) => p.habla).slice(0, 2)) add(`hablar:${g.oficio}`, `Hablar con ${g.nombre} (${g.oficioNombre})`);
    if (!d?.seguro) add('buscar', 'Buscar por los alrededores');
    const sinVisitar = conocidos.filter((x) => !estado.mundo.lugares[x.id]?.visitado && ruta(estado, x, c)).slice(0, 2);
    for (const x of sinVisitar) add(`ir:${x.id}`, textoIr(estado, x, c));
    if (herido) {
      const refugio = conocidos.find((x) => c.tiposLugar[x.tipo].seguro && ruta(estado, x, c));
      if (refugio) add(`ir:${refugio.id}`, textoIr(estado, refugio, c));
    }
    for (const t of terrenosCerca(estado, mapa, c).slice(0, 2)) add(`ir:${t.id}`, `Ir ${hacia(c.terrenos[t.id])} (al ${direccion(estado.mundo.posicion, t)})`);
    if (!d?.seguro) add('cazar', 'Cazar o recolectar algo de comer');
    if (!d?.seguro) add('acampar', 'Acampar y descansar');
    else if (hayPosada) add('descansar', `Dormir en la posada (${precioPosada(estado, c)} de oro)`);
    for (const v of viajesEnBarco(estado, c).filter((x) => !x.motivo)) add(`zarpar:${v.id}`, `Embarcar hacia ${v.nombre} (${v.precio} de oro)`);
  }
  return lista;
}

/** Consumibles que curan, de menor a mayor. */
function curativos(estado, c) {
  return estado.jugador.inventario.filter((o) => c.objetos[o.base]?.tipo === 'consumible' && c.objetos[o.base].cura)
    .sort((a, b) => c.objetos[a.base].valor - c.objetos[b.base].valor);
}

/** Objetos que se pueden usar, comprar o vender aquí (para el intérprete). */
export function objetosPosibles(estado, c) {
  const j = estado.jugador;
  const usar = [...new Set(curativos(estado, c).map((o) => o.base))].map((b) => ({ clave: `usar:${b}`, texto: `Usar ${c.objetos[b].nombre.toLowerCase()}` }));
  const comprarL = tienda(estado, c).map((a) => ({ clave: `comprar:${a.id}`, texto: `Comprar ${a.nombre.toLowerCase()} (${a.precio} de oro)` }));
  const venderL = comprarL.length
    ? [...new Set(j.inventario.filter((o) => !ranuraDe(j, o.uid)).map((o) => o.base))].map((b) => ({ clave: `vender:${b}`, texto: `Vender ${c.objetos[b].nombre.toLowerCase()}` }))
    : [];
  return { usar, comprar: comprarL, vender: venderL };
}

/** Cuatro sugerencias del juego (sin IA). */
export function sugerenciasDelJuego(estado, c, n = 4) {
  return candidatas(estado, c).slice(0, n);
}

/** Para el intérprete: todo lo que podría pedir el jugador, además de las candidatas. */
export function destinosPosibles(estado, c) {
  const mapa = mapaActual(estado, c);
  return {
    lugares: lugaresConocidos(estado, mapa).slice(0, 25).map((l) => ({ clave: `ir:${l.id}`, texto: textoIr(estado, l, c) })),
    terrenos: terrenosCerca(estado, mapa, c, 99).map((t) => ({ clave: `ir:${t.id}`, texto: `${c.terrenos[t.id].nombre} (más cercano: ${t.d} casillas al ${direccion(estado.mundo.posicion, t)})` })),
    rumbos: RUMBOS.map((r) => `ir:${r}`),
  };
}

/** ¿Es válida esta clave ahora? Devuelve la clave limpia o null. */
export function validarClave(estado, clave, c) {
  if (typeof clave !== 'string') return null;
  const k = clave.trim().toLowerCase();
  if (candidatas(estado, c).some((x) => x.clave === k)) return k;
  if (!estado.jugador || !estado.mundo.continente || estado.combate) return null;
  const [tipo, arg] = k.split(':');
  if (tipo === 'ir' && arg) {
    if (RUMBOS.includes(arg)) return k;
    if (c.terrenos[arg]?.transitable) return k;
    const mapa = mapaActual(estado, c);
    if (lugaresConocidos(estado, mapa).some((l) => l.id === arg)) return k;
    return null;
  }
  if (tipo === 'hablar' && gentePresente(estado, c).some((p) => p.oficio === arg && p.habla)) return k;
  if (['buscar', 'acampar', 'descansar', 'explorar', 'cazar'].includes(k)) return k;
  if (tipo === 'esperar' && /^\d{1,2}$/.test(arg ?? '') && Number(arg) >= 1 && Number(arg) <= 12) return k;
  if (['usar', 'comprar', 'vender'].includes(tipo)) {
    const o = objetosPosibles(estado, c);
    if ([...o.usar, ...o.comprar, ...o.vender].some((x) => x.clave === k)) return k;
  }
  return null;
}

// ── Hacer ─────────────────────────────────────────────────────

/** Moverse unas casillas en una dirección (aunque no se conozca el terreno). */
function irRumbo(estado, rumbo, azar, c) {
  const mapa = mapaActual(estado, c);
  const [vx, vy] = VECTOR[rumbo];
  let pasos = 0;
  let horas = 0;
  const textos = [];
  const cruzados = new Set();
  for (let i = 0; i < PASOS_RUMBO && !estado.combate; i++) {
    const { x, y } = estado.mundo.posicion;
    const [cx, cy] = centro(x, y);
    const opciones = vecinos(x, y, mapa.ancho, mapa.alto).filter(([a, b]) => !motivoCasilla(mapa, a, b, c)).map(([a, b]) => {
      const [nx, ny] = centro(a, b);
      return { a, b, p: (nx - cx) * vx + (ny - cy) * vy };
    }).filter((o) => o.p > 0.3).sort((m, n) => n.p - m.p);
    if (!opciones.length) break;
    const t = c.terrenos[mapa.terreno[opciones[0].b * mapa.ancho + opciones[0].a]];
    textos.push(mover(estado, opciones[0].a, opciones[0].b, azar, c).replace(/^Avanzas \(\d+ h\)\.\s*/, ''));
    pasos += 1;
    horas += t.horas;
    cruzados.add(t.nombre.toLowerCase());
  }
  if (!pasos) throw new Error(`No se puede seguir hacia el ${rumbo}: el camino está cortado (mar o borde del mapa)`);
  const escena = anotarHecho(estado, 'viaje', {
    destino: null, llegado: true, casillas: pasos, horas, terrenos: [...cruzados], noche: esDeNoche(estado.tiempo, c), rumbo,
  });
  const i = escena.hechos.findIndex((h) => h.tipo === 'viaje' && h.rumbo === rumbo);
  escena.hechos.splice(0, 0, ...escena.hechos.splice(i, 1)); // el viaje va antes de lo que pasó por el camino
  return [`Avanzas ${pasos} casilla${pasos === 1 ? '' : 's'} hacia el ${rumbo} (${horas} h).`, ...textos.filter(Boolean)].join(' ');
}

function irA(estado, arg, azar, c) {
  if (RUMBOS.includes(arg)) return irRumbo(estado, arg, azar, c);
  const mapa = mapaActual(estado, c);
  if (c.terrenos[arg]) {
    const p = estado.mundo.posicion;
    if (mapa.terreno[p.y * mapa.ancho + p.x] === arg) throw new Error(`Ya estás ${c.terrenos[arg].en}. Prueba a buscar por los alrededores`);
    const t = terrenosCerca(estado, mapa, c, 99).find((x) => x.id === arg && ruta(estado, x, c));
    if (!t) throw new Error(`No conoces ningún camino hasta ${c.terrenos[arg].nombre.toLowerCase()} desde aquí`);
    return viajar(estado, t, azar, c);
  }
  const l = lugaresConocidos(estado, mapa).find((x) => x.id === arg);
  if (!l) throw new Error('No conoces ese lugar');
  return viajar(estado, l, azar, c);
}

function buscar(estado, azar, c) {
  const l = lugarActual(estado, c);
  if (l && c.tiposLugar[l.tipo].seguro) throw new Error('Aquí, entre casas y gente, no hay nada que buscar');
  const mapa = mapaActual(estado, c);
  const { x, y } = estado.mundo.posicion;
  avanzarHoras(estado, 2);
  const sit = intentarSituacion(estado, 'buscar', azar, c);
  if (sit) return `Buscas por los alrededores y das con algo: ${sit}.`;
  const h = c.situaciones.hallazgoBuscar;
  const en = c.terrenos[mapa.terreno[y * mapa.ancho + x]].en;
  if (azar.siguiente() < h.probabilidad) {
    const v = valoresFormula(estado.jugador, c);
    if (azar.siguiente() < 0.5) {
      const n = Math.max(1, tirarFormula(h.raciones, v, azar).total);
      recibirObjeto(estado.jugador, objetoBasico('raciones', c, n), c);
      anotarHecho(estado, 'desenlace', { titulo: 'Búsqueda', opcion: null, texto: `Rebuscas ${en} durante dos horas y reúnes algo de comida.`, efectos: `recibes ${n} raciones` });
      return `Encuentras comida: ${n} raciones.`;
    }
    const oro = Math.max(1, tirarFormula(h.oro, v, azar).total);
    estado.jugador.oro += oro;
    anotarHecho(estado, 'desenlace', { titulo: 'Búsqueda', opcion: null, texto: `Rebuscas ${en} durante dos horas y encuentras unas monedas olvidadas.`, efectos: `+${oro} de oro` });
    return `Encuentras ${oro} de oro.`;
  }
  anotarHecho(estado, 'desenlace', { titulo: 'Búsqueda', opcion: null, texto: `Rebuscas ${en} durante dos horas${esDeNoche(estado.tiempo, c) ? ', a oscuras,' : ''} pero no encuentras nada de interés.`, efectos: null });
  return 'No encuentras nada.';
}

function esperar(estado, horas, c) {
  const l = lugarActual(estado, c);
  const mapa = mapaActual(estado, c);
  const { x, y } = estado.mundo.posicion;
  avanzarHoras(estado, horas);
  anotarHecho(estado, 'espera', {
    horas, lugar: l?.nombre ?? null, enTerreno: c.terrenos[mapa.terreno[y * mapa.ancho + x]].en, noche: esDeNoche(estado.tiempo, c) || null,
  });
  return `Esperas ${horas} hora${horas === 1 ? '' : 's'}.`;
}

function descansar(estado, c) {
  const l = lugarActual(estado, c);
  const servicios = l ? c.tiposLugar[l.tipo].servicios ?? [] : [];
  if (servicios.includes('posada')) return descansarEnPosada(estado, c);
  if (servicios.includes('templo')) return descansarEnTemplo(estado, c);
  throw new Error('Aquí no hay posada ni santuario: puedes acampar');
}

/**
 * Después de moverse (con una acción o con los botones del mapa):
 * puede salirte algo al paso. Devuelve el texto completado.
 */
export function trasMoverse(estado, texto, azar, c) {
  if (estado.situacion && !situacionActual(estado, c)) dejarSituacion(estado);
  const sit = estado.combate ? null : intentarSituacion(estado, 'viaje', azar, c);
  const t = typeof texto === 'string' ? texto : '';
  return sit ? `${t}${t ? ' ' : ''}Por el camino: ${sit}.` : texto;
}

/** Ejecuta una acción (clave ya validada o de un botón). Devuelve el texto del resultado. */
export function ejecutar(estado, clave, azar, c, intento = null) {
  if (clave === 'intentar') {
    const v = validarIntento(intento, c);
    if (!v) throw new Error('No se entiende qué quieres intentar');
    if (situacionActual(estado, c)) dejarSituacion(estado);
    return improvisar(estado, v, azar, c);
  }
  const k = validarClave(estado, clave, c);
  if (!k) throw new Error('Eso no se puede hacer ahora');
  const [tipo, arg] = k.split(':');
  if (tipo !== 'opcion' && situacionActual(estado, c)) dejarSituacion(estado); // hacer otra cosa = pasar de largo
  switch (tipo) {
    case 'opcion': return resolverOpcion(estado, arg, azar, c);
    case 'ir': {
      return trasMoverse(estado, irA(estado, arg, azar, c), azar, c);
    }
    case 'buscar': return buscar(estado, azar, c);
    case 'explorar': return explorarLugar(estado, azar, c);
    case 'acampar': {
      const texto = acampar(estado, azar, c);
      const sit = estado.combate ? null : intentarSituacion(estado, 'acampar', azar, c);
      return sit ? `${texto} Al despertar: ${sit}.` : texto;
    }
    case 'descansar': return descansar(estado, c);
    case 'hablar': {
      const l = lugarActual(estado, c);
      return empezarConversacion(estado, `${l.id}:${arg}`, c);
    }
    case 'zarpar': return zarpar(estado, arg, c);
    case 'cazar': {
      const l = lugarActual(estado, c);
      if (l && c.tiposLugar[l.tipo].seguro) throw new Error('Aquí no hay nada que cazar: sal del pueblo');
      return improvisar(estado, validarIntento(c.improvisar.cazar, c), azar, c);
    }
    case 'esperar': return esperar(estado, Number(arg), c);
    case 'usar': {
      const o = curativos(estado, c).find((x) => x.base === arg);
      if (!o) throw new Error('No llevas eso');
      const r = usarObjeto(estado.jugador, o.uid, azar, c);
      anotarHecho(estado, 'gesto', { texto: `${r.texto}.` });
      return `${r.texto}.`;
    }
    case 'comprar': {
      const t = comprar(estado, arg, c);
      anotarHecho(estado, 'gesto', { texto: `En el mercado de ${lugarActual(estado, c).nombre}: ${t.replace(/^C/, 'c')}` });
      return t;
    }
    case 'vender': {
      const j = estado.jugador;
      const o = j.inventario.find((x) => x.base === arg && !ranuraDe(j, x.uid));
      if (!o) throw new Error('No llevas eso para vender (quítatelo antes si lo llevas puesto)');
      const t = vender(estado, o.uid, c);
      anotarHecho(estado, 'gesto', { texto: `En el mercado de ${lugarActual(estado, c).nombre}: ${t.replace(/^V/, 'v')}` });
      return t;
    }
    case 'jefe': return enfrentarJefe(estado, azar, c);
    case 'historia': return continuarHistoria(estado, azar, c);
    default: throw new Error('Eso no se puede hacer ahora');
  }
}
