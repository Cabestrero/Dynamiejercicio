import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { cargarCatalogo, validarCatalogo } from '../codigo/datos/catalogo.js';
import { crearPersonaje, calcularFicha } from '../codigo/sistemas/personaje.js';
import { darEquipoInicial } from '../codigo/sistemas/inventario.js';
import { crearEstadoInicial, validarEstado, clonar } from '../codigo/nucleo/estado.js';
import { crearAzar } from '../codigo/nucleo/azar.js';
import { crearEventos } from '../codigo/nucleo/eventos.js';
import { crearJuego } from '../codigo/nucleo/juego.js';
import { entrarEnMundo, mapaActual, lugarActual } from '../codigo/sistemas/mundo.js';
import { gentePresente, empezarConversacion, hablar } from '../codigo/sistemas/gente.js';
import {
  ofertaDe, aceptarEncargo, revisarPlazos, abandonarEncargo, pendientesCon, cerrarConPersonaje, describirEncargo,
  describirCapitulo, continuarHistoria, enfrentarJefe, lugarDeObjetivo, marcasDelMapa, objetivoCumplido,
} from '../codigo/sistemas/misiones.js';
import { cerrarCombate, iniciarCombate, actuar } from '../codigo/sistemas/combate.js';
import { elegirAccion } from './ayudas/jugador-automatico.js';
import { TIPOS_HECHO } from '../codigo/sistemas/relato.js';

const leer = async (n) => JSON.parse(await readFile(new URL(`../datos/${n}.json`, import.meta.url), 'utf8'));
const c = await cargarCatalogo(leer);

function enCapital({ semilla = 3, clase = 'guerrero', raza = 'humano' } = {}) {
  const e = crearEstadoInicial({ semilla });
  e.jugador = crearPersonaje({ nombre: 'Ana', raza, clase, reparto: c.clases[clase].repartoSugerido }, c);
  darEquipoInicial(e.jugador, c);
  entrarEnMundo(e, c);
  const capital = mapaActual(e, c).lugares.find((l) => l.tipo === 'capital');
  e.mundo.posicion = { x: capital.x, y: capital.y };
  return { e, az: crearAzar(e.azar), capital };
}

/** Busca, pasando días, alguien del lugar que ofrezca un encargo del tipo pedido. */
function buscarOferta(e, tipo) {
  for (let dia = 1; dia < 200; dia++) {
    e.tiempo.dia = dia;
    for (const p of gentePresente(e, c)) {
      const o = ofertaDe(e, p, c);
      if (o?.tipo === tipo) return { p, o };
    }
  }
  throw new Error(`nadie ofrece «${tipo}»`);
}

const jugarHastaElFinal = (e, azar) => {
  for (let i = 0; i < 500 && !e.combate.resultado; i++) actuar(e, elegirAccion(e, c), azar, c);
  return e.combate.resultado;
};
const hechosDe = (e) => e.relato.flatMap((x) => x.hechos.map((h) => h.tipo));
const irA = (e, l) => { e.mundo.posicion = { x: l.x, y: l.y }; };

test('datos de misiones válidos y la validación detecta errores', () => {
  assert.deepEqual(validarCatalogo(c), []);
  for (const t of ['encargo', 'fallido', 'capitulo']) assert.ok(TIPOS_HECHO.includes(t));
  const roto = clonar(c);
  roto.misiones = clonar(c.misiones);
  roto.misiones.encargos[0].oficios.push('astronauta');
  roto.misiones.historia[0].objetivo.lugar = 'castillo';
  roto.misiones.historia.at(-1).objetivo.encuentro = 'nada';
  const p = validarCatalogo(roto).join('\n');
  assert.match(p, /astronauta/);
  assert.match(p, /castillo/);
  assert.match(p, /encuentro desconocido/);
});

