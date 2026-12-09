// ─────────────────────────────────────────────────────────────
// MIGRACIONES
// Cuando el juego crezca, la forma de la partida cambiará (nuevos
// campos, campos renombrados...). Cada vez que eso pase:
//   1. se sube VERSION_ESTADO en nucleo/estado.js,
//   2. se añade aquí una función que convierte la versión anterior
//      en la nueva.
// Así una partida guardada hace meses sigue cargando: se convierte
// paso a paso (1→2→3...) hasta la versión actual.
// ─────────────────────────────────────────────────────────────

import { VERSION_ESTADO } from '../nucleo/estado.js';

/**
 * Clave = versión de origen. Cada función recibe una copia del estado
 * en esa versión y devuelve el estado en la versión siguiente.
 * Las conversiones solo tocan datos: no usan el catálogo, para que
 * sigan funcionando aunque /datos cambie en el futuro.
 */
export const MIGRACIONES = {
  // v1 → v2 (etapa 3): el personaje gana oro, inventario y equipo vacíos.
  // El equipo inicial de su clase se puede recibir desde el inventario.
  1: (e) => {
    if (e.jugador) {
      e.jugador.oro = 0;
      e.jugador.inventario = [];
      e.jugador.equipo = { armaPrincipal: null, manoSecundaria: null, armadura: null, amuleto: null, anillo: null };
      e.jugador.contadorObjetos = 0;
      e.jugador.equipoInicialRecibido = false;
    }
    e.version = 2;
    return e;
  },
  // v2 → v3 (etapa 4): habilidades con usos y combates que se guardan a medias.
  2: (e) => {
    if (e.jugador) e.jugador.usosGastados = {};
    e.combate = null;
    e.version = 3;
    return e;
  },
  // v3 → v4 (etapa 5): el mundo guarda posición, casillas vistas y lugares.
  // El personaje aún no está en el mapa: lo colocará el botón «Empezar el viaje».
  3: (e) => {
    e.mundo = { cambios: e.mundo?.cambios ?? {}, continente: null, posicion: null, descubierto: {}, lugares: {} };
    e.version = 4;
    return e;
  },
  // v4 → v5 (etapa 6): relato narrado y ajustes (el narrador empieza en automático).
  4: (e) => {
    e.relato = [];
    e.ajustes = { narrador: 'auto' };
    e.version = 5;
    return e;
  },
  // v5 → v6 (etapa 7): trato con los personajes y conversación en curso.
  5: (e) => {
    e.gente = {};
    e.conversacion = null;
    e.version = 6;
    return e;
  },
  // v6 → v7 (etapa 8): misiones. La historia empieza en el primer capítulo.
  6: (e) => {
    e.misiones = {
      historia: { capitulo: 0, terminada: false, jefe: false }, activas: [], hechas: [], vencidos: {}, tomadas: {}, siguiente: 1,
    };
    if (e.conversacion) e.conversacion.oferta = null;
    e.version = 7;
    return e;
  },
  // v7 → v8 (etapa 9): reputación (cambios sobre la de partida), noticias,
  // sucesos del mundo (se empiezan a contar desde hoy) y situación pendiente.
  7: (e) => {
    e.facciones = {};
    e.cronica = [];
    if (e.mundo) e.mundo.periodo = null;
    e.situacion = null;
    e.version = 8;
    return e;
  },
  // v8 → v9 (etapa 10): intentos improvisados del día y memoria de la
  // campaña (empieza vacía: lo anterior sigue en el relato reciente).
  8: (e) => {
    e.improvisado = null;
    e.memoria = { capitulos: [], hitos: [], conocidos: {} };
    e.version = 9;
    return e;
  },
};

export function migrar(estado, { hasta = VERSION_ESTADO, migraciones = MIGRACIONES } = {}) {
  if (!estado || !Number.isInteger(estado.version)) {
    throw new Error('La partida no indica su versión: no se puede cargar');
  }
  if (estado.version > hasta) {
    throw new Error(
      `Esta partida es de una versión más nueva del juego (formato v${estado.version}; este juego usa v${hasta}).`,
    );
  }
  let actual = structuredClone(estado);
  const pasos = [];
  while (actual.version < hasta) {
    const desde = actual.version;
    const paso = migraciones[desde];
    if (!paso) throw new Error(`No hay conversión desde el formato v${desde}`);
    actual = paso(actual);
    if (actual?.version !== desde + 1) {
      throw new Error(`La conversión desde v${desde} no dejó la partida en v${desde + 1}`);
    }
    pasos.push(`v${desde} → v${desde + 1}`);
  }
  return { estado: actual, pasos };
}
