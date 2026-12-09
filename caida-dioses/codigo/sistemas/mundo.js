// ─────────────────────────────────────────────────────────────
// SISTEMA: MUNDO
// Genera los cinco continentes a partir de la semilla de la partida
// y gestiona el viaje por ellos.
//
// El mapa NO se guarda: se vuelve a generar igual cada vez con la
// misma semilla. La partida solo guarda lo que cambia: dónde estás,
// qué casillas has descubierto y qué lugares has visitado o limpiado.
//
// Las casillas son hexágonos en filas desplazadas («odd-r»): las
// filas impares van medio hexágono a la derecha.
// ─────────────────────────────────────────────────────────────

import { derivarSemilla, crearAzar } from '../nucleo/azar.js';
import { teDejanPasar, nombreFaccion } from './facciones.js';
import { factorPrecios, factorPeligro } from './sucesos.js';
import { avanzarHoras } from './tiempo.js';
import { calcularFicha } from './personaje.js';
import { ganarExperiencia, descansar } from './progreso.js';
import { recibirObjeto, tirarObjeto, ranuraDe, buscarObjeto } from './inventario.js';
import { objetoBasico, valorObjeto, nombreObjeto } from './objetos.js';
import { iniciarCombate } from './combate.js';
import { anotarHecho } from './relato.js';
import { factorTrato, proscritoHasta } from './trato.js';

// ── Geometría de hexágonos ────────────────────────────────────

const DIRECCIONES = [
  [[1, 0], [0, -1], [-1, -1], [-1, 0], [-1, 1], [0, 1]], // filas pares
  [[1, 0], [1, -1], [0, -1], [-1, 0], [0, 1], [1, 1]], // filas impares
];

export function vecinos(x, y, ancho, alto) {
  return DIRECCIONES[y & 1]
    .map(([dx, dy]) => [x + dx, y + dy])
    .filter(([a, b]) => a >= 0 && b >= 0 && a < ancho && b < alto);
}

function aCubo(x, y) {
  const q = x - (y - (y & 1)) / 2;
  return [q, y, -q - y];
}

export function distanciaHex(a, b) {
  const [q1, r1, s1] = aCubo(a.x, a.y);
  const [q2, r2, s2] = aCubo(b.x, b.y);
  return Math.max(Math.abs(q1 - q2), Math.abs(r1 - r2), Math.abs(s1 - s2));
}

// ── Ruido con semilla (para el relieve) ───────────────────────

function hash(s, x, y) {
  let h = (s ^ Math.imul(x, 374761393) ^ Math.imul(y, 668265263)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

function ruido(s, x, y) {
  const ix = Math.floor(x); const iy = Math.floor(y);
  const fx = x - ix; const fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx); const sy = fy * fy * (3 - 2 * fy);
  const a = hash(s, ix, iy); const b = hash(s, ix + 1, iy);
  const c = hash(s, ix, iy + 1); const d = hash(s, ix + 1, iy + 1);
  return (a + (b - a) * sx) * (1 - sy) + (c + (d - c) * sx) * sy;
}

function fractal(s, x, y) {
  let total = 0; let amp = 1; let suma = 0; let f = 1;
  for (let o = 0; o < 4; o++) {
    total += ruido(s + o * 1013, x * f, y * f) * amp;
    suma += amp; amp *= 0.5; f *= 2;
  }
  return total / suma;
}

/** Posición de cada valor dentro de la lista, de 0 a 1 (reparte por igual). */
function percentiles(valores) {
  const orden = valores.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0]);
  const r = new Array(valores.length);
  orden.forEach(([, i], k) => { r[i] = valores.length > 1 ? k / (valores.length - 1) : 0; });
  return r;
}

// ── Generación de un continente ───────────────────────────────

const cache = new WeakMap(); // catálogo → Map(clave → mapa)

/** Genera (o recupera) el mapa de un continente. Siempre igual con la misma semilla. */
export function generarContinente(semilla, id, c) {
  if (!cache.has(c)) cache.set(c, new Map());
  const memoria = cache.get(c);
  const clave = `${semilla}:${id}`;
  if (!memoria.has(clave)) memoria.set(clave, crearContinente(semilla, id, c));
  return memoria.get(clave);
}