test('la historia sitúa cada capítulo en un lugar real del continente', () => {
  for (const cap of c.misiones.historia) {
    const l = lugarDeObjetivo(7, cap.objetivo, c);
    assert.ok(l, cap.id);
    assert.equal(l.tipo, cap.objetivo.lugar);
  }
  assert.equal(c.misiones.historia.at(-1).objetivo.tipo, 'jefe');
});

test('las ofertas son estables, no cambian la partida y dependen del oficio', () => {
  const { e } = enCapital();
  const antes = JSON.stringify(e);
  const gente = gentePresente(e, c);
  for (const p of gente) {
    const a = ofertaDe(e, p, c);
    assert.deepEqual(a, ofertaDe(e, p, c));
    if (a) assert.ok(c.misiones.encargos.find((x) => x.id === a.tipo).oficios.includes(p.oficio));
  }
  assert.equal(JSON.stringify(e), antes);
  for (const t of ['limpiar', 'cazar', 'llevar', 'explorar']) {
    const { o } = buscarOferta(e, t);
    assert.ok(o.titulo && o.pide && !/[{}]|undefined/.test(o.titulo + o.pide), `${t}: ${o.pide}`);
    assert.ok(o.dias > 0 && o.recompensa.oro > 0 && o.recompensa.xp > 0);
  }
});

test('pedir trabajo y aceptarlo en una conversación', () => {
  const { e, az } = enCapital();
  const { p } = buscarOferta(e, 'limpiar');
  empezarConversacion(e, p.id, c);
  hablar(e, { intencion: 'trabajo' }, az, c);
  assert.equal(e.conversacion.lineas.filter((l) => l.quien === 'pnj').at(-1).clave, 'trabajo.oferta');
  assert.ok(e.conversacion.oferta);
  hablar(e, { intencion: 'aceptar' }, az, c);
  assert.equal(e.misiones.activas.length, 1);
  assert.equal(e.conversacion.oferta, null);
  assert.deepEqual(validarEstado(e), []);
  // Ya no ofrece otro hasta que termines.
  hablar(e, { intencion: 'trabajo' }, az, c);
  assert.equal(e.conversacion.lineas.filter((l) => l.quien === 'pnj').at(-1).clave, 'trabajo.pendiente');
  // Aceptar sin oferta no hace nada.
  hablar(e, { intencion: 'aceptar' }, az, c);
  assert.equal(e.misiones.activas.length, 1);
  // Entregar sin haberlo hecho tampoco.
  hablar(e, { intencion: 'entregar' }, az, c);
  assert.equal(e.conversacion.lineas.filter((l) => l.quien === 'pnj').at(-1).clave, 'entregar.nada');
});

test('quien no se fía de ti no te da trabajo', () => {
  const { e, az } = enCapital();
  const { p } = buscarOferta(e, 'limpiar');
  empezarConversacion(e, p.id, c);
  e.gente[p.id].actitud = -20;
  hablar(e, { intencion: 'trabajo' }, az, c);
  assert.equal(e.conversacion.lineas.filter((l) => l.quien === 'pnj').at(-1).clave, 'trabajo.desconfia');
  assert.equal(e.conversacion.oferta, null);
});

test('limpiar: despejar el lugar y volver a cobrar', () => {
  const { e, az } = enCapital();
  const { p, o } = buscarOferta(e, 'limpiar');
  const m = aceptarEncargo(e, o, c);
  assert.equal(describirEncargo(e, m, c).cumplido, false);
  assert.deepEqual(pendientesCon(e, p.id), []);
  e.mundo.lugares[m.objetivo.lugar] = { visitado: true, despejado: true };
  const d = describirEncargo(e, m, c);
  assert.ok(d.cumplido);
  assert.match(d.siguientePaso, /cobrar/);
  const oro = e.jugador.oro;
  const xp = e.jugador.experiencia;
  const actitud = e.gente[p.id]?.actitud ?? p.actitud;
  const hechos = cerrarConPersonaje(e, p.id, az, c);
  assert.equal(hechos.length, 1);
  assert.equal(e.jugador.oro, oro + m.recompensa.oro);
  assert.ok(e.jugador.experiencia >= xp + m.recompensa.xp || e.jugador.nivel > 1);
  assert.equal(e.gente[p.id].actitud, actitud + c.misiones.actitud.cumplida);
  assert.equal(e.misiones.activas.length, 0);
  assert.equal(e.misiones.hechas.at(-1).resultado, 'cumplida');
  assert.ok(hechosDe(e).includes('encargo'));
});

