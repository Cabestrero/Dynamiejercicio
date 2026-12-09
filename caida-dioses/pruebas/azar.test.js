import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  crearAzar, nuevoEstadoAzar, semillaDesdeTexto, derivarSemilla, interpretarDados, interpretarSemilla,
} from '../codigo/nucleo/azar.js';

const secuencia = (semilla, n = 100) => {
  const a = crearAzar(nuevoEstadoAzar(semilla));
  return Array.from({ length: n }, () => a.siguiente());
};

test('la misma semilla produce la misma secuencia', () => {
  assert.deepEqual(secuencia(42), secuencia(42));
});

test('semillas distintas producen secuencias distintas', () => {
  assert.notDeepEqual(secuencia(42), secuencia(43));
});

test('el generador continúa donde lo dejó el contenedor (guardar y seguir)', () => {
  const completa = secuencia(7, 20);
  const cont = nuevoEstadoAzar(7);
  const a = crearAzar(cont);
  const primera = Array.from({ length: 10 }, () => a.siguiente());
  const guardado = JSON.parse(JSON.stringify(cont)); // simula guardar
  const b = crearAzar(guardado);
  const segunda = Array.from({ length: 10 }, () => b.siguiente());
  assert.deepEqual([...primera, ...segunda], completa);
});

test('siguiente() siempre está en [0, 1)', () => {
  for (const v of secuencia(1, 10000)) assert.ok(v >= 0 && v < 1);
});

test('entero respeta los límites y alcanza ambos extremos', () => {
  const a = crearAzar(nuevoEstadoAzar(3));
  const vistos = new Set();
  for (let i = 0; i < 5000; i++) {
    const v = a.entero(-2, 3);
    assert.ok(v >= -2 && v <= 3);
    vistos.add(v);
  }
  assert.equal(vistos.size, 6);
});

test('el d20 está razonablemente equilibrado', () => {
  const a = crearAzar(nuevoEstadoAzar(2024));
  const cuentas = Array(21).fill(0);
  const N = 200000;
  for (let i = 0; i < N; i++) cuentas[a.dado(20)]++;
  for (let c = 1; c <= 20; c++) {
    const esperado = N / 20;
    assert.ok(Math.abs(cuentas[c] - esperado) / esperado < 0.05, `cara ${c}: ${cuentas[c]}`);
  }
});

test('interpretarDados entiende las formas habituales', () => {
  assert.deepEqual(interpretarDados('d20'), { cantidad: 1, caras: 20, modificador: 0, texto: '1d20' });
  assert.deepEqual(interpretarDados(' 2D6 + 3 '), { cantidad: 2, caras: 6, modificador: 3, texto: '2d6+3' });
  assert.deepEqual(interpretarDados('1d8-1'), { cantidad: 1, caras: 8, modificador: -1, texto: '1d8-1' });
});

test('interpretarDados rechaza expresiones inválidas', () => {
  for (const malo of ['', 'dado', '2d', 'd1', '0d6', '101d6', '2d6+', 'd20x']) {
    assert.throws(() => interpretarDados(malo), undefined, malo);
  }
});

test('tirar suma dados y modificador', () => {
  const a = crearAzar(nuevoEstadoAzar(11));
  for (let i = 0; i < 500; i++) {
    const r = a.tirar('3d6+2');
    assert.equal(r.tiradas.length, 3);
    assert.equal(r.total, r.tiradas.reduce((x, y) => x + y, 0) + 2);
    assert.ok(r.total >= 5 && r.total <= 20);
  }
});

test('elegir, elegirConPeso y barajar', () => {
  const a = crearAzar(nuevoEstadoAzar(5));
  assert.ok(['a', 'b'].includes(a.elegir(['a', 'b'])));
  assert.throws(() => a.elegir([]));
  for (let i = 0; i < 200; i++) assert.equal(a.elegirConPeso([{ valor: 'x', peso: 0 }, { valor: 'y', peso: 1 }]), 'y');
  const original = [1, 2, 3, 4, 5, 6];
  const b = a.barajar(original);
  assert.deepEqual([...b].sort(), original);
  assert.deepEqual(original, [1, 2, 3, 4, 5, 6]);
});

test('semillas derivadas: estables y distintas por etiqueta', () => {
  assert.equal(derivarSemilla(100, 'mundo'), derivarSemilla(100, 'mundo'));
  assert.notEqual(derivarSemilla(100, 'mundo'), derivarSemilla(100, 'combate'));
  assert.notEqual(derivarSemilla(100, 'mundo'), derivarSemilla(101, 'mundo'));
  assert.equal(semillaDesdeTexto('Ceniza'), semillaDesdeTexto('Ceniza'));
});

test('interpretarSemilla acepta números y palabras', () => {
  assert.equal(interpretarSemilla('12345'), 12345);
  assert.equal(interpretarSemilla('Ceniza'), semillaDesdeTexto('Ceniza'));
  assert.equal(interpretarSemilla('99999999999'), semillaDesdeTexto('99999999999'));
  assert.throws(() => interpretarSemilla('  '));
});