function crearContinente(semilla, id, c) {
  const def = c.continentes[id];
  if (!def) throw new Error(`Continente desconocido: ${id}`);
  const { ancho, alto } = c.reglas.mundo;
  let tierra = null;
  for (let intento = 0; intento < 20 && !tierra; intento++) {
    tierra = relieve(derivarSemilla(semilla, `continente:${id}:${intento}`), ancho, alto, c.reglas.mundo.mar);
  }
  if (!tierra) throw new Error(`No se pudo generar ${def.nombre}`);

  // Terreno según altura y humedad (en percentiles de la tierra firme).
  const idsTierra = tierra.indices;
  const e = percentiles(idsTierra.map((i) => tierra.altura[i]));
  const m = percentiles(idsTierra.map((i) => tierra.humedad[i]));
  const terreno = new Array(ancho * alto).fill('mar');
  idsTierra.forEach((i, k) => {
    const regla = def.biomas.find((b) => e[k] >= (b.eMin ?? 0) && e[k] <= (b.eMax ?? 1) && m[k] >= (b.mMin ?? 0) && m[k] <= (b.mMax ?? 1));
    terreno[i] = regla.t;
  });

  const mapa = {
    id, nombre: def.nombre, ancho, alto, terreno,
    distancia: new Array(ancho * alto).fill(-1),
    lugares: [], porCasilla: {},
  };
  colocarLugares(mapa, def, crearAzar({ s: derivarSemilla(semilla, `lugares:${id}`) }), c);
  return mapa;
}

/** Relieve de una isla: devuelve la tierra conectada más grande o null si queda pequeña. */
function relieve(s, ancho, alto, partMar) {
  const altura = []; const humedad = [];
  for (let y = 0; y < alto; y++) {
    for (let x = 0; x < ancho; x++) {
      const px = x + 0.5 * (y & 1); const py = y * 0.866;
      const dx = (px / (ancho - 0.5)) * 2 - 1; const dy = (py / ((alto - 1) * 0.866)) * 2 - 1;
      const borde = Math.min(1, Math.sqrt(dx * dx * 0.9 + dy * dy * 1.1));
      altura.push(fractal(s, px / 5, py / 5) * 0.65 + (1 - borde * borde) * 0.6);
      humedad.push(fractal(s ^ 0x5bd1e995, px / 4, py / 4));
    }
  }
  const umbral = [...altura].sort((a, b) => a - b)[Math.floor(altura.length * partMar)];
  const esTierra = altura.map((v, i) => {
    const x = i % ancho; const y = Math.floor(i / ancho);
    return v > umbral && x > 0 && y > 0 && x < ancho - 1 && y < alto - 1;
  });
  // Nos quedamos con la masa de tierra conectada más grande: todo es alcanzable a pie.
  const visto = new Array(altura.length).fill(false);
  let mejor = [];
  for (let i = 0; i < altura.length; i++) {
    if (!esTierra[i] || visto[i]) continue;
    const grupo = [i]; visto[i] = true;
    for (let k = 0; k < grupo.length; k++) {
      const j = grupo[k];
      for (const [a, b] of vecinos(j % ancho, Math.floor(j / ancho), ancho, alto)) {
        const n = b * ancho + a;
        if (esTierra[n] && !visto[n]) { visto[n] = true; grupo.push(n); }
      }
    }
    if (grupo.length > mejor.length) mejor = grupo;
  }
  if (mejor.length < altura.length * 0.3) return null;
  return { altura, humedad, indices: mejor.sort((a, b) => a - b) };
}