test('cazar: solo cuentan los enemigos vencidos después de aceptarlo', () => {
  const { e } = enCapital();
  const { o } = buscarOferta(e, 'cazar');
  const id = o.objetivo.enemigo;
  e.misiones.vencidos[id] = 7; // de antes: no cuentan
  const m = aceptarEncargo(e, o, c);
  assert.equal(m.objetivo.base, 7);
  assert.equal(objetivoCumplido(e, m.objetivo), false);
  e.misiones.vencidos[id] = 7 + o.objetivo.cantidad;
  assert.ok(objetivoCumplido(e, m.objetivo));
  assert.match(describirEncargo(e, m, c).progreso, new RegExp(`${o.objetivo.cantidad} / ${o.objetivo.cantidad}`));
});

test('el combate apunta los enemigos vencidos', () => {
  let ganada = null;
  for (let s = 1; s < 30 && !ganada; s++) {
    const { e, az } = enCapital({ semilla: s });
    e.jugador.nivel = 3;
    iniciarCombate(e, 'bandidos', az, c);
    if (jugarHastaElFinal(e, az)?.tipo === 'victoria') ganada = e;
  }
  assert.ok(ganada);
  const total = c.encuentros.bandidos.enemigos.reduce((n, g) => n + g.cantidad, 0);
  assert.equal(Object.values(ganada.misiones.vencidos).reduce((a, b) => a + b, 0), total);
  for (const g of c.encuentros.bandidos.enemigos) assert.ok(ganada.misiones.vencidos[g.id] >= g.cantidad);
});

test('llevar: se cobra al entregar el paquete al destinatario', () => {
  const { e, az } = enCapital();
  const { p, o } = buscarOferta(e, 'llevar');
  const m = aceptarEncargo(e, o, c);
  assert.deepEqual(pendientesCon(e, p.id), [], 'quien lo encarga no paga');
  assert.equal(describirEncargo(e, m, c).cumplido, false);
  assert.match(describirEncargo(e, m, c).siguientePaso, /Llévalo/);
  // Viajar al destino (si es otro continente, cambiar de mapa).
  if (m.objetivo.continente !== e.mundo.continente) e.mundo.continente = m.objetivo.continente;
  const destino = mapaActual(e, c).lugares.find((l) => l.id === m.objetivo.lugar);
  irA(e, destino);
  assert.equal(lugarActual(e, c).id, destino.id);
  assert.equal(pendientesCon(e, m.objetivo.destinatario).length, 1);
  const oro = e.jugador.oro;
  empezarConversacion(e, m.objetivo.destinatario, c);
  hablar(e, { intencion: 'entregar' }, az, c);
  assert.equal(e.conversacion.lineas.filter((l) => l.quien === 'pnj').at(-1).clave, 'entregar.paquete');
  assert.equal(e.jugador.oro, oro + m.recompensa.oro);
  assert.equal(e.misiones.activas.length, 0);
  assert.equal(e.gente[p.id].actitud > (p.actitud ?? 0), true, 'quien lo encargó se alegra');
  assert.deepEqual(validarEstado(e), []);
});

