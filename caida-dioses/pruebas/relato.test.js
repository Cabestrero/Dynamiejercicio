import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { cargarCatalogo, validarCatalogo } from '../codigo/datos/catalogo.js';
import { crearPersonaje } from '../codigo/sistemas/personaje.js';
import { darEquipoInicial } from '../codigo/sistemas/inventario.js';
import { crearEstadoInicial, validarEstado } from '../codigo/nucleo/estado.js';
import { crearAzar } from '../codigo/nucleo/azar.js';
import { crearEventos } from '../codigo/nucleo/eventos.js';
import { crearJuego } from '../codigo/nucleo/juego.js';
import { actuar, cerrarCombate, iniciarCombate } from '../codigo/sistemas/combate.js';
import { entrarEnMundo, mapaActual, viajar, descansarEnPosada } from '../codigo/sistemas/mundo.js';
import { anotarHecho, fijarNarracion, cambiarNarrador, MAX_ESCENAS, TIPOS_HECHO } from '../codigo/sistemas/relato.js';
import { rellenar, textoEscena, textoHecho, textoVisible } from '../codigo/ia/plantillas.js';
import { construirPrompt } from '../codigo/ia/contexto.js';
import { limpiarNarracion } from '../codigo/ia/validar.js';
import { crearDirector } from '../codigo/ia/director.js';
import { elegirAccion } from './ayudas/jugador-automatico.js';

const leer = async (n) => JSON.parse(await readFile(new URL(`../datos/${n}.json`, import.meta.url), 'utf8'));
const c = await cargarCatalogo(leer);
const esperar = (ms = 0) => new Promise((ok) => setTimeout(ok, ms));

function partida(semilla = 1) {
  const e = crearEstadoInicial({ semilla });
  e.jugador = crearPersonaje({ nombre: 'Aria', raza: 'humano', clase: 'paladin', reparto: c.clases.paladin.repartoSugerido }, c);
  darEquipoInicial(e.jugador, c);
  return e;
}

/** Partida dentro del gestor (cada cambio = una escena posible). */
function conJuego(semilla = 1) {
  const eventos = crearEventos({ alFallar: (err) => { throw err; } });
  const juego = crearJuego({ estado: partida(semilla), eventos });
  return { juego, eventos };
}

/** Claude simulado: escribe en dos trozos y guarda lo que se le pidió. */
function claudeFalso({ texto = 'El viento frío baja de las colinas mientras avanzas. Algo te observa desde los árboles.', error = null } = {}) {
  const llamadas = [];
  const sample = async (input, opciones) => {
    llamadas.push({ input, opciones });
    await esperar(1);
    if (error) throw error;
    opciones.onText?.({ text: texto.slice(0, 10), delta: texto.slice(0, 10) });
    await esperar(1);
    opciones.onText?.({ text: texto, delta: texto.slice(10) });
    return { text: texto, truncated: false, modelTierApplied: 'quick' };
  };
  return { sample, llamadas };
}

test('los datos del narrador son válidos y cubren todos los hechos', () => {
  assert.deepEqual(validarCatalogo(c), []);
  for (const t of TIPOS_HECHO) assert.ok(c.plantillas.tipos[t].length >= 2, t);
  assert.throws(() => anotarHecho(partida(), 'inventado'), /desconocido/);
});

test('plantillas: campos, listas, mayúsculas y bloques condicionales', () => {
  assert.equal(rellenar('Hola {nombre}.', { nombre: 'Aria' }), 'Hola Aria.');
  assert.equal(rellenar('Ves {cosas}.', { cosas: ['un lobo', 'dos ratas', 'un ogro'] }), 'Ves un lobo, dos ratas y un ogro.');
  assert.equal(rellenar('{EnTerreno}, algo.', { enTerreno: 'en el bosque' }), 'En el bosque, algo.');
  assert.equal(rellenar('A.[si noche: Es de noche.][no noche: Es de día.]', { noche: true }), 'A.Es de noche.');
  assert.equal(rellenar('A.[si noche: Es de noche.][no noche: Es de día.]', { noche: false }), 'A.Es de día.');
  assert.equal(rellenar('[si a: uno [si b: dos]]', { a: 1, b: 0 }), 'uno');
  assert.equal(rellenar('[si lista: Llevas {lista}.]', { lista: [] }), '');
});

