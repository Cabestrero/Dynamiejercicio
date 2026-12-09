import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { cargarCatalogo, validarCatalogo } from '../codigo/datos/catalogo.js';
import { crearPersonaje } from '../codigo/sistemas/personaje.js';
import { darEquipoInicial } from '../codigo/sistemas/inventario.js';
import { crearEstadoInicial, validarEstado, clonar } from '../codigo/nucleo/estado.js';
import { crearAzar } from '../codigo/nucleo/azar.js';
import { entrarEnMundo, mapaActual, lugarEn } from '../codigo/sistemas/mundo.js';
import { gentePresente, empezarConversacion } from '../codigo/sistemas/gente.js';
import {
  reputacion, nivelReputacion, cambiarReputacion, porVencidos, teRechazan, teDejanPasar, describirFacciones,
  anotarNoticia, noticiasConocidas, bonoActitud,
} from '../codigo/sistemas/facciones.js';
import { sucesoDe, sucesosActivos, factorPrecios, describirSucesos } from '../codigo/sistemas/sucesos.js';
import { avanzarMundo } from '../codigo/sistemas/mundo-vivo.js';
import { intentarSituacion, describirSituacion, resolverOpcion, situacionActual } from '../codigo/sistemas/situaciones.js';
import { candidatas, sugerenciasDelJuego, validarClave, ejecutar, trasMoverse } from '../codigo/sistemas/aventura.js';
import { promptAccion, leerAccion, bloqueSugerencias, separarSugerencias, leerSugerencias } from '../codigo/ia/acciones.js';
import { textoEscena } from '../codigo/ia/plantillas.js';

const leer = async (n) => JSON.parse(await readFile(new URL(`../datos/${n}.json`, import.meta.url), 'utf8'));
const c = await cargarCatalogo(leer);

function nuevo({ semilla = 5, raza = 'humano', clase = 'explorador' } = {}) {
  const e = crearEstadoInicial({ semilla });
  e.jugador = crearPersonaje({ nombre: 'Ana', raza, clase, reparto: c.clases[clase].repartoSugerido }, c);
  darEquipoInicial(e.jugador, c);
  entrarEnMundo(e, c);
  return { e, az: crearAzar(e.azar) };
}

/** Lleva al jugador a una casilla transitable sin lugar (para que salgan situaciones). */
function aCampoAbierto(e) {
  const mapa = mapaActual(e, c);
  for (let y = 0; y < mapa.alto; y++) {
    for (let x = 0; x < mapa.ancho; x++) {
      const t = mapa.terreno[y * mapa.ancho + x];
      if (t === 'llanura' && !lugarEn(mapa, x, y)) { e.mundo.posicion = { x, y }; return; }
    }
  }
  throw new Error('sin llanura');
}

test('el catálogo con facciones, sucesos y situaciones es válido', () => {
  assert.deepEqual(validarCatalogo(c), []);
  assert.equal(c.facciones.lista.length, 5);
  assert.ok(c.situaciones.lista.length >= 14);
});

test('[facciones] la reputación empieza según la raza y cambia de nivel', () => {
  const { e: humano } = nuevo();
  const { e: enano } = nuevo({ raza: 'enano' });
  assert.equal(reputacion(humano, 'guardia', c), 5);
  assert.equal(reputacion(enano, 'fieles', c), -15);
  assert.equal(nivelReputacion(-15, c).id, 'neutral');
  const textos = cambiarReputacion(humano, { gremio: 30 }, c);
  assert.equal(reputacion(humano, 'gremio', c), 30);
  assert.ok(textos.length >= 1);
  assert.ok(humano.relato.some((x) => x.hechos.some((h) => h.tipo === 'fama')), 'el cambio de nivel se anota en el relato');
  cambiarReputacion(humano, { gremio: 500 }, c);
  assert.equal(reputacion(humano, 'gremio', c), 100, 'nunca pasa de 100');
  assert.deepEqual(validarEstado(humano), []);
});

test('[facciones] con buena reputación te tratan mejor; como enemigo, no te hablan', () => {
  const { e } = nuevo();
  const antes = bonoActitud(e, 'guardia', c);
  cambiarReputacion(e, { guardia: 60 }, c);
  assert.ok(bonoActitud(e, 'guardia', c) > antes);
  cambiarReputacion(e, { guardia: -300 }, c);
  assert.equal(teRechazan(e, 'guardia', c), true);
  const g = gentePresente(e, c).find((p) => p.oficio === 'guardia');
  if (g) {
    assert.equal(g.rechazo, true);
    assert.equal(g.habla, false);
    assert.throws(() => empezarConversacion(e, g.id, c), /no habla con enemigos/);
  }
});

