// ─────────────────────────────────────────────────────────────
// SISTEMA: GENTE Y CONVERSACIONES
// Cada lugar habitado tiene personajes (posadero, mercader, guardia,
// sacerdote...). No se guardan: se generan con la semilla, así que
// siempre son los mismos. La partida guarda cómo te llevas con cada
// uno (estado.gente) y la conversación en curso (estado.conversacion).
//
// Hablar = elegir una INTENCIÓN de una lista cerrada (charlar, pedir
// rumores, regatear, pedir un favor, amenazar, insultar, atacar,
// despedirse u otra cosa). Este archivo decide qué pasa: tiradas,
// actitud, rumores que descubren lugares, rebajas, favores y, si te
// pasas, la guardia. La IA solo elige la intención a partir de lo
// que escribes y pone voz a la respuesta: nunca decide el resultado.
// ─────────────────────────────────────────────────────────────

import { calcularFicha } from './personaje.js';
import { recibirObjeto } from './inventario.js';
import { objetoBasico } from './objetos.js';
import { iniciarCombate } from './combate.js';
import { anotarHecho } from './relato.js';
import { mapaActual, lugarActual, descubiertas, distanciaHex, revelarZona } from './mundo.js';
import { proscritoHasta, actitudActual, nivelActitud, descuentoVigente, generarPnj, oficiosDeLugar, actitudInicial } from './trato.js';
import { recordarPersona, notaDeLinea } from './memoria.js';
import { teRechazan, cambiarReputacion, anotarNoticia, noticiasConocidas, faccionDeOficio, nombreFaccion } from './facciones.js';
import { ofertaDe, aceptarEncargo, pendientesCon, cerrarConPersonaje, textoRecompensa } from './misiones.js';

export { generarPnj, oficiosDeLugar };

export const INTENCIONES = ['charlar', 'rumor', 'regatear', 'favor', 'trabajo', 'aceptar', 'entregar', 'amenazar', 'insultar', 'atacar', 'despedirse', 'otro'];
export const TONOS = ['amable', 'neutral', 'grosero'];
export const MAX_LINEAS = 40;
export const MAX_RESPUESTA = 600;
/** Respuestas que puede dar un personaje (cada una necesita plantillas en datos/ia/conversacion.json). */
export const CLAVES_RESPUESTA = [
  'saludo.normal', 'saludo.amigable', 'saludo.receloso', 'charlar.bien', 'charlar.repetido', 'charlar.mal',
  'rumor.exito', 'rumor.fallo', 'rumor.nada', 'rumor.agotado', 'regatear.exito', 'regatear.fallo', 'regatear.repetido', 'regatear.no',
  'favor.curar', 'favor.objeto', 'favor.fallo', 'favor.repetido', 'favor.no',
  'amenazar.descuento', 'amenazar.rumor', 'amenazar.nada', 'amenazar.fallo', 'insultar.mal', 'atacar.confirmar',
  'trabajo.oferta', 'trabajo.nada', 'trabajo.pendiente', 'trabajo.lleno', 'trabajo.desconfia', 'aceptar.si', 'aceptar.nada',
  'entregar.cobro', 'entregar.paquete', 'entregar.nada',
  'despedirse.adios', 'despedirse.seco', 'otro.otro',
];

const limitar = (v) => Math.max(-100, Math.min(100, Math.round(v)));
const porcentaje = (v) => Math.round(v * 100);

// ── Quién hay en cada lugar ───────────────────────────────────

function oficioDe(pnj, c) {
  return c.gente.oficios.find((o) => o.id === pnj.oficio);
}

function actitudBase(estado, pnj, c) {
  return actitudInicial(estado, pnj.id, pnj.raza, c);
}

/** Actitud de hoy de un personaje hacia ti. */
export function actitudDe(estado, pnj, c) {
  return actitudActual(estado, pnj.id, actitudBase(estado, pnj, c), c);
}