test('cada acción forma una escena con sus hechos, en orden', () => {
  const { juego } = conJuego(3);
  juego.cambiar('Empezar', (b) => entrarEnMundo(b, c));
  let e = juego.leer();
  assert.equal(e.relato.length, 1);
  assert.deepEqual(e.relato[0].hechos.map((h) => h.tipo), ['inicio']);
  assert.equal(e.relato[0].narracion, null);
  assert.ok(e.relato[0].donde && e.relato[0].donde.continente === 'valdris');

  // Viaje largo por un mapa ya visto, sin peligros: el «viaje» va primero.
  const m = mapaActual(e, c);
  const destino = m.lugares.filter((l) => l.tipo !== 'capital').sort((a, b) => b.nivel - a.nivel)[0];
  const c2 = structuredClone(c); for (const t of Object.values(c2.terrenos)) t.peligro = 0;
  juego.cambiar('Ver mapa', (b) => { b.mundo.descubierto.valdris = 'f'.repeat(Math.ceil((m.ancho * m.alto) / 4)); });
  juego.cambiar('Viajar', (b, azar) => viajar(b, destino, azar, c2));
  e = juego.leer();
  const escena = e.relato.at(-1);
  assert.equal(escena.hechos[0].tipo, 'viaje');
  assert.ok(escena.hechos.some((h) => h.tipo === 'descubrimiento' && h.lugar === destino.nombre));
  assert.ok(escena.hechos[0].horas > 0 && escena.hechos[0].terrenos.length >= 1);
  assert.deepEqual(validarEstado(e), []);
  // Cada escena se narra sin «undefined», sin llaves y sin corchetes.
  for (const x of e.relato) {
    const t = textoEscena(x, c);
    assert.ok(t.length > 30, t);
    assert.doesNotMatch(t, /undefined|null|NaN|[{}[\]]/, t);
  }
});

test('combates: emboscada, victoria y nivel anotados; el entrenamiento no cuenta', () => {
  const e = partida(4);
  entrarEnMundo(e, c);
  const azar = crearAzar(e.azar);
  e.relato = [];
  iniciarCombate(e, 'ratas', azar, c, { origen: 'practica' });
  for (let i = 0; i < 300 && !e.combate.resultado; i++) actuar(e, elegirAccion(e, c), azar, c);
  cerrarCombate(e);
  assert.equal(e.relato.length, 0, 'el entrenamiento no deja escenas');
  e.jugador.experiencia = 95;
  iniciarCombate(e, 'ratas', azar, c, { origen: 'mapa' });
  for (let i = 0; i < 300 && !e.combate.resultado; i++) actuar(e, elegirAccion(e, c), azar, c);
  const tipos = e.relato.flatMap((x) => x.hechos.map((h) => h.tipo));
  if (e.combate.resultado.tipo === 'victoria') {
    assert.ok(tipos.includes('victoria') && tipos.includes('nivel'), tipos.join());
    const v = e.relato.at(-1).hechos.find((h) => h.tipo === 'victoria');
    assert.ok(v.vencidos.length === 3);
  } else {
    assert.ok(tipos.includes(e.combate.resultado.tipo));
  }
  assert.doesNotMatch(textoEscena(e.relato.at(-1), c), /undefined|[{}[\]]/);
});

