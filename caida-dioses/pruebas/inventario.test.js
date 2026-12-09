import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { cargarCatalogo, validarCatalogo } from '../codigo/datos/catalogo.js';
import { crearPersonaje, calcularFicha } from '../codigo/sistemas/personaje.js';
import {
  recibirObjeto, comprobarEquipar, equipar, quitarRanura, tirarObjeto, usarObjeto, darEquipoInicial, buscarObjeto,
} from '../codigo/sistemas/inventario.js';
import {
  generarObjeto, nombreObjeto, valorObjeto, propiedadesDe, objetoBasico, encantamiento, baseDe,
} from '../codigo/sistemas/objetos.js';
import { crearAzar, nuevoEstadoAzar } from '../codigo/nucleo/azar.js';
import { crearEstadoInicial, validarEstado } from '../codigo/nucleo/estado.js';

const leer = async (n) => JSON.parse(await readFile(new URL(`../datos/${n}.json`, import.meta.url), 'utf8'));
const c = await cargarCatalogo(leer);
const azar = (s = 1) => crearAzar(nuevoEstadoAzar(s));

function pj(raza, clase, { equipo = true, reparto } = {}) {
  const j = crearPersonaje({ nombre: 'Prueba', raza, clase, reparto: reparto ?? c.clases[clase].repartoSugerido }, c);
  if (equipo) darEquipoInicial(j, c);
  return j;
}
const dar = (j, base, extra = {}) => recibirObjeto(j, { ...objetoBasico(base, c), ...extra }, c);
const valido = (j) => {
  const e = crearEstadoInicial({ semilla: 1 });
  e.jugador = j;
  return validarEstado(e);
};

test('los datos de objetos son válidos', () => {
  assert.deepEqual(validarCatalogo(c), []);
  const tipos = Object.values(c.objetos).reduce((a, o) => ({ ...a, [o.tipo]: (a[o.tipo] ?? 0) + 1 }), {});
  assert.ok(tipos.arma >= 25 && tipos.armadura >= 12 && tipos.escudo >= 2, JSON.stringify(tipos));
  assert.equal(c.ordenRarezas.length, 5);
});

test('equipo inicial de un enano guerrero: cota de mallas, escudo y espada larga', () => {
  const j = pj('enano', 'guerrero');
  const f = calcularFicha(j, c);
  assert.equal(f.defensa.valor, 16 + 2); // cota (sin Destreza) + escudo
  assert.equal(f.arma.nombre, 'Espada larga');
  assert.equal(f.arma.ataque.valor, 2 + 3);
  assert.equal(f.arma.dano.dados, '1d8'); // con escudo no se empuña a dos manos
  assert.equal(f.arma.dano.valor, 3);
  assert.equal(j.oro, 10);
  assert.equal(j.pv, f.pvMax.valor);
  assert.equal(buscarObjeto(j, j.equipo.armadura).base, 'cota_mallas');
  assert.ok(j.inventario.find((o) => o.base === 'pocion_menor').cantidad === 2);
});

test('las 48 combinaciones reciben su equipo inicial y siguen siendo válidas', () => {
  for (const raza of c.ordenRazas) {
    for (const clase of c.ordenClases) {
      const j = pj(raza, clase);
      assert.deepEqual(valido(j), [], `${raza}/${clase}`);
      assert.ok(j.equipo.armaPrincipal, `${raza}/${clase} sin arma`);
      assert.ok(!calcularFicha(j, c).carga.sobrecargado, `${raza}/${clase} sobrecargado de inicio`);
    }
  }
  assert.throws(() => darEquipoInicial(pj('humano', 'mago'), c), /Ya recibiste/);
});

test('armadura ligera suma toda la Destreza; media, como mucho +2', () => {
  const picaro = pj('elfo', 'picaro'); // DES 15+2 = 17 (+3), cuero 11
  assert.equal(calcularFicha(picaro, c).defensa.valor, 11 + 3);
  const explorador = pj('mediano', 'explorador'); // DES 15+2 = 17 (+3)
  equipar(explorador, dar(explorador, 'camisote_mallas'), c);
  const f = calcularFicha(explorador, c);
  assert.equal(f.defensa.valor, 13 + 2 + 1); // media + Destreza máx. 2 + Escurridizo
  assert.match(f.defensa.partes.map((p) => p.texto).join(), /máx\. \+2/);
});

