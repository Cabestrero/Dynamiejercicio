// ─────────────────────────────────────────────────────────────
// SISTEMA: MISIONES
// Dos clases de misión, todas con objetivos que el código comprueba
// mirando la partida (nunca la IA):
//   · ENCARGOS: los ofrece la gente al pedirle trabajo. Limpiar un
//     lugar, cazar criaturas, llevar un paquete o encontrar un lugar.
//     Tienen plazo: hay que volver a cobrar (o entregar) a tiempo.
//   · HISTORIA: capítulos fijos de datos/misiones.json que recorren
//     los cinco continentes hasta el cadáver del padre de los dioses.
//
// Los objetivos se comprueban al mirarlos («¿está despejado?»,
// «¿has vencido ya 5 lobos desde que lo aceptaste?»), así que ningún
// otro sistema necesita avisar a este. El combate solo apunta cuántos
// enemigos de cada tipo has vencido (estado.misiones.vencidos).
// ─────────────────────────────────────────────────────────────

import { derivarSemilla, crearAzar } from '../nucleo/azar.js';
import { generarContinente, mapaActual, lugarActual, descubiertas, distanciaHex, nivelZona } from './mundo.js';
import { generarPnj, ajustarTrato } from './trato.js';
import { ganarExperiencia } from './progreso.js';
import { recibirObjeto, buscarObjeto } from './inventario.js';
import { generarObjeto, nombreObjeto } from './objetos.js';
import { iniciarCombate } from './combate.js';
import { anotarHecho } from './relato.js';
import { cambiarReputacion, faccionDeOficio, anotarNoticia } from './facciones.js';
import { rellenar } from '../ia/plantillas.js';

export { crearMisiones } from '../nucleo/estado.js';

export const TIPOS_OBJETIVO = ['despejar', 'visitar', 'cazar', 'llevar', 'jefe'];

const RUMBOS = ['este', 'noreste', 'norte', 'noroeste', 'oeste', 'suroeste', 'sur', 'sureste'];
function direccion(a, b) {
  const px = (p) => p.x + 0.5 * (p.y & 1);
  const angulo = Math.atan2(-(b.y - a.y) * 0.866, px(b) - px(a));
  return RUMBOS[(Math.round(angulo / (Math.PI / 4)) + 8) % 8];
}

const articulo = (nombre) => (/^ruinas$/i.test(nombre) ? 'unas' : /a$/i.test(nombre) || /^capital$/i.test(nombre) ? 'una' : 'un');
const conArticulo = (tipo) => `${articulo(tipo.nombre)} ${tipo.nombre.toLowerCase()}`;

// ── Objetivos ─────────────────────────────────────────────────

/** ¿Se ha cumplido ya el objetivo? */
export function objetivoCumplido(estado, o) {
  const l = estado.mundo.lugares;
  switch (o.tipo) {
    case 'visitar': return Boolean(l[o.lugar]?.visitado);
    case 'despejar': return Boolean(l[o.lugar]?.despejado);
    case 'cazar': return (estado.misiones.vencidos[o.enemigo] ?? 0) - (o.base ?? 0) >= o.cantidad;
    case 'jefe': return Boolean(estado.misiones.historia.jefe);
    default: return false; // llevar: se cumple al entregar
  }
}

function progresoTexto(estado, o) {
  if (o.tipo === 'cazar') {
    const n = Math.min(o.cantidad, Math.max(0, (estado.misiones.vencidos[o.enemigo] ?? 0) - (o.base ?? 0)));
    return `${n} / ${o.cantidad} × ${o.nombreEnemigo}`;
  }
  if (o.tipo === 'llevar') return `Entrégalo a ${o.destinatarioNombre} en ${o.nombre}`;
  const verbo = { visitar: 'Llegar a', despejar: 'Despejar', jefe: 'Vencer en' }[o.tipo];
  return `${verbo} ${o.nombre}`;
}

// ── Historia ──────────────────────────────────────────────────