function colocarLugares(mapa, def, rng, c) {
  const { ancho, alto, terreno } = mapa;
  const casillas = [];
  for (let i = 0; i < terreno.length; i++) if (terreno[i] !== 'mar') casillas.push({ x: i % ancho, y: Math.floor(i / ancho), i });
  const poblable = (p) => c.terrenos[terreno[p.i]].poblable;
  const costa = (p) => vecinos(p.x, p.y, ancho, alto).some(([a, b]) => terreno[b * ancho + a] === 'mar');
  const ocupada = new Set();
  const lugares = mapa.lugares;
  const nombres = new Set();

  const nombre = () => {
    for (let k = 0; k < 50; k++) {
      const n = rng.elegir(def.silabas.inicio) + rng.elegir(def.silabas.fin);
      if (!nombres.has(n)) { nombres.add(n); return n; }
    }
    const n = `${rng.elegir(def.silabas.inicio)}${rng.elegir(def.silabas.fin)} ${nombres.size}`;
    nombres.add(n);
    return n;
  };
  const poner = (tipo, p) => {
    const lugar = { id: `${mapa.id}-${lugares.length + 1}`, tipo, nombre: nombre(), x: p.x, y: p.y };
    lugares.push(lugar); ocupada.add(p.i); mapa.porCasilla[p.i] = lugar;
    return lugar;
  };
  const separacion = (p) => Math.min(Infinity, ...lugares.map((l) => distanciaHex(l, p)));
  const elegirSeparado = (candidatas, sep) => {
    for (let s = sep; s >= 1; s--) {
      const validas = candidatas.filter((p) => !ocupada.has(p.i) && separacion(p) >= s);
      if (validas.length) return rng.elegir(validas);
    }
    return null;
  };

  // Capital: la casilla poblable más cerca del centro.
  const centro = { x: Math.floor(ancho / 2), y: Math.floor(alto / 2) };
  const capital = [...casillas.filter(poblable)].sort((a, b) => distanciaHex(a, centro) - distanciaHex(b, centro) || a.i - b.i)[0]
    ?? casillas[0];
  poner('capital', capital);

  // Distancias a pie desde la capital: marcan el nivel de cada zona.
  const cola = [capital.i]; mapa.distancia[capital.i] = 0;
  for (let k = 0; k < cola.length; k++) {
    const j = cola[k];
    for (const [a, b] of vecinos(j % ancho, Math.floor(j / ancho), ancho, alto)) {
      const n = b * ancho + a;
      if (terreno[n] !== 'mar' && mapa.distancia[n] < 0) { mapa.distancia[n] = mapa.distancia[j] + 1; cola.push(n); }
    }
  }
  mapa.distanciaMax = Math.max(...mapa.distancia);
  const dist = (p) => mapa.distancia[p.i];

  const tipos = c.tiposLugar;
  // Cadáver divino: lo más lejos posible de la capital.
  if (def.cadaver) poner('cadaver', [...casillas].sort((a, b) => dist(b) - dist(a) || a.i - b.i)[0]);
  // Puertos: en la costa. El primero, cerca de la capital (es donde llegan los barcos).
  const costeras = casillas.filter((p) => poblable(p) && costa(p));
  const costerasTodas = costeras.length ? costeras : casillas.filter(costa);
  for (let n = 0; n < tipos.puerto.cuantos; n++) {
    const p = n === 0
      ? elegirSeparado(costerasTodas.filter((q) => dist(q) >= 2 && dist(q) <= Math.max(4, mapa.distanciaMax / 3)), 2)
        ?? elegirSeparado(costerasTodas, 2)
      : elegirSeparado(costerasTodas, 5);
    if (p) poner('puerto', p);
  }
  for (let n = 0; n < tipos.pueblo.cuantos; n++) {
    const p = elegirSeparado(casillas.filter(poblable), 4) ?? elegirSeparado(casillas, 3);
    if (p) poner('pueblo', p);
  }
  for (let n = 0; n < tipos.santuario.cuantos; n++) { const p = elegirSeparado(casillas, 3); if (p) poner('santuario', p); }
  const lejanas = [...casillas].sort((a, b) => dist(b) - dist(a)).slice(0, Math.ceil(casillas.length * 0.45));
  for (let n = 0; n < tipos.mazmorra.cuantos; n++) { const p = elegirSeparado(lejanas, 4) ?? elegirSeparado(casillas, 2); if (p) poner('mazmorra', p); }
  for (let n = 0; n < tipos.ruinas.cuantos; n++) { const p = elegirSeparado(casillas, 3); if (p) poner('ruinas', p); }

  // Nivel de cada lugar y, si se explora, qué lo habita y qué tesoro guarda.
  for (const l of lugares) {
    const tipo = tipos[l.tipo];
    l.nivel = Math.min(def.nivel[1], nivelZona(mapa, l.x, l.y, c) + (tipo.nivelExtra ?? 0));
    if (tipo.explorable) {
      l.encuentro = elegirEncuentro(c, { nivel: l.nivel, lugar: l.tipo, terreno: terreno[l.y * ancho + l.x] }, rng);
      l.tesoro = def.tesoro[l.tipo];
    }
  }
}

/** Nivel de la zona: crece con la distancia a la capital. */
export function nivelZona(mapa, x, y, c) {
  const [min, max] = c.continentes[mapa.id].nivel;
  const d = Math.max(0, mapa.distancia[y * mapa.ancho + x]);
  return Math.min(max, min + Math.floor(((max - min + 1) * d) / (mapa.distanciaMax + 1)));
}

/**
 * Elige un encuentro para un nivel y un terreno (o un tipo de lugar).
 * Si ninguno encaja del todo, el de nivel más cercano entre los que
 * pueden aparecer ahí; y si tampoco, el de nivel más cercano.
 */
export function elegirEncuentro(c, { nivel, terreno = null, lugar = null }, azar) {
  const todos = c.ordenEncuentros.map((id) => c.encuentros[id]);
  const sitio = todos.filter((e) => (lugar ? e.lugares.includes(lugar) : e.terrenos.includes(terreno)));
  const lejania = (e) => (nivel < e.nivel[0] ? e.nivel[0] - nivel : nivel > e.nivel[1] ? nivel - e.nivel[1] : 0);
  for (const grupo of [sitio, todos.filter((e) => (lugar ? e.lugares.length : e.terrenos.length))]) {
    if (!grupo.length) continue;
    const mejor = Math.min(...grupo.map(lejania));
    if (mejor <= 1 || grupo === sitio) {
      const posibles = grupo.filter((e) => lejania(e) === mejor);
      // En un lugar, mejor lo que encaja también con el terreno de alrededor.
      const delTerreno = lugar && terreno ? posibles.filter((e) => e.terrenos.includes(terreno)) : [];
      return azar.elegir(delTerreno.length ? delTerreno : posibles).id;
    }
  }
  return azar.elegir(todos).id;
}