test('sin armadura: 10 + Destreza; los magos no pueden llevar armadura', () => {
  const mago = pj('humano', 'mago');
  assert.equal(calcularFicha(mago, c).defensa.valor, 10 + 1);
  const uid = dar(mago, 'cuero');
  assert.equal(comprobarEquipar(mago, uid, c).ok, false);
  assert.throws(() => equipar(mago, uid, c), /no sabe llevar armaduras ligeras/);
  assert.throws(() => equipar(pj('humano', 'picaro'), dar(pj('humano', 'picaro'), 'escudo'), c));
});

test('armadura pesada sin Fuerza suficiente: −2 a la iniciativa', () => {
  const debil = pj('elfo', 'guerrero', { reparto: { fue: 8, des: 15, con: 15, int: 10, sab: 10, car: 8 }, equipo: false });
  darEquipoInicial(debil, c); // cota de mallas pide Fuerza 13
  const f = calcularFicha(debil, c);
  assert.ok(f.iniciativa.partes.some((p) => /pide Fuerza 13/.test(p.texto) && p.valor === -2));
});

test('arma a dos manos quita el escudo, y el escudo quita el arma a dos manos', () => {
  const j = pj('humano', 'guerrero');
  const mandoble = dar(j, 'mandoble');
  assert.deepEqual(comprobarEquipar(j, mandoble, c).quitar.sort(), ['armaPrincipal', 'manoSecundaria']);
  equipar(j, mandoble, c);
  assert.equal(j.equipo.manoSecundaria, null);
  assert.equal(calcularFicha(j, c).arma.dano.dados, '2d6');
  const escudo = j.inventario.find((o) => o.base === 'escudo').uid;
  equipar(j, escudo, c);
  assert.equal(j.equipo.armaPrincipal, null);
  assert.equal(calcularFicha(j, c).arma.nombre, 'Sin arma (puños)');
});

test('arma versátil a dos manos usa el dado mayor', () => {
  const j = pj('humano', 'guerrero');
  quitarRanura(j, 'manoSecundaria', c);
  const f = calcularFicha(j, c);
  assert.equal(f.arma.dano.dados, '1d10');
  assert.equal(f.arma.aDosManos, true);
});

test('dos armas: solo si ambas son ligeras', () => {
  const j = pj('humano', 'guerrero');
  const daga = dar(j, 'daga');
  assert.match(comprobarEquipar(j, daga, c, 'manoSecundaria').motivo, /principal también debe ser ligera/);
  equipar(j, dar(j, 'espada_corta'), c);
  assert.equal(equipar(j, daga, c, 'manoSecundaria'), 'manoSecundaria');
  const f = calcularFicha(j, c);
  assert.ok(f.armaSecundaria);
  assert.equal(f.armaSecundaria.nombre, 'Daga');
  assert.match(comprobarEquipar(j, dar(j, 'maza'), c, 'manoSecundaria').motivo, /solo cabe un arma ligera/);
  equipar(j, dar(j, 'espada_larga'), c); // al coger un arma no ligera se suelta la daga
  assert.equal(j.equipo.manoSecundaria, null);
});

test('sin competencia no se suma la competencia al ataque', () => {
  const mago = pj('humano', 'mago');
  equipar(mago, dar(mago, 'espada_larga'), c);
  const f = calcularFicha(mago, c);
  assert.equal(f.arma.competente, false);
  assert.ok(!f.arma.ataque.partes.some((p) => p.texto === 'Competencia'));
  const picaro = pj('humano', 'picaro'); // 'ligeras' cubre armas marciales ligeras o sutiles
  equipar(picaro, dar(picaro, 'cimitarra'), c);
  assert.equal(calcularFicha(picaro, c).arma.competente, true);
});

test('armas sutiles usan la mejor entre Fuerza y Destreza; a distancia, Destreza', () => {
  const bardo = pj('elfo', 'bardo'); // estoque, DES 14+2 = 16 (+3), FUE 8 (−1)
  const f = calcularFicha(bardo, c);
  assert.ok(f.arma.ataque.partes.some((p) => p.texto === 'Destreza'));
  assert.equal(f.arma.ataque.valor, 2 + 3);
  const brujo = pj('humano', 'brujo'); // ballesta ligera
  assert.equal(calcularFicha(brujo, c).arma.modo, 'distancia');
  assert.ok(calcularFicha(brujo, c).arma.ataque.partes.some((p) => p.texto === 'Destreza'));
});

test('los medianos llevan mal las armas pesadas (rasgo Pequeño)', () => {
  const j = pj('mediano', 'explorador'); // arco largo: pesada
  assert.ok(calcularFicha(j, c).arma.ataque.partes.some((p) => /Pequeño/.test(p.texto) && p.valor === -2));
  const h = pj('humano', 'explorador');
  assert.ok(!calcularFicha(h, c).arma.ataque.partes.some((p) => /Pequeño/.test(p.texto)));
});