/** Personajes del lugar donde estás, con su actitud. Vacío si no hay nadie o si te buscan. */
export function gentePresente(estado, c) {
  if (!estado.jugador || !estado.mundo.continente || estado.combate) return [];
  const l = lugarActual(estado, c);
  if (!l || proscritoHasta(estado, l.id)) return [];
  return oficiosDeLugar(l.tipo, c).map((o) => {
    const p = generarPnj(estado.semilla, estado.mundo.continente, l, o.id, c);
    const actitud = actitudDe(estado, p, c);
    const nivel = nivelActitud(actitud, c);
    const rechazo = c.facciones ? teRechazan(estado, p.oficio, c) : false;
    return {
      ...p, actitud, nivel: nivel.id, nivelNombre: nivel.nombre, habla: nivel.habla && !rechazo, descuento: descuentoVigente(estado, p.id),
      faccion: c.facciones ? faccionDeOficio(p.oficio, c) : null, rechazo,
    };
  });
}

/** Busca un personaje del lugar actual por su id. */
export function buscarPnj(estado, pnjId, c) {
  const l = lugarActual(estado, c);
  if (!l) return null;
  const oficio = pnjId.startsWith(`${l.id}:`) ? pnjId.slice(l.id.length + 1) : null;
  if (!oficio || !oficiosDeLugar(l.tipo, c).some((o) => o.id === oficio)) return null;
  return generarPnj(estado.semilla, estado.mundo.continente, l, oficio, c);
}

// ── Memoria del trato ─────────────────────────────────────────

/** El registro de un personaje (lo crea la primera vez que hablas con él). */
function relacion(estado, pnj, c) {
  const hoy = estado.tiempo.dia;
  const r = estado.gente[pnj.id];
  if (!r) {
    estado.gente[pnj.id] = { actitud: actitudBase(estado, pnj, c), dia: hoy, charla: 0, regateo: 0, favor: 0, rumores: 0, descuento: null };
  } else {
    r.actitud = actitudActual(estado, pnj.id, r.actitud, c); // aplica lo olvidado
    r.dia = hoy;
  }
  return estado.gente[pnj.id];
}

function cambiarActitud(r, delta) {
  r.actitud = limitar(r.actitud + delta);
  return delta;
}

// ── La conversación ───────────────────────────────────────────

/** La conversación en curso, si sigue teniendo sentido (estás en ese lugar y no peleando). */
export function conversacionActual(estado, c) {
  const k = estado.conversacion;
  if (!k || estado.combate || !estado.mundo.continente) return null;
  const l = lugarActual(estado, c);
  if (!l || l.id !== k.lugar || proscritoHasta(estado, l.id)) return null;
  return k;
}

function linea(k, datos) {
  const l = { id: k.siguiente, ...datos };
  k.siguiente += 1;
  k.lineas.push(l);
  if (k.lineas.length > MAX_LINEAS) k.lineas.splice(0, k.lineas.length - MAX_LINEAS);
  return l;
}

/** Línea del personaje: la escribe la IA después (texto null) o se cuenta con su plantilla. */
function dice(k, clave, datos, hechos) {
  return linea(k, { quien: 'pnj', texto: null, clave, datos, hechos });
}

function sistema(k, texto, extra = {}) {
  return linea(k, { quien: 'sistema', texto, ...extra });
}

function exigirMapa(estado) {
  if (!estado.jugador) throw new Error('No hay personaje');
  if (!estado.mundo.continente) throw new Error('Todavía no has empezado el viaje');
  if (estado.combate) throw new Error('Estás en mitad de un combate');
}

