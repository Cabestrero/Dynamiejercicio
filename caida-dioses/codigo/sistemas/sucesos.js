// ─────────────────────────────────────────────────────────────
// SISTEMA: SUCESOS DEL MUNDO
// Cada pocos días puede empezar en cada continente un suceso
// (datos/sucesos.json): una feria, escasez, bandidos, tumbas que se
// agitan... Salen de la semilla y del día, así que no hace falta
// guardarlos: con la misma partida, siempre son los mismos.
//
// Este archivo solo calcula qué sucesos hay y cuánto cambian precios,
// peligro y situaciones. Lo que pasa UNA vez al empezar (repoblar,
// las noticias) lo hace mundo-vivo.js.
// ─────────────────────────────────────────────────────────────

import { derivarSemilla, crearAzar } from '../nucleo/azar.js';

/** Periodo (bloque de días) al que pertenece un día. El periodo 0 nunca tiene sucesos. */
export const periodoDeDia = (dia, c) => Math.floor((dia - 1) / c.sucesos.periodo);

/** El suceso que empieza en ese continente y periodo, o null. */
export function sucesoDe(semilla, continente, periodo, c) {
  if (!c.sucesos || periodo < 1) return null;
  const az = crearAzar({ s: derivarSemilla(semilla, `suceso:${continente}:${periodo}`) });
  if (!(az.siguiente() < c.sucesos.probabilidad)) return null;
  const def = az.elegir(c.sucesos.lista);
  const desde = periodo * c.sucesos.periodo + 1;
  const dias = az.entero(def.duracion[0], def.duracion[1]);
  return { id: def.id, def, continente, periodo, desde, hasta: desde + dias - 1 };
}

/** Sucesos en marcha en un continente ese día. */
export function sucesosActivos(semilla, continente, dia, c) {
  if (!c.sucesos || !continente) return [];
  const actual = periodoDeDia(dia, c);
  const maxDur = Math.max(...c.sucesos.lista.map((s) => s.duracion[1]));
  const atras = Math.ceil(maxDur / c.sucesos.periodo);
  const lista = [];
  for (let p = Math.max(1, actual - atras); p <= actual; p++) {
    const s = sucesoDe(semilla, continente, p, c);
    if (s && s.desde <= dia && dia <= s.hasta) lista.push(s);
  }
  return lista;
}

function producto(estado, continente, campo, c) {
  return sucesosActivos(estado.semilla, continente, estado.tiempo.dia, c).reduce((f, s) => f * (s.def[campo] ?? 1), 1);
}

/** Multiplicador de precios en un continente hoy. */
export const factorPrecios = (estado, continente, c) => producto(estado, continente, 'precios', c);
/** Multiplicador del peligro de los caminos hoy. */
export const factorPeligro = (estado, continente, c) => producto(estado, continente, 'peligro', c);
/** Multiplicador de la probabilidad de situaciones hoy. */
export const factorSituaciones = (estado, continente, c) => producto(estado, continente, 'situaciones', c);

/** Para mostrar: los sucesos de hoy en todos los continentes. */
export function describirSucesos(estado, c) {
  const hoy = estado.tiempo.dia;
  return c.ordenContinentes.flatMap((k) => sucesosActivos(estado.semilla, k, hoy, c).map((s) => ({
    id: s.id, nombre: s.def.nombre, descripcion: s.def.descripcion, continente: k, continenteNombre: c.continentes[k].nombre,
    desde: s.desde, hasta: s.hasta, quedan: s.hasta - hoy,
  })));
}