test('rarezas: encantamiento, propiedades y nombres', () => {
  const j = pj('humano', 'guerrero');
  const uid = dar(j, 'espada_larga', { rareza: 'rara', propiedades: ['halcon'] });
  const inst = buscarObjeto(j, uid);
  assert.equal(nombreObjeto(inst, c), 'Espada larga del Halcón +1');
  assert.equal(encantamiento(inst, c), 1);
  assert.equal(valorObjeto(inst, c), 15 * 12);
  equipar(j, uid, c);
  const f = calcularFicha(j, c);
  assert.equal(f.arma.ataque.valor, 2 + 3 + 1 + 1); // competencia + FUE + encantamiento + Halcón
  assert.equal(f.arma.dano.valor, 3 + 1);
  const epica = buscarObjeto(j, dar(j, 'espada_larga', { rareza: 'epica', propiedades: ['verdugo', 'brasas'] }));
  assert.equal(nombreObjeto(epica, c), 'Espada larga del Verdugo +2');
  equipar(j, epica.uid, c);
  const g = calcularFicha(j, c);
  assert.equal(g.arma.dano.valor, 3 + 2 + 2);
  assert.deepEqual(g.arma.extras, ['1d4 fuego']);
});

test('accesorios y armaduras mágicas cambian atributos, vida, defensa e iniciativa', () => {
  const j = pj('humano', 'guerrero');
  const antes = calcularFicha(j, c);
  equipar(j, dar(j, 'anillo', { rareza: 'rara', propiedades: ['oso'] }), c);
  equipar(j, dar(j, 'amuleto', { rareza: 'epica', propiedades: ['roble', 'celeridad'] }), c);
  equipar(j, dar(j, 'cota_mallas', { rareza: 'epica', propiedades: ['baluarte', 'salamandra'] }), c);
  const f = calcularFicha(j, c);
  assert.equal(f.atributos.fue.valor, antes.atributos.fue.valor + 2);
  assert.equal(f.pvMax.valor, antes.pvMax.valor + 8);
  assert.equal(f.iniciativa.valor, antes.iniciativa.valor + 3);
  assert.equal(f.defensa.valor, antes.defensa.valor + 2 + 2); // encantamiento +2 y Baluarte +2
  assert.deepEqual(f.resistencias, ['fuego']);
  assert.equal(j.pv, antes.pvMax.valor, 'equipar no regala vida actual');
  quitarRanura(j, 'amuleto', c);
  assert.equal(calcularFicha(j, c).pvMax.valor, antes.pvMax.valor);
});

test('al quitarse un objeto de vida, la vida actual se ajusta al nuevo máximo', () => {
  const j = pj('humano', 'guerrero');
  const uid = dar(j, 'amuleto', { rareza: 'epica', propiedades: ['roble'] });
  equipar(j, uid, c);
  j.pv = calcularFicha(j, c).pvMax.valor;
  tirarObjeto(j, uid, c);
  assert.equal(j.pv, calcularFicha(j, c).pvMax.valor);
  assert.equal(j.equipo.amuleto, null);
});

test('reliquias legendarias: únicas, con historia y propiedades propias', () => {
  const j = pj('humano', 'guerrero');
  const uid = recibirObjeto(j, { base: 'lanza', rareza: 'legendaria', propiedades: [], unico: 'astilla_primer_golpe' }, c);
  const inst = buscarObjeto(j, uid);
  assert.equal(nombreObjeto(inst, c), 'Astilla del Primer Golpe');
  assert.equal(encantamiento(inst, c), 3);
  equipar(j, uid, c);
  const f = calcularFicha(j, c);
  assert.equal(f.arma.ataque.valor, 2 + 3 + 3 + 2);
  assert.deepEqual(f.arma.extras, ['1d8 radiante']);
  assert.deepEqual(propiedadesDe(inst, c).map((p) => p.nombre), ['del Halcón', 'Ira del dios guerrero']);
});