/** El lugar concreto de un objetivo de la historia (sale de la semilla). */
export function lugarDeObjetivo(semilla, objetivo, c) {
  const mapa = generarContinente(semilla, objetivo.continente, c);
  const dist = (l) => mapa.distancia[l.y * mapa.ancho + l.x];
  const lista = mapa.lugares.filter((l) => l.tipo === objetivo.lugar)
    .sort((a, b) => (objetivo.cual === 'lejos' ? dist(b) - dist(a) : dist(a) - dist(b)) || a.id.localeCompare(b.id));
  return lista[0] ?? null;
}

function objetivoCapitulo(estado, cap, c) {
  const l = lugarDeObjetivo(estado.semilla, cap.objetivo, c);
  return { ...cap.objetivo, tipoLugar: cap.objetivo.lugar, lugar: l.id, nombre: l.nombre, x: l.x, y: l.y, encuentro: cap.objetivo.encuentro ?? null };
}

export function capituloActual(estado, c) {
  const h = estado.misiones.historia;
  return h.terminada ? null : c.misiones.historia[h.capitulo] ?? null;
}

/** Todo lo que la pantalla necesita del capítulo en curso. */
export function describirCapitulo(estado, c) {
  const cap = capituloActual(estado, c);
  if (!cap) return null;
  const o = objetivoCapitulo(estado, cap, c);
  const def = c.continentes[o.continente];
  const cumplido = objetivoCumplido(estado, o);
  const aqui = estado.mundo.continente === o.continente && lugarActual(estado, c)?.id === o.lugar;
  return {
    numero: estado.misiones.historia.capitulo + 1, total: c.misiones.historia.length, titulo: cap.titulo, encargo: cap.encargo,
    objetivo: o, continente: def.nombre, progreso: `${progresoTexto(estado, o)} (${def.nombre})`, cumplido,
    puedeEnfrentar: o.tipo === 'jefe' && !cumplido && aqui && !estado.combate,
    recompensa: textoRecompensa(cap.recompensa, c),
  };
}

export function textoRecompensa(r, c) {
  const partes = [];
  if (r.oro) partes.push(`${r.oro} de oro`);
  if (r.xp) partes.push(`${r.xp} de experiencia`);
  if (r.objeto) partes.push(`un objeto ${c.rarezas[r.objeto]?.nombre.toLowerCase() ?? r.objeto}`);
  return partes.join(', ') || 'nada';
}

function darRecompensa(estado, { oro = 0, xp = 0, objeto = null }, azar, c) {
  const j = estado.jugador;
  j.oro += oro;
  const niveles = xp ? ganarExperiencia(j, xp, c) : [];
  let nombre = null;
  if (objeto) {
    const uid = recibirObjeto(j, generarObjeto(azar, c, { rareza: objeto }), c);
    nombre = nombreObjeto({ ...buscarObjeto(j, uid), cantidad: 1 }, c);
  }
  const textos = [];
  if (oro) textos.push(`+${oro} de oro`);
  if (xp) textos.push(`+${xp} de experiencia`);
  if (nombre) textos.push(nombre);
  for (const n of niveles) textos.push(`¡subes a nivel ${n}!`);
  return { niveles, objeto: nombre, texto: textos.join(', ') };
}

/** Cerrar el capítulo cumplido: recompensa y siguiente capítulo. */
export function continuarHistoria(estado, azar, c) {
  exigirPersonaje(estado);
  const cap = capituloActual(estado, c);
  if (!cap) throw new Error('La historia ya ha terminado');
  if (!objetivoCumplido(estado, objetivoCapitulo(estado, cap, c))) throw new Error('Todavía no has cumplido este capítulo');
  const r = darRecompensa(estado, cap.recompensa, azar, c);
  const h = estado.misiones.historia;
  h.capitulo += 1;
  h.jefe = false;
  const siguiente = c.misiones.historia[h.capitulo] ?? null;
  if (!siguiente) h.terminada = true;
  anotarHecho(estado, 'capitulo', {
    titulo: cap.titulo, cierre: cap.cierre, recompensa: r.texto, final: !siguiente,
    siguiente: siguiente?.titulo ?? null, encargo: siguiente?.encargo ?? null,
  });
  for (const n of r.niveles) anotarHecho(estado, 'nivel', { nivel: n });
  if (c.facciones) {
    cambiarReputacion(estado, siguiente ? c.facciones.acciones.capitulo : c.facciones.acciones.jefe, c);
    anotarNoticia(estado, 'hazana', siguiente ? `Se dice que cumpliste «${cap.titulo}».` : 'Venciste al sueño del Padre: el mundo ya no depende de los dioses.', cap.objetivo.continente, c);
  }
  return `Capítulo completado: ${cap.titulo}. ${r.texto ? `Recompensa: ${r.texto}.` : ''}${siguiente ? ` Empieza «${siguiente.titulo}».` : ' Has terminado la historia.'}`;
}

