import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { cargarCatalogo } from '../codigo/datos/catalogo.js';
import { crearPersonaje } from '../codigo/sistemas/personaje.js';
import { darEquipoInicial } from '../codigo/sistemas/inventario.js';
import { crearEstadoInicial, validarEstado } from '../codigo/nucleo/estado.js';
import { crearAzar } from '../codigo/nucleo/azar.js';
import { entrarEnMundo, mapaActual } from '../codigo/sistemas/mundo.js';
import { anotarHecho } from '../codigo/sistemas/relato.js';
import { gentePresente, empezarConversacion, hablar } from '../codigo/sistemas/gente.js';
import {
  archivarRelato, capituloPendiente, fijarCapitulo, hitosTodos, memoriaParaPrompt, recuerdosDe, gente, resumenDeEscenas,
} from '../codigo/sistemas/memoria.js';
import { construirPrompt } from '../codigo/ia/contexto.js';
import { promptCronista, leerCronica } from '../codigo/ia/cronista.js';
import { migrar } from '../codigo/guardado/migraciones.js';

const leer = async (n) => JSON.parse(await readFile(new URL(`../datos/${n}.json`, import.meta.url), 'utf8'));
const c = await cargarCatalogo(leer);

function nuevo() {
  const e = crearEstadoInicial({ semilla: 9 });
  e.jugador = crearPersonaje({ nombre: 'Ana', raza: 'humano', clase: 'explorador', reparto: c.clases.explorador.repartoSugerido }, c);
  darEquipoInicial(e.jugador, c);
  entrarEnMundo(e, c);
  return { e, az: crearAzar(e.azar) };
}

/** Simula `n` acciones de la partida, cada una con su escena. */
function escenas(e, n, hecho = (i) => ['espera', { horas: 1, lugar: null, enTerreno: 'en la llanura', noche: null }]) {
  for (let i = 0; i < n; i++) {
    e.meta.cambios++;
    if (i % 3 === 0) e.tiempo.dia++;
    const [tipo, datos] = hecho(i);
    anotarHecho(e, tipo, datos);
  }
}

test('el relato largo se archiva en capítulos con resumen del juego e hitos', () => {
  const { e } = nuevo();
  const M = c.memoria;
  escenas(e, M.guardarEscenas + M.porCapitulo, (i) => (i === 2 ? ['nivel', { nivel: 2 }] : ['espera', { horas: 1, lugar: null, enTerreno: 'en la llanura', noche: null }]));
  const antes = e.relato.length;
  assert.equal(archivarRelato(e, c), 1);
  assert.equal(e.relato.length, antes - M.porCapitulo);
  const [k] = e.memoria.capitulos;
  assert.equal(k.n, 1);
  assert.ok(k.desde <= k.hasta);
  assert.equal(typeof k.resumen, 'string');
  assert.ok(k.resumen.length > 0);
  assert.ok(k.fuente.includes('Día'), 'guarda el texto para que Claude lo resuma');
  assert.ok(e.memoria.hitos.some((x) => x.texto.includes('nivel 2')), 'la subida de nivel queda como hito');
  assert.equal(capituloPendiente(e)?.n, 1);
  assert.deepEqual(validarEstado(e), []);
  // Con pocas escenas no se archiva nada más.
  assert.equal(archivarRelato(e, c), 0);
});

test('el resumen del juego describe viajes y descubrimientos sin IA', () => {
  const r = resumenDeEscenas([{ dia: 1, hechos: [
    { tipo: 'viaje', terrenos: ['el bosque'], llegado: true, destino: 'Villaroble' },
    { tipo: 'descubrimiento', lugar: 'Torre Gris', tipoLugar: 'ruinas' },
  ] }]);
  assert.match(r, /Villaroble/);
  assert.match(r, /Torre Gris/);
});

test('fijar el capítulo con lo que escribió Claude libera el texto fuente', () => {
  const { e } = nuevo();
  escenas(e, c.memoria.guardarEscenas + c.memoria.porCapitulo);
  archivarRelato(e, c);
  fijarCapitulo(e, 1, 'La larga espera', 'Esperaste días enteros en la llanura, sin que nada pasara.');
  const k = e.memoria.capitulos[0];
  assert.equal(k.titulo, 'La larga espera');
  assert.equal(k.fuente, null);
  assert.equal(capituloPendiente(e), null);
  assert.deepEqual(validarEstado(e), []);
});

test('el narrador recibe la memoria de la campaña y los hitos', () => {
  const { e } = nuevo();
  escenas(e, c.memoria.guardarEscenas + c.memoria.porCapitulo, (i) => (i === 0 ? ['nivel', { nivel: 3 }] : ['espera', { horas: 2, lugar: null, enTerreno: 'en la llanura', noche: null }]));
  archivarRelato(e, c);
  fijarCapitulo(e, 1, 'Días tranquilos', 'Nada perturbó tu camino.');
  const partes = memoriaParaPrompt(e, c).join('\n');
  assert.match(partes, /LA CAMPAÑA HASTA AHORA/);
  assert.match(partes, /Días tranquilos/);
  assert.match(partes, /nivel 3/);
  const prompt = construirPrompt(e, e.relato.at(-1).id, c);
  assert.ok(prompt.includes('Nada perturbó tu camino.'));
  assert.deepEqual(hitosTodos(e, c).map((x) => x.texto), ['Alcanzaste el nivel 3.']);
});

test('la gente recuerda lo que hablaste con ella', () => {
  const { e, az } = nuevo();
  const capital = mapaActual(e, c).lugares.find((l) => l.tipo === 'capital');
  e.mundo.posicion = { x: capital.x, y: capital.y };
  const p = gentePresente(e, c).find((x) => x.oficio === 'mercader') ?? gentePresente(e, c)[0];
  empezarConversacion(e, p.id, c);
  assert.ok(e.memoria.conocidos[p.id], 'queda en «gente que conoces»');
  hablar(e, { intencion: 'charlar', tono: 'amable' }, az, c);
  hablar(e, { intencion: 'rumor' }, az, c);
  assert.equal(gente(e)[0].nombre, p.nombre);
  assert.ok(Array.isArray(recuerdosDe(e, p.id, c)));
  assert.deepEqual(validarEstado(e), []);
});

test('el cronista pide título y resumen, y lee la respuesta', () => {
  const { e } = nuevo();
  escenas(e, c.memoria.guardarEscenas + c.memoria.porCapitulo);
  archivarRelato(e, c);
  const pr = promptCronista(e, e.memoria.capitulos[0], c);
  assert.match(pr, /CRONISTA/);
  assert.match(pr, /TÍTULO/);
  const r = leerCronica('**TÍTULO:** «La espera»\nPasaste los días mirando el horizonte, sin prisa y sin compañía.');
  assert.equal(r.titulo, 'La espera');
  assert.match(r.texto, /horizonte/);
  assert.ok(!leerCronica('').texto);
});

test('una partida v8 se convierte a v9 con la memoria vacía', () => {
  const { e } = nuevo();
  const viejo = structuredClone(e);
  viejo.version = 8;
  delete viejo.memoria;
  delete viejo.improvisado;
  const { estado: m } = migrar(viejo);
  assert.equal(m.version, 9);
  assert.deepEqual(m.memoria, { capitulos: [], hitos: [], conocidos: {} });
  assert.deepEqual(validarEstado(m), []);
});