test('todas las plantillas se rellenan bien con datos de ejemplo', () => {
  const ejemplos = {
    inicio: { lugar: 'Caseira', tipoLugar: 'capital', continente: 'Valdris', apodo: 'La Cuna', descripcion: 'Tierra de humanos.' },
    viaje: { destino: 'Valston', llegado: true, casillas: 3, horas: 8, terrenos: ['bosque', 'llanura'], noche: true },
    descubrimiento: { lugar: 'Valston', tipoLugar: 'pueblo', descripcion: 'Unas casas.', enTerreno: 'en el bosque' },
    emboscada: { encuentro: 'Lobos', descripcion: 'Aullidos.', enemigos: ['2 × Lobo'], enTerreno: 'en el bosque', noche: false, acampando: true },
    explorar: { lugar: 'Valia', tipoLugar: 'ruinas', encuentro: 'Cripta', descripcion: 'Huesos.', enemigos: ['3 × Esqueleto'] },
    victoria: { encuentro: 'Lobos', vencidos: ['Lobo 1'], huidos: [], objetos: ['Daga +1'], oro: 4, despejado: 'Valia', pvRestante: 5 },
    derrota: { encuentro: 'Lobos', oroPerdido: 3, horas: 8 },
    huida: { encuentro: 'Lobos' },
    nivel: { nivel: 2 },
    descanso: { donde: 'acampada', enTerreno: 'en la llanura' },
    travesia: { desde: 'Valdris', hacia: 'Sylvaren', apodo: 'Los Bosques Hondos', dias: 3, puerto: 'Venor', descripcion: 'Bosques.', peligroso: true },
    hambre: { perdida: 2 },
    altercado: { lugar: 'Elston', persona: 'Marta, la posadera', motivo: 'insultos', encuentro: 'la guardia del lugar', enemigos: ['2 × Guardia'] },
    encargo: { titulo: 'Limpiar Valia', quien: 'Marta', entrega: false, recompensa: '+20 de oro' },
    fallido: { titulo: 'Limpiar Valia', quien: 'Marta' },
    fama: { faccion: 'Gremio de los Caminos', nivel: 'amistoso', sube: true },
    pasoLibre: { encuentro: 'Bandidos', faccion: 'Hermandad de los Saqueadores', enTerreno: 'en el bosque' },
    suceso: { nombre: 'Feria', descripcion: 'Los precios bajan.', continente: 'Valdris' },
    situacion: { titulo: 'Un carro volcado', texto: 'Un carro yace en el camino.' },
    desenlace: { opcion: 'Ayudar', texto: 'Levantáis el carro.', efectos: '+5 de oro' },
    intento: { intento: 'trepar a la torre', atributo: 'Fuerza', tirada: 'éxito', exito: true, efectos: '+3 de oro', combate: null, enTerreno: 'en el bosque', lugar: null },
    espera: { horas: 3, lugar: 'Elston', enTerreno: 'en la llanura', noche: null },
    gesto: { texto: 'En el mercado de Elston: compras una poción por 50 de oro.' },
    capitulo: { titulo: 'La diosa que no responde', cierre: 'Las flores se inclinan.', recompensa: '+20 de oro', final: false, siguiente: 'Lo que respira', encargo: 'Baja a la mazmorra.' },
  };
  for (const tipo of TIPOS_HECHO) {
    for (let v = 0; v < c.plantillas.tipos[tipo].length; v++) {
      const t = rellenar(c.plantillas.tipos[tipo][v], { tipo, ...ejemplos[tipo] });
      assert.ok(t.length > 15, `${tipo}/${v}`);
      assert.doesNotMatch(t, /undefined|null|[{}[\]]/, `${tipo}/${v}: ${t}`);
    }
  }
  // La variante es estable: misma escena, mismo texto.
  assert.equal(textoHecho({ tipo: 'nivel', nivel: 3 }, 'x', c), textoHecho({ tipo: 'nivel', nivel: 3 }, 'x', c));
});

test('el relato guarda como mucho las últimas escenas', () => {
  const e = partida();
  for (let i = 0; i < MAX_ESCENAS + 10; i++) { e.meta.cambios = i; anotarHecho(e, 'nivel', { nivel: 2 }); }
  assert.equal(e.relato.length, MAX_ESCENAS);
  assert.equal(e.relato.at(-1).id, MAX_ESCENAS + 9);
  fijarNarracion(e, MAX_ESCENAS + 9, '  Un texto narrado.  ');
  assert.equal(e.relato.at(-1).narracion, 'Un texto narrado.');
  assert.throws(() => fijarNarracion(e, 0, 'x'), /ya no está/);
  assert.throws(() => cambiarNarrador(e, 'siempre'), /desconocido/);
  assert.deepEqual(validarEstado(e), []);
});

test('el texto para Claude lleva personaje, sitio, hechos y reglas, y no cambia la partida', () => {
  const e = partida(5);
  entrarEnMundo(e, c);
  e.meta.cambios = 1;
  descansarEnPosada(e, c);
  const antes = structuredClone(e);
  const prompt = construirPrompt(e, e.relato.at(-1).id, c);
  assert.deepEqual(e, antes);
  assert.match(prompt, /Aria/);
  assert.match(prompt, /paladín/i);
  assert.match(prompt, /Valdris/);
  assert.match(prompt, /"tipo":"descanso"/);
  assert.match(prompt, /LO NARRADO JUSTO ANTES/);
  assert.match(prompt, /No inventes cifras/);
  assert.ok(prompt.length < 8000, `prompt de ${prompt.length} caracteres`);
  assert.throws(() => construirPrompt(e, 999, c), /ya no está/);
});

test('limpiar lo que escribe la IA', () => {
  assert.equal(limpiarNarracion('## Escena\n\n**El viento** sopla _fuerte_ entre los árboles.'), 'El viento sopla fuerte entre los árboles.');
  assert.equal(limpiarNarracion('«Avanzas por el camino embarrado hacia el norte.»'), 'Avanzas por el camino embarrado hacia el norte.');
  assert.equal(limpiarNarracion('<b>Hola</b> <script>x</script> mundo cruel y frío del norte'), 'Hola x mundo cruel y frío del norte');
  assert.equal(limpiarNarracion('Corto'), null);
  assert.equal(limpiarNarracion(null), null);
  const largo = 'Una frase larga sobre la niebla. '.repeat(100);
  const r = limpiarNarracion(largo, 300);
  assert.ok(r.length <= 300 && r.endsWith('.'));
  assert.equal(limpiarNarracion('Uno dos tres cuatro.\n\nCinco seis siete.\n\nOcho.\n\nNueve diez once doce.').split('\n\n').length, 3);
});