test('si se pasa el plazo, el encargo falla y quien lo dio se enfada', () => {
  const { e } = enCapital();
  const { p, o } = buscarOferta(e, 'limpiar');
  const m = aceptarEncargo(e, o, c);
  const juego = crearJuego({ estado: e, eventos: crearEventos(), trasCambio: (b) => revisarPlazos(b, c) });
  juego.cambiar('esperar', (b) => { b.tiempo.dia = m.plazo; });
  assert.equal(juego.leer().misiones.activas.length, 1, 'el último día aún vale');
  juego.cambiar('esperar', (b) => { b.tiempo.dia = m.plazo + 1; });
  const f = juego.leer();
  assert.equal(f.misiones.activas.length, 0);
  assert.equal(f.misiones.hechas.at(-1).resultado, 'fallida');
  assert.equal(f.gente[p.id].actitud, p.actitud + c.misiones.actitud.fallida);
  assert.ok(hechosDe(f).includes('fallido'));
});

test('abandonar un encargo baja la actitud; no se pueden llevar más del máximo', () => {
  const { e } = enCapital();
  const { p, o } = buscarOferta(e, 'limpiar');
  const m = aceptarEncargo(e, o, c);
  assert.throws(() => aceptarEncargo(e, o, c), /Ya tienes un encargo/);
  abandonarEncargo(e, m.id, c);
  assert.equal(e.gente[p.id].actitud, p.actitud + c.misiones.actitud.abandonada);
  assert.equal(e.misiones.hechas.at(-1).resultado, 'abandonada');
  for (let i = 0; i < c.misiones.maxActivos; i++) e.misiones.activas.push({ ...m, id: `x${i}`, pnj: `otro${i}` });
  assert.throws(() => aceptarEncargo(e, { ...o, pnj: 'nuevo' }, c), /Ya llevas/);
});

test('la historia avanza capítulo a capítulo y marca el mapa', () => {
  const { e, az } = enCapital();
  const d = describirCapitulo(e, c);
  assert.equal(d.numero, 1);
  assert.equal(d.cumplido, false);
  assert.throws(() => continuarHistoria(e, az, c), /Todavía no/);
  const marcas = marcasDelMapa(e, d.objetivo.continente, c);
  assert.ok(marcas.some((x) => x.tipo === 'historia' && x.x === d.objetivo.x && x.y === d.objetivo.y));
  e.mundo.lugares[d.objetivo.lugar] = { visitado: true, despejado: false };
  assert.ok(describirCapitulo(e, c).cumplido);
  const oro = e.jugador.oro;
  continuarHistoria(e, az, c);
  assert.equal(e.jugador.oro, oro + c.misiones.historia[0].recompensa.oro);
  assert.equal(describirCapitulo(e, c).numero, 2);
  assert.ok(hechosDe(e).includes('capitulo'));
  assert.deepEqual(validarEstado(e), []);
});

test('el último capítulo es un combate contra el jefe en el cadáver', () => {
  const { e, az } = enCapital();
  e.misiones.historia.capitulo = c.misiones.historia.length - 1;
  const d = describirCapitulo(e, c);
  assert.equal(d.objetivo.tipo, 'jefe');
  assert.equal(d.puedeEnfrentar, false, 'hay que estar allí');
  assert.throws(() => enfrentarJefe(e, az, c), /nada/);
  e.mundo.continente = d.objetivo.continente;
  irA(e, d.objetivo);
  e.jugador.nivel = 20;
  e.jugador.pv = calcularFicha(e.jugador, c).pvMax.valor;
  assert.ok(describirCapitulo(e, c).puedeEnfrentar);
  enfrentarJefe(e, az, c);
  assert.ok(e.combate);
  assert.equal(e.combate.alGanar.historia, c.misiones.historia.at(-1).id);
  // Ganarlo de verdad, con el jefe casi muerto.
  for (const l of Object.values(e.combate.luchadores)) if (l.bando === 'enemigo') l.pv = 1;
  assert.equal(jugarHastaElFinal(e, az)?.tipo, 'victoria');
  assert.equal(e.misiones.historia.jefe, true);
  cerrarCombate(e);
  assert.ok(describirCapitulo(e, c).cumplido);
  continuarHistoria(e, az, c);
  assert.equal(e.misiones.historia.terminada, true);
  assert.equal(describirCapitulo(e, c), null);
});
