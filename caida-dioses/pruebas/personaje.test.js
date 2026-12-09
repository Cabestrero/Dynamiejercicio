import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { cargarCatalogo, validarCatalogo, problemasReparto } from '../codigo/datos/catalogo.js';
import {
  modificador, textoModificador, puntosGastados, repartoInicial, puedeCambiar, atributosFinales,
  calcularFicha, crearPersonaje, problemasCreacion, problemasPersonaje,
} from '../codigo/sistemas/personaje.js';
import { crearEstadoInicial, validarEstado } from '../codigo/nucleo/estado.js';
import { crearEventos } from '../codigo/nucleo/eventos.js';
import { crearJuego } from '../codigo/nucleo/juego.js';
import { serializar, deserializar } from '../codigo/guardado/paquete.js';
import { autocomprobar } from '../codigo/nucleo/autocomprobacion.js';

const leer = async (n) => JSON.parse(await readFile(new URL(`../datos/${n}.json`, import.meta.url), 'utf8'));
const catalogo = await cargarCatalogo(leer);
const copia = () => structuredClone(catalogo);
const sugerido = (clase) => catalogo.clases[clase].repartoSugerido;

test('los datos del juego son válidos', () => {
  assert.deepEqual(validarCatalogo(catalogo), []);
  assert.equal(catalogo.ordenRazas.length, 6);
  assert.equal(catalogo.ordenClases.length, 8);
});

test('el validador de datos detecta errores típicos al editar', () => {
  const c = copia();
  c.razas.elfo.bonos.agi = 2;
  c.clases.mago.dadoGolpe = 7;
  c.clases.bardo.repartoSugerido.car = 16;
  c.razas.enano.rasgos[0].efectos[0].tipo = 'volar';
  const p = validarCatalogo(c).join(' | ');
  assert.match(p, /elfo.*no existe \(agi\)/);
  assert.match(p, /mago.*dado de golpe/);
  assert.match(p, /bardo.*reparto sugerido/);
  assert.match(p, /enano.*efecto desconocido «volar»/);
});

test('modificador clásico (puntuación − 10) / 2 hacia abajo', () => {
  const esperado = { 3: -4, 7: -2, 8: -1, 9: -1, 10: 0, 11: 0, 12: 1, 15: 2, 17: 3, 18: 4 };
  for (const [p, m] of Object.entries(esperado)) assert.equal(modificador(Number(p)), m, `puntuación ${p}`);
  assert.equal(textoModificador(2), '+2');
  assert.equal(textoModificador(-1), '−1');
  assert.equal(textoModificador(0), '+0');
});

test('reparto de puntos: costes, límites y presupuesto', () => {
  const a = catalogo.atributos;
  const r = repartoInicial(a);
  assert.equal(puntosGastados(r, a), 0);
  assert.equal(puedeCambiar(r, 'fue', -1, a), false, 'no baja de 8');
  assert.equal(puedeCambiar(r, 'fue', 1, a), true);
  const alto = { ...r, fue: 15 };
  assert.equal(puedeCambiar(alto, 'fue', 1, a), false, 'no sube de 15');
  assert.equal(puntosGastados({ fue: 15, des: 15, con: 15, int: 8, sab: 8, car: 8 }, a), 27);
  assert.equal(puedeCambiar({ fue: 15, des: 15, con: 15, int: 8, sab: 8, car: 8 }, 'int', 1, a), false, 'presupuesto agotado');
  assert.deepEqual(problemasReparto({ fue: 15, des: 15, con: 15, int: 9, sab: 8, car: 8 }, a), ['Se gastan 28 puntos de 27']);
  assert.ok(problemasReparto({ ...r, fue: 16 }, a).length);
  assert.ok(problemasReparto({ ...r, agi: 10 }, a).length);
  for (const c of catalogo.ordenClases) assert.equal(puntosGastados(sugerido(c), a), 27, c);
});

