// ─────────────────────────────────────────────────────────────
// SISTEMA: INVENTARIO Y EQUIPO
// Todas estas funciones reciben el JUGADOR del borrador (dentro de
// juego.cambiar) y lo modifican siguiendo las reglas:
//   · una arma a dos manos ocupa también la mano secundaria,
//   · en la mano secundaria: un escudo o un arma ligera (si la
//     principal también es ligera),
//   · sin competencia no se puede llevar una armadura o un escudo,
//   · los consumibles y objetos varios se apilan.
// comprobarEquipar() dice si se puede y qué se quitaría, sin cambiar
// nada: la interfaz lo usa para explicar antes de actuar.
// ─────────────────────────────────────────────────────────────

import {
  RANURAS, NOMBRE_RANURA, baseDe, esApilable, esEquipable, tieneRasgo, nombreObjeto, objetoBasico,
} from './objetos.js';
import { competenteArmadura, ajustarVida, calcularFicha } from './personaje.js';

export function buscarObjeto(jugador, uid) {
  return jugador.inventario.find((o) => o.uid === uid) ?? null;
}

export function ranuraDe(jugador, uid) {
  return RANURAS.find((r) => jugador.equipo[r] === uid) ?? null;
}

/** Añade un objeto (sin uid) al inventario; apila si se puede. Devuelve el uid. */
export function recibirObjeto(jugador, objeto, c) {
  const base = baseDe(objeto, c);
  if (esApilable(base)) {
    const igual = jugador.inventario.find((o) => o.base === objeto.base && o.rareza === objeto.rareza);
    if (igual) {
      igual.cantidad += objeto.cantidad ?? 1;
      return igual.uid;
    }
  }
  jugador.contadorObjetos += 1;
  const uid = `o${jugador.contadorObjetos}`;
  const nuevo = { uid, base: objeto.base, rareza: objeto.rareza, propiedades: [...(objeto.propiedades ?? [])] };
  if (objeto.unico) nuevo.unico = objeto.unico;
  if (esApilable(base)) nuevo.cantidad = objeto.cantidad ?? 1;
  jugador.inventario.push(nuevo);
  return uid;
}

/**
 * ¿Se puede equipar? Devuelve { ok, ranura, quitar: [ranuras], motivo }.
 * `ranuraPedida` sirve para mandar un arma ligera a la mano secundaria.
 */
export function comprobarEquipar(jugador, uid, c, ranuraPedida = null) {
  const inst = buscarObjeto(jugador, uid);
  if (!inst) return { ok: false, motivo: 'Ese objeto no está en el inventario' };
  const b = baseDe(inst, c);
  if (!esEquipable(b)) return { ok: false, motivo: 'Este objeto no se equipa' };
  const clase = c.clases[jugador.clase];
  const enRanura = (r) => (jugador.equipo[r] && jugador.equipo[r] !== uid ? buscarObjeto(jugador, jugador.equipo[r]) : null);
  const baseEn = (r) => (enRanura(r) ? baseDe(enRanura(r), c) : null);
  const quitar = [];

  if (b.tipo === 'armadura') {
    if (!competenteArmadura(clase, b)) return { ok: false, motivo: `Un ${clase.nombre.toLowerCase()} no sabe llevar armaduras ${b.categoria}s` };
    if (enRanura('armadura')) quitar.push('armadura');
    return { ok: true, ranura: 'armadura', quitar };
  }

  if (b.tipo === 'accesorio') {
    if (enRanura(b.ranura)) quitar.push(b.ranura);
    return { ok: true, ranura: b.ranura, quitar };
  }

  if (b.tipo === 'escudo') {
    if (!competenteArmadura(clase, b)) return { ok: false, motivo: `Un ${clase.nombre.toLowerCase()} no sabe usar escudos` };
    if (enRanura('manoSecundaria')) quitar.push('manoSecundaria');
    if (baseEn('armaPrincipal') && tieneRasgo(baseEn('armaPrincipal'), 'dos_manos')) quitar.push('armaPrincipal');
    return { ok: true, ranura: 'manoSecundaria', quitar };
  }

  // Armas
  if (ranuraPedida === 'manoSecundaria') {
    if (!tieneRasgo(b, 'ligera')) return { ok: false, motivo: 'En la mano secundaria solo cabe un arma ligera' };
    const principal = baseEn('armaPrincipal');
    if (principal && !tieneRasgo(principal, 'ligera')) {
      return { ok: false, motivo: 'Para llevar dos armas, la de la mano principal también debe ser ligera' };
    }
    if (enRanura('manoSecundaria')) quitar.push('manoSecundaria');
    return { ok: true, ranura: 'manoSecundaria', quitar };
  }
  if (enRanura('armaPrincipal')) quitar.push('armaPrincipal');
  const secundaria = baseEn('manoSecundaria');
  if (secundaria) {
    if (tieneRasgo(b, 'dos_manos')) quitar.push('manoSecundaria');
    else if (secundaria.tipo === 'arma' && !tieneRasgo(b, 'ligera')) quitar.push('manoSecundaria');
  }
  return { ok: true, ranura: 'armaPrincipal', quitar };
}

