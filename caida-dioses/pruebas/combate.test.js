import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { cargarCatalogo, validarCatalogo } from '../codigo/datos/catalogo.js';
import { crearPersonaje, calcularFicha } from '../codigo/sistemas/personaje.js';
import { darEquipoInicial, recibirObjeto, buscarObjeto } from '../codigo/sistemas/inventario.js';
import { objetoBasico } from '../codigo/sistemas/objetos.js';
import { crearEstadoInicial, validarEstado } from '../codigo/nucleo/estado.js';
import { crearAzar } from '../codigo/nucleo/azar.js';
import { serializar, deserializar } from '../codigo/guardado/paquete.js';
import {
  iniciarCombate, actuar, cerrarCombate, opcionesJugador, comprobarAccion, turnoActual,
} from '../codigo/sistemas/combate.js';
import {
  ganarExperiencia, resolverFormula, usosRestantes, descansar, valoresFormula,
} from '../codigo/sistemas/progreso.js';
import { elegirAccion } from './ayudas/jugador-automatico.js';

const leer = async (n) => JSON.parse(await readFile(new URL(`../datos/${n}.json`, import.meta.url), 'utf8'));
const c = await cargarCatalogo(leer);

function partida(clase = 'guerrero', { raza = 'humano', semilla = 1, nivel = 1 } = {}) {
  const e = crearEstadoInicial({ semilla });
  e.jugador = crearPersonaje({ nombre: 'Prueba', raza, clase, reparto: c.clases[clase].repartoSugerido }, c);
  darEquipoInicial(e.jugador, c);
  e.jugador.nivel = nivel;
  e.jugador.pv = calcularFicha(e.jugador, c).pvMax.valor;
  return { e, azar: crearAzar(e.azar) };
}
const enemigos = (e) => Object.values(e.combate.luchadores).filter((l) => l.bando === 'enemigo');
const textoRegistro = (e) => e.combate.registro.map((r) => r.texto).join('\n');
const jugarHastaElFinal = (e, azar) => {
  for (let i = 0; i < 500 && !e.combate.resultado; i++) actuar(e, elegirAccion(e, c), azar, c);
  return e.combate.resultado;
};

test('los datos de combate son válidos', () => {
  assert.deepEqual(validarCatalogo(c), []);
  for (const clase of c.ordenClases) {
    const n = Object.values(c.habilidades).filter((h) => h.clase === clase).length;
    assert.ok(n >= 2 && n <= 3, `${clase} tiene ${n} habilidades`);
  }
});

test('fórmulas de las habilidades', () => {
  const v = { nivel: 6, mitadNivel: 3, escala: 2, sab: 3, car: -1, int: 4, comp: 3, poder: 7 };
  assert.equal(resolverFormula('{escala}d8+{sab}+{mitadNivel}', v).texto, '2d8+6');
  assert.equal(resolverFormula('{nivel*5}', v).texto, '30');
  assert.equal(resolverFormula('1d6+{car}', v).texto, '1d6-1');
  assert.equal(resolverFormula('{mitadNivel}d6', v).texto, '3d6');
  assert.throws(() => resolverFormula('{inventado}d6', v), /desconocido/);
  const { e } = partida('mago', { nivel: 9 });
  assert.equal(valoresFormula(e.jugador, c).escala, 3);
});

test('experiencia y subida de nivel', () => {
  const { e } = partida('guerrero');
  const j = e.jugador;
  const max1 = calcularFicha(j, c).pvMax.valor;
  j.pv = max1 - 5; // herido
  assert.deepEqual(ganarExperiencia(j, 99, c), []);
  assert.deepEqual(ganarExperiencia(j, 250, c), [2, 3]); // 349 de experiencia: nivel 3
  const max3 = calcularFicha(j, c).pvMax.valor;
  assert.ok(max3 > max1);
  assert.equal(j.pv, max3 - 5, 'sube la vida máxima sin curar las heridas');
  ganarExperiencia(j, 1e6, c);
  assert.equal(j.nivel, c.reglas.nivelMaximo);
});