test('los consumibles se apilan, se usan y se tiran por partes', () => {
  const j = pj('humano', 'guerrero');
  const uid = j.inventario.find((o) => o.base === 'pocion_menor').uid;
  assert.equal(recibirObjeto(j, objetoBasico('pocion_menor', c, 3), c), uid);
  assert.equal(buscarObjeto(j, uid).cantidad, 5);
  assert.throws(() => usarObjeto(j, uid, azar(), c), /vida completa/);
  j.pv = 1;
  const r = usarObjeto(j, uid, azar(4), c);
  assert.ok(r.tirada.total >= 4 && r.tirada.total <= 10);
  assert.equal(j.pv, Math.min(1 + r.tirada.total, calcularFicha(j, c).pvMax.valor));
  assert.equal(buscarObjeto(j, uid).cantidad, 4);
  tirarObjeto(j, uid, c, 3);
  assert.equal(buscarObjeto(j, uid).cantidad, 1);
  j.pv = 1;
  usarObjeto(j, uid, azar(5), c);
  assert.equal(buscarObjeto(j, uid), null, 'el montón se agota');
  assert.throws(() => usarObjeto(j, j.inventario.find((o) => o.base === 'espada_larga').uid, azar(), c), /no se puede usar/);
});

test('la misma semilla genera el mismo botín', () => {
  const a = azar(77);
  const b = azar(77);
  const la = Array.from({ length: 60 }, () => generarObjeto(a, c));
  const lb = Array.from({ length: 60 }, () => generarObjeto(b, c));
  assert.deepEqual(la, lb);
});

test('el botín generado siempre es válido y respeta las reglas de rareza', () => {
  const az = azar(2026);
  const cuentas = {};
  for (let i = 0; i < 5000; i++) {
    const o = generarObjeto(az, c);
    const base = baseDe(o, c);
    cuentas[o.rareza] = (cuentas[o.rareza] ?? 0) + 1;
    assert.ok(nombreObjeto(o, c).length > 0);
    if (base.tipo === 'accesorio') assert.notEqual(o.rareza, 'comun');
    if (base.tipo === 'consumible') assert.equal(base.rareza, o.rareza);
    if (o.rareza === 'legendaria' && base.tipo !== 'consumible') assert.ok(c.legendarios[o.unico]);
    if (!o.unico && base.tipo !== 'consumible') {
      const r = c.rarezas[o.rareza];
      assert.equal(o.propiedades.length, base.tipo === 'accesorio' ? r.propiedadesAccesorio : r.propiedades);
      assert.equal(new Set(o.propiedades).size, o.propiedades.length, 'sin propiedades repetidas');
      for (const p of propiedadesDe(o, c)) {
        assert.ok(p.efecto.valor !== undefined || ['dano_extra', 'resistencia', 'especial'].includes(p.efecto.tipo), `${p.nombre} sin valor en ${o.rareza}`);
      }
    }
  }
  // Probabilidades aproximadas: 60 / 25 / 10 / 4 / 1 %
  assert.ok(Math.abs(cuentas.comun / 5000 - 0.6) < 0.03, JSON.stringify(cuentas));
  assert.ok(Math.abs(cuentas.poco_comun / 5000 - 0.25) < 0.03);
  assert.ok(cuentas.legendaria > 20 && cuentas.legendaria < 90);
});

test('se puede forzar rareza y tipo, y se avisa de combinaciones imposibles', () => {
  const az = azar(3);
  for (let i = 0; i < 50; i++) {
    const o = generarObjeto(az, c, { rareza: 'epica', tipo: 'arma' });
    assert.equal(o.rareza, 'epica');
    assert.equal(baseDe(o, c).tipo, 'arma');
    assert.equal(o.propiedades.length, 2);
  }
  assert.throws(() => generarObjeto(az, c, { rareza: 'comun', tipo: 'accesorio' }), /No hay objetos/);
  assert.throws(() => generarObjeto(az, c, { rareza: 'mitica' }), /Rareza desconocida/);
});

test('sobrecarga: más peso que Fuerza × 5 kg penaliza la iniciativa', () => {
  const j = pj('mediano', 'mago'); // FUE 8−1 = 7 → 35 kg
  for (let i = 0; i < 2; i++) dar(j, 'placas'); // 64 kg
  const f = calcularFicha(j, c);
  assert.equal(f.carga.capacidad, 35);
  assert.ok(f.carga.sobrecargado);
  assert.ok(f.iniciativa.partes.some((p) => p.texto === 'Sobrecarga'));
});

test('el estado rechaza inventarios incoherentes', () => {
  const j = pj('humano', 'guerrero');
  const roto = structuredClone(j);
  roto.equipo.anillo = 'o999';
  assert.match(valido(roto).join(), /Equipo no válido en anillo/);
  const duplicado = structuredClone(j);
  duplicado.inventario.push({ ...duplicado.inventario[0] });
  assert.match(valido(duplicado).join(), /Objeto del inventario no válido/);
});
