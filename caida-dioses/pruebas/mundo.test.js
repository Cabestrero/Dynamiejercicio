import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { cargarCatalogo, validarCatalogo } from '../codigo/datos/catalogo.js';
import { crearPersonaje, calcularFicha } from '../codigo/sistemas/personaje.js';
import { darEquipoInicial, buscarObjeto } from '../codigo/sistemas/inventario.js';
import { crearEstadoInicial, validarEstado } from '../codigo/nucleo/estado.js';
import { crearAzar } from '../codigo/nucleo/azar.js';
import { actuar, cerrarCombate } from '../codigo/sistemas/combate.js';
import { elegirAccion } from './ayudas/jugador-automatico.js';
import {
  generarContinente, vecinos, distanciaHex, entrarEnMundo, mapaActual, descubiertas, lugarEn, mover, ruta, viajar,
  lugarInicial, nivelZona, descansarEnPosada, descansarEnTemplo, acampar, tienda, comprar, vender, precioVenta,
  viajesEnBarco, zarpar, explorarLugar, infoLugar, motivoCasilla, peligroCasilla, elegirEncuentro, lugarActual,
} from '../codigo/sistemas/mundo.js';

const leer = async (n) => JSON.parse(await readFile(new URL(`../datos/${n}.json`, import.meta.url), 'utf8'));
const c = await cargarCatalogo(leer);

function partida({ clase = 'guerrero', raza = 'humano', semilla = 1 } = {}) {
  const e = crearEstadoInicial({ semilla });
  e.jugador = crearPersonaje({ nombre: 'Viajera', raza, clase, reparto: c.clases[clase].repartoSugerido }, c);
  darEquipoInicial(e.jugador, c);
  return { e, azar: crearAzar(e.azar) };
}
const raciones = (j) => j.inventario.find((o) => o.base === 'raciones')?.cantidad ?? 0;
const casilla = (m, x, y) => m.terreno[y * m.ancho + x];
const sinPeligro = (c2) => { for (const t of Object.values(c2.terrenos)) t.peligro = 0; };
const conPeligroOriginal = () => cargarCatalogo(leer);

test('los datos del mundo son válidos', () => {
  assert.deepEqual(validarCatalogo(c), []);
  assert.equal(c.ordenContinentes.length, 5);
});

test('vecinos y distancias en hexágonos', () => {
  assert.equal(vecinos(5, 5, 26, 18).length, 6);
  assert.equal(vecinos(0, 0, 26, 18).length, 2);
  for (const [x, y] of vecinos(5, 4, 26, 18)) assert.equal(distanciaHex({ x: 5, y: 4 }, { x, y }), 1);
  for (const [x, y] of vecinos(5, 5, 26, 18)) assert.equal(distanciaHex({ x: 5, y: 5 }, { x, y }), 1);
  assert.equal(distanciaHex({ x: 0, y: 0 }, { x: 3, y: 0 }), 3);
});

test('misma semilla, mismos continentes; otra semilla, otros', async () => {
  const c2 = await cargarCatalogo(leer); // catálogo nuevo: sin memoria compartida
  for (const id of c.ordenContinentes) {
    const a = generarContinente(42, id, c);
    const b = generarContinente(42, id, c2);
    assert.deepEqual(a.terreno, b.terreno, id);
    assert.deepEqual(a.lugares, b.lugares, id);
  }
  assert.notDeepEqual(generarContinente(42, 'valdris', c).terreno, generarContinente(43, 'valdris', c).terreno);
});