/** El combate final de la historia (en el sitio marcado). */
export function enfrentarJefe(estado, azar, c) {
  exigirPersonaje(estado);
  const d = describirCapitulo(estado, c);
  if (!d?.puedeEnfrentar) throw new Error('Aquí no hay nada a lo que enfrentarse');
  const e = c.encuentros[d.objetivo.encuentro];
  iniciarCombate(estado, d.objetivo.encuentro, azar, c, { origen: 'lugar', alGanar: { historia: capituloActual(estado, c).id } });
  anotarHecho(estado, 'explorar', {
    lugar: d.objetivo.nombre, tipoLugar: c.tiposLugar[d.objetivo.tipoLugar].nombre.toLowerCase(),
    encuentro: e.nombre, descripcion: e.descripcion, enemigos: e.enemigos.map((g) => `${g.cantidad} × ${c.enemigos[g.id].nombre}`),
  });
  return `Te enfrentas a ${e.nombre}.`;
}

// ── Encargos: qué ofrece cada personaje ───────────────────────

function exigirPersonaje(estado) {
  if (!estado.jugador) throw new Error('No hay personaje');
  if (!estado.mundo.continente) throw new Error('Todavía no has empezado el viaje');
}

const periodoDe = (estado, c) => Math.floor((estado.tiempo.dia - 1) / c.misiones.periodo);
const enUso = (estado) => new Set(estado.misiones.activas.map((m) => m.objetivo.lugar).filter(Boolean));

function recompensa(def, nivel, estado, c, factor = 1) {
  const precios = c.continentes[estado.mundo.continente].precios;
  return { oro: Math.max(5, Math.round(def.oro * nivel * precios * factor)), xp: def.xp * nivel };
}

function plazo(def, casillas) {
  return def.plazo.base + Math.ceil(casillas * def.plazo.porCasilla);
}

