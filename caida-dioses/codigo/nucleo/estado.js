// ─────────────────────────────────────────────────────────────
// ESTADO DE LA PARTIDA
// Toda la partida es UN objeto de datos simples (texto, números,
// listas). Nada de funciones dentro: así se puede guardar, copiar y
// revisar. Guardar la partida = guardar este objeto.
//
// VERSION_ESTADO sube cada vez que cambie la forma del estado; la
// etapa de guardado convertirá las partidas antiguas a la nueva forma.
// ─────────────────────────────────────────────────────────────

import { nuevoEstadoAzar } from './azar.js';

export const VERSION_ESTADO = 9;
// Historial: v1 (etapas 0-2) → v2 (etapa 3): el jugador gana oro, inventario y equipo.
//            v2 → v3 (etapa 4): usos gastados de habilidades y combate en curso.
//            v3 → v4 (etapa 5): posición en el mapa, casillas descubiertas y lugares.
//            v4 → v5 (etapa 6): relato (escenas narradas) y ajustes del narrador.
//            v5 → v6 (etapa 7): trato con los personajes y conversación en curso.
//            v6 → v7 (etapa 8): misiones (encargos e historia principal).

export function crearEstadoInicial({ semilla, nombre = 'Partida sin nombre', id = nuevoId(), ahora = Date.now() }) {
  if (!Number.isInteger(semilla) || semilla < 0) {
    throw new Error('crearEstadoInicial: la semilla debe ser un entero positivo');
  }
  return {
    version: VERSION_ESTADO,
    meta: {
      id,                     // identifica la partida aunque cambie de ranura
      nombre: String(nombre).slice(0, 60),
      creada: ahora,          // milisegundos; solo informativo
      cambios: 0,             // cuántos cambios ha tenido la partida
    },
    semilla,                  // origen de todo el azar y del mundo
    azar: nuevoEstadoAzar(semilla),
    tiempo: { dia: 1, hora: 8 }, // calendario de juego (etapa 5)
    jugador: null,            // personaje (etapa 2)
    combate: null,            // pelea en curso, si la hay (etapa 4)
    mundo: crearMundo(),      // solo lo que difiere del mundo generado (etapa 5)
    facciones: {},            // cuánto ha cambiado tu reputación con cada facción (etapa 9)
    misiones: crearMisiones(), // encargos e historia principal (etapa 8)
    cronica: [],              // noticias: lo que se cuenta de ti y sucesos del mundo (etapa 9)
    situacion: null,          // situación pendiente en el camino (etapa 9)
    improvisado: null,        // { dia, premios }: intentos premiados hoy (etapa 9b)
    memoria: crearMemoria(),  // memoria de la campaña (etapa 10)
    relato: [],               // escenas recientes: hechos y su narración (etapa 6)
    ajustes: { narrador: 'auto' }, // preferencias de la partida
    gente: {},                // cómo te llevas con cada personaje (etapa 7)
    conversacion: null,       // conversación en curso (etapa 7)
  };
}

/** Memoria de la campaña (etapa 10): capítulos resumidos, hitos y gente conocida. */
export function crearMemoria() {
  return { capitulos: [], hitos: [], conocidos: {} };
}

/** Misiones: capítulo de la historia, encargos en curso y terminados (etapa 8). */
export function crearMisiones() {
  return {
    historia: { capitulo: 0, terminada: false, jefe: false },
    activas: [],
    hechas: [],
    vencidos: {}, // enemigos vencidos de cada tipo (para las cacerías)
    tomadas: {},  // personaje → periodo cuyo encargo ya aceptaste
    siguiente: 1,
  };
}

/** Lo que la partida guarda del mundo: el mapa en sí se regenera con la semilla. */
export function crearMundo() {
  return {
    cambios: {},
    continente: null,   // dónde está el personaje (null: aún no ha empezado el viaje)
    posicion: null,     // { x, y } en el mapa de ese continente
    descubierto: {},    // por continente: casillas vistas, en texto compacto
    lugares: {},        // por lugar: { visitado, despejado }
    periodo: null,      // último bloque de días cuyos sucesos ya se aplicaron (etapa 9)
  };
}