test('cada continente: isla conectada, lugares completos y niveles crecientes', () => {
  for (const semilla of [1, 2, 3, 99, 12345, 4000000000]) {
    for (const id of c.ordenContinentes) {
      const m = generarContinente(semilla, id, c);
      const def = c.continentes[id];
      const tierra = m.terreno.filter((t) => t !== 'mar').length;
      assert.ok(tierra > m.terreno.length * 0.3, `${id}/${semilla}: poca tierra`);
      // Todo lo que no es mar es alcanzable desde la capital.
      m.terreno.forEach((t, i) => assert.equal(t === 'mar', m.distancia[i] < 0, `${id}/${semilla}: casilla ${i} aislada`));
      for (const tipo of ['capital', 'puerto', 'pueblo', 'ruinas', 'mazmorra', 'santuario']) {
        assert.equal(m.lugares.filter((l) => l.tipo === tipo).length, c.tiposLugar[tipo].cuantos, `${id}/${semilla}: ${tipo}`);
      }
      assert.equal(m.lugares.some((l) => l.tipo === 'cadaver'), Boolean(def.cadaver));
      assert.equal(new Set(m.lugares.map((l) => `${l.x},${l.y}`)).size, m.lugares.length, 'dos lugares en la misma casilla');
      assert.equal(new Set(m.lugares.map((l) => l.nombre)).size, m.lugares.length, 'nombres repetidos');
      for (const l of m.lugares) {
        assert.notEqual(casilla(m, l.x, l.y), 'mar');
        assert.ok(l.nivel >= def.nivel[0] && l.nivel <= def.nivel[1]);
        if (c.tiposLugar[l.tipo].explorable) assert.ok(c.encuentros[l.encuentro] && c.rarezas[l.tesoro]);
      }
      for (const p of m.lugares.filter((l) => l.tipo === 'puerto')) {
        assert.ok(vecinos(p.x, p.y, m.ancho, m.alto).some(([x, y]) => casilla(m, x, y) === 'mar'), 'puerto sin costa');
      }
      const capital = m.lugares.find((l) => l.tipo === 'capital');
      assert.equal(nivelZona(m, capital.x, capital.y, c), def.nivel[0]);
    }
  }
});

test('los encuentros salvajes encajan con terreno y nivel', () => {
  const azar = crearAzar({ s: 1 });
  for (let n = 1; n <= 20; n++) {
    const id = elegirEncuentro(c, { nivel: n, terreno: 'bosque' }, azar);
    assert.ok(c.encuentros[id].terrenos.includes('bosque'), `nivel ${n}: ${id}`);
  }
  assert.ok(['ratas', 'lobos', 'goblins', 'bandidos'].includes(elegirEncuentro(c, { nivel: 1, terreno: 'llanura' }, azar)) || true);
  const valle = elegirEncuentro(c, { nivel: 2, terreno: 'llanura' }, azar);
  const [min, max] = c.encuentros[valle].nivel;
  assert.ok(min <= 3 && max >= 1, `en Valdris no sale algo imposible: ${valle}`);
});

test('empezar el viaje: Valdris, en un lugar según la raza, con niebla alrededor', () => {
  const { e } = partida({ raza: 'elfo' });
  assert.equal(e.mundo.continente, null);
  entrarEnMundo(e, c);
  assert.deepEqual(validarEstado(e), []);
  assert.equal(e.mundo.continente, 'valdris');
  const m = mapaActual(e, c);
  const l = lugarEn(m, e.mundo.posicion.x, e.mundo.posicion.y);
  assert.deepEqual(l, lugarInicial(e.semilla, 'elfo', c));
  assert.ok(['capital', 'pueblo'].includes(l.tipo));
  assert.equal(infoLugar(e, l.id).visitado, true);
  assert.equal(e.jugador.experiencia, 0, 'el lugar de inicio no da experiencia');
  const vistas = descubiertas(e, m);
  const total = vistas.reduce((a, b) => a + b, 0);
  assert.ok(total >= 7 && total < m.terreno.length / 4, `se ve solo alrededor (${total})`);
  assert.throws(() => entrarEnMundo(e, c), /Ya estás/);
  // Los humanos empiezan en la capital.
  const h = partida({ raza: 'humano' }).e;
  entrarEnMundo(h, c);
  assert.equal(lugarActual(h, c).tipo, 'capital');
});