export function empezarConversacion(estado, pnjId, c) {
  exigirMapa(estado);
  const l = lugarActual(estado, c);
  const hasta = l ? proscritoHasta(estado, l.id) : null;
  if (hasta) throw new Error(`La guardia de ${l.nombre} te busca: nadie te hablará aquí hasta el día ${hasta}`);
  const pnj = buscarPnj(estado, pnjId, c);
  if (!pnj) throw new Error('Esa persona no está aquí');
  if (c.facciones && teRechazan(estado, pnj.oficio, c)) {
    throw new Error(`${pnj.nombre} no habla con enemigos de ${nombreFaccion(faccionDeOficio(pnj.oficio, c), c)}`);
  }
  const nivel = nivelActitud(actitudDe(estado, pnj, c), c);
  if (!nivel.habla) throw new Error(`${pnj.nombre} no quiere hablar contigo`);
  relacion(estado, pnj, c);
  recordarPersona(estado, pnj, null, c);
  estado.conversacion = { pnj: pnj.id, lugar: l.id, lineas: [], siguiente: 1, pendiente: null, cerrada: false, oferta: null };
  const k = estado.conversacion;
  const clave = nivel.id === 'desconfia' ? 'saludo.receloso' : ['amigable', 'leal'].includes(nivel.id) ? 'saludo.amigable' : 'saludo.normal';
  const oido = c.facciones ? noticiasConocidas(estado, estado.mundo.continente, c).slice(0, c.facciones.noticias.porConversacion) : [];
  dice(k, clave, datosPnj(pnj), [`Te recibe. Su actitud hacia ti: ${nivel.nombre.toLowerCase()}.`,
    ...oido.map((n) => `Ha oído contar de ti: ${n.texto} Puede mencionarlo${n.tipo === 'fechoria' ? ' con recelo' : ''}.`)]);
  if (oido.length) sistema(k, `Ha oído hablar de ti: ${oido.map((n) => n.texto).join(' ')}`);
  return `Hablas con ${pnj.nombre}, ${pnj.oficioNombre}.`;
}

export function terminarConversacion(estado) {
  estado.conversacion = null;
}

function datosPnj(pnj) {
  return { nombre: pnj.nombre, oficio: pnj.oficioNombre, lugar: pnj.lugarNombre };
}

// ── Tiradas ───────────────────────────────────────────────────

function tirada(estado, intencion, actitud, azar, c) {
  const f = calcularFicha(estado.jugador, c);
  const atr = f.atributos;
  const usarFuerza = intencion === 'amenazar' && atr.fue.mod > atr.car.mod;
  const atributo = usarFuerza ? 'fue' : 'car';
  const competencia = c.gente.tiradas.competentes.includes(estado.jugador.clase) ? f.competencia : 0;
  const cd = Math.max(5, Math.min(25, c.gente.tiradas.cd[intencion] - (intencion === 'amenazar' ? 0 : Math.trunc(actitud / 10))));
  const dado = azar.dado(20);
  const total = dado + atr[atributo].mod + competencia;
  const exito = dado === 20 || (dado !== 1 && total >= cd);
  const partes = [`d20 (${dado})`];
  if (atr[atributo].mod) partes.push(`${atr[atributo].mod > 0 ? '+' : '−'} ${Math.abs(atr[atributo].mod)} ${atr[atributo].nombre}`);
  if (competencia) partes.push(`+ ${competencia} competencia`);
  return {
    exito,
    texto: `Tirada de ${atr[atributo].nombre}: ${partes.join(' ')} = ${total} contra ${cd}: ${exito ? 'éxito' : 'fallo'}.`,
    dados: [{ c: 20, v: dado }],
    tirada: { atributo: atr[atributo].nombre, v: dado, mod: atr[atributo].mod + competencia, total, cd, exito },
  };
}

// ── Rumores ───────────────────────────────────────────────────

const RUMBOS = ['este', 'noreste', 'norte', 'noroeste', 'oeste', 'suroeste', 'sur', 'sureste'];

/** Dirección aproximada de a hacia b en el mapa de hexágonos. */
export function direccion(a, b) {
  const px = (p) => p.x + 0.5 * (p.y & 1);
  const dx = px(b) - px(a);
  const dy = (b.y - a.y) * 0.866;
  const angulo = Math.atan2(-dy, dx);
  const sector = Math.round(angulo / (Math.PI / 4));
  return RUMBOS[(sector + 8) % 8];
}

