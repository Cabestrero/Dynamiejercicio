import { test } from 'node:test';
import assert from 'node:assert/strict';
import { crearEstadoInicial, VERSION_ESTADO } from '../codigo/nucleo/estado.js';
import { crearEventos } from '../codigo/nucleo/eventos.js';
import { crearJuego } from '../codigo/nucleo/juego.js';
import {
  serializar, deserializar, crearArchivo, leerArchivo, trocear, huella,
} from '../codigo/guardado/paquete.js';
import { migrar } from '../codigo/guardado/migraciones.js';
import { crearAlmacenMemoria, crearAlmacenNavegador } from '../codigo/guardado/almacenes.js';
import { crearGestorGuardado, TAM_TROZO } from '../codigo/guardado/ranuras.js';
import { activarAutoguardado } from '../codigo/guardado/autoguardado.js';
import { nombreArchivo } from '../codigo/guardado/exportar.js';

const dormir = (ms) => new Promise((ok) => setTimeout(ok, ms));

function estadoGrande(semilla = 1, entradas = 300) {
  const e = crearEstadoInicial({ semilla, nombre: 'Ceniza ñandú 🐉' });
  for (let i = 0; i < entradas; i++) e.cronica.push({ tipo: 'mundo', continente: null, dia: i, texto: `El dios ${i} cayó sobre «Vael» 🔥 "comillas" \\ barra` });
  return e;
}

// ── Paquete ────────────────────────────────────────────────────
test('serializar y deserializar devuelven la misma partida', () => {
  const e = estadoGrande();
  const { texto, huella: h } = serializar(e);
  assert.deepEqual(deserializar(texto, h).estado, e);
});

test('una partida dañada se detecta por la huella', () => {
  const { texto, huella: h } = serializar(crearEstadoInicial({ semilla: 3 }));
  assert.throws(() => deserializar(texto.replace('"dia":1', '"dia":9'), h), /dañada/);
  assert.throws(() => deserializar('{roto', undefined), /JSON/);
});

test('no se guarda una partida no válida', () => {
  const e = crearEstadoInicial({ semilla: 3 });
  e.tiempo.hora = 99;
  assert.throws(() => serializar(e), /no válida/);
});

test('exportar e importar archivo', () => {
  const e = estadoGrande(8, 20);
  assert.deepEqual(leerArchivo(crearArchivo(e)).estado, e);
  assert.throws(() => leerArchivo('hola'), /no es JSON/);
  assert.throws(() => leerArchivo('{"formato":"otro"}'), /no es una partida/);
  const manipulado = JSON.parse(crearArchivo(e));
  manipulado.estado = manipulado.estado.replace('"semilla":8', '"semilla":9');
  assert.throws(() => leerArchivo(JSON.stringify(manipulado)), /dañada/);
});

test('nombre de archivo limpio', () => {
  const e = crearEstadoInicial({ semilla: 1, nombre: 'La Caída: ¡Ñu!' });
  assert.equal(nombreArchivo(e, new Date(2026, 11, 9)), 'caida-dioses-la-caida-nu-dia1-2026-12-09.json');
});

test('trocear reconstruye el texto y no parte emojis', () => {
  const texto = 'a🐉b🐉🐉c'.repeat(50);
  for (const tam of [2, 3, 7, 64]) {
    const trozos = trocear(texto, tam);
    assert.equal(trozos.join(''), texto);
    for (const t of trozos) {
      assert.ok(t.length <= tam);
      assert.ok(!/[\ud800-\udbff]$/.test(t), 'trozo termina en media pareja');
    }
  }
  assert.deepEqual(trocear('', 10), ['']);
});

test('un trozo del tamaño máximo cabe en un documento de 256 KB en el peor caso', () => {
  for (const c of ['"', '€', '\\', '🐉']) {
    const trozo = trocear(c.repeat(TAM_TROZO), TAM_TROZO)[0];
    const bytes = Buffer.byteLength(JSON.stringify({ texto: trozo }), 'utf8');
    assert.ok(bytes < 256 * 1024, `${c}: ${bytes} bytes`);
  }
});

