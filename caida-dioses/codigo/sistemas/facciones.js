// ─────────────────────────────────────────────────────────────
// SISTEMA: FACCIONES Y NOTICIAS
// Cinco grupos del mundo (datos/facciones.json) recuerdan lo que
// haces. La partida guarda solo cuánto ha cambiado tu reputación con
// cada uno (estado.facciones); el valor de partida sale de tu raza.
//
// También guarda lo que se cuenta de ti (estado.cronica): hazañas y
// fechorías que la gente comenta, y los sucesos del mundo. La gente
// de un continente se entera al momento de lo que haces allí, y la
// de los demás, unos días después.
//
// No depende de ningún otro sistema: los demás le avisan.
// ─────────────────────────────────────────────────────────────

import { anotarHecho } from './relato.js';

const limitar = (v) => Math.max(-100, Math.min(100, Math.round(v)));

const faccion = (id, c) => c.facciones.lista.find((f) => f.id === id);

/** Reputación actual con una facción (-100 a 100). */
export function reputacion(estado, id, c) {
  const f = faccion(id, c);
  if (!f) return 0;
  const inicial = f.inicial?.[estado.jugador?.raza] ?? 0;
  return limitar(inicial + (estado.facciones?.[id] ?? 0));
}

export function nivelReputacion(valor, c) {
  let elegido = c.facciones.niveles[0];
  for (const n of c.facciones.niveles) if (valor >= n.desde) elegido = n;
  return elegido;
}

const indiceNivel = (id, c) => c.facciones.niveles.findIndex((n) => n.id === id);

/** ¿Llega la reputación al menos a ese nivel? */
export function alMenos(estado, faccionId, nivelId, c) {
  return indiceNivel(nivelReputacion(reputacion(estado, faccionId, c), c).id, c) >= indiceNivel(nivelId, c);
}

/** Facción a la que pertenece un oficio (o null). */
export function faccionDeOficio(oficio, c) {
  return c.facciones?.lista.find((f) => f.oficios.includes(oficio))?.id ?? null;
}

/** Facción a la que pertenece un enemigo (o null). */
export function faccionDeEnemigo(base, c) {
  return c.facciones?.lista.find((f) => f.miembros.includes(base))?.id ?? null;
}

/** Cuánto suma tu reputación a la actitud inicial de alguien de ese oficio. */
export function bonoActitud(estado, oficio, c) {
  const f = faccionDeOficio(oficio, c);
  return f ? Math.round(reputacion(estado, f, c) * c.facciones.actitud) : 0;
}

/** ¿Te niega la palabra la gente de ese oficio por ser enemigo de su facción? */
export function teRechazan(estado, oficio, c) {
  const f = faccionDeOficio(oficio, c);
  return Boolean(f) && nivelReputacion(reputacion(estado, f, c), c).id === 'enemigo';
}

/** Todas las facciones con su reputación, para mostrarlas. */
export function describirFacciones(estado, c) {
  return c.facciones.lista.map((f) => {
    const valor = reputacion(estado, f.id, c);
    const n = nivelReputacion(valor, c);
    return { id: f.id, nombre: f.nombre, descripcion: f.descripcion, valor, nivel: n.id, nivelNombre: n.nombre };
  });
}

/**
 * Cambia reputaciones: `cambios` = { faccion: delta }. Si alguna cambia
 * de nivel, lo anota en el relato. Devuelve los textos de lo que cambió.
 */
export function cambiarReputacion(estado, cambios, c) {
  if (!estado.jugador || !c.facciones) return [];
  const textos = [];
  for (const [id, delta] of Object.entries(cambios ?? {})) {
    if (!delta || !faccion(id, c)) continue;
    const antes = reputacion(estado, id, c);
    const ahora = limitar(antes + delta); // lo que pasa de -100..100 no se guarda
    estado.facciones[id] = ahora - (faccion(id, c).inicial?.[estado.jugador.raza] ?? 0);
    if (ahora === antes) continue;
    textos.push(`${faccion(id, c).nombre}: ${ahora > antes ? '+' : '−'}${Math.abs(ahora - antes)}`);
    const na = nivelReputacion(antes, c); const nb = nivelReputacion(ahora, c);
    if (na.id !== nb.id) {
      anotarHecho(estado, 'fama', { faccion: faccion(id, c).nombre, nivel: nb.nombre.toLowerCase(), sube: ahora > antes });
    }
  }
  return textos;
}

/** Reputación por los enemigos vencidos en un combate (ids base). */
export function porVencidos(estado, bases, c) {
  if (!c.facciones) return [];
  const F = c.facciones;
  const suma = {};
  const sumar = (id, v) => { suma[id] = (suma[id] ?? 0) + v; };
  for (const b of bases) {
    const de = faccionDeEnemigo(b, c);
    if (de) {
      sumar(de, F.matarMiembro);
      for (const r of faccion(de, c).rivales) sumar(r, F.matarRival);
    }
    for (const f of F.lista) if (f.gustan.includes(b)) sumar(f.id, F.gusta);
  }
  for (const k of Object.keys(suma)) suma[k] = Math.max(-F.maximoPorCombate, Math.min(F.maximoPorCombate, suma[k]));
  return cambiarReputacion(estado, suma, c);
}

/** ¿Te dejan pasar los de este encuentro? (todos de una facción que te aprecia). Devuelve la facción o null. */
export function teDejanPasar(estado, encuentro, c) {
  if (!c.facciones || !estado.jugador) return null;
  const fs = new Set(encuentro.enemigos.map((g) => faccionDeEnemigo(g.id, c)));
  if (fs.size !== 1) return null;
  const [f] = fs;
  return f && alMenos(estado, f, c.facciones.dejanPasar, c) ? f : null;
}

export function nombreFaccion(id, c) {
  return faccion(id, c)?.nombre ?? id;
}

// ── Noticias: lo que se cuenta ────────────────────────────────

/**
 * Anota una noticia. tipo: «hazana», «fechoria» o «mundo».
 * continente: dónde pasó (la gente de allí lo sabe al momento).
 */
export function anotarNoticia(estado, tipo, texto, continente, c) {
  if (!Array.isArray(estado.cronica)) return;
  estado.cronica.push({ tipo, texto: String(texto).slice(0, 200), dia: estado.tiempo.dia, continente: continente ?? null });
  const max = c.facciones?.noticias.maximo ?? 30;
  if (estado.cronica.length > max) estado.cronica.splice(0, estado.cronica.length - max);
}

/** Lo que se sabe de ti en un continente hoy (lo más reciente primero). */
export function noticiasConocidas(estado, continente, c) {
  const { difusion, olvido } = c.facciones.noticias;
  const hoy = estado.tiempo.dia;
  return (estado.cronica ?? []).filter((n) => n.tipo !== 'mundo' && hoy - n.dia <= olvido
    && (n.continente === continente || hoy - n.dia >= difusion)).reverse();
}