test('usos limitados y descanso', () => {
  const { e, azar } = partida('mago');
  const proyectil = c.habilidades.proyectil_magico;
  assert.equal(usosRestantes(e.jugador, proyectil), 2);
  assert.equal(usosRestantes(e.jugador, c.habilidades.rayo_escarcha), null, 'los trucos son a voluntad');
  e.jugador.nivel = 5;
  assert.equal(usosRestantes(e.jugador, proyectil), 4, '+1 uso cada 2 niveles');
  e.jugador.nivel = 1;
  iniciarCombate(e, 'lobos', azar, c);
  e.jugador.pv = 999; // que no se acabe el combate por la vida
  for (let i = 0; i < 2; i++) {
    const o = opcionesJugador(e, c).find((x) => x.accion.id === 'proyectil_magico' && !x.motivo);
    if (!o) break;
    actuar(e, o.accion, azar, c);
    if (e.combate.resultado) break;
    if (turnoActual(e) === 'jugador') actuar(e, { tipo: 'fin_turno' }, azar, c);
  }
  if (!e.combate.resultado) {
    const motivo = comprobarAccion(e, { tipo: 'habilidad', id: 'proyectil_magico', objetivo: enemigos(e).find((l) => !l.fuera).id }, c);
    assert.match(motivo, /No quedan usos/);
  }
  e.combate = null;
  e.jugador.pv = 3;
  const dia = e.tiempo.dia;
  assert.match(descansar(e, c), /Descansas 8 horas/);
  assert.equal(usosRestantes(e.jugador, proyectil), 2);
  assert.equal(e.jugador.pv, calcularFicha(e.jugador, c).pvMax.valor);
  assert.ok(e.tiempo.dia > dia || e.tiempo.hora === 16);
});

test('empezar un combate: enemigos, iniciativa y estado válido', () => {
  const { e, azar } = partida('guerrero', { semilla: 3 });
  iniciarCombate(e, 'goblins', azar, c);
  assert.deepEqual(validarEstado(e), []);
  assert.equal(enemigos(e).length, 3);
  assert.deepEqual(enemigos(e).map((l) => l.nombre), ['Goblin 1', 'Goblin 2', 'Goblin 3']);
  assert.ok(enemigos(e).every((l) => l.pv >= 2 && l.pv <= 12));
  assert.equal(e.combate.orden.length, 4);
  assert.equal(turnoActual(e), 'jugador', 'los enemigos que van antes ya han jugado');
  assert.throws(() => iniciarCombate(e, 'lobos', azar, c), /Ya hay un combate/);
  assert.throws(() => descansar(e, c), /mitad de un combate/);
});

test('misma semilla, mismo combate', () => {
  const jugar = () => {
    const { e, azar } = partida('picaro', { semilla: 42 });
    iniciarCombate(e, 'bandidos', azar, c);
    jugarHastaElFinal(e, azar);
    return textoRegistro(e);
  };
  assert.equal(jugar(), jugar());
});

test('cuerpo a cuerpo: hay que acercarse; a distancia, no', () => {
  const { e, azar } = partida('guerrero', { semilla: 5 });
  iniciarCombate(e, 'lobos', azar, c);
  e.jugador.pv = 999;
  const lobo = enemigos(e).find((l) => !l.fuera && l.distancia === 'lejos') ?? null;
  if (lobo) {
    assert.match(comprobarAccion(e, { tipo: 'atacar', objetivo: lobo.id, mano: 'principal' }, c), /está lejos/);
    actuar(e, { tipo: 'acercarse', objetivo: lobo.id }, azar, c);
    assert.equal(lobo.distancia, 'cuerpo');
    assert.equal(comprobarAccion(e, { tipo: 'atacar', objetivo: lobo.id, mano: 'principal' }, c), null);
    assert.match(comprobarAccion(e, { tipo: 'acercarse', objetivo: lobo.id }, c), /movimiento/);
  }
  const arquero = partida('explorador', { semilla: 5 });
  iniciarCombate(arquero.e, 'lobos', arquero.azar, c);
  const objetivo = enemigos(arquero.e).find((l) => !l.fuera);
  assert.equal(comprobarAccion(arquero.e, { tipo: 'atacar', objetivo: objetivo.id, mano: 'principal' }, c), null);
});

test('apartarse provoca ataques, salvo con Retirada ágil', () => {
  const contar = (clase, usarRetirada) => {
    const { e, azar } = partida(clase, { semilla: 9 });
    iniciarCombate(e, 'ratas', azar, c); // empiezan encima
    e.jugador.pv = 999;
    if (usarRetirada) actuar(e, { tipo: 'habilidad', id: 'retirada_agil' }, azar, c);
    const antes = e.combate.registro.length;
    actuar(e, { tipo: 'apartarse' }, azar, c);
    const nuevos = e.combate.registro.slice(antes).map((r) => r.texto);
    assert.ok(enemigos(e).every((l) => l.fuera || l.distancia === 'lejos' || nuevos.some((t) => /se lanza/.test(t))));
    return nuevos.filter((t) => /aprovecha que te vas/.test(t)).length;
  };
  assert.ok(contar('guerrero', false) >= 1);
  assert.equal(contar('picaro', true), 0);
});