/** El lugar sin descubrir más cercano de los que este personaje conoce. */
function buscarRumor(estado, pnj, c) {
  const mapa = mapaActual(estado, c);
  const vistas = descubiertas(estado, mapa);
  const pos = estado.mundo.posicion;
  const ocultos = mapa.lugares.filter((l) => !vistas[l.y * mapa.ancho + l.x]);
  const tipos = oficioDe(pnj, c).rumorTipos;
  const preferidos = tipos.length ? ocultos.filter((l) => tipos.includes(l.tipo)) : ocultos;
  const lista = (preferidos.length ? preferidos : ocultos).sort((a, b) => distanciaHex(pos, a) - distanciaHex(pos, b) || a.id.localeCompare(b.id));
  return lista[0] ? { mapa, lugar: lista[0] } : null;
}

function contarRumor(estado, k, pnj, r, objetivo, clave, c) {
  const { mapa, lugar } = objetivo;
  revelarZona(estado, mapa, lugar.x, lugar.y, 1);
  r.rumores += 1;
  const tipo = c.tiposLugar[lugar.tipo];
  const datos = {
    ...datosPnj(pnj), destino: lugar.nombre, tipoLugar: `${articulo(tipo.nombre)} ${tipo.nombre.toLowerCase()}`,
    direccion: direccion(estado.mundo.posicion, lugar), distancia: distanciaHex(estado.mundo.posicion, lugar),
  };
  dice(k, clave, datos, [`Te cuenta dónde está ${lugar.nombre} (${tipo.nombre.toLowerCase()}): al ${datos.direccion}, a unas ${datos.distancia} casillas de aquí. No sabe nada más concreto de ese sitio.`]);
  sistema(k, `Apuntas en el mapa: ${lugar.nombre} (${tipo.nombre.toLowerCase()}), al ${datos.direccion}.`, { lugarRevelado: lugar.id });
}

function articulo(nombre) {
  return /^(ruinas)$/i.test(nombre) ? 'unas' : /a$/i.test(nombre) || /^(capital)$/i.test(nombre) ? 'una' : 'un';
}

// ── Guardias ──────────────────────────────────────────────────

/** Encuentro de guardias según el nivel del lugar. */
export function encuentroGuardia(nivel, c) {
  const lejania = (e) => (nivel < e.nivel[0] ? e.nivel[0] - nivel : nivel > e.nivel[1] ? nivel - e.nivel[1] : 0);
  return [...c.gente.guardias].sort((a, b) => lejania(c.encuentros[a]) - lejania(c.encuentros[b]))[0];
}

export function llamarGuardia(estado, pnj, motivo, azar, c) {
  const l = lugarActual(estado, c);
  const ef = c.gente.efectos;
  const hasta = estado.tiempo.dia + ef.proscritoDias;
  estado.mundo.lugares[l.id] = { visitado: true, despejado: false, ...estado.mundo.lugares[l.id], proscrito: hasta };
  for (const o of oficiosDeLugar(l.tipo, c)) {
    const p = generarPnj(estado.semilla, estado.mundo.continente, l, o.id, c);
    const r = relacion(estado, p, c);
    r.actitud = Math.min(r.actitud, ef.trasPelea);
    r.descuento = null;
  }
  estado.conversacion = null;
  if (pnj) recordarPersona(estado, pnj, `acabó llamando a la guardia contra ti (por ${motivo})`, c);
  const id = encuentroGuardia(l.nivel, c);
  iniciarCombate(estado, id, azar, c, { origen: 'guardia' });
  const e = c.encuentros[id];
  anotarHecho(estado, 'altercado', {
    lugar: l.nombre, persona: `${pnj.nombre}, ${articuloOficio(pnj)} ${pnj.oficioNombre}`, motivo, encuentro: e.nombre.toLowerCase(),
    enemigos: e.enemigos.map((g) => `${g.cantidad} × ${c.enemigos[g.id].nombre}`),
  });
  if (c.facciones) {
    cambiarReputacion(estado, c.facciones.acciones.altercado, c);
    anotarNoticia(estado, 'fechoria', `Armaste un altercado en ${l.nombre} y la guardia tuvo que intervenir.`, estado.mundo.continente, c);
  }
  return `¡La guardia de ${l.nombre} te ataca! Hasta el día ${hasta} nadie te atenderá aquí.`;
}