// ── Lo que la partida guarda del mundo ────────────────────────

function bits(texto, n) {
  const r = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const d = parseInt(texto[i >> 2] ?? '0', 16) || 0;
    r[i] = (d >> (i & 3)) & 1;
  }
  return r;
}

function aTexto(arr) {
  let t = '';
  for (let i = 0; i < arr.length; i += 4) t += ((arr[i] | (arr[i + 1] << 1) | (arr[i + 2] << 2) | (arr[i + 3] << 3)) & 15).toString(16);
  return t;
}

/** Casillas descubiertas del continente: lista de 0/1 por casilla. */
export function descubiertas(estado, mapa) {
  return bits(estado.mundo.descubierto[mapa.id] ?? '', mapa.ancho * mapa.alto);
}

export function mapaActual(estado, c) {
  if (!estado.mundo.continente) return null;
  return generarContinente(estado.semilla, estado.mundo.continente, c);
}

export function lugarEn(mapa, x, y) {
  return mapa.porCasilla[y * mapa.ancho + x] ?? null;
}

export function infoLugar(estado, lugarId) {
  return estado.mundo.lugares[lugarId] ?? { visitado: false, despejado: false };
}

export function esDeNoche({ hora }, c) {
  const { nocheDesde, nocheHasta } = c.reglas.mundo;
  return hora >= nocheDesde || hora < nocheHasta;
}

/** Radio de vista desde una casilla (las alturas ven más lejos). */
export function radioVista(mapa, x, y, c) {
  return c.reglas.mundo.vista + (c.terrenos[mapa.terreno[y * mapa.ancho + x]]?.vista ?? 0);
}

function revelar(estado, mapa, c) {
  const { x, y } = estado.mundo.posicion;
  revelarZona(estado, mapa, x, y, radioVista(mapa, x, y, c));
}

/** Marca como descubiertas las casillas a `radio` o menos de (x, y) (p. ej. por un rumor). */
export function revelarZona(estado, mapa, x, y, radio) {
  const d = descubiertas(estado, mapa);
  for (let j = Math.max(0, y - radio); j <= Math.min(mapa.alto - 1, y + radio); j++) {
    for (let i = Math.max(0, x - radio - 1); i <= Math.min(mapa.ancho - 1, x + radio + 1); i++) {
      if (distanciaHex({ x, y }, { x: i, y: j }) <= radio) d[j * mapa.ancho + i] = 1;
    }
  }
  estado.mundo.descubierto[mapa.id] = aTexto(d);
}

/** Marca el lugar de la casilla actual como visitado; da experiencia la primera vez. */
function visitar(estado, mapa, c, { experiencia = true } = {}) {
  const { x, y } = estado.mundo.posicion;
  const l = lugarEn(mapa, x, y);
  if (!l) return [];
  const info = infoLugar(estado, l.id);
  if (info.visitado) return [];
  estado.mundo.lugares[l.id] = { ...info, visitado: true };
  const tipo = c.tiposLugar[l.tipo];
  const textos = [`Descubres ${l.nombre} (${tipo.nombre.toLowerCase()}).`];
  if (experiencia && tipo.xp) {
    const xp = tipo.xp * c.continentes[mapa.id].nivel[0];
    const niveles = ganarExperiencia(estado.jugador, xp, c);
    textos.push(`+${xp} de experiencia.`);
    for (const n of niveles) textos.push(`¡Subes a nivel ${n}!`);
    anotarHecho(estado, 'descubrimiento', {
      lugar: l.nombre, tipoLugar: tipo.nombre.toLowerCase(), descripcion: tipo.descripcion,
      enTerreno: c.terrenos[mapa.terreno[y * mapa.ancho + x]].en,
    });
    for (const n of niveles) anotarHecho(estado, 'nivel', { nivel: n });
  }
  return textos;
}

// ── Empezar el viaje ──────────────────────────────────────────

/** Lugar donde empieza cada raza en el continente inicial. */
export function lugarInicial(semilla, raza, c) {
  const def = c.continentes[c.continenteInicial];
  const mapa = generarContinente(semilla, def.id, c);
  const capital = mapa.lugares.find((l) => l.tipo === 'capital');
  const preferido = def.inicioPorRaza?.[raza];
  if (!preferido) return capital;
  const alrededor = (l) => {
    let n = 0;
    for (let j = 0; j < mapa.terreno.length; j++) {
      if (mapa.terreno[j] === preferido && distanciaHex(l, { x: j % mapa.ancho, y: Math.floor(j / mapa.ancho) }) <= 2) n++;
    }
    return n;
  };
  const pueblos = mapa.lugares.filter((l) => l.tipo === 'pueblo').map((l) => ({ l, n: alrededor(l) })).sort((a, b) => b.n - a.n);
  return pueblos[0]?.n ? pueblos[0].l : capital;
}