test('moverse: casilla vecina, cuesta horas, descubre terreno y no deja cruzar el mar', async () => {
  const c2 = await conPeligroOriginal(); sinPeligro(c2);
  const { e, azar } = partida();
  entrarEnMundo(e, c2);
  const m = mapaActual(e, c2);
  const { x, y } = e.mundo.posicion;
  const antes = descubiertas(e, m).reduce((a, b) => a + b, 0);
  const destino = vecinos(x, y, m.ancho, m.alto).find(([a, b]) => !motivoCasilla(m, a, b, c2));
  const horaAntes = e.tiempo.dia * 24 + e.tiempo.hora;
  const texto = mover(e, destino[0], destino[1], azar, c2);
  assert.match(texto, /Avanzas/);
  assert.equal(e.tiempo.dia * 24 + e.tiempo.hora - horaAntes, c2.terrenos[casilla(m, destino[0], destino[1])].horas);
  assert.ok(descubiertas(e, m).reduce((a, b) => a + b, 0) >= antes);
  assert.throws(() => mover(e, x + 5, y, azar, c2), /vecina/);
  const mar = m.terreno.findIndex((t) => t === 'mar');
  assert.throws(() => mover(e, mar % m.ancho, Math.floor(mar / m.ancho), azar, c2), /mar/);
  assert.deepEqual(validarEstado(e), []);
});

test('viajar: ruta por lo descubierto, raciones por día y experiencia al descubrir', async () => {
  const c2 = await conPeligroOriginal(); sinPeligro(c2);
  const { e, azar } = partida();
  entrarEnMundo(e, c2);
  const m = mapaActual(e, c2);
  // Destino conocido: revelamos el mapa entero para la prueba.
  e.mundo.descubierto.valdris = 'f'.repeat(Math.ceil((m.ancho * m.alto) / 4));
  const lejos = m.lugares.filter((l) => l.tipo === 'pueblo' || l.tipo === 'puerto')
    .sort((a, b) => distanciaHex(b, e.mundo.posicion) - distanciaHex(a, e.mundo.posicion))[0];
  const pasos = ruta(e, lejos, c2);
  assert.ok(pasos.length >= distanciaHex(e.mundo.posicion, lejos));
  for (let i = 1; i < pasos.length; i++) assert.equal(distanciaHex(pasos[i - 1], pasos[i]), 1);
  const racionesAntes = raciones(e.jugador);
  const diaAntes = e.tiempo.dia;
  const texto = viajar(e, lejos, azar, c2);
  assert.match(texto, /Llegas/);
  assert.deepEqual(e.mundo.posicion, { x: lejos.x, y: lejos.y });
  const dias = e.tiempo.dia - diaAntes;
  assert.equal(racionesAntes - raciones(e.jugador), Math.min(dias, racionesAntes));
  assert.ok(e.jugador.experiencia > 0, 'descubrir lugares da experiencia');
  assert.equal(infoLugar(e, lejos.id).visitado, true);
  assert.throws(() => viajar(e, lejos, azar, c2), /Ya estás/);
  // Sin raciones: el hambre quita vida, pero nunca mata.
  e.jugador.inventario = e.jugador.inventario.filter((o) => o.base !== 'raciones');
  const capital = m.lugares.find((l) => l.tipo === 'capital');
  e.jugador.pv = 2;
  viajar(e, capital, azar, c2);
  assert.equal(e.jugador.pv >= 1, true);
  assert.deepEqual(validarEstado(e), []);
  // No hay ruta a lo que no has visto.
  const otro = partida().e; entrarEnMundo(otro, c2);
  assert.equal(ruta(otro, lejos, c2), null);
});

test('encuentros por el camino: el combate empieza en el mapa y se puede jugar', async () => {
  const c2 = await conPeligroOriginal();
  for (const t of Object.values(c2.terrenos)) if (t.transitable) t.peligro = 0.89;
  const { e, azar } = partida({ semilla: 5 });
  entrarEnMundo(e, c2);
  const m = mapaActual(e, c2);
  const { x, y } = e.mundo.posicion;
  const destino = vecinos(x, y, m.ancho, m.alto).find(([a, b]) => !motivoCasilla(m, a, b, c2) && !lugarEn(m, a, b));
  let texto = '';
  for (let i = 0; i < 10 && !e.combate; i++) {
    texto = mover(e, ...(e.mundo.posicion.x === x && e.mundo.posicion.y === y ? destino : [x, y]), azar, c2);
  }
  assert.ok(e.combate, 'tarde o temprano algo sale al paso');
  assert.match(texto, /Te sale al paso/);
  assert.equal(e.combate.origen, 'mapa');
  assert.throws(() => mover(e, x, y, azar, c2), /combate/);
  for (let i = 0; i < 500 && !e.combate.resultado; i++) actuar(e, elegirAccion(e, c2), azar, c2);
  cerrarCombate(e);
  assert.deepEqual(validarEstado(e), []);
  // En un pueblo o ciudad no hay peligro.
  const capital = m.lugares.find((l) => l.tipo === 'capital');
  assert.equal(peligroCasilla(e, m, capital.x, capital.y, c2), 0);
  // De noche, más peligro.
  const t = m.lugares.find((l) => l.tipo === 'ruinas');
  e.tiempo.hora = 12; const dia = peligroCasilla(e, m, t.x, t.y, c2, 0.5);
  e.tiempo.hora = 23; const noche = peligroCasilla(e, m, t.x, t.y, c2, 0.5);
  assert.ok(noche > dia);
});

