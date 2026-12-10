// ─────────────────────────────────────────────────────────────
// SISTEMA: SITUACIONES
// Pequeñas escenas que te salen al paso al viajar, buscar o acampar
// (datos/situaciones.json): un carro volcado, un rastro, un altar...
// Cada una ofrece opciones; algunas piden una tirada. Este archivo
// decide cuál aparece, qué opciones puedes elegir y qué pasa: la IA
// solo lo cuenta.
//
// La situación pendiente se guarda en estado.situacion y solo vale
// mientras sigas en la misma casilla: si te vas, se queda atrás.
// ─────────────────────────────────────────────────────────────

import { calcularFicha } from './personaje.js';
import { ganarExperiencia, valoresFormula, tirarFormula } from './progreso.js';
import { recibirObjeto, buscarObjeto } from './inventario.js';
import { objetoBasico, generarObjeto, nombreObjeto } from './objetos.js';
import { iniciarCombate } from './combate.js';
import { avanzarHoras } from './tiempo.js';
import { anotarHecho } from './relato.js';
import {
  mapaActual, lugarEn, nivelZona, esDeNoche, elegirEncuentro, descubiertas, revelarZona, distanciaHex,
} from './mundo.js';
import { cambiarReputacion, alMenos, nombreFaccion } from './facciones.js';
import { factorSituaciones } from './sucesos.js';

const def = (id, c) => c.situaciones.lista.find((s) => s.id === id);

/** La situación pendiente, si sigues donde apareció. */
export function situacionActual(estado, c) {
  const s = estado.situacion;
  if (!s || estado.combate || !estado.mundo.continente) return null;
  const p = estado.mundo.posicion;
  if (s.continente !== estado.mundo.continente || s.x !== p.x || s.y !== p.y || !def(s.id, c)) return null;
  return s;
}

/** ¿Puedes elegir esta opción? (clase, objeto o reputación que pide). */
function cumple(estado, o, c) {
  const r = o.requiere;
  if (!r) return true;
  const j = estado.jugador;
  if (r.clase && !r.clase.includes(j.clase)) return false;
  if (r.objeto && !j.inventario.some((x) => x.base === r.objeto)) return false;
  if (r.faccion && !alMenos(estado, r.faccion, r.nivel, c)) return false;
  return true;
}

const dificultad = (o, nivel) => o.tirada.cd + Math.floor(nivel / 4);

/** Para mostrar: la situación pendiente con las opciones que puedes elegir. */
export function describirSituacion(estado, c) {
  const s = situacionActual(estado, c);
  if (!s) return null;
  const d = def(s.id, c);
  const f = calcularFicha(estado.jugador, c);
  return {
    id: s.id, titulo: d.titulo, texto: d.texto,
    opciones: d.opciones.filter((o) => cumple(estado, o, c)).map((o) => ({
      id: o.id, texto: o.texto,
      tirada: o.tirada ? { atributo: f.atributos[o.tirada.atributo].nombre, cd: dificultad(o, s.nivel) } : null,
      especial: o.requiere?.faccion ? `por ser ${o.requiere.nivel} de ${nombreFaccion(o.requiere.faccion, c)}` : o.requiere?.objeto ? `tienes ${c.objetos[o.requiere.objeto].nombre.toLowerCase()}` : o.requiere?.clase ? 'por tu clase' : null,
    })),
  };
}

/**
 * Puede aparecer una situación (motivo: viaje, buscar o acampar).
 * Devuelve su título o null. Nunca en lugares seguros ni en combate.
 */