test('atributos finales suman el bono racial y muestran el desglose', () => {
  const f = atributosFinales({ raza: 'elfo', reparto: sugerido('mago') }, catalogo);
  assert.equal(f.int.valor, 16);
  assert.equal(f.int.mod, 3);
  assert.equal(f.con.valor, 13);
  assert.deepEqual(f.con.partes, [{ texto: 'Reparto', valor: 14 }, { texto: 'Elfo', valor: -1 }]);
  assert.equal(f.fue.valor, 8);
});

test('ficha de un enano guerrero calculada a mano', () => {
  const p = crearPersonaje({ nombre: 'Brokk', raza: 'enano', clase: 'guerrero', reparto: sugerido('guerrero') }, catalogo);
  const f = calcularFicha(p, catalogo);
  // FUE 15+1=16 (+3), CON 14+2=16 (+3), DES 13 (+1), CAR 10−1=9 (−1)
  assert.equal(f.atributos.fue.valor, 16);
  assert.equal(f.atributos.car.valor, 9);
  assert.equal(f.pvMax.valor, 10 + 3 + 1 + 6); // d10 + CON + Robustez + aguante de héroe
  assert.equal(p.pv, 20);
  assert.equal(f.defensa.valor, 11);
  assert.equal(f.iniciativa.valor, 1);
  assert.equal(f.arma.nombre, 'Sin arma (puños)'); // sin equipo inicial todavía
  assert.equal(f.arma.ataque.valor, 2 + 3);
  assert.equal(f.arma.dano.valor, 1 + 3);
  assert.equal(f.poder, null);
  assert.deepEqual(f.pvMax.partes.map((x) => x.texto), ['Dado de golpe (d10)', 'Constitución × 1', 'Robustez × 1', 'Aguante de héroe']);
});

test('ficha de un mediano bardo y de un eco sacerdote', () => {
  const bardo = calcularFicha(crearPersonaje({ nombre: 'Pip', raza: 'mediano', clase: 'bardo', reparto: sugerido('bardo') }, catalogo), catalogo);
  // DES 14+2=16 (+3), CAR 15+1=16 (+3), CON 13 (+1)
  assert.equal(bardo.defensa.valor, 10 + 3 + 1); // + Escurridizo
  assert.equal(bardo.pvMax.valor, 8 + 1 + 6);
  assert.equal(bardo.poder.valor, 2 + 3);
  const eco = calcularFicha(crearPersonaje({ nombre: 'Sela', raza: 'eco', clase: 'sacerdote', reparto: sugerido('sacerdote') }, catalogo), catalogo);
  // SAB 15+2=17 (+3), DES 10 (+0)
  assert.equal(eco.poder.valor, 5);
  assert.equal(eco.defensa.valor, 11); // Presencia tenue
  assert.equal(eco.iniciativa.valor, 0);
});

test('la vida nunca baja de 1, aunque la Constitución sea pésima', () => {
  const c = copia();
  c.razas.elfo.bonos.con = -3;
  const p = crearPersonaje({ nombre: 'Fragil', raza: 'elfo', clase: 'mago', reparto: repartoInicial(c.atributos) }, c);
  assert.ok(calcularFicha(p, c).pvMax.valor >= 1);
  assert.equal(calcularFicha(p, c).atributos.con.valor, 5);
});

test('subir de nivel ya está contemplado en el cálculo de vida y competencia', () => {
  const p = crearPersonaje({ nombre: 'Brokk', raza: 'enano', clase: 'guerrero', reparto: sugerido('guerrero') }, catalogo);
  const f5 = calcularFicha({ ...p, nivel: 5 }, catalogo);
  assert.equal(f5.pvMax.valor, 10 + 4 * 6 + 3 * 5 + 1 * 5 + 6 + 2 * 4);
  assert.equal(f5.competencia, 3);
});