const GENERAR = {
  limpiar(estado, origen, mapa, def, az, c) {
    const usados = enUso(estado);
    const lista = mapa.lugares.filter((l) => c.tiposLugar[l.tipo].explorable && !estado.mundo.lugares[l.id]?.despejado && !usados.has(l.id))
      .sort((a, b) => distanciaHex(origen, a) - distanciaHex(origen, b)).slice(0, 3);
    if (!lista.length) return null;
    const l = az.elegir(lista);
    const casillas = distanciaHex(origen, l);
    return {
      datos: { destino: l.nombre, tipoLugar: conArticulo(c.tiposLugar[l.tipo]), direccion: direccion(origen, l), distancia: casillas },
      objetivo: { tipo: 'despejar', lugar: l.id, continente: mapa.id, nombre: l.nombre, x: l.x, y: l.y },
      dias: plazo(def, casillas), recompensa: recompensa(def, l.nivel, estado, c),
    };
  },
  explorar(estado, origen, mapa, def, az, c) {
    const usados = enUso(estado);
    const vistas = descubiertas(estado, mapa);
    const sinVer = (l) => !vistas[l.y * mapa.ancho + l.x];
    const posibles = mapa.lugares.filter((l) => ['santuario', 'ruinas', 'mazmorra', 'pueblo', 'puerto'].includes(l.tipo)
      && !estado.mundo.lugares[l.id]?.visitado && !usados.has(l.id));
    const lista = (posibles.some(sinVer) ? posibles.filter(sinVer) : posibles)
      .sort((a, b) => distanciaHex(origen, a) - distanciaHex(origen, b)).slice(0, 4);
    if (!lista.length) return null;
    const l = az.elegir(lista);
    const casillas = distanciaHex(origen, l);
    const datos = { destino: l.nombre, tipoLugar: conArticulo(c.tiposLugar[l.tipo]), direccion: direccion(origen, l), distancia: casillas };
    return {
      datos,
      objetivo: { tipo: 'visitar', lugar: l.id, continente: mapa.id, nombre: l.nombre, x: l.x, y: l.y, oculto: true, pista: `al ${datos.direccion}, a unas ${casillas} casillas de ${origen.nombre}` },
      dias: plazo(def, casillas), recompensa: recompensa(def, l.nivel, estado, c),
    };
  },
  cazar(estado, origen, mapa, def, az, c) {
    const nivel = nivelZona(mapa, origen.x, origen.y, c);
    const terrenos = new Set(c.continentes[mapa.id].biomas.map((b) => b.t));
    const lista = c.ordenEncuentros.map((id) => c.encuentros[id]).filter((e) => e.terrenos.some((t) => terrenos.has(t))
      && e.nivel[0] <= nivel + 1 && e.nivel[1] >= nivel - 1 && e.enemigos.some((g) => !c.enemigos[g.id].jefe));
    if (!lista.length) return null;
    const e = az.elegir(lista);
    const g = [...e.enemigos].filter((x) => !c.enemigos[x.id].jefe).sort((a, b) => b.cantidad - a.cantidad)[0];
    const cantidad = Math.max(3, Math.min(6, g.cantidad * 2));
    const nombreEnemigo = c.enemigos[g.id].nombre;
    return {
      datos: { enemigo: nombreEnemigo, cantidad, continente: c.continentes[mapa.id].nombre },
      objetivo: { tipo: 'cazar', enemigo: g.id, nombreEnemigo, cantidad, continente: mapa.id, base: 0 },
      dias: plazo(def, 0), recompensa: recompensa(def, Math.max(nivel, c.enemigos[g.id].nivel || 1), estado, c, cantidad / 4),
    };
  },
  llevar(estado, origen, mapa, def, az, c, pnj) {
    const usados = enUso(estado);
    const habitado = (l) => ['capital', 'puerto', 'pueblo'].includes(l.tipo);
    let opciones;
    if (pnj.oficio === 'capitan') {
      opciones = c.ordenContinentes.filter((id) => id !== mapa.id && c.continentes[id].nivel[0] <= estado.jugador.nivel + 1).map((id) => {
        const m = generarContinente(estado.semilla, id, c);
        return { l: m.lugares.find((x) => x.tipo === 'puerto'), cont: id, casillas: 12 };
      }).filter((x) => x.l && !usados.has(x.l.id));
    } else {
      opciones = mapa.lugares.filter((l) => habitado(l) && l.id !== origen.id && !usados.has(l.id))
        .map((l) => ({ l, cont: mapa.id, casillas: distanciaHex(origen, l) }))
        .sort((a, b) => a.casillas - b.casillas).slice(0, 4);
    }
    if (!opciones.length) return null;
    const { l, cont, casillas } = az.elegir(opciones);
    const destinatario = generarPnj(estado.semilla, cont, l, 'posadero', c);
    const otro = cont !== mapa.id;
    const dias = plazo(def, casillas) + (otro ? c.reglas.mundo.barcoDias + 2 : 0);
    return {
      datos: {
        destino: l.nombre, tipoLugar: c.tiposLugar[l.tipo].nombre.toLowerCase(), enOtro: otro ? `, en ${c.continentes[cont].nombre}` : '',
        destinatario: `${destinatario.nombre}, ${destinatario.genero === 'f' ? 'la' : 'el'} ${destinatario.oficioNombre}`,
      },
      objetivo: {
        tipo: 'llevar', lugar: l.id, continente: cont, nombre: l.nombre, x: l.x, y: l.y,
        destinatario: destinatario.id, destinatarioRaza: destinatario.raza, destinatarioNombre: `${destinatario.nombre} (${destinatario.oficioNombre})`,
      },
      dias, recompensa: recompensa(def, Math.max(estado.jugador.nivel, nivelZona(mapa, origen.x, origen.y, c)), estado, c, 1 + casillas / 6),
    };
  },
};