export function intentarSituacion(estado, motivo, azar, c, { forzar = false } = {}) {
  if (!c.situaciones || !estado.jugador || estado.combate || !estado.mundo.continente) return null;
  if (situacionActual(estado, c)) return null;
  const mapa = mapaActual(estado, c);
  const { x, y } = estado.mundo.posicion;
  const l = lugarEn(mapa, x, y);
  if (l && c.tiposLugar[l.tipo].seguro) return null;
  const prob = (c.situaciones.probabilidad[motivo] ?? 0) * factorSituaciones(estado, mapa.id, c);
  if (!forzar && !(azar.siguiente() < prob)) return null;
  const terreno = mapa.terreno[y * mapa.ancho + x];
  const nivel = nivelZona(mapa, x, y, c);
  const noche = esDeNoche(estado.tiempo, c);
  const posibles = c.situaciones.lista.filter((s) => (!s.terrenos.length || s.terrenos.includes(terreno))
    && s.nivel[0] <= nivel && nivel <= s.nivel[1] && (s.noche === undefined || s.noche === noche));
  if (!posibles.length) return null;
  const s = azar.elegir(posibles);
  estado.situacion = { id: s.id, continente: mapa.id, x, y, dia: estado.tiempo.dia, nivel };
  anotarHecho(estado, 'situacion', { titulo: s.titulo, texto: s.texto, enTerreno: c.terrenos[terreno].en });
  return s.titulo;
}

/** Pasar de largo: la situación se olvida. */
export function dejarSituacion(estado) {
  estado.situacion = null;
}

// ── Efectos ───────────────────────────────────────────────────

/** Aplica un efecto. Devuelve los textos cortos de lo que ha cambiado. */
export function aplicarEfectos(estado, ef, nivel, azar, c) {
  const j = estado.jugador;
  const v = valoresFormula(j, c);
  const textos = [];
  const tirar = (f) => tirarFormula(f, v, azar).total;
  if (ef.oro) {
    const n = tirar(ef.oro);
    const real = n < 0 ? -Math.min(j.oro, -n) : n;
    j.oro += real;
    if (real) textos.push(`${real > 0 ? '+' : '−'}${Math.abs(real)} de oro`);
  }
  if (ef.pv) {
    const n = Math.max(0, tirar(ef.pv));
    const antes = j.pv;
    j.pv = Math.max(1, j.pv - n);
    if (antes !== j.pv) textos.push(`−${antes - j.pv} PV`);
  }
  if (ef.curar) {
    const max = calcularFicha(j, c).pvMax.valor;
    const antes = j.pv;
    j.pv = Math.min(max, j.pv + Math.max(0, tirar(ef.curar)));
    if (j.pv > antes) textos.push(`+${j.pv - antes} PV`);
  }
  if (ef.objeto) {
    const n = ef.cantidad ?? 1;
    recibirObjeto(j, objetoBasico(ef.objeto, c, n), c);
    const nombre = c.objetos[ef.objeto].nombre.toLowerCase();
    textos.push(`recibes ${n > 1 ? `${n} ${nombre}` : nombre}`);
  }
  if (ef.rareza) {
    const uid = recibirObjeto(j, generarObjeto(azar, c, { rareza: ef.rareza }), c);
    textos.push(`recibes ${nombreObjeto({ ...buscarObjeto(j, uid), cantidad: 1 }, c)}`);
  }
  if (ef.xp) {
    const xp = Math.max(0, tirar(ef.xp));
    if (xp) {
      const niveles = ganarExperiencia(j, xp, c);
      textos.push(`+${xp} de experiencia`);
      for (const n of niveles) { textos.push(`¡subes a nivel ${n}!`); anotarHecho(estado, 'nivel', { nivel: n }); }
    }
  }
  if (ef.reputacion) {
    const r = cambiarReputacion(estado, ef.reputacion, c);
    if (r.length) textos.push(`reputación: ${r.join(', ')}`);
  }
  if (ef.horas) {
    avanzarHoras(estado, ef.horas);
    textos.push(`${ef.horas} h`);
  }
  if (ef.revelar) {
    const mapa = mapaActual(estado, c);
    const vistas = descubiertas(estado, mapa);
    const objetivo = mapa.lugares.filter((l) => l.tipo === ef.revelar && !vistas[l.y * mapa.ancho + l.x])
      .sort((a, b) => distanciaHex(estado.mundo.posicion, a) - distanciaHex(estado.mundo.posicion, b))[0];
    if (objetivo) {
      revelarZona(estado, mapa, objetivo.x, objetivo.y, 1);
      textos.push(`descubres en el mapa ${objetivo.nombre}`);
    }
  }
  return textos;
}