// ── Migraciones ────────────────────────────────────────────────
test('migrar encadena conversiones de versión', () => {
  const actual = crearEstadoInicial({ semilla: 1 });
  const v = actual.version;
  const migraciones = {
    [v]: (e) => { e.oroBanco = 0; e.version = v + 1; return e; },
    [v + 1]: (e) => { e.banco = { oro: e.oroBanco }; delete e.oroBanco; e.version = v + 2; return e; },
  };
  const { estado, pasos } = migrar(actual, { hasta: v + 2, migraciones });
  assert.equal(estado.version, v + 2);
  assert.deepEqual(estado.banco, { oro: 0 });
  assert.deepEqual(pasos, [`v${v} → v${v + 1}`, `v${v + 1} → v${v + 2}`]);
  assert.equal(actual.version, v, 'el original no se modifica');
});

test('migrar rechaza versiones futuras, huecos y conversiones mal hechas', () => {
  const e = crearEstadoInicial({ semilla: 1 });
  const v = e.version;
  assert.throws(() => migrar({ ...e, version: VERSION_ESTADO + 1 }), /más nueva/);
  assert.throws(() => migrar(e, { hasta: v + 1, migraciones: {} }), /No hay conversión/);
  assert.throws(() => migrar(e, { hasta: v + 1, migraciones: { [v]: (x) => x } }), /no dejó/);
  assert.throws(() => migrar({}), /versión/);
});

/** Una partida tal como se guardaba en la versión 1 (etapas 0-2). */
function partidaV1(conJugador) {
  const e = crearEstadoInicial({ semilla: 9, nombre: 'Antigua' });
  e.version = 1;
  e.mundo = { cambios: {} };
  e.jugador = conJugador
    ? { nombre: 'Brokk', raza: 'enano', clase: 'guerrero', reparto: { fue: 15, des: 13, con: 14, int: 8, sab: 12, car: 10 }, nivel: 1, experiencia: 0, pv: 14 }
    : null;
  return e;
}

test('conversión real v1 → v9: inventario, equipo, oro, usos de habilidades y mundo', () => {
  const { estado, pasos } = migrar(partidaV1(true));
  assert.deepEqual(pasos, ['v1 → v2', 'v2 → v3', 'v3 → v4', 'v4 → v5', 'v5 → v6', 'v6 → v7', 'v7 → v8', 'v8 → v9']);
  assert.equal(estado.version, 9);
  assert.equal(estado.misiones.historia.capitulo, 0);
  assert.deepEqual(estado.gente, {});
  assert.equal(estado.conversacion, null);
  assert.deepEqual(estado.relato, []);
  assert.equal(estado.ajustes.narrador, 'auto');
  assert.deepEqual(estado.mundo, { cambios: {}, continente: null, posicion: null, descubierto: {}, lugares: {}, periodo: null });
  assert.equal(estado.situacion, null);
  assert.deepEqual(estado.facciones, {});
  assert.deepEqual(estado.jugador.usosGastados, {});
  assert.equal(estado.combate, null);
  assert.deepEqual(estado.jugador.inventario, []);
  assert.equal(estado.jugador.oro, 0);
  assert.equal(estado.jugador.equipoInicialRecibido, false);
  assert.equal(estado.jugador.equipo.armadura, null);
  assert.equal(estado.jugador.pv, 14);
  const sinJugador = migrar(partidaV1(false)).estado;
  assert.equal(sinJugador.jugador, null);
});

test('una partida v1 guardada se carga convertida', () => {
  const vieja = partidaV1(true);
  const archivo = crearArchivoSinValidar(vieja);
  const { estado, pasos } = leerArchivo(archivo);
  assert.deepEqual(pasos, ['v1 → v2', 'v2 → v3', 'v3 → v4', 'v4 → v5', 'v5 → v6', 'v6 → v7', 'v7 → v8', 'v8 → v9']);
  assert.equal(estado.jugador.nombre, 'Brokk');
});

