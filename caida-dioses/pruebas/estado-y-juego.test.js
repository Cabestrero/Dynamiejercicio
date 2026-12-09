import { test } from 'node:test';
import assert from 'node:assert/strict';
import { crearEstadoInicial, validarEstado, VERSION_ESTADO } from '../codigo/nucleo/estado.js';
import { crearEventos } from '../codigo/nucleo/eventos.js';
import { crearJuego } from '../codigo/nucleo/juego.js';
import { avanzarHoras, describirMomento } from '../codigo/sistemas/tiempo.js';
import { autocomprobar } from '../codigo/nucleo/autocomprobacion.js';

const nuevo = (semilla = 1) => {
  const eventos = crearEventos();
  const juego = crearJuego({ estado: crearEstadoInicial({ semilla }), eventos });
  return { juego, eventos };
};

test('el estado inicial es válido', () => {
  const e = crearEstadoInicial({ semilla: 10 });
  assert.deepEqual(validarEstado(e), []);
  assert.equal(e.version, VERSION_ESTADO);
});

test('validarEstado detecta datos que no se pueden guardar', () => {
  const e = crearEstadoInicial({ semilla: 10 });
  e.jugador = { nombre: 'Ana', hechizo: () => 1 };
  assert.match(validarEstado(e).join(), /jugador\.hechizo/);
  const f = crearEstadoInicial({ semilla: 10 });
  f.mundo.cambios.x = NaN;
  assert.match(validarEstado(f).join(), /finito/);
  const g = crearEstadoInicial({ semilla: 10 });
  g.cronica.push(new Date());
  assert.match(validarEstado(g).join(), /objeto simple/);
});

test('crearEstadoInicial rechaza semillas no válidas', () => {
  assert.throws(() => crearEstadoInicial({ semilla: -1 }));
  assert.throws(() => crearEstadoInicial({ semilla: 1.5 }));
});

test('cambiar aplica el cambio y avisa con un evento', () => {
  const { juego, eventos } = nuevo();
  const avisos = [];
  eventos.escuchar('estado:cambiado', (d) => avisos.push(d.descripcion));
  juego.cambiar('Pasa un día', (b) => avanzarHoras(b, 24));
  assert.equal(juego.leer().tiempo.dia, 2);
  assert.equal(juego.leer().meta.cambios, 1);
  assert.deepEqual(avisos, ['Pasa un día']);
});

test('un cambio que falla no deja rastro (ni en el azar)', () => {
  const { juego } = nuevo(5);
  const antes = juego.leer();
  assert.throws(() => juego.cambiar('falla', (b, azar) => { azar.dado(20); b.tiempo.dia = 9; throw new Error('x'); }));
  assert.deepEqual(juego.leer(), antes);
});

test('un cambio que deja el estado inválido se rechaza', () => {
  const { juego } = nuevo();
  const antes = juego.leer();
  assert.throws(() => juego.cambiar('rompe', (b) => { b.tiempo.hora = 30; }), /Hora no válida/);
  assert.deepEqual(juego.leer(), antes);
});

test('las tiradas dentro de partidas con la misma semilla coinciden', () => {
  const a = nuevo(777).juego;
  const b = nuevo(777).juego;
  const ra = Array.from({ length: 20 }, () => a.cambiar('t', (_b, az) => az.dado(20)));
  const rb = Array.from({ length: 20 }, () => b.cambiar('t', (_b, az) => az.dado(20)));
  assert.deepEqual(ra, rb);
});

test('guardar a mitad y recargar continúa la misma suerte', () => {
  const seguida = nuevo(31).juego;
  const todas = Array.from({ length: 10 }, () => seguida.cambiar('t', (_b, az) => az.dado(100)));

  const primera = nuevo(31).juego;
  const parte1 = Array.from({ length: 5 }, () => primera.cambiar('t', (_b, az) => az.dado(100)));
  const guardado = JSON.parse(JSON.stringify(primera.leer()));
  const segunda = crearJuego({ estado: guardado, eventos: crearEventos() });
  const parte2 = Array.from({ length: 5 }, () => segunda.cambiar('t', (_b, az) => az.dado(100)));
  assert.deepEqual([...parte1, ...parte2], todas);
});

test('modificar lo leído no cambia la partida', () => {
  const { juego } = nuevo();
  const copia = juego.leer();
  copia.tiempo.dia = 500;
  assert.equal(juego.leer().tiempo.dia, 1);
});

test('reemplazar cambia de partida y valida', () => {
  const { juego, eventos } = nuevo(1);
  const motivos = [];
  eventos.escuchar('estado:reemplazado', (d) => motivos.push(d.motivo));
  juego.reemplazar(crearEstadoInicial({ semilla: 2 }), 'prueba');
  assert.equal(juego.leer().semilla, 2);
  assert.deepEqual(motivos, ['prueba']);
  assert.throws(() => juego.reemplazar({ version: 0 }));
  assert.equal(juego.leer().semilla, 2);
});

test('eventos: comodín, dejar de escuchar y aislamiento de fallos', () => {
  const fallos = [];
  const ev = crearEventos({ alFallar: (e, n) => fallos.push(n) });
  const recibidos = [];
  const quitar = ev.escuchar('a:b', (d) => recibidos.push(['a:b', d.x]));
  ev.escuchar('a:b', () => { throw new Error('roto'); });
  ev.escuchar('*', (d, nombre) => recibidos.push(['*', nombre]));
  ev.emitir('a:b', { x: 1 });
  quitar();
  ev.emitir('a:b', { x: 2 });
  assert.deepEqual(recibidos, [['a:b', 1], ['*', 'a:b'], ['*', 'a:b']]);
  assert.deepEqual(fallos, ['a:b', 'a:b']);
});

test('tiempo: avanzar horas cruza días correctamente', () => {
  const e = crearEstadoInicial({ semilla: 1 });
  assert.equal(avanzarHoras(e, 15), 0);
  assert.deepEqual(e.tiempo, { dia: 1, hora: 23 });
  assert.equal(avanzarHoras(e, 1), 1);
  assert.deepEqual(e.tiempo, { dia: 2, hora: 0 });
  assert.equal(avanzarHoras(e, 72), 3);
  assert.deepEqual(e.tiempo, { dia: 5, hora: 0 });
  assert.throws(() => avanzarHoras(e, -1));
  assert.equal(describirMomento({ dia: 3, hora: 9 }), 'Día 3, 09:00 (mañana)');
});

test('la autocomprobación del navegador pasa también en Node', () => {
  const r = autocomprobar({ datos: { titulo: 'x', etapa: 0 } });
  assert.deepEqual(r.filter((c) => !c.ok), []);
});
