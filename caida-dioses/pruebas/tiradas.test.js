import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { cargarCatalogo } from '../codigo/datos/catalogo.js';
import { crearPersonaje } from '../codigo/sistemas/personaje.js';
import { darEquipoInicial } from '../codigo/sistemas/inventario.js';
import { crearEstadoInicial, validarEstado } from '../codigo/nucleo/estado.js';
import { crearAzar } from '../codigo/nucleo/azar.js';
import { entrarEnMundo, mapaActual } from '../codigo/sistemas/mundo.js';
import { gentePresente, empezarConversacion, hablar } from '../codigo/sistemas/gente.js';
import { improvisar, validarIntento } from '../codigo/sistemas/improvisar.js';

const leer = async (n) => JSON.parse(await readFile(new URL(`../datos/${n}.json`, import.meta.url), 'utf8'));
const c = await cargarCatalogo(leer);

function nuevo() {
  const e = crearEstadoInicial({ semilla: 12 });
  e.jugador = crearPersonaje({ nombre: 'Ana', raza: 'humano', clase: 'picaro', reparto: c.clases.picaro.repartoSugerido }, c);
  darEquipoInicial(e.jugador, c);
  entrarEnMundo(e, c);
  return { e, az: crearAzar(e.azar) };
}

function comprobarTirada(t) {
  assert.ok(Number.isInteger(t.v) && t.v >= 1 && t.v <= 20, 'el dado es un d20');
  assert.equal(t.total, t.v + t.mod, 'el total es dado + modificador');
  assert.equal(typeof t.atributo, 'string');
  assert.equal(typeof t.exito, 'boolean');
  if (t.v === 20) assert.ok(t.exito);
  else if (t.v === 1) assert.ok(!t.exito);
  else assert.equal(t.exito, t.total >= t.cd);
}

test('una acción improvisada guarda su tirada para enseñar el dado', () => {
  const { e, az } = nuevo();
  const intento = validarIntento({ intento: 'trepar al árbol más alto', atributo: 'des', dificultad: 'normal', premio: 'nada', riesgo: 'nada' }, c);
  e.meta.cambios++;
  improvisar(e, intento, az, c);
  const h = e.relato.at(-1).hechos.find((x) => x.tipo === 'intento');
  comprobarTirada(h.dado);
  assert.equal(h.dado.atributo, 'Destreza');
  assert.deepEqual(validarEstado(e), []);
});

test('las tiradas al hablar con la gente llevan el dado', () => {
  const { e, az } = nuevo();
  const capital = mapaActual(e, c).lugares.find((l) => l.tipo === 'capital');
  e.mundo.posicion = { x: capital.x, y: capital.y };
  const p = gentePresente(e, c).find((x) => x.oficio === 'mercader') ?? gentePresente(e, c)[0];
  empezarConversacion(e, p.id, c);
  hablar(e, { intencion: 'amenazar' }, az, c);
  const linea = e.conversacion.lineas.find((l) => l.tirada);
  assert.ok(linea, 'amenazar pide una tirada');
  comprobarTirada(linea.tirada);
  assert.deepEqual(validarEstado(e), []);
});