/** El encargo que te ofrecería ahora este personaje (o null). No cambia la partida. */
export function ofertaDe(estado, pnj, c) {
  const M = estado.misiones;
  const periodo = periodoDe(estado, c);
  if (M.tomadas[pnj.id] === periodo || M.activas.some((m) => m.pnj === pnj.id)) return null;
  const tipos = c.misiones.encargos.filter((e) => e.oficios.includes(pnj.oficio));
  if (!tipos.length) return null;
  const origen = lugarActual(estado, c);
  const mapa = mapaActual(estado, c);
  if (!origen || origen.id !== pnj.lugar) return null;
  const az = crearAzar({ s: derivarSemilla(estado.semilla, `encargo:${pnj.id}:${periodo}`) });
  for (const def of az.barajar(tipos)) {
    const o = GENERAR[def.id](estado, origen, mapa, def, az, c, pnj);
    if (!o) continue;
    const textos = c.misiones.textos[def.id];
    return {
      tipo: def.id, pnj: pnj.id, pnjNombre: pnj.nombre, pnjRaza: pnj.raza, origen: origen.id, origenNombre: origen.nombre, origenContinente: mapa.id, periodo,
      titulo: rellenar(textos.titulo, o.datos), pide: rellenar(textos.pide, o.datos),
      objetivo: o.objetivo, dias: o.dias, recompensa: o.recompensa,
    };
  }
  return null;
}

/** Aceptar un encargo ofrecido. */
export function aceptarEncargo(estado, oferta, c) {
  exigirPersonaje(estado);
  const M = estado.misiones;
  if (M.activas.length >= c.misiones.maxActivos) throw new Error(`Ya llevas ${c.misiones.maxActivos} encargos: termina o abandona alguno`);
  if (M.activas.some((m) => m.pnj === oferta.pnj)) throw new Error('Ya tienes un encargo de esta persona');
  const objetivo = { ...oferta.objetivo };
  if (objetivo.tipo === 'cazar') objetivo.base = M.vencidos[objetivo.enemigo] ?? 0;
  const m = {
    id: `m${M.siguiente}`, tipo: oferta.tipo, titulo: oferta.titulo, pide: oferta.pide, pnj: oferta.pnj, pnjNombre: oferta.pnjNombre, pnjRaza: oferta.pnjRaza ?? null,
    origen: oferta.origen, origenNombre: oferta.origenNombre, origenContinente: oferta.origenContinente,
    objetivo, inicio: estado.tiempo.dia, plazo: estado.tiempo.dia + oferta.dias, recompensa: { ...oferta.recompensa },
  };
  M.siguiente += 1;
  M.activas.push(m);
  M.tomadas[oferta.pnj] = oferta.periodo;
  return m;
}

function cerrar(estado, m, resultado, c) {
  const M = estado.misiones;
  M.activas = M.activas.filter((x) => x.id !== m.id);
  M.hechas.push({ id: m.id, titulo: m.titulo, pnjNombre: m.pnjNombre, origenNombre: m.origenNombre, resultado, dia: estado.tiempo.dia });
  if (M.hechas.length > c.misiones.maxHechas) M.hechas.splice(0, M.hechas.length - c.misiones.maxHechas);
}

/** La facción de quien te dio el encargo te aprecia más (o menos). */
function reputacionEncargo(estado, m, accion, c) {
  if (!c.facciones) return;
  const f = faccionDeOficio(m.pnj.slice(m.pnj.lastIndexOf(':') + 1), c);
  if (f) cambiarReputacion(estado, { [f]: c.facciones.acciones[accion] }, c);
}

/** Los encargos cuyo plazo ha pasado fallan (y quien te los dio se enfada). */
export function revisarPlazos(estado, c) {
  const textos = [];
  for (const m of [...(estado.misiones?.activas ?? [])]) {
    if (estado.tiempo.dia > m.plazo) {
      ajustarTrato(estado, m.pnj, c.misiones.actitud.fallida, c, m.pnjRaza);
      reputacionEncargo(estado, m, 'encargoFallido', c);
      cerrar(estado, m, 'fallida', c);
      anotarHecho(estado, 'fallido', { titulo: m.titulo, quien: m.pnjNombre });
      textos.push(`Encargo fallido (se pasó el plazo): ${m.titulo}.`);
    }
  }
  return textos;
}