/** Coloca al personaje en el mapa (al crearlo o en partidas anteriores a la etapa 5). */
export function entrarEnMundo(estado, c) {
  if (!estado.jugador) throw new Error('No hay personaje');
  if (estado.mundo.continente) throw new Error('Ya estás en el mapa');
  const inicio = lugarInicial(estado.semilla, estado.jugador.raza, c);
  estado.mundo.continente = c.continenteInicial;
  estado.mundo.posicion = { x: inicio.x, y: inicio.y };
  const mapa = mapaActual(estado, c);
  revelar(estado, mapa, c);
  visitar(estado, mapa, c, { experiencia: false });
  const def = c.continentes[mapa.id];
  anotarHecho(estado, 'inicio', {
    lugar: inicio.nombre, tipoLugar: c.tiposLugar[inicio.tipo].nombre.toLowerCase(),
    continente: def.nombre, apodo: def.apodo, descripcion: def.descripcion,
  });
  return `Empiezas tu viaje en ${inicio.nombre}, en ${mapa.nombre}.`;
}

// ── Moverse ───────────────────────────────────────────────────

function exigirEnMapa(estado) {
  if (!estado.jugador) throw new Error('No hay personaje');
  if (!estado.mundo.continente) throw new Error('Todavía no has empezado el viaje');
  if (estado.combate) throw new Error('Estás en mitad de un combate');
}

/** Gasta raciones por los días nuevos. Sin raciones, se pierde vida (nunca por debajo de 1). */
function comer(estado, dias, c) {
  const textos = [];
  const j = estado.jugador;
  for (let d = 0; d < dias; d++) {
    const racion = j.inventario.find((o) => o.base === 'raciones');
    if (racion) {
      tirarObjeto(j, racion.uid, c, 1);
      textos.push('Comes una ración.');
    } else {
      const max = calcularFicha(j, c).pvMax.valor;
      const perdida = Math.max(1, Math.ceil(max * c.reglas.mundo.hambre));
      const antes = j.pv;
      j.pv = Math.max(1, j.pv - perdida);
      textos.push(`No te quedan raciones: el hambre te quita ${antes - j.pv} PV.`);
      anotarHecho(estado, 'hambre', { perdida: antes - j.pv });
    }
  }
  return textos;
}

/** Probabilidad de encuentro al entrar en una casilla. */
export function peligroCasilla(estado, mapa, x, y, c, factor = 1) {
  const l = lugarEn(mapa, x, y);
  if (l && c.tiposLugar[l.tipo].seguro) return 0;
  const base = c.terrenos[mapa.terreno[y * mapa.ancho + x]].peligro * factorPeligro(estado, mapa.id, c);
  return Math.min(0.9, base * factor * (esDeNoche(estado.tiempo, c) ? c.reglas.mundo.peligroNoche : 1));
}

function emboscada(estado, mapa, azar, c, factor = 1) {
  const { x, y } = estado.mundo.posicion;
  if (!(azar.siguiente() < peligroCasilla(estado, mapa, x, y, c, factor))) return null;
  const terreno = mapa.terreno[y * mapa.ancho + x];
  const id = elegirEncuentro(c, { nivel: nivelZona(mapa, x, y, c), terreno }, azar);
  const amigos = teDejanPasar(estado, c.encuentros[id], c);
  if (amigos) {
    anotarHecho(estado, 'pasoLibre', { encuentro: c.encuentros[id].nombre, faccion: nombreFaccion(amigos, c), enTerreno: c.terrenos[terreno].en });
    return null;
  }
  iniciarCombate(estado, id, azar, c, { origen: 'mapa' });
  const e = c.encuentros[id];
  anotarHecho(estado, 'emboscada', {
    encuentro: e.nombre, descripcion: e.descripcion, enemigos: e.enemigos.map((g) => `${g.cantidad} × ${c.enemigos[g.id].nombre}`),
    enTerreno: c.terrenos[terreno].en, noche: esDeNoche(estado.tiempo, c), acampando: factor !== 1,
  });
  return e.nombre;
}

/** Un paso a una casilla vecina, ya comprobada. */
function paso(estado, mapa, x, y, azar, c) {
  const t = c.terrenos[mapa.terreno[y * mapa.ancho + x]];
  const dias = avanzarHoras(estado, t.horas);
  estado.mundo.posicion = { x, y };
  const textos = [...comer(estado, dias, c)];
  revelar(estado, mapa, c);
  textos.push(...visitar(estado, mapa, c));
  const combate = emboscada(estado, mapa, azar, c);
  if (combate) textos.push(`¡Te sale al paso: ${combate}!`);
  return { textos, horas: t.horas, combate: Boolean(combate) };
}