/** Simula un archivo exportado por una versión anterior del juego. */
function crearArchivoSinValidar(estado) {
  const texto = JSON.stringify(estado);
  return JSON.stringify({ formato: 'caida-dioses/partida', exportada: 0, resumen: {}, huella: huella(texto), estado: texto });
}

test('la versión actual no necesita conversión', () => {
  const { pasos } = migrar(crearEstadoInicial({ semilla: 1 }));
  assert.deepEqual(pasos, []);
});

// ── Ranuras ────────────────────────────────────────────────────
test('guardar y cargar una ranura (en varios trozos)', async () => {
  const almacen = crearAlmacenMemoria();
  const gestor = crearGestorGuardado({ almacen, tamTrozo: 500 });
  const e = estadoGrande(5, 50);
  const indice = await gestor.guardar('r1', e);
  assert.ok(indice.trozos > 5);
  const { estado } = await gestor.cargar('r1');
  assert.deepEqual(estado, e);
});

test('sobrescribir borra los trozos viejos', async () => {
  const almacen = crearAlmacenMemoria();
  const gestor = crearGestorGuardado({ almacen, tamTrozo: 300 });
  await gestor.guardar('r1', estadoGrande(1, 40));
  await gestor.guardar('r1', estadoGrande(2, 5));
  const indice = await almacen.leer('ranura-r1');
  const trozos = [...almacen.datos.keys()].filter((k) => k.startsWith('trozos/r1/'));
  assert.equal(trozos.length, indice.trozos);
  assert.equal((await gestor.cargar('r1')).estado.semilla, 2);
});

test('un corte a mitad de guardado conserva la partida anterior', async () => {
  let cortar = false;
  let escrituras = 0;
  const almacen = crearAlmacenMemoria({
    fallarSi: (op) => op === 'escribir' && cortar && ++escrituras === 3,
  });
  const gestor = crearGestorGuardado({ almacen, tamTrozo: 300 });
  const vieja = estadoGrande(1, 30);
  await gestor.guardar('r1', vieja);
  cortar = true;
  await assert.rejects(gestor.guardar('r1', estadoGrande(2, 30)), /Fallo simulado/);
  assert.deepEqual((await gestor.cargar('r1')).estado, vieja);
});

test('un corte justo al escribir el índice también conserva la anterior', async () => {
  let cortar = false;
  const almacen = crearAlmacenMemoria({ fallarSi: (op, ruta) => cortar && op === 'escribir' && ruta === 'ranura-r2' });
  const gestor = crearGestorGuardado({ almacen, tamTrozo: 300 });
  const vieja = estadoGrande(1, 10);
  await gestor.guardar('r2', vieja);
  cortar = true;
  await assert.rejects(gestor.guardar('r2', estadoGrande(2, 10)));
  cortar = false;
  assert.deepEqual((await gestor.cargar('r2')).estado, vieja);
  await gestor.guardar('r2', estadoGrande(3, 10)); // el siguiente guardado limpia los huérfanos
  const indice = await almacen.leer('ranura-r2');
  assert.equal([...almacen.datos.keys()].filter((k) => k.startsWith('trozos/r2/')).length, indice.trozos);
});

test('trozos perdidos o alterados se detectan al cargar', async () => {
  const almacen = crearAlmacenMemoria();
  const gestor = crearGestorGuardado({ almacen, tamTrozo: 300 });
  await gestor.guardar('r1', estadoGrande(1, 10));
  const clave = [...almacen.datos.keys()].find((k) => k.startsWith('trozos/r1/') && k.endsWith('-1'));
  const original = almacen.datos.get(clave);
  almacen.datos.set(clave, { texto: original.texto.replace('El', 'Il') });
  await assert.rejects(gestor.cargar('r1'), /dañada/);
  almacen.datos.delete(clave);
  await assert.rejects(gestor.cargar('r1'), /incompleta/);
});