function nuevoId() {
  if (globalThis.crypto?.randomUUID) return crypto.randomUUID();
  return 'p-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
}

/** Copia profunda e independiente del estado. */
export function clonar(estado) {
  return structuredClone(estado);
}

/**
 * Revisa que el estado tenga la forma esperada.
 * Devuelve una lista de problemas (vacía si todo está bien).
 */
export function validarEstado(estado) {
  const problemas = [];
  const exigir = (condicion, texto) => { if (!condicion) problemas.push(texto); };

  if (!estado || typeof estado !== 'object') return ['El estado no es un objeto'];

  exigir(estado.version === VERSION_ESTADO, `Versión ${estado.version}; se esperaba ${VERSION_ESTADO}`);
  exigir(estado.meta && typeof estado.meta.id === 'string' && estado.meta.id, 'Falta meta.id');
  exigir(typeof estado.meta?.nombre === 'string', 'Falta meta.nombre');
  exigir(Number.isInteger(estado.meta?.cambios), 'Falta meta.cambios');
  exigir(Number.isInteger(estado.semilla), 'Falta la semilla');
  exigir(estado.azar && Number.isInteger(estado.azar.s), 'Falta el estado del azar');
  exigir(estado.tiempo && Number.isInteger(estado.tiempo.dia) && estado.tiempo.dia >= 1, 'Día no válido');
  exigir(Number.isInteger(estado.tiempo?.hora) && estado.tiempo.hora >= 0 && estado.tiempo.hora < 24, 'Hora no válida');
  if (estado.jugador !== null) {
    const j = estado.jugador;
    const enteroDesde = (v, min) => Number.isInteger(v) && v >= min;
    exigir(j && typeof j === 'object', 'El jugador no es válido');
    exigir(typeof j?.nombre === 'string' && j.nombre.length > 0, 'El jugador no tiene nombre');
    exigir(typeof j?.raza === 'string' && typeof j?.clase === 'string', 'El jugador no tiene raza o clase');
    exigir(j?.reparto && Object.values(j.reparto).every(Number.isInteger), 'El reparto de atributos no es válido');
    exigir(enteroDesde(j?.nivel, 1), 'Nivel del jugador no válido');
    exigir(enteroDesde(j?.experiencia, 0), 'Experiencia del jugador no válida');
    exigir(enteroDesde(j?.pv, 0), 'Vida del jugador no válida');
    exigir(enteroDesde(j?.oro, 0), 'Oro del jugador no válido');
    exigir(enteroDesde(j?.contadorObjetos, 0), 'Contador de objetos no válido');
    exigir(typeof j?.equipoInicialRecibido === 'boolean', 'Falta equipoInicialRecibido');
    const inventario = Array.isArray(j?.inventario) ? j.inventario : null;
    exigir(inventario, 'El inventario debe ser una lista');
    const uids = new Set();
    for (const o of inventario ?? []) {
      const bien = o && typeof o.uid === 'string' && typeof o.base === 'string' && typeof o.rareza === 'string'
        && Array.isArray(o.propiedades) && (o.cantidad === undefined || enteroDesde(o.cantidad, 1)) && !uids.has(o.uid);
      exigir(bien, `Objeto del inventario no válido (${o?.uid ?? '?'})`);
      uids.add(o?.uid);
    }
    exigir(j?.usosGastados && typeof j.usosGastados === 'object' && Object.values(j.usosGastados).every((v) => enteroDesde(v, 0)),
      'Usos gastados de habilidades no válidos');
    const equipo = j?.equipo;
    exigir(equipo && typeof equipo === 'object', 'Falta el equipo');
    const usados = new Set();
    for (const [ranura, uid] of Object.entries(equipo ?? {})) {
      exigir(uid === null || (uids.has(uid) && !usados.has(uid)), `Equipo no válido en ${ranura}`);
      if (uid) usados.add(uid);
    }
  }
  if (estado.combate !== null) {
    const k = estado.combate;
    exigir(estado.jugador !== null, 'Hay un combate sin personaje');
    exigir(k && typeof k === 'object' && k.luchadores && typeof k.luchadores === 'object' && k.luchadores.jugador, 'Combate no válido');
    exigir(Array.isArray(k?.orden) && k.orden.every((id) => k.luchadores?.[id]), 'Orden de turnos no válido');
    exigir(Number.isInteger(k?.turno) && k.turno >= 0 && k.turno < (k?.orden?.length ?? 0), 'Turno de combate no válido');
    exigir(Number.isInteger(k?.ronda) && k.ronda >= 1, 'Ronda de combate no válida');
    exigir(Array.isArray(k?.registro), 'Registro de combate no válido');
  }
  const m = estado.mundo;
  exigir(m && typeof m.cambios === 'object', 'Falta mundo.cambios');
  exigir((m?.continente === null) === (m?.posicion === null), 'Mundo: continente y posición no casan');
  exigir(m?.continente === null || typeof m?.continente === 'string', 'Mundo: continente no válido');
  exigir(m?.posicion === null || (Number.isInteger(m?.posicion?.x) && Number.isInteger(m?.posicion?.y) && m.posicion.x >= 0 && m.posicion.y >= 0),
    'Mundo: posición no válida');
  exigir(m?.continente === null || estado.jugador !== null, 'Mundo: posición sin personaje');
  exigir(m?.descubierto && typeof m.descubierto === 'object' && Object.values(m.descubierto).every((t) => typeof t === 'string' && /^[0-9a-f]*$/.test(t)),
    'Mundo: casillas descubiertas no válidas');
  exigir(m?.lugares && typeof m.lugares === 'object'
    && Object.values(m.lugares).every((l) => l && typeof l.visitado === 'boolean' && typeof l.despejado === 'boolean'), 'Mundo: lugares no válidos');
  exigir(m?.periodo === null || Number.isInteger(m?.periodo), 'Mundo: periodo no válido');
  exigir(Array.isArray(estado.cronica) && estado.cronica.every((n) => n && ['hazana', 'fechoria', 'mundo'].includes(n.tipo)
    && typeof n.texto === 'string' && Number.isInteger(n.dia) && (n.continente === null || typeof n.continente === 'string')), 'Noticias no válidas');
  exigir(estado.facciones && typeof estado.facciones === 'object' && !Array.isArray(estado.facciones)
    && Object.values(estado.facciones).every((v) => Number.isInteger(v) && Math.abs(v) <= 300), 'Reputación no válida');
  const s = estado.situacion;
  exigir(s === null || (s && typeof s.id === 'string' && typeof s.continente === 'string' && Number.isInteger(s.x) && Number.isInteger(s.y)
    && Number.isInteger(s.dia) && Number.isInteger(s.nivel)), 'Situación no válida');
  const im = estado.improvisado;
  exigir(im === null || (im && Number.isInteger(im.dia) && Number.isInteger(im.premios) && im.premios >= 0), 'Intentos del día no válidos');
  const mem = estado.memoria;
  exigir(mem && Array.isArray(mem.capitulos) && mem.capitulos.every((k) => k && Number.isInteger(k.n) && Number.isInteger(k.desde) && Number.isInteger(k.hasta)
    && typeof k.resumen === 'string' && (k.narracion === null || typeof k.narracion === 'string') && (k.fuente === null || typeof k.fuente === 'string')),
  'Memoria: capítulos no válidos');
  exigir(Array.isArray(mem?.hitos) && mem.hitos.every((x) => x && Number.isInteger(x.dia) && typeof x.texto === 'string'), 'Memoria: hitos no válidos');
  exigir(mem?.conocidos && typeof mem.conocidos === 'object' && !Array.isArray(mem.conocidos)
    && Object.values(mem.conocidos).every((p) => p && typeof p.nombre === 'string' && Array.isArray(p.notas) && Number.isInteger(p.ultima)),
  'Memoria: gente conocida no válida');
  const M = estado.misiones;
  exigir(M && typeof M === 'object' && M.historia && Number.isInteger(M.historia.capitulo) && M.historia.capitulo >= 0
    && typeof M.historia.terminada === 'boolean' && typeof M.historia.jefe === 'boolean', 'Misiones: historia no válida');
  exigir(Array.isArray(M?.activas) && M.activas.every((m) => m && typeof m.id === 'string' && typeof m.pnj === 'string' && m.objetivo
    && typeof m.objetivo.tipo === 'string' && Number.isInteger(m.plazo) && Number.isInteger(m.recompensa?.oro) && Number.isInteger(m.recompensa?.xp)),
  'Misiones: encargos no válidos');
  exigir(Array.isArray(M?.hechas) && M.hechas.every((m) => m && typeof m.titulo === 'string' && ['cumplida', 'fallida', 'abandonada'].includes(m.resultado)), 'Misiones: historial no válido');
  exigir(M?.vencidos && typeof M.vencidos === 'object' && Object.values(M.vencidos).every((n) => Number.isInteger(n) && n >= 0), 'Misiones: recuento de enemigos no válido');
  exigir(M?.tomadas && typeof M.tomadas === 'object' && Number.isInteger(M?.siguiente), 'Misiones: faltan datos');

  exigir(Array.isArray(estado.relato), 'El relato debe ser una lista');
  for (const e of Array.isArray(estado.relato) ? estado.relato : []) {
    const bien = e && Number.isInteger(e.id) && Number.isInteger(e.dia) && Number.isInteger(e.hora) && Array.isArray(e.hechos)
      && e.hechos.every((x) => x && typeof x.tipo === 'string') && (e.narracion === null || typeof e.narracion === 'string')
      && (e.sugerencias === undefined || (Array.isArray(e.sugerencias) && e.sugerencias.every((x) => x && typeof x.clave === 'string' && typeof x.texto === 'string')));
    exigir(bien, `Escena del relato no válida (${e?.id ?? '?'})`);
  }
  exigir(['auto', 'pedir', 'no'].includes(estado.ajustes?.narrador), 'Ajuste del narrador no válido');

  const g = estado.gente;
  exigir(g && typeof g === 'object' && !Array.isArray(g), 'Falta el trato con la gente');
  for (const [id, r] of Object.entries(g && typeof g === 'object' ? g : {})) {
    const bien = r && Number.isInteger(r.actitud) && r.actitud >= -100 && r.actitud <= 100 && Number.isInteger(r.dia)
      && ['charla', 'regateo', 'favor', 'rumores'].every((k) => Number.isInteger(r[k]) && r[k] >= 0)
      && (r.descuento === null || (r.descuento && r.descuento.valor >= 0 && r.descuento.valor < 1 && Number.isInteger(r.descuento.hasta)));
    exigir(bien, `Trato con «${id}» no válido`);
  }
  const k = estado.conversacion;
  if (k !== null) {
    const bien = k && typeof k.pnj === 'string' && typeof k.lugar === 'string' && Array.isArray(k.lineas) && Number.isInteger(k.siguiente)
      && (k.pendiente === null || k.pendiente === 'atacar') && typeof k.cerrada === 'boolean' && (k.oferta === undefined || k.oferta === null || typeof k.oferta === 'object')
      && k.lineas.every((l) => l && Number.isInteger(l.id) && ['jugador', 'pnj', 'sistema'].includes(l.quien) && (l.texto === null || typeof l.texto === 'string'));
    exigir(bien, 'Conversación no válida');
  }

  const motivo = motivoNoGuardable(estado);
  if (motivo) problemas.push(`No se puede guardar: ${motivo}`);

  return problemas;
}

/** Comprueba que solo haya datos simples (lo que JSON sabe guardar). */
function motivoNoGuardable(valor, ruta = 'estado') {
  if (valor === null) return null;
  const tipo = typeof valor;
  if (tipo === 'string' || tipo === 'boolean') return null;
  if (tipo === 'number') return Number.isFinite(valor) ? null : `${ruta} no es un número finito`;
  if (tipo !== 'object') return `${ruta} es de tipo ${tipo}`;
  if (Array.isArray(valor)) {
    for (let i = 0; i < valor.length; i++) {
      const m = motivoNoGuardable(valor[i], `${ruta}[${i}]`);
      if (m) return m;
    }
    return null;
  }
  const proto = Object.getPrototypeOf(valor);
  if (proto !== Object.prototype && proto !== null) return `${ruta} no es un objeto simple`;
  for (const [clave, v] of Object.entries(valor)) {
    if (v === undefined) return `${ruta}.${clave} es undefined`;
    const m = motivoNoGuardable(v, `${ruta}.${clave}`);
    if (m) return m;
  }
  return null;
}
