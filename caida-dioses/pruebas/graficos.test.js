import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { cargarCatalogo, validarCatalogo } from '../codigo/datos/catalogo.js';
import { dibujoAvatar, dibujoIcono, dibujoLogo, claveIcono, aTexto, ICONOS, selloParaHtml } from '../codigo/interfaz/dibujos.js';

const leer = async (n) => JSON.parse(await readFile(new URL(`../datos/${n}.json`, import.meta.url), 'utf8'));
const c = await cargarCatalogo(leer);
const g = c.graficos;
const roto = /undefined|NaN|null|\[object/;

test('los datos de gráficos son válidos', () => {
  assert.deepEqual(validarCatalogo(c), []);
});

test('hay avatar para las 48 combinaciones de raza y clase', () => {
  let n = 0;
  for (const r of c.ordenRazas) {
    for (const k of c.ordenClases) {
      const svg = aTexto(dibujoAvatar(g.razas[r], g.clases[k], `${r}-${k}`));
      assert.ok(svg.startsWith('<svg'), `${r} ${k}`);
      assert.doesNotMatch(svg, roto, `${r} ${k}`);
      n++;
    }
  }
  assert.equal(n, 48);
});

test('cada objeto del juego tiene un icono dibujado', () => {
  for (const [id, base] of Object.entries(c.objetos)) {
    const clave = claveIcono(id, base, g);
    assert.ok(ICONOS[clave], `${id} → ${clave}`);
    const svg = aTexto(dibujoIcono(clave, { liquido: g.liquidos[id] }));
    assert.doesNotMatch(svg, roto, id);
  }
  assert.match(aTexto(dibujoIcono('pocion', { liquido: '#123456' })), /#123456/, 'la poción usa el color de su líquido');
});

test('el sello de index.html está al día con el dibujo', async () => {
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  assert.ok(html.includes(selloParaHtml()), 'ejecuta: node herramientas/generar-sello.mjs');
  assert.doesNotMatch(aTexto(dibujoLogo()), roto);
});