const articuloOficio = (pnj) => (pnj.genero === 'f' ? 'la' : 'el');

// ── Hablar ────────────────────────────────────────────────────

function exigirConversacion(estado, c) {
  exigirMapa(estado);
  const k = conversacionActual(estado, c);
  if (!k) throw new Error('No estás hablando con nadie');
  if (k.cerrada) throw new Error('La conversación ha terminado');
  const pnj = buscarPnj(estado, k.pnj, c);
  if (!pnj) throw new Error('Esa persona ya no está aquí');
  return { k, pnj };
}

/**
 * El jugador dice algo. `intencion` sale de un botón o de la IA (que
 * interpreta el texto libre); `texto` es lo que escribió, si escribió.
 * Devuelve el resumen de lo que ha pasado.
 */
export function hablar(estado, { intencion, tono = 'neutral', texto = null }, azar, c) {
  if (!INTENCIONES.includes(intencion)) throw new Error(`Intención desconocida: ${intencion}`);
  if (!TONOS.includes(tono)) tono = 'neutral';
  const { k, pnj } = exigirConversacion(estado, c);
  const def = c.gente.intenciones.find((i) => i.id === intencion);
  const dicho = typeof texto === 'string' ? texto.replace(/\s+/g, ' ').trim().slice(0, c.conversacion.maxMensaje) : '';
  const primeraNueva = k.siguiente;
  linea(k, dicho ? { quien: 'jugador', texto: dicho } : { quien: 'jugador', texto: def.jugador, accion: true });
  k.pendiente = null;

  const r = relacion(estado, pnj, c);
  const oficio = oficioDe(pnj, c);
  const ef = c.gente.efectos;
  const hoy = estado.tiempo.dia;
  const antes = r.actitud;
  const datos = datosPnj(pnj);
  const avisos = [];
  const extra = [];
  if (tono === 'grosero' && !['charlar', 'insultar', 'amenazar', 'atacar'].includes(intencion)) {
    cambiarActitud(r, ef.groseria);
    extra.push('Le ha molestado tu tono.');
  }

  const conTirada = (clave) => {
    const t = tirada(estado, clave, r.actitud, azar, c);
    sistema(k, t.texto, { dados: t.dados, tirada: t.tirada });
    return t.exito;
  };
  const amistad = () => r.actitud >= c.gente.efectos.favor.actitudMinima;

  switch (intencion) {
    case 'charlar': {
      if (tono === 'grosero') {
        cambiarActitud(r, ef.charla.grosero);
        dice(k, 'charlar.mal', datos, ['Le ofende cómo le hablas.', ...extra]);
      } else if (r.charla === hoy) {
        dice(k, 'charlar.repetido', datos, ['Ya habéis charlado hoy: responde con educación, pero sin mucho interés.', ...extra]);
      } else {
        r.charla = hoy;
        cambiarActitud(r, ef.charla[tono]);
        dice(k, 'charlar.bien', datos, [`Charla contigo de buena gana. Puede contar algo de su vida, de su oficio (${oficio.sabe}) o de cómo van las cosas desde la caída de los dioses, sin dar datos concretos de lugares.`, ...extra]);
      }
      break;
    }
    case 'rumor': {
      const objetivo = buscarRumor(estado, pnj, c);
      if (r.rumores >= oficio.rumores) dice(k, 'rumor.agotado', datos, ['Ya te ha contado todo lo que sabe.', ...extra]);
      else if (!objetivo) dice(k, 'rumor.nada', datos, ['No sabe de ningún lugar que no conozcas ya.', ...extra]);
      else if (amistad() || conTirada('rumor')) contarRumor(estado, k, pnj, r, objetivo, 'rumor.exito', c);
      else {
        cambiarActitud(r, ef.rumorFallo);
        dice(k, 'rumor.fallo', datos, ['No quiere contarte nada (no se fía o no le apetece).', ...extra]);
      }
      break;
    }
    case 'regatear': {
      const servicio = oficio.servicio;
      if (!servicio) dice(k, 'regatear.no', datos, ['No vende ni cobra nada: no hay nada que rebajar.', ...extra]);
      else if (r.regateo === hoy) dice(k, 'regatear.repetido', datos, ['Ya habéis regateado hoy y no piensa volver a hacerlo hasta mañana.', ...extra]);
      else {
        r.regateo = hoy;
        if (conTirada('regatear')) {
          const valor = Math.max(descuentoVigente(estado, pnj.id), ef.regateo.descuento);
          r.descuento = { valor, hasta: hoy + ef.regateo.dias };
          dice(k, 'regatear.exito', { ...datos, porcentaje: porcentaje(valor) }, [`Acepta rebajarte un ${porcentaje(valor)} % ${nombreServicio(servicio)} hasta mañana.`, ...extra]);
          sistema(k, `Rebaja del ${porcentaje(valor)} % ${nombreServicio(servicio)} hasta el día ${hoy + ef.regateo.dias}.`);
        } else {
          cambiarActitud(r, ef.regateo.fallo);
          dice(k, 'regatear.fallo', datos, ['Se niega a rebajar nada y le molesta que lo intentes.', ...extra]);
        }
      }
      break;
    }
    case 'favor': {
      const favor = oficio.favor;
      if (!favor) dice(k, 'favor.no', datos, ['No tiene nada que darte ni puede ayudarte de esa forma.', ...extra]);
      else if (r.favor && hoy < r.favor + ef.favor.dias) dice(k, 'favor.repetido', datos, ['Ya te hizo un favor hace poco y no va a repetir tan pronto.', ...extra]);
      else if (amistad() || conTirada('favor')) {
        r.favor = hoy;
        if (favor.tipo === 'curar') {
          const j = estado.jugador;
          const max = calcularFicha(j, c).pvMax.valor;
          const curado = max - j.pv;
          j.pv = max;
          dice(k, 'favor.curar', datos, ['Te cura las heridas con una oración.', ...extra]);
          sistema(k, curado ? `Recuperas ${curado} PV.` : 'No estabas herido, pero agradeces la bendición.');
        } else {
          const obj = objetoBasico(favor.objeto, c, favor.cantidad ?? 1);
          recibirObjeto(estado.jugador, obj, c);
          const nombre = c.objetos[favor.objeto].nombre.toLowerCase();
          const cuanto = favor.cantidad > 1 ? `${favor.cantidad} ${nombre}` : nombre;
          dice(k, 'favor.objeto', { ...datos, objeto: cuanto }, [`Te regala ${cuanto}.`, ...extra]);
          sistema(k, `Recibes: ${cuanto}.`);
        }
      } else {
        cambiarActitud(r, ef.favor.fallo);
        dice(k, 'favor.fallo', datos, ['No quiere hacerte ningún favor.', ...extra]);
      }
      break;
    }
    case 'trabajo': {
      const M = estado.misiones;
      const suyo = M.activas.find((m) => m.pnj === pnj.id);
      const oferta = ofertaDe(estado, pnj, c);
      if (r.actitud < c.gente.actitud.niveles.find((n) => n.id === 'indiferente').desde) {
        dice(k, 'trabajo.desconfia', datos, ['No se fía de ti lo bastante como para encargarte nada.', ...extra]);
      } else if (suyo) {
        dice(k, 'trabajo.pendiente', datos, [`Ya te encargó «${suyo.titulo}» y espera que lo termines antes de darte otra cosa.`, ...extra]);
      } else if (!oferta) {
        dice(k, 'trabajo.nada', datos, ['Ahora no tiene ningún trabajo que darte; quizá dentro de unos días.', ...extra]);
      } else if (M.activas.length >= c.misiones.maxActivos) {
        dice(k, 'trabajo.lleno', datos, ['Tendría algo, pero ve que ya cargas con demasiados encargos.', ...extra]);
        sistema(k, `Llevas ${M.activas.length} encargos, el máximo. Termina o abandona alguno (pestaña Misiones).`);
      } else {
        k.oferta = oferta;
        const paga = textoRecompensa(oferta.recompensa, c);
        dice(k, 'trabajo.oferta', { ...datos, titulo: oferta.titulo }, [`Te ofrece un encargo: ${oferta.pide}`, `Paga ${paga}. Hay que hacerlo en ${oferta.dias} días.`, ...extra]);
        sistema(k, `Encargo ofrecido: «${oferta.titulo}». ${oferta.pide} Plazo: ${oferta.dias} días (hasta el día ${hoy + oferta.dias}). Recompensa: ${paga}. Pulsa «Aceptar el encargo» si lo quieres.`);
      }
      break;
    }
    case 'aceptar': {
      const ahora = k.oferta ? ofertaDe(estado, pnj, c) : null;
      if (!ahora || ahora.titulo !== k.oferta.titulo) {
        k.oferta = null;
        dice(k, 'aceptar.nada', datos, ['No te ha ofrecido ningún encargo (o ya no está en pie). Si quieres trabajo, que lo pidas.', ...extra]);
      } else if (estado.misiones.activas.length >= c.misiones.maxActivos) {
        dice(k, 'trabajo.lleno', datos, ['Ya cargas con demasiados encargos.', ...extra]);
        sistema(k, `Llevas ${estado.misiones.activas.length} encargos, el máximo. Termina o abandona alguno (pestaña Misiones).`);
      } else {
        const m = aceptarEncargo(estado, ahora, c);
        k.oferta = null;
        dice(k, 'aceptar.si', { ...datos, titulo: m.titulo }, [`Cerráis el trato: «${m.titulo}».`, ...extra]);
        sistema(k, `Encargo aceptado: «${m.titulo}». Tienes hasta el día ${m.plazo}. Lo verás en la pestaña Misiones.`);
      }
      break;
    }
    case 'entregar': {
      const hechos = cerrarConPersonaje(estado, pnj.id, azar, c);
      if (!hechos.length) {
        const suyo = estado.misiones.activas.find((m) => m.pnj === pnj.id);
        dice(k, 'entregar.nada', datos, [suyo ? `Te encargó «${suyo.titulo}», pero todavía no está hecho.` : 'No tiene ningún encargo tuyo pendiente ni espera nada de ti.', ...extra]);
      } else {
        const paquete = hechos.some((h) => h.mision.tipo === 'llevar' && h.mision.objetivo.destinatario === pnj.id);
        dice(k, paquete ? 'entregar.paquete' : 'entregar.cobro', datos,
          [paquete ? 'Recibe el paquete que le traes y te paga lo acordado.' : 'Se alegra de que hayas cumplido y te paga lo prometido.', ...extra]);
        for (const h of hechos) sistema(k, `Encargo cumplido: «${h.mision.titulo}». Recibes ${h.recompensa}.`);
      }
      break;
    }
    case 'amenazar': {
      if (conTirada('amenazar')) {
        cambiarActitud(r, ef.amenaza.exito);
        const objetivo = r.rumores < oficio.rumores + 1 ? buscarRumor(estado, pnj, c) : null;
        if (oficio.servicio && descuentoVigente(estado, pnj.id) < ef.amenaza.descuento) {
          r.descuento = { valor: ef.amenaza.descuento, hasta: hoy + ef.regateo.dias };
          dice(k, 'amenazar.descuento', { ...datos, porcentaje: porcentaje(ef.amenaza.descuento) },
            [`Le das miedo: cede y te rebaja un ${porcentaje(ef.amenaza.descuento)} % ${nombreServicio(oficio.servicio)} hasta mañana, pero ahora te odia.`]);
          sistema(k, `Rebaja del ${porcentaje(ef.amenaza.descuento)} % ${nombreServicio(oficio.servicio)} hasta el día ${hoy + ef.regateo.dias}.`);
        } else if (objetivo) {
          contarRumor(estado, k, pnj, r, objetivo, 'amenazar.rumor', c);
          k.lineas.at(-2).hechos.push('Lo cuenta por miedo, no por gusto: ahora te odia.');
        } else {
          dice(k, 'amenazar.nada', datos, ['Le das miedo, pero no tiene nada que darte.']);
        }
      } else {
        cambiarActitud(r, ef.amenaza.fallo);
        dice(k, 'amenazar.fallo', datos, ['No le das miedo y le ofende la amenaza.']);
        if (oficio.guardia) avisos.push('guardia');
      }
      break;
    }
    case 'insultar': {
      cambiarActitud(r, oficio.guardia ? ef.insulto.guardia : ef.insulto.normal);
      dice(k, 'insultar.mal', datos, ['Le has ofendido de verdad.']);
      break;
    }
    case 'atacar': {
      k.pendiente = 'atacar';
      dice(k, 'atacar.confirmar', datos, ['Ve que vas a atacarle y se asusta o se pone en guardia. Todavía no ha pasado nada.']);
      sistema(k, 'Si atacas, la guardia intervendrá: será un combate de verdad y el lugar te cerrará sus puertas unos días. Pulsa «Atacar» para confirmarlo o sigue hablando.');
      break;
    }
    case 'despedirse': {
      k.cerrada = true;
      dice(k, r.actitud < -9 ? 'despedirse.seco' : 'despedirse.adios', datos, ['Os despedís.', ...extra]);
      break;
    }
    default:
      dice(k, 'otro.otro', datos, ['Lo que dices no tiene efecto en el juego. Responde según tu carácter, sin conceder nada. Si te piden comprar o vender, que lo hagan en el mercado.', ...extra]);
  }

  for (const l of k.lineas.filter((x) => x.id >= primeraNueva && x.quien === 'pnj')) {
    const nota = notaDeLinea(l, c);
    if (nota) recordarPersona(estado, pnj, nota, c);
  }

  const delta = r.actitud - antes;
  const nivel = nivelActitud(r.actitud, c);
  if (delta) sistema(k, `${pnj.nombre}: ${nivel.nombre.toLowerCase()} (${delta > 0 ? '+' : '−'}${Math.abs(delta)}).`);

  // Si te pasas, la guardia.
  if (avisos.includes('guardia') || r.actitud <= ef.llamarGuardias) {
    return llamarGuardia(estado, pnj, intencion === 'insultar' ? 'insultos' : 'amenazas', azar, c);
  }
  if (!nivel.habla && !k.cerrada) {
    k.cerrada = true;
    sistema(k, `${pnj.nombre} no quiere seguir hablando contigo.`);
  }
  return null;
}

/** Confirmar el ataque que se anunció en la conversación. */
export function confirmarAtaque(estado, azar, c) {
  const { k, pnj } = exigirConversacion(estado, c);
  if (k.pendiente !== 'atacar') throw new Error('No has anunciado ningún ataque');
  linea(k, { quien: 'jugador', texto: 'Atacas.', accion: true });
  return llamarGuardia(estado, pnj, 'un ataque', azar, c);
}

function nombreServicio(servicio) {
  return { posada: 'en la posada', mercado: 'en el mercado', barco: 'en el pasaje del barco' }[servicio] ?? '';
}

/** Guarda lo que la IA ha dicho por el personaje. Solo texto, revisado y con límite. */
export function fijarRespuesta(estado, lineaId, texto) {
  const l = estado.conversacion?.lineas.find((x) => x.id === lineaId);
  if (!l || l.quien !== 'pnj') throw new Error('Esa línea ya no está en la conversación');
  if (typeof texto !== 'string' || !texto.trim()) throw new Error('Respuesta vacía');
  l.texto = texto.trim().slice(0, MAX_RESPUESTA);
}