test('las 48 combinaciones de raza y clase crean personajes válidos', () => {
  for (const raza of catalogo.ordenRazas) {
    for (const clase of catalogo.ordenClases) {
      const p = crearPersonaje({ nombre: 'Prueba', raza, clase, reparto: sugerido(clase) }, catalogo);
      const f = calcularFicha(p, catalogo);
      for (const a of Object.values(f.atributos)) assert.ok(a.valor >= 3 && a.valor <= 18, `${raza}/${clase} ${a.id}`);
      assert.ok(f.pvMax.valor >= 1 && f.defensa.valor >= 9);
      assert.equal((f.poder === null), (catalogo.clases[clase].magia === null));
      const e = crearEstadoInicial({ semilla: 1 });
      e.jugador = p;
      assert.deepEqual(validarEstado(e), [], `${raza}/${clase}`);
    }
  }
});

test('nombres válidos y no válidos', () => {
  const base = { raza: 'humano', clase: 'guerrero', reparto: sugerido('guerrero') };
  for (const ok of ['Ana', "D'Arvel", 'Ñuño de la Ceniza', 'Jean-Luc', 'Æthel', '  Brokk   Hijo  ']) {
    assert.deepEqual(problemasCreacion({ ...base, nombre: ok }, catalogo), [], ok);
  }
  for (const mal of ['', 'A', 'x'.repeat(31), '<b>Hola</b>', '123', 'R2D2']) {
    assert.ok(problemasCreacion({ ...base, nombre: mal }, catalogo).length, mal);
  }
  assert.equal(crearPersonaje({ ...base, nombre: '  Brokk   Hijo  ' }, catalogo).nombre, 'Brokk Hijo');
});

test('crear falla sin raza, sin clase o con reparto ilegal', () => {
  const ok = { nombre: 'Ana', raza: 'humano', clase: 'mago', reparto: sugerido('mago') };
  assert.throws(() => crearPersonaje({ ...ok, raza: 'troll' }, catalogo), /raza/);
  assert.throws(() => crearPersonaje({ ...ok, clase: null }, catalogo), /clase/);
  assert.throws(() => crearPersonaje({ ...ok, reparto: { ...ok.reparto, int: 18 } }, catalogo), /Inteligencia/);
});

test('el personaje se crea mediante juego.cambiar y sobrevive a guardar y cargar', () => {
  const juego = crearJuego({ estado: crearEstadoInicial({ semilla: 7 }), eventos: crearEventos() });
  juego.cambiar('Crear personaje', (b) => {
    b.jugador = crearPersonaje({ nombre: 'Vael', raza: 'cenizo', clase: 'brujo', reparto: sugerido('brujo') }, catalogo);
  });
  const { texto, huella } = serializar(juego.leer());
  const { estado } = deserializar(texto, huella);
  assert.deepEqual(estado.jugador, juego.leer().jugador);
  assert.equal(calcularFicha(estado.jugador, catalogo).atributos.car.valor, 17);
});

test('un estado con un jugador mal formado se rechaza', () => {
  const e = crearEstadoInicial({ semilla: 1 });
  e.jugador = { nombre: '', raza: 'elfo', clase: 'mago', reparto: {}, nivel: 0, experiencia: -1, pv: 3 };
  const p = validarEstado(e).join(' | ');
  assert.match(p, /nombre/);
  assert.match(p, /Nivel/);
  assert.match(p, /Experiencia/);
});

test('un personaje cuya raza desaparece de los datos se detecta', () => {
  const p = crearPersonaje({ nombre: 'Ana', raza: 'humano', clase: 'mago', reparto: sugerido('mago') }, catalogo);
  assert.deepEqual(problemasPersonaje(p, catalogo), []);
  assert.match(problemasPersonaje({ ...p, raza: 'orco' }, catalogo).join(), /orco/);
});

test('la autocomprobación con catálogo pasa', () => {
  const r = autocomprobar({ datos: catalogo.juego, catalogo });
  assert.deepEqual(r.filter((x) => !x.ok), []);
  assert.ok(r.length >= 12);
});