test('[facciones] matar a los suyos baja su reputación y sube la de sus rivales', () => {
  const { e } = nuevo();
  const bandidos = reputacion(e, 'saqueadores', c);
  const guardia = reputacion(e, 'guardia', c);
  porVencidos(e, ['bandido', 'bandido'], c);
  assert.ok(reputacion(e, 'saqueadores', c) < bandidos);
  assert.ok(reputacion(e, 'guardia', c) >= guardia);
});

test('[facciones] los bandidos dejan pasar a quien es de los suyos', () => {
  const { e } = nuevo();
  const encuentro = Object.values(c.encuentros).find((x) => x.enemigos.every((g) => g.id === 'bandido'));
  assert.ok(encuentro, 'hay un encuentro solo de bandidos');
  assert.equal(teDejanPasar(e, encuentro, c), null);
  cambiarReputacion(e, { saqueadores: 40 }, c);
  assert.equal(teDejanPasar(e, encuentro, c), 'saqueadores');
});

test('[noticias] lo que haces se sabe primero aquí y luego en otros continentes', () => {
  const { e } = nuevo();
  const aqui = e.mundo.continente;
  const otro = c.ordenContinentes.find((k) => k !== aqui);
  anotarNoticia(e, 'hazana', 'Ana limpió el camino de bandidos.', aqui, c);
  assert.equal(noticiasConocidas(e, aqui, c).length, 1);
  assert.equal(noticiasConocidas(e, otro, c).length, 0);
  e.tiempo.dia += c.facciones.noticias.difusion;
  assert.equal(noticiasConocidas(e, otro, c).length, 1);
  e.tiempo.dia += c.facciones.noticias.olvido + 1;
  assert.equal(noticiasConocidas(e, aqui, c).length, 0, 'se acaba olvidando');
  assert.deepEqual(validarEstado(e), []);
});

test('[sucesos] son deterministas, nunca en el primer periodo, y cambian precios', () => {
  assert.equal(sucesoDe(7, 'valdris', 0, c), null);
  for (let p = 1; p < 30; p++) assert.deepEqual(sucesoDe(7, 'valdris', p, c), sucesoDe(7, 'valdris', p, c));
  const hay = [];
  for (let p = 1; p < 60; p++) if (sucesoDe(7, 'valdris', p, c)) hay.push(p);
  assert.ok(hay.length > 10 && hay.length < 55, 'unos periodos tienen suceso y otros no');
  // Busca un día de feria y comprueba que abarata.
  let encontrado = false;
  for (let dia = 1; dia < 400 && !encontrado; dia++) {
    const s = sucesosActivos(7, 'valdris', dia, c).find((x) => x.id === 'feria');
    if (s) {
      const { e } = nuevo({ semilla: 7 });
      e.semilla = 7;
      e.tiempo.dia = dia;
      if (e.mundo.continente === 'valdris') assert.ok(factorPrecios(e, 'valdris', c) < 1);
      encontrado = true;
    }
  }
  assert.ok(encontrado);
});

test('[mundo vivo] al pasar los días llegan noticias del mundo y los sucesos se describen', () => {
  const { e } = nuevo();
  avanzarMundo(e, c);
  assert.equal(Number.isInteger(e.mundo.periodo), true);
  e.tiempo.dia += c.sucesos.periodo * 6;
  avanzarMundo(e, c);
  assert.ok(e.cronica.some((n) => n.tipo === 'mundo'), 'se anotan sucesos del mundo');
  for (const s of describirSucesos(e, c)) assert.ok(s.nombre && s.continenteNombre && s.quedan >= 0);
  assert.deepEqual(validarEstado(e), []);
  assert.equal(describirFacciones(e, c).length, 5);
});

test('[situaciones] salen en campo abierto, nunca en un pueblo, y se resuelven con tirada', () => {
  const { e, az } = nuevo();
  assert.equal(intentarSituacion(e, 'buscar', az, c, { forzar: true }), null, 'en el pueblo no salen');
  aCampoAbierto(e);
  const titulo = intentarSituacion(e, 'buscar', az, c, { forzar: true });
  assert.ok(titulo);
  const d = describirSituacion(e, c);
  assert.ok(d.opciones.length >= 2);
  assert.ok(e.relato.some((x) => x.hechos.some((h) => h.tipo === 'situacion')));
  const oro = e.jugador.oro;
  const op = d.opciones.find((o) => !o.especial) ?? d.opciones[0];
  const texto = resolverOpcion(e, op.id, az, c);
  assert.equal(typeof texto, 'string');
  assert.equal(e.situacion, null, 'resuelta, se cierra');
  assert.ok(e.jugador.pv >= 1, 'nunca te mata');
  assert.ok(e.jugador.oro >= 0);
  assert.ok(e.relato.some((x) => x.hechos.some((h) => h.tipo === 'desenlace')));
  assert.deepEqual(validarEstado(e), []);
  void oro;
});