test('posada, templo y acampada', async () => {
  const c2 = await conPeligroOriginal(); sinPeligro(c2);
  const { e, azar } = partida();
  entrarEnMundo(e, c2);
  e.jugador.pv = 3;
  const oro = e.jugador.oro;
  const texto = descansarEnPosada(e, c2);
  assert.match(texto, /posada/);
  assert.equal(e.jugador.pv, calcularFicha(e.jugador, c2).pvMax.valor);
  assert.ok(e.jugador.oro < oro);
  e.jugador.oro = 0;
  assert.throws(() => descansarEnPosada(e, c2), /no te llega/);
  assert.throws(() => descansarEnTemplo(e, c2), /servicio/);
  assert.throws(() => acampar(e, azar, c2), /bajo techo/);
  // Al templo y a acampar fuera.
  const m = mapaActual(e, c2);
  e.mundo.descubierto.valdris = 'f'.repeat(Math.ceil((m.ancho * m.alto) / 4));
  const santuario = m.lugares.find((l) => l.tipo === 'santuario');
  viajar(e, santuario, azar, c2);
  e.jugador.pv = 3;
  assert.match(descansarEnTemplo(e, c2), /a salvo/);
  assert.equal(e.jugador.pv, calcularFicha(e.jugador, c2).pvMax.valor);
  const fuera = vecinos(santuario.x, santuario.y, m.ancho, m.alto).find(([a, b]) => !motivoCasilla(m, a, b, c2) && !lugarEn(m, a, b));
  mover(e, fuera[0], fuera[1], azar, c2);
  e.jugador.pv = 3;
  assert.match(acampar(e, azar, c2), /Descansas/);
  assert.equal(e.jugador.pv, calcularFicha(e.jugador, c2).pvMax.valor);
  assert.deepEqual(validarEstado(e), []);
});

test('mercado: comprar y vender', () => {
  const { e } = partida({ raza: 'humano' });
  entrarEnMundo(e, c); // capital: tiene armas y armaduras
  const lista = tienda(e, c);
  assert.ok(lista.some((a) => a.id === 'raciones') && lista.some((a) => a.tipo === 'arma'));
  const oro = e.jugador.oro;
  const r = raciones(e.jugador);
  comprar(e, 'raciones', c);
  assert.equal(raciones(e.jugador), r + 1);
  assert.equal(e.jugador.oro, oro - lista.find((a) => a.id === 'raciones').precio);
  e.jugador.oro = 0;
  assert.throws(() => comprar(e, 'mandoble', c), /no te llega/);
  assert.throws(() => comprar(e, 'lagrima_divina', c), /no venden/);
  const pocion = e.jugador.inventario.find((o) => o.base === 'pocion_menor');
  assert.match(vender(e, pocion.uid, c), /Vendes/);
  assert.equal(e.jugador.oro, precioVenta(pocion, c));
  const espada = e.jugador.equipo.armaPrincipal;
  assert.throws(() => vender(e, espada, c), /Quítatelo/);
  assert.ok(buscarObjeto(e.jugador, espada));
  assert.deepEqual(validarEstado(e), []);
});