export function abandonarEncargo(estado, id, c) {
  const m = estado.misiones.activas.find((x) => x.id === id);
  if (!m) throw new Error('Ese encargo ya no está');
  ajustarTrato(estado, m.pnj, c.misiones.actitud.abandonada, c, m.pnjRaza);
  reputacionEncargo(estado, m, 'encargoAbandonado', c);
  cerrar(estado, m, 'abandonada', c);
  return `Abandonas el encargo: ${m.titulo}. A ${m.pnjNombre} no le hará gracia.`;
}

/** Encargos que puedes cerrar hablando con este personaje: cobrar (te lo encargó) o entregar (eres su destinatario). */
export function pendientesCon(estado, pnjId) {
  return estado.misiones.activas.filter((m) => estado.tiempo.dia <= m.plazo
    && ((m.pnj === pnjId && m.tipo !== 'llevar' && objetivoCumplido(estado, m.objetivo))
      || (m.tipo === 'llevar' && m.objetivo.destinatario === pnjId)));
}

/** Cobrar o entregar todo lo pendiente con este personaje. */
export function cerrarConPersonaje(estado, pnjId, azar, c) {
  const lista = pendientesCon(estado, pnjId);
  const hechos = [];
  for (const m of lista) {
    const r = darRecompensa(estado, m.recompensa, azar, c);
    ajustarTrato(estado, m.pnj, c.misiones.actitud.cumplida, c, m.pnjRaza);
    reputacionEncargo(estado, m, 'encargo', c);
    if (c.facciones) anotarNoticia(estado, 'hazana', `Cumpliste el encargo «${m.titulo}» de ${m.pnjNombre}.`, m.origenContinente, c);
    if (m.tipo === 'llevar') ajustarTrato(estado, m.objetivo.destinatario, c.misiones.actitud.destinatario, c, m.objetivo.destinatarioRaza);
    cerrar(estado, m, 'cumplida', c);
    anotarHecho(estado, 'encargo', { titulo: m.titulo, quien: m.pnjNombre, entrega: m.tipo === 'llevar', recompensa: r.texto });
    for (const n of r.niveles) anotarHecho(estado, 'nivel', { nivel: n });
    hechos.push({ mision: m, recompensa: r.texto });
  }
  return hechos;
}

/** Datos de un encargo activo para mostrarlo. */
export function describirEncargo(estado, m, c) {
  const cumplido = m.tipo !== 'llevar' && objetivoCumplido(estado, m.objetivo);
  const quedan = m.plazo - estado.tiempo.dia;
  return {
    ...m, cumplido, quedan, vencido: quedan < 0,
    progreso: progresoTexto(estado, m.objetivo),
    siguientePaso: m.tipo === 'llevar' ? `Llévalo a ${m.objetivo.destinatarioNombre}, en ${m.objetivo.nombre}${m.objetivo.continente !== m.origenContinente ? ` (${c.continentes[m.objetivo.continente].nombre})` : ''}.`
      : cumplido ? `Hecho: vuelve con ${m.pnjNombre} a ${m.origenNombre} para cobrar.`
        : m.objetivo.oculto ? `Búscalo ${m.objetivo.pista}.` : progresoTexto(estado, m.objetivo) + '.',
    recompensaTexto: textoRecompensa(m.recompensa, c),
  };
}

/** Lugares marcados en el mapa de un continente (objetivos que se saben dónde están). */
export function marcasDelMapa(estado, continente, c) {
  const marcas = [];
  const cap = describirCapitulo(estado, c);
  if (cap && cap.objetivo.continente === continente && !cap.cumplido) marcas.push({ x: cap.objetivo.x, y: cap.objetivo.y, tipo: 'historia', titulo: cap.titulo });
  for (const m of estado.misiones.activas) {
    const o = m.objetivo;
    if (o.continente === continente && Number.isInteger(o.x) && !o.oculto && !objetivoCumplido(estado, o)) marcas.push({ x: o.x, y: o.y, tipo: 'encargo', titulo: m.titulo });
  }
  return marcas;
}