test('[situaciones] moverse deja atrás la situación', () => {
  const { e, az } = nuevo();
  aCampoAbierto(e);
  intentarSituacion(e, 'buscar', az, c, { forzar: true });
  assert.ok(situacionActual(e, c));
  e.mundo.posicion = { x: e.mundo.posicion.x + 1, y: e.mundo.posicion.y };
  assert.equal(situacionActual(e, c), null);
  trasMoverse(e, 'Te mueves.', crearAzar({ s: 1 }), c);
  assert.ok(e.situacion === null || situacionActual(e, c), 'la vieja se olvida');
});

test('[aventura] candidatas, sugerencias del juego y validación de claves', () => {
  const { e } = nuevo();
  const lista = candidatas(e, c);
  assert.ok(lista.length >= 3);
  assert.ok(lista.every((x) => validarClave(e, x.clave, c) === x.clave));
  assert.ok(sugerenciasDelJuego(e, c).length <= 4);
  assert.equal(validarClave(e, 'ir:norte', c), 'ir:norte');
  assert.equal(validarClave(e, 'ir:bosque', c), 'ir:bosque');
  assert.equal(validarClave(e, 'volar', c), null);
  assert.equal(validarClave(e, 'ir:luna', c), null);
});

test('[aventura] ejecutar: ir hacia un terreno mueve al jugador; buscar en el pueblo no se puede', () => {
  const { e, az } = nuevo();
  assert.throws(() => ejecutar(e, 'buscar', az, c), /nada que buscar/);
  const antes = { ...e.mundo.posicion };
  const texto = ejecutar(e, 'ir:norte', az, c);
  assert.equal(typeof texto, 'string');
  assert.ok(e.combate || e.mundo.posicion.x !== antes.x || e.mundo.posicion.y !== antes.y);
  assert.throws(() => ejecutar(e, 'volar', az, c), /no se puede/);
  assert.deepEqual(validarEstado(e), []);
});

test('[aventura] muchas acciones seguidas nunca rompen el estado', () => {
  const { e, az } = nuevo({ semilla: 11 });
  for (let i = 0; i < 60; i++) {
    if (e.combate) e.combate = null;
    const lista = candidatas(e, c).filter((x) => !x.clave.startsWith('hablar') && !x.clave.startsWith('zarpar'));
    const x = lista[Math.floor(az.siguiente() * lista.length)];
    if (!x) break;
    try { ejecutar(e, x.clave, az, c); } catch { /* acción no posible ahora: se muestra el mensaje */ }
    e.jugador.pv = Math.max(e.jugador.pv, 1);
    e.conversacion = null;
  }
  e.combate = null;
  assert.deepEqual(validarEstado(clonar(e)), []);
  for (const esc of e.relato) assert.doesNotMatch(textoEscena(esc, c), /undefined|null|NaN|\{/);
});

test('[IA] el intérprete solo acepta claves válidas', () => {
  const { e } = nuevo();
  const p = promptAccion(e, 'quiero ir al bosque a buscar setas', c);
  assert.match(p, /LO QUE QUIERE HACER EL JUGADOR/);
  assert.match(p, /ir:bosque/);
  assert.equal(leerAccion(e, '{"accion":"ir:bosque"}', c), 'ir:bosque');
  assert.equal(leerAccion(e, 'Claro: {"accion": "IR:NORTE"}', c), 'ir:norte');
  assert.equal(leerAccion(e, '{"accion":"otro"}', c), null);
  assert.equal(leerAccion(e, '{"accion":"dar_oro"}', c), null);
  assert.equal(leerAccion(e, 'no sé', c), null);
});

test('[IA] las sugerencias van al final de la narración y se filtran', () => {
  const { e } = nuevo();
  assert.match(bloqueSugerencias(e, c), /SUGERENCIAS/);
  const clave = candidatas(e, c)[0].clave;
  const { narracion, linea } = separarSugerencias(`La niebla cubre el pueblo.\nSUGERENCIAS: ${clave}=Hacer algo | volar=Echar a volar`);
  assert.equal(narracion.trim(), 'La niebla cubre el pueblo.');
  const s = leerSugerencias(e, linea, c);
  assert.deepEqual(s.map((x) => x.clave), [clave]);
  assert.equal(separarSugerencias('Solo narración.').linea, '');
});