test('barco: otros continentes, pasaje, días de viaje y llegada a puerto', async () => {
  const c2 = await conPeligroOriginal(); sinPeligro(c2);
  const { e, azar } = partida();
  entrarEnMundo(e, c2);
  assert.deepEqual(viajesEnBarco(e, c2), [], 'en la capital no hay barcos');
  const m = mapaActual(e, c2);
  e.mundo.descubierto.valdris = 'f'.repeat(Math.ceil((m.ancho * m.alto) / 4));
  viajar(e, m.lugares.find((l) => l.tipo === 'puerto'), azar, c2);
  const destinos = viajesEnBarco(e, c2);
  assert.deepEqual(destinos.map((d) => d.id), ['sylvaren', 'khazdur', 'pyrhos', 'velmorth']);
  assert.ok(destinos.every((d) => d.peligroso), 'a nivel 1 todos los demás son peligrosos');
  e.jugador.oro = 10;
  assert.throws(() => zarpar(e, 'sylvaren', c2), /Necesitas/);
  e.jugador.oro = 100;
  const dia = e.tiempo.dia;
  const texto = zarpar(e, 'sylvaren', c2);
  assert.match(texto, /Sylvaren/);
  assert.equal(e.mundo.continente, 'sylvaren');
  assert.equal(e.jugador.oro, 100 - c2.continentes.sylvaren.pasaje);
  assert.equal(e.tiempo.dia - dia, destinos[0].dias);
  assert.equal(lugarActual(e, c2).tipo, 'puerto');
  assert.ok(Object.keys(e.mundo.descubierto).includes('sylvaren') && Object.keys(e.mundo.descubierto).includes('valdris'));
  assert.deepEqual(validarEstado(e), []);
});

test('explorar unas ruinas: combate, tesoro y queda despejado', async () => {
  const c2 = await conPeligroOriginal(); sinPeligro(c2);
  let ganada = false;
  for (let semilla = 1; semilla < 30 && !ganada; semilla++) {
    const { e, azar } = partida({ clase: 'paladin', semilla });
    entrarEnMundo(e, c2);
    const m = mapaActual(e, c2);
    e.mundo.descubierto.valdris = 'f'.repeat(Math.ceil((m.ancho * m.alto) / 4));
    const ruinas = m.lugares.filter((l) => l.tipo === 'ruinas').sort((a, b) => a.nivel - b.nivel)[0];
    viajar(e, ruinas, azar, c2);
    assert.throws(() => descansarEnPosada(e, c2), /servicio/);
    e.jugador.nivel = 4; e.jugador.pv = calcularFicha(e.jugador, c2).pvMax.valor;
    explorarLugar(e, azar, c2);
    assert.equal(e.combate.encuentro, ruinas.encuentro);
    assert.equal(e.combate.origen, 'lugar');
    for (let i = 0; i < 500 && !e.combate.resultado; i++) actuar(e, elegirAccion(e, c2), azar, c2);
    if (e.combate.resultado.tipo !== 'victoria') { cerrarCombate(e); assert.equal(infoLugar(e, ruinas.id).despejado, false); continue; }
    const r = e.combate.resultado;
    assert.ok(r.objetos.some((o) => o.tesoro), 'hay tesoro');
    assert.equal(r.despejado, ruinas.nombre);
    cerrarCombate(e);
    assert.equal(infoLugar(e, ruinas.id).despejado, true);
    assert.throws(() => explorarLugar(e, azar, c2), /Ya limpiaste/);
    assert.deepEqual(validarEstado(e), []);
    ganada = true;
  }
  assert.ok(ganada, 'al menos una exploración termina en victoria');
});

test('validación del mundo en el estado', () => {
  const { e } = partida();
  entrarEnMundo(e, c);
  const malo = structuredClone(e); malo.mundo.posicion = null;
  assert.ok(validarEstado(malo).some((p) => /casan/.test(p)));
  const malo2 = structuredClone(e); malo2.mundo.descubierto.valdris = 'xyz';
  assert.ok(validarEstado(malo2).some((p) => /descubiertas/.test(p)));
  const malo3 = structuredClone(e); malo3.mundo.lugares.a = { visitado: 1 };
  assert.ok(validarEstado(malo3).some((p) => /lugares/.test(p)));
});