test('director: narra solo cada escena nueva, guarda el texto y no toca el azar', async () => {
  const { juego, eventos } = conJuego(6);
  const falso = claudeFalso();
  const avisos = [];
  eventos.escuchar('director:cambio', (x) => avisos.push(x));
  const director = crearDirector({ juego, eventos, catalogo: c, obtenerSample: async () => falso.sample });
  juego.cambiar('Empezar', (b) => entrarEnMundo(b, c));
  const azarAntes = juego.leer().azar.s;
  await esperar(20);
  const e = juego.leer();
  assert.equal(falso.llamadas.length, 1);
  assert.equal(falso.llamadas[0].opciones.modelTier, c.director.modelo);
  assert.match(e.relato[0].narracion, /viento frío/);
  assert.equal(textoVisible(e.relato[0], c), e.relato[0].narracion);
  assert.equal(e.azar.s, azarAntes, 'narrar no gasta tiradas');
  assert.ok(avisos.some((a) => a.narrando?.texto === 'El viento '), 'se ve mientras escribe');
  assert.equal(director.info().disponible, 'si');
  // Cambios sin escena nueva no llaman a Claude.
  juego.cambiar('Nada', (b) => { b.tiempo.hora = 9; });
  await esperar(10);
  assert.equal(falso.llamadas.length, 1);
  // Narrar de nuevo, a petición.
  await director.narrar(e.relato[0].id);
  assert.equal(falso.llamadas.length, 2);
  assert.deepEqual(validarEstado(juego.leer()), []);
});

test('director: modos «solo cuando lo pida» y «sin IA»', async () => {
  const { juego, eventos } = conJuego(7);
  const falso = claudeFalso();
  const director = crearDirector({ juego, eventos, catalogo: c, obtenerSample: async () => falso.sample });
  juego.cambiar('Modo', (b) => cambiarNarrador(b, 'pedir'));
  juego.cambiar('Empezar', (b) => entrarEnMundo(b, c));
  await esperar(10);
  assert.equal(falso.llamadas.length, 0);
  await director.narrar(juego.leer().relato[0].id);
  assert.equal(falso.llamadas.length, 1);
  juego.cambiar('Modo', (b) => cambiarNarrador(b, 'no'));
  await director.narrar(juego.leer().relato[0].id);
  assert.equal(falso.llamadas.length, 1, 'sin IA no se consulta nunca');
});

test('director: sin permiso o sin plataforma se narra con plantillas, sin reintentos', async () => {
  for (const obtener of [async () => null, async () => claudeFalso({ error: { code: 'not_granted', message: 'no' } }).sample]) {
    const { juego, eventos } = conJuego(8);
    const director = crearDirector({ juego, eventos, catalogo: c, obtenerSample: obtener });
    juego.cambiar('Empezar', (b) => entrarEnMundo(b, c));
    await esperar(20);
    const e = juego.leer();
    assert.equal(e.relato[0].narracion, null);
    assert.ok(textoVisible(e.relato[0], c).length > 30, 'la plantilla narra igualmente');
    assert.equal(director.info().disponible, 'no');
    assert.match(director.info().motivo, /plantillas/);
  }
  // Un límite de uso se explica y no se reintenta solo.
  const { juego, eventos } = conJuego(9);
  const falso = claudeFalso({ error: { code: 'rate_limited', message: 'calma' } });
  const director = crearDirector({ juego, eventos, catalogo: c, obtenerSample: async () => falso.sample });
  juego.cambiar('Empezar', (b) => entrarEnMundo(b, c));
  await esperar(30);
  assert.equal(falso.llamadas.length, 1);
  assert.match(director.info().motivo, /límite/);
  assert.equal(director.info().disponible, 'si');
});

test('director: una respuesta inútil no se guarda y una partida cargada no se narra sola', async () => {
  const { juego, eventos } = conJuego(10);
  const falso = claudeFalso({ texto: '**' });
  const director = crearDirector({ juego, eventos, catalogo: c, obtenerSample: async () => falso.sample });
  juego.cambiar('Empezar', (b) => entrarEnMundo(b, c));
  await esperar(20);
  assert.equal(juego.leer().relato[0].narracion, null);
  assert.match(director.info().motivo, /útil/);
  // Cargar una partida con escenas sin narrar: no se gastan consultas.
  const otra = partida(11);
  entrarEnMundo(otra, c);
  juego.reemplazar(otra, 'cargar');
  juego.cambiar('Algo', (b) => { b.tiempo.hora = 10; });
  await esperar(10);
  assert.equal(falso.llamadas.length, 1);
});