/** ¿Se puede pisar esa casilla? Devuelve el motivo si no. */
export function motivoCasilla(mapa, x, y, c) {
  if (x < 0 || y < 0 || x >= mapa.ancho || y >= mapa.alto) return 'Fuera del mapa';
  if (!c.terrenos[mapa.terreno[y * mapa.ancho + x]].transitable) return 'No se puede cruzar el mar a pie';
  return null;
}

/** Moverse a una casilla vecina. */
export function mover(estado, x, y, azar, c) {
  exigirEnMapa(estado);
  const mapa = mapaActual(estado, c);
  const motivo = motivoCasilla(mapa, x, y, c);
  if (motivo) throw new Error(motivo);
  if (distanciaHex(estado.mundo.posicion, { x, y }) !== 1) throw new Error('Solo puedes moverte a una casilla vecina');
  const r = paso(estado, mapa, x, y, azar, c);
  return [`Avanzas (${r.horas} h).`, ...r.textos].join(' ');
}

/** Camino más corto en horas por casillas ya descubiertas. Devuelve la lista de pasos o null. */
export function ruta(estado, destino, c) {
  const mapa = mapaActual(estado, c);
  if (!mapa) return null;
  const { ancho, alto } = mapa;
  const vistas = descubiertas(estado, mapa);
  const origen = estado.mundo.posicion.y * ancho + estado.mundo.posicion.x;
  const meta = destino.y * ancho + destino.x;
  if (!vistas[meta] || motivoCasilla(mapa, destino.x, destino.y, c)) return null;
  if (meta === origen) return [];
  const coste = new Map([[origen, 0]]);
  const previo = new Map();
  const abiertos = [origen];
  const hechos = new Set();
  while (abiertos.length) {
    abiertos.sort((a, b) => coste.get(a) - coste.get(b));
    const i = abiertos.shift();
    if (hechos.has(i)) continue;
    hechos.add(i);
    if (i === meta) break;
    for (const [a, b] of vecinos(i % ancho, Math.floor(i / ancho), ancho, alto)) {
      const n = b * ancho + a;
      if (!vistas[n] || motivoCasilla(mapa, a, b, c) || hechos.has(n)) continue;
      const nuevo = coste.get(i) + c.terrenos[mapa.terreno[n]].horas;
      if (nuevo < (coste.get(n) ?? Infinity)) { coste.set(n, nuevo); previo.set(n, i); abiertos.push(n); }
    }
  }
  if (!previo.has(meta)) return null;
  const pasos = [];
  for (let i = meta; i !== origen; i = previo.get(i)) pasos.unshift({ x: i % ancho, y: Math.floor(i / ancho) });
  return pasos;
}

/** Horas que costaría una ruta. */
export function horasRuta(estado, pasos, c) {
  const mapa = mapaActual(estado, c);
  return pasos.reduce((s, p) => s + c.terrenos[mapa.terreno[p.y * mapa.ancho + p.x]].horas, 0);
}

/** Viajar por la ruta más corta. Se detiene si algo te sale al paso. */
export function viajar(estado, destino, azar, c) {
  exigirEnMapa(estado);
  const pasos = ruta(estado, destino, c);
  if (!pasos) throw new Error('No conoces ningún camino hasta allí');
  if (!pasos.length) throw new Error('Ya estás aquí');
  const mapa = mapaActual(estado, c);
  const textos = [];
  let horas = 0; let casillas = 0;
  const cruzados = new Set();
  for (const p of pasos) {
    const r = paso(estado, mapa, p.x, p.y, azar, c);
    horas += r.horas; casillas += 1;
    cruzados.add(c.terrenos[mapa.terreno[p.y * mapa.ancho + p.x]].nombre.toLowerCase());
    textos.push(...r.textos);
    if (r.combate) break;
  }
  const llegado = estado.mundo.posicion.x === destino.x && estado.mundo.posicion.y === destino.y;
  if (casillas >= 2) {
    const meta = lugarEn(mapa, destino.x, destino.y);
    const escena = anotarHecho(estado, 'viaje', {
      destino: meta?.nombre ?? null, llegado, casillas, horas, terrenos: [...cruzados], noche: esDeNoche(estado.tiempo, c),
    });
    escena.hechos.unshift(escena.hechos.pop()); // el viaje va antes de lo que pasó por el camino
  }
  return [`${llegado ? 'Llegas' : 'Te detienes'} tras ${casillas} casilla${casillas === 1 ? '' : 's'} (${horas} h).`, ...textos].join(' ');
}

// ── Lugares: posada, templo, acampada, mercado, barco, exploración ──