export function combateDeEfecto(estado, ef, nivel, azar, c) {
  if (!ef.combate) return null;
  let id = ef.combate;
  if (id === 'zona') {
    const mapa = mapaActual(estado, c);
    const { x, y } = estado.mundo.posicion;
    id = elegirEncuentro(c, { nivel, terreno: mapa.terreno[y * mapa.ancho + x] }, azar);
  }
  iniciarCombate(estado, id, azar, c, { origen: 'mapa' });
  return c.encuentros[id].nombre;
}

/**
 * Tirada de atributo: d20 + modificador (+ competencia si tu clase es de
 * las competentes) contra una dificultad. El 20 siempre sale, el 1 nunca.
 */
export function tiradaAtributo(estado, atributo, cd, competentes, azar, c) {
  const f = calcularFicha(estado.jugador, c);
  const atr = f.atributos[atributo];
  const comp = (competentes ?? []).includes(estado.jugador.clase) ? f.competencia : 0;
  const dado = azar.dado(20);
  const total = dado + atr.mod + comp;
  const exito = dado === 20 || (dado !== 1 && total >= cd);
  const partes = [`d20 (${dado})`];
  if (atr.mod) partes.push(`${atr.mod > 0 ? '+' : '−'} ${Math.abs(atr.mod)} ${atr.nombre}`);
  if (comp) partes.push(`+ ${comp} competencia`);
  return { exito, dado, total, cd, atributo: atr.nombre, mod: atr.mod + comp, texto: `Tirada de ${atr.nombre}: ${partes.join(' ')} = ${total} contra ${cd}: ${exito ? 'éxito' : 'fallo'}.` };
}

/** Lo que se guarda de una tirada para poder enseñar el dado: { atributo, v, mod, total, cd, exito }. */
export function resumenTirada(t) {
  return { atributo: t.atributo, v: t.dado, mod: t.mod, total: t.total, cd: t.cd, exito: t.exito };
}

/** Elegir una opción de la situación pendiente. Devuelve el texto de lo que ha pasado. */
export function resolverOpcion(estado, opcionId, azar, c) {
  const s = situacionActual(estado, c);
  if (!s) throw new Error('No hay ninguna situación pendiente aquí');
  const d = def(s.id, c);
  const o = d.opciones.find((x) => x.id === opcionId);
  if (!o || !cumple(estado, o, c)) throw new Error('Esa opción no está disponible');
  estado.situacion = null;
  let ef = o.efecto;
  let tirada = null;
  if (o.tirada) {
    tirada = tiradaAtributo(estado, o.tirada.atributo, dificultad(o, s.nivel), o.tirada.competentes, azar, c);
    const { exito } = tirada;
    ef = exito ? o.exito : o.fallo;
  }
  const efectos = aplicarEfectos(estado, ef, s.nivel, azar, c);
  const combate = combateDeEfecto(estado, ef, s.nivel, azar, c);
  anotarHecho(estado, 'desenlace', {
    titulo: d.titulo, opcion: o.texto, tirada: tirada ? (tirada.exito ? 'éxito' : 'fallo') : null, dado: tirada ? resumenTirada(tirada) : null, texto: ef.texto,
    efectos: efectos.join(', ') || null, combate,
  });
  return [tirada?.texto, ef.texto, efectos.length ? `(${efectos.join(', ')})` : null, combate ? `¡Combate: ${combate}!` : null].filter(Boolean).join(' ');
}