/** Equipa (o lanza un error con el motivo). Devuelve la ranura usada. */
export function equipar(jugador, uid, c, ranuraPedida = null) {
  const r = comprobarEquipar(jugador, uid, c, ranuraPedida);
  if (!r.ok) throw new Error(r.motivo);
  for (const q of r.quitar) jugador.equipo[q] = null;
  const anterior = ranuraDe(jugador, uid);
  if (anterior) jugador.equipo[anterior] = null; // se cambia de mano
  jugador.equipo[r.ranura] = uid;
  ajustarVida(jugador, c);
  return r.ranura;
}

export function quitarRanura(jugador, ranura, c) {
  if (!RANURAS.includes(ranura)) throw new Error(`Ranura desconocida: ${ranura}`);
  jugador.equipo[ranura] = null;
  ajustarVida(jugador, c);
}

/** Tira (elimina) un objeto, o parte de un montón. */
export function tirarObjeto(jugador, uid, c, cantidad = null) {
  const inst = buscarObjeto(jugador, uid);
  if (!inst) throw new Error('Ese objeto no está en el inventario');
  if (inst.cantidad && cantidad && cantidad < inst.cantidad) {
    inst.cantidad -= cantidad;
    return;
  }
  const r = ranuraDe(jugador, uid);
  if (r) jugador.equipo[r] = null;
  jugador.inventario = jugador.inventario.filter((o) => o.uid !== uid);
  ajustarVida(jugador, c);
}

/** Usa un consumible. Devuelve { texto, curado, tirada }. */
export function usarObjeto(jugador, uid, azar, c) {
  const inst = buscarObjeto(jugador, uid);
  if (!inst) throw new Error('Ese objeto no está en el inventario');
  const b = baseDe(inst, c);
  if (b.tipo !== 'consumible') throw new Error('Este objeto no se puede usar');
  if (b.quita) throw new Error(`${b.nombre}: úsalo en combate cuando estés ${b.quita}`);
  if (!b.cura) throw new Error(`${b.nombre}: no tiene efecto ahora`);
  const maximo = calcularFicha(jugador, c).pvMax.valor;
  if (jugador.pv >= maximo) throw new Error('Ya tienes la vida completa');
  const tirada = azar.tirar(b.cura);
  const antes = jugador.pv;
  jugador.pv = Math.min(maximo, jugador.pv + tirada.total);
  tirarObjeto(jugador, uid, c, 1);
  const curado = jugador.pv - antes;
  return { tirada, curado, texto: `${b.nombre}: ${tirada.expresion} = ${tirada.total}, recuperas ${curado} PV` };
}

/** Entrega el equipo y el oro iniciales de la clase y equipa lo que se pueda. */
export function darEquipoInicial(jugador, c) {
  if (jugador.equipoInicialRecibido) throw new Error('Ya recibiste el equipo inicial');
  const clase = c.clases[jugador.clase];
  const uids = clase.equipoInicial.map(({ objeto, cantidad }) => recibirObjeto(jugador, objetoBasico(objeto, c, cantidad ?? 1), c));
  for (const uid of uids) {
    const b = baseDe(buscarObjeto(jugador, uid), c);
    if (!esEquipable(b)) continue;
    let r = comprobarEquipar(jugador, uid, c);
    if (r.ok && r.quitar.length && tieneRasgo(b, 'ligera')) r = comprobarEquipar(jugador, uid, c, 'manoSecundaria');
    if (r.ok && !r.quitar.length) equipar(jugador, uid, c, r.ranura === 'manoSecundaria' ? 'manoSecundaria' : null);
  }
  jugador.oro += clase.oroInicial;
  jugador.equipoInicialRecibido = true;
  jugador.pv = calcularFicha(jugador, c).pvMax.valor;
}

/** Texto para la interfaz: qué pasará al equipar. */
export function explicarEquipar(jugador, uid, c, ranuraPedida = null) {
  const r = comprobarEquipar(jugador, uid, c, ranuraPedida);
  if (!r.ok) return r.motivo;
  const quitados = r.quitar.map((q) => nombreObjeto(buscarObjeto(jugador, jugador.equipo[q]), c));
  return `Se equipará en ${NOMBRE_RANURA[r.ranura].toLowerCase()}${quitados.length ? `; te quitarás ${quitados.join(' y ')}` : ''}.`;
}