export function lugarActual(estado, c) {
  const mapa = mapaActual(estado, c);
  if (!mapa) return null;
  return lugarEn(mapa, estado.mundo.posicion.x, estado.mundo.posicion.y);
}

function exigirServicio(estado, servicio, c) {
  exigirEnMapa(estado);
  const l = lugarActual(estado, c);
  if (!l || !(c.tiposLugar[l.tipo].servicios ?? []).includes(servicio)) throw new Error('Aquí no hay ese servicio');
  const hasta = proscritoHasta(estado, l.id);
  if (hasta) throw new Error(`La guardia de ${l.nombre} te busca: nadie te atenderá aquí hasta el día ${hasta}`);
  return l;
}

const precioLocal = (estado, base, c, factor = 1) => Math.max(1, Math.ceil(base * c.continentes[estado.mundo.continente].precios * factor
  * factorPrecios(estado, estado.mundo.continente, c)));

export function precioPosada(estado, c) {
  const l = lugarActual(estado, c);
  return l ? precioLocal(estado, c.tiposLugar[l.tipo].posada ?? 0, c, factorTrato(estado, l.id, 'posada', c)) : null;
}

export function descansarEnPosada(estado, c) {
  const l = exigirServicio(estado, 'posada', c);
  const precio = precioPosada(estado, c);
  if (estado.jugador.oro < precio) throw new Error(`Una noche cuesta ${precio} de oro y no te llega`);
  estado.jugador.oro -= precio;
  const texto = descansar(estado, c); // la comida va incluida: no se gastan raciones
  anotarHecho(estado, 'descanso', { donde: 'posada', lugar: l.nombre });
  return `Pagas ${precio} de oro en la posada de ${l.nombre}. ${texto}`;
}

export function descansarEnTemplo(estado, c) {
  const l = exigirServicio(estado, 'templo', c);
  const texto = descansar(estado, c);
  anotarHecho(estado, 'descanso', { donde: 'santuario', lugar: l.nombre, leyenda: c.continentes[estado.mundo.continente].santuario });
  return `Rezas y duermes en ${l.nombre}, a salvo. ${texto}`;
}

/** Acampar al raso: gratis, gasta raciones y puede haber visita. */
export function acampar(estado, azar, c) {
  exigirEnMapa(estado);
  const l = lugarActual(estado, c);
  if (l && c.tiposLugar[l.tipo].seguro) throw new Error('Aquí puedes dormir bajo techo');
  const mapa = mapaActual(estado, c);
  const combate = emboscada(estado, mapa, azar, c, c.reglas.mundo.peligroAcampar);
  if (combate) return `Mientras montas el campamento, te atacan: ${combate}. No has podido descansar.`;
  const diaAntes = estado.tiempo.dia;
  const texto = descansar(estado, c);
  const mapaAqui = mapaActual(estado, c);
  const { x, y } = estado.mundo.posicion;
  anotarHecho(estado, 'descanso', { donde: 'acampada', enTerreno: c.terrenos[mapaAqui.terreno[y * mapaAqui.ancho + x]].en });
  return [texto, ...comer(estado, estado.tiempo.dia - diaAntes, c)].join(' ');
}

/** Lo que vende la tienda del lugar, con precio. */
export function tienda(estado, c) {
  const l = lugarActual(estado, c);
  if (!l || !(c.tiposLugar[l.tipo].servicios ?? []).includes('mercado')) return [];
  const t = c.tiposLugar[l.tipo].tienda ?? {};
  const ids = [...(t.objetos ?? [])];
  if (t.equipo) {
    for (const o of Object.values(c.objetos)) if (['arma', 'armadura', 'escudo'].includes(o.tipo)) ids.push(o.id);
  }
  const factor = factorTrato(estado, l.id, 'mercado', c);
  return ids.map((id) => {
    const o = objetoBasico(id, c);
    return { id, nombre: c.objetos[id].nombre, tipo: c.objetos[id].tipo, precio: precioLocal(estado, valorObjeto(o, c), c, factor) };
  });
}

export function comprar(estado, baseId, c) {
  exigirServicio(estado, 'mercado', c);
  const articulo = tienda(estado, c).find((a) => a.id === baseId);
  if (!articulo) throw new Error('Aquí no venden eso');
  if (estado.jugador.oro < articulo.precio) throw new Error(`Cuesta ${articulo.precio} de oro y no te llega`);
  estado.jugador.oro -= articulo.precio;
  recibirObjeto(estado.jugador, objetoBasico(baseId, c), c);
  return `Compras ${articulo.nombre} por ${articulo.precio} de oro.`;
}

/** Lo que te pagan por una unidad de ese objeto. */
export function precioVenta(inst, c) {
  return Math.max(1, Math.floor(valorObjeto({ ...inst, cantidad: 1 }, c) * c.reglas.mundo.venta));
}