test('listar, borrar, ranura vacía y ranura desconocida', async () => {
  const almacen = crearAlmacenMemoria();
  const gestor = crearGestorGuardado({ almacen });
  await gestor.guardar('r3', crearEstadoInicial({ semilla: 4, nombre: 'Vael' }));
  const lista = await gestor.listar();
  assert.deepEqual(lista.map((r) => r.id), ['auto', 'r1', 'r2', 'r3']);
  assert.equal(lista.find((r) => r.id === 'r3').indice.resumen.nombre, 'Vael');
  assert.equal(lista.find((r) => r.id === 'r1').indice, null);
  await gestor.borrar('r3');
  assert.equal(almacen.datos.size, 0);
  await assert.rejects(gestor.cargar('r3'), /vacía/);
  await assert.rejects(gestor.guardar('r9', crearEstadoInicial({ semilla: 1 })), /desconocida/);
});

test('las operaciones van en fila, nunca a la vez', async () => {
  let simultaneas = 0;
  let maximo = 0;
  const base = crearAlmacenMemoria();
  const lento = {
    ...base,
    async escribir(r, d) {
      simultaneas++; maximo = Math.max(maximo, simultaneas);
      await dormir(2);
      await base.escribir(r, d);
      simultaneas--;
    },
  };
  const gestor = crearGestorGuardado({ almacen: lento, tamTrozo: 300 });
  await Promise.all([1, 2, 3].map((s) => gestor.guardar('r1', estadoGrande(s, 10))));
  assert.equal(maximo, 1);
  assert.equal((await gestor.cargar('r1')).estado.semilla, 3);
});

test('el almacén del navegador funciona con localStorage', async () => {
  const mapa = new Map();
  const storage = {
    getItem: (k) => (mapa.has(k) ? mapa.get(k) : null),
    setItem: (k, v) => mapa.set(k, String(v)),
    removeItem: (k) => mapa.delete(k),
    key: (i) => [...mapa.keys()][i] ?? null,
    get length() { return mapa.size; },
  };
  const gestor = crearGestorGuardado({ almacen: crearAlmacenNavegador(storage), tamTrozo: 400 });
  const e = estadoGrande(6, 20);
  await gestor.guardar('r1', e);
  await gestor.guardar('r1', e);
  assert.deepEqual((await gestor.cargar('r1')).estado, e);
  await gestor.borrar('r1');
  assert.equal(mapa.size, 0);
});

// ── Autoguardado ───────────────────────────────────────────────
function montarAuto(espera = 15) {
  const eventos = crearEventos();
  const juego = crearJuego({ estado: crearEstadoInicial({ semilla: 1 }), eventos });
  const almacen = crearAlmacenMemoria();
  let indices = 0;
  const original = almacen.escribir;
  almacen.escribir = async (r, d) => { if (r === 'ranura-auto') indices++; return original(r, d); };
  const gestor = crearGestorGuardado({ almacen });
  const auto = activarAutoguardado({ juego, eventos, gestor, espera });
  return { eventos, juego, almacen, gestor, auto, escrituras: () => indices };
}

test('el autoguardado no actúa hasta empezar o cargar una partida', async () => {
  const { juego, auto, escrituras } = montarAuto();
  juego.cambiar('x', (b) => { b.tiempo.hora = 9; });
  await dormir(40);
  assert.equal(auto.activo, false);
  assert.equal(escrituras(), 0);
});

test('el autoguardado agrupa ráfagas de cambios en una escritura', async () => {
  const { juego, gestor, escrituras } = montarAuto();
  juego.reemplazar(crearEstadoInicial({ semilla: 2 }), 'nueva');
  for (let i = 0; i < 10; i++) juego.cambiar('t', (_b, az) => az.dado(6));
  await dormir(60);
  assert.equal(escrituras(), 1);
  assert.deepEqual((await gestor.cargar('auto')).estado, juego.leer());
});

test('cargar desde el autoguardado no lo reescribe sin cambios', async () => {
  const { juego, gestor, auto, escrituras } = montarAuto();
  await gestor.guardar('auto', crearEstadoInicial({ semilla: 3 }));
  const antes = escrituras();
  const { estado } = await gestor.cargar('auto');
  juego.reemplazar(estado, 'carga', { desdeRanura: 'auto' });
  await dormir(40);
  assert.equal(escrituras(), antes);
  assert.equal(auto.situacion, 'al día');
});