test('vulnerabilidades y resistencias', () => {
  const { e, azar } = partida('sacerdote', { semilla: 11 }); // maza: contundente
  iniciarCombate(e, 'cripta', azar, c);
  e.jugador.pv = 999;
  for (let i = 0; i < 60 && !/vulnerable: doble/.test(textoRegistro(e)) && !e.combate.resultado; i++) {
    const esq = enemigos(e).find((l) => !l.fuera && l.base === 'esqueleto');
    if (!esq) break;
    if (esq.distancia === 'lejos' && !comprobarAccion(e, { tipo: 'acercarse', objetivo: esq.id }, c)) actuar(e, { tipo: 'acercarse', objetivo: esq.id }, azar, c);
    if (!comprobarAccion(e, { tipo: 'atacar', objetivo: esq.id, mano: 'principal' }, c)) actuar(e, { tipo: 'atacar', objetivo: esq.id, mano: 'principal' }, azar, c);
    if (turnoActual(e) === 'jugador') actuar(e, { tipo: 'fin_turno' }, azar, c);
  }
  assert.match(textoRegistro(e), /vulnerable: doble/);

  const cenizo = partida('guerrero', { raza: 'cenizo', semilla: 2 });
  assert.deepEqual(calcularFicha(cenizo.e.jugador, c).resistencias, ['fuego']);
  iniciarCombate(cenizo.e, 'ritual', cenizo.azar, c);
  cenizo.e.jugador.pv = 999;
  for (let i = 0; i < 40 && !/fuego \(resiste: mitad\)/.test(textoRegistro(cenizo.e)); i++) actuar(cenizo.e, { tipo: 'fin_turno' }, cenizo.azar, c);
  assert.match(textoRegistro(cenizo.e), /fuego \(resiste: mitad\)/);
});

test('veneno: hace daño cada turno y el antídoto lo quita', () => {
  const { e, azar } = partida('guerrero', { semilla: 4 });
  recibirObjeto(e.jugador, objetoBasico('antidoto', c, 2), c);
  iniciarCombate(e, 'nido', azar, c);
  e.jugador.pv = 999;
  for (let i = 0; i < 60 && !e.combate.luchadores.jugador.estados.some((x) => x.id === 'envenenado'); i++) {
    actuar(e, { tipo: 'defender' }, azar, c);
    if (turnoActual(e) === 'jugador' && !e.combate.recursos.accion) actuar(e, { tipo: 'fin_turno' }, azar, c);
  }
  assert.ok(e.combate.luchadores.jugador.estados.some((x) => x.id === 'envenenado'), 'la araña acaba envenenando');
  const antidoto = e.jugador.inventario.find((o) => o.base === 'antidoto');
  actuar(e, { tipo: 'objeto', uid: antidoto.uid }, azar, c);
  assert.ok(!e.combate.luchadores.jugador.estados.some((x) => x.id === 'envenenado'));
  assert.equal(buscarObjeto(e.jugador, antidoto.uid).cantidad, 1);
  assert.match(comprobarAccion(e, { tipo: 'objeto', uid: antidoto.uid }, c), /No estás envenenado|acción/);
});

test('victoria: experiencia, oro y botín; cerrar el combate', () => {
  let ganada = null;
  for (let s = 1; s < 30 && !ganada; s++) {
    const { e, azar } = partida('guerrero', { semilla: s, nivel: 3 });
    iniciarCombate(e, 'bandidos', azar, c);
    if (jugarHastaElFinal(e, azar)?.tipo === 'victoria') ganada = e;
  }
  assert.ok(ganada, 'un guerrero de nivel 3 gana a los bandidos alguna vez');
  const r = ganada.combate.resultado;
  assert.equal(r.xp, 75);
  assert.equal(ganada.jugador.experiencia, 75);
  assert.ok(r.oro >= 3 && r.oro <= 36);
  assert.equal(turnoActual(ganada), null);
  assert.match(comprobarAccion(ganada, { tipo: 'fin_turno' }, c), /terminado/);
  cerrarCombate(ganada);
  assert.equal(ganada.combate, null);
  assert.deepEqual(validarEstado(ganada), []);
});

test('derrota: despiertas con 1 PV, menos oro y horas después', () => {
  const { e, azar } = partida('mago', { semilla: 8 });
  e.jugador.oro = 100;
  iniciarCombate(e, 'ogro', azar, c);
  const hora = e.tiempo.dia * 24 + e.tiempo.hora;
  for (let i = 0; i < 200 && !e.combate.resultado; i++) actuar(e, { tipo: 'fin_turno' }, azar, c);
  assert.equal(e.combate.resultado.tipo, 'derrota');
  assert.equal(e.jugador.pv, 1);
  assert.equal(e.jugador.oro, 75);
  assert.equal(e.tiempo.dia * 24 + e.tiempo.hora, hora + 8);
  cerrarCombate(e);
  assert.ok(e.jugador.inventario.length > 0, 'no se pierde el equipo');
});