export function vender(estado, uid, c) {
  exigirServicio(estado, 'mercado', c);
  const j = estado.jugador;
  const inst = buscarObjeto(j, uid);
  if (!inst) throw new Error('Ese objeto no está en el inventario');
  if (ranuraDe(j, uid)) throw new Error('Quítatelo antes de venderlo');
  const precio = precioVenta(inst, c);
  const nombre = nombreObjeto({ ...inst, cantidad: 1 }, c);
  tirarObjeto(j, uid, c, 1);
  j.oro += precio;
  return `Vendes ${nombre} por ${precio} de oro.`;
}

/** Destinos del barco desde el puerto actual. */
export function viajesEnBarco(estado, c) {
  const l = lugarActual(estado, c);
  if (!l || !(c.tiposLugar[l.tipo].servicios ?? []).includes('barco')) return [];
  const aqui = c.ordenContinentes.indexOf(estado.mundo.continente);
  const factor = factorTrato(estado, l.id, 'barco', c);
  return c.ordenContinentes.filter((id) => id !== estado.mundo.continente).map((id) => {
    const def = c.continentes[id];
    const dias = c.reglas.mundo.barcoDias + Math.abs(c.ordenContinentes.indexOf(id) - aqui);
    const precio = Math.max(1, Math.ceil(def.pasaje * factor * factorPrecios(estado, estado.mundo.continente, c)));
    return {
      id, nombre: def.nombre, apodo: def.apodo, nivel: def.nivel, dias, precio,
      motivo: estado.jugador.oro < precio ? `Necesitas ${precio} de oro` : null,
      peligroso: estado.jugador.nivel < def.nivel[0],
    };
  });
}

export function zarpar(estado, destino, c) {
  exigirServicio(estado, 'barco', c);
  const v = viajesEnBarco(estado, c).find((x) => x.id === destino);
  if (!v) throw new Error('Ningún barco va allí');
  if (v.motivo) throw new Error(v.motivo);
  const origen = estado.mundo.continente;
  estado.jugador.oro -= v.precio;
  avanzarHoras(estado, v.dias * 24); // la comida del barco va en el pasaje
  const mapa = generarContinente(estado.semilla, destino, c);
  const puerto = mapa.lugares.find((l) => l.tipo === 'puerto') ?? mapa.lugares[0];
  estado.mundo.continente = destino;
  estado.mundo.posicion = { x: puerto.x, y: puerto.y };
  revelar(estado, mapa, c);
  const textos = visitar(estado, mapa, c);
  const escena = anotarHecho(estado, 'travesia', {
    desde: c.continentes[origen].nombre, hacia: v.nombre, apodo: v.apodo, dias: v.dias, puerto: puerto.nombre,
    descripcion: c.continentes[destino].descripcion, peligroso: v.peligroso,
  });
  escena.hechos.unshift(escena.hechos.pop()); // la travesía va antes del descubrimiento del puerto
  return [`Tras ${v.dias} días de travesía desembarcas en ${puerto.nombre}, en ${mapa.nombre}.`, ...textos].join(' ');
}

/** Entrar en unas ruinas o una mazmorra: combate; si ganas, el tesoro. */
export function explorarLugar(estado, azar, c) {
  exigirEnMapa(estado);
  const l = lugarActual(estado, c);
  if (!l || !c.tiposLugar[l.tipo].explorable) throw new Error('Aquí no hay nada que explorar');
  if (infoLugar(estado, l.id).despejado) throw new Error('Ya limpiaste este lugar');
  iniciarCombate(estado, l.encuentro, azar, c, {
    origen: 'lugar',
    alGanar: { lugar: l.id, nombre: l.nombre, tesoro: l.tesoro, oro: c.continentes[estado.mundo.continente].tesoro.oro },
  });
  const e = c.encuentros[l.encuentro];
  anotarHecho(estado, 'explorar', {
    lugar: l.nombre, tipoLugar: c.tiposLugar[l.tipo].nombre.toLowerCase(), encuentro: e.nombre, descripcion: e.descripcion,
    enemigos: e.enemigos.map((g) => `${g.cantidad} × ${c.enemigos[g.id].nombre}`),
  });
  return `Entras en ${l.nombre}.`;
}

/** Datos de un lugar para mostrar (sin decidir nada). */
export function describirLugar(estado, l, c) {
  const tipo = c.tiposLugar[l.tipo];
  const info = infoLugar(estado, l.id);
  return {
    ...l, tipoNombre: tipo.nombre, simbolo: tipo.simbolo, servicios: tipo.servicios ?? [], explorable: Boolean(tipo.explorable),
    seguro: Boolean(tipo.seguro), descripcion: tipo.descripcion, visitado: info.visitado, despejado: info.despejado,
    proscrito: proscritoHasta(estado, l.id),
  };
}