test('huir: seguro sin nadie encima', () => {
  const { e, azar } = partida('explorador', { semilla: 6 });
  iniciarCombate(e, 'ritual', azar, c); // cultistas: prefieren disparar desde lejos
  if (enemigos(e).every((l) => l.distancia === 'lejos')) {
    actuar(e, { tipo: 'huir' }, azar, c);
    assert.equal(e.combate.resultado.tipo, 'huida');
    assert.equal(e.jugador.experiencia, 0);
  }
});

test('un combate a medias se guarda y se sigue jugando igual', () => {
  const { e, azar } = partida('bardo', { semilla: 13 });
  iniciarCombate(e, 'goblins', azar, c);
  actuar(e, elegirAccion(e, c), azar, c);
  const { texto, huella: h } = serializar(e);
  const copia = deserializar(texto, h).estado;
  assert.deepEqual(validarEstado(copia), []);
  const azarCopia = crearAzar(copia.azar);
  jugarHastaElFinal(e, azar);
  jugarHastaElFinal(copia, azarCopia);
  assert.equal(textoRegistro(copia), textoRegistro(e));
});

test('jugar al azar nunca rompe la partida (todas las clases y encuentros)', () => {
  for (const clase of c.ordenClases) {
    for (const enc of c.ordenEncuentros) {
      const { e } = partida(clase, { semilla: enc.length * 31 + clase.length, nivel: c.encuentros[enc].nivel[0] });
      const azar = crearAzar(e.azar);
      const elegir = crearAzar({ s: 99 + enc.length });
      iniciarCombate(e, enc, azar, c);
      for (let i = 0; i < 400 && !e.combate.resultado; i++) {
        const libres = opcionesJugador(e, c).filter((o) => !o.motivo);
        assert.ok(libres.length, 'siempre queda al menos terminar el turno');
        actuar(e, elegir.elegir(libres).accion, azar, c);
      }
      assert.deepEqual(validarEstado(e), [], `${clase}/${enc}`);
      assert.ok(e.combate.resultado, `${clase}/${enc}: el combate termina`);
    }
  }
});

test('dificultad razonable: en su nivel máximo recomendado se gana a menudo', () => {
  const tasa = (enc, nivel) => {
    let g = 0; let n = 0;
    for (const clase of c.ordenClases) {
      for (let s = 1; s <= 12; s++) {
        const { e, azar } = partida(clase, { semilla: s * 101, nivel });
        iniciarCombate(e, enc, azar, c);
        if (jugarHastaElFinal(e, azar)?.tipo === 'victoria') g++;
        n++;
      }
    }
    return g / n;
  };
  for (const enc of ['ratas', 'lobos', 'goblins', 'bandidos', 'cripta', 'ritual']) {
    const t = tasa(enc, c.encuentros[enc].nivel[1]);
    assert.ok(t >= 0.6, `${enc}: solo se gana el ${Math.round(t * 100)} %`);
  }
});

test('cada tirada queda en el registro con sus dados', () => {
  const { e, azar } = partida('picaro', { semilla: 9 });
  iniciarCombate(e, 'bandidos', azar, c);
  jugarHastaElFinal(e, azar);
  const conDados = e.combate.registro.filter((r) => r.dados);
  assert.ok(conDados.length > 3, 'hay líneas con dados');
  for (const r of conDados) {
    assert.ok(r.dados.length >= 1 && r.dados.length <= 40);
    for (const d of r.dados) assert.ok(Number.isInteger(d.v) && d.v >= 1 && d.v <= d.c, `dado válido ${JSON.stringify(d)}`);
  }
  assert.ok(conDados.some((r) => r.dados.some((d) => d.c === 20)), 'se ven tiradas de d20');
  const iniciativa = e.combate.registro.find((r) => /Iniciativa/.test(r.texto));
  assert.ok(iniciativa, 'línea de iniciativa');
  // Con ventaja, uno de los dos d20 aparece descartado (el ataque furtivo da ventaja).
  const dobles = conDados.filter((r) => r.dados.filter((d) => d.c === 20).length === 2 && /Impactas|Fallas|crítico/i.test(r.texto));
  for (const r of dobles) assert.equal(r.dados.filter((d) => d.x).length, 1);
  assert.deepEqual(validarEstado(e), []);
});
