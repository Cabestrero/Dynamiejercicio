// Abre el juego en Chromium, lo usa como un jugador y comprueba que todo responde.
// Uso: node herramientas/probar-navegador.mjs [carpeta-de-capturas]
import { createRequire } from 'node:module';
import { servir } from './servir.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const capturas = process.argv[2];

// Imitación de window.claude con la forma documentada de db, user y downloads
// (documentos en memoria de la pestaña, persistidos en sessionStorage para sobrevivir a recargas).
const SIMULADOR_NUBE = `(() => {
  const guardar = (m) => sessionStorage.setItem('__nube', JSON.stringify([...m]));
  const docs = new Map(JSON.parse(sessionStorage.getItem('__nube') || '[]'));
  const segs = (r) => r.split('/');
  const snap = (id, d) => ({ id, exists: d !== undefined, data: () => (d === undefined ? undefined : Object.freeze(JSON.parse(JSON.stringify(d)))), metadata: { fromCache: false, hasPendingWrites: false } });
  const espera = () => new Promise((ok) => setTimeout(ok, 5));
  const db = {
    doc(ruta) {
      if (segs(ruta).length % 2) throw new TypeError('ruta de documento impar');
      return {
        id: segs(ruta).pop(), path: ruta,
        async get() { await espera(); return snap(segs(ruta).pop(), docs.get(ruta)); },
        async set(d) {
          await espera();
          if (new TextEncoder().encode(JSON.stringify(d)).length > 256 * 1024) throw { code: 'invalid_argument', message: 'demasiado grande' };
          docs.set(ruta, JSON.parse(JSON.stringify(d))); guardar(docs);
        },
        async delete() { await espera(); docs.delete(ruta); guardar(docs); },
      };
    },
    collection(ruta) {
      if (segs(ruta).length % 2 === 0) throw new TypeError('ruta de colección par');
      return {
        path: ruta,
        async get() {
          await espera();
          const n = segs(ruta).length + 1;
          const lista = [...docs].filter(([k]) => k.startsWith(ruta + '/') && segs(k).length === n).map(([k, d]) => snap(segs(k).pop(), d));
          return { docs: lista, size: lista.length, empty: !lista.length };
        },
      };
    },
  };
  const user = { id: async () => 'usuario-prueba', isOwner: async () => true };
  window.claude = { use: async (nombre) => ({ db, user })[nombre] ?? null };
})();`;
const fallos = [];
const comprobar = (condicion, texto) => { console.log(`${condicion ? '✓' : '✗'} ${texto}`); if (!condicion) fallos.push(texto); };

const servidor = await servir();
const url = `http://127.0.0.1:${servidor.address().port}/`;
const navegador = await chromium.launch();

try {
  const pagina = await navegador.newPage({ viewport: { width: 1280, height: 900 } });
  const erroresConsola = [];
  pagina.on('console', (m) => { if (m.type() === 'error' && !/fonts\.(googleapis|gstatic)/.test(m.text())) erroresConsola.push(m.text()); });
  pagina.on('pageerror', (e) => erroresConsola.push(e.message));
  await pagina.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ status: 200, contentType: 'text/css', body: '' })); // sin red externa en pruebas

  await pagina.goto(url);
  await pagina.waitForSelector('#app[data-listo=si]', { timeout: 10000 });
  const resumen = await pagina.textContent('#resumen-comprobaciones');
  comprobar(/han pasado/.test(resumen), `Comprobaciones: ${resumen}`);
  comprobar(await pagina.locator('.checks li[data-estado=mal]').count() === 0, 'Ninguna comprobación en rojo');

  const huella1 = await pagina.textContent('#huella');
  await pagina.click('[data-dado=d20]');
  await pagina.fill('#expresion', '3d6+2');
  await pagina.click('#f-dados button[type=submit]');
  const ultima = await pagina.textContent('.tiradas li:first-child');
  comprobar(/3d6\+2/.test(ultima), `Tirada libre mostrada: ${ultima.trim()}`);
  comprobar(await pagina.locator('.tiradas li').count() === 2, 'Hay dos tiradas en el historial');

  await pagina.click('[data-horas="24"]');
  await pagina.click('[data-horas="1"]');
  comprobar(/Día 2, 09:00/.test(await pagina.textContent('#dato-momento')), 'El tiempo avanza: día 2, 09:00');
  comprobar(await pagina.textContent('#dato-cambios') === '4', 'Se contaron 4 cambios');

  await pagina.fill('#expresion', 'tres dados');
  await pagina.click('#f-dados button[type=submit]');
  comprobar((await pagina.textContent('#error-dados')).length > 0, 'Una expresión mala muestra un error y no rompe nada');

  await pagina.fill('#semilla-entrada', 'Ceniza');
  await pagina.click('#f-semilla button[type=submit]');
  const huellaCeniza = await pagina.textContent('#huella');
  await pagina.click('[data-dado=d20]');
  await pagina.fill('#semilla-entrada', 'Ceniza');
  await pagina.click('#f-semilla button[type=submit]');
  comprobar(await pagina.textContent('#huella') === huellaCeniza, `Misma semilla, misma huella: ${huellaCeniza}`);
  comprobar(huellaCeniza !== huella1, 'Otra semilla da otra huella');
  comprobar(/Día 1, 08:00/.test(await pagina.textContent('#dato-momento')), 'La nueva partida empieza en el día 1');

  const crudo = JSON.parse(await pagina.textContent('#crudo'));
  comprobar(crudo.version === 1 && crudo.semilla > 0, 'El estado en bruto es JSON válido');
  comprobar(await pagina.locator('.registro li').count() >= 5, 'El registro de eventos recoge la actividad');
  comprobar((await pagina.textContent('#avisos')).trim() === '', 'Sin avisos de error en pantalla');
  comprobar(erroresConsola.length === 0, `Sin errores en consola${erroresConsola.length ? ': ' + erroresConsola.join(' | ') : ''}`);

  // ── Guardado (etapa 1) ──────────────────────────────────────
  for (const modo of ['navegador', 'nube']) {
    const ctx = await navegador.newContext({ viewport: { width: 1280, height: 900 } });
    if (modo === 'nube') await ctx.addInitScript(SIMULADOR_NUBE);
    const p = await ctx.newPage();
    p.on('pageerror', (e) => erroresConsola.push(`[${modo}] ${e.message}`));
    await p.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
    await p.goto(url);
    await p.waitForSelector('#p-guardado[data-almacen]', { timeout: 15000 });
    comprobar(await p.getAttribute('#p-guardado', 'data-almacen') === modo, `[${modo}] almacén elegido: ${modo}`);
    await p.waitForSelector('#ranuras li');

    // Nueva partida → el autoguardado se activa y guarda
    await p.fill('#semilla-entrada', 'Vael');
    await p.click('#f-semilla button[type=submit]');
    await p.click('[data-horas="24"]');
    await p.waitForSelector('#auto-situacion[data-situacion="al día"]', { timeout: 10000 });
    comprobar(/Vael · Día 2/.test(await p.textContent('[data-ranura=auto] p')), `[${modo}] autoguardado de «Vael» en día 2`);

    // Guardar en ranura 1, seguir jugando y volver a cargar
    await p.click('[data-ranura=r1] button:has-text("Guardar aquí")');
    await p.waitForSelector('#mensaje-guardado.bien');
    const guardado = await p.textContent('#crudo');
    await p.click('[data-dado=d20]');
    await p.click('[data-horas="1"]');
    await p.click('[data-ranura=r1] button:has-text("Cargar")');
    await p.waitForFunction(() => /Cargada/.test(document.getElementById('mensaje-guardado').textContent));
    comprobar(await p.textContent('#crudo') === guardado, `[${modo}] cargar la ranura 1 devuelve exactamente lo guardado`);

    // Recargar la página: la partida sigue ahí
    await p.click('[data-horas="1"]');
    await p.waitForSelector('#auto-situacion[data-situacion="al día"]', { timeout: 10000 });
    const antesDeRecargar = JSON.parse(await p.textContent('#crudo'));
    await p.reload();
    await p.waitForSelector('#p-guardado[data-almacen]', { timeout: 15000 });
    await p.waitForFunction(() => /autoguardado/.test(document.getElementById('mensaje-guardado').textContent));
    comprobar(await p.textContent('#dato-nombre') === 'La caída de los dioses', `[${modo}] al abrir no se carga ni se pisa nada solo`);
    await p.click('[data-ranura=auto] button:has-text("Cargar")');
    await p.waitForFunction(() => /Cargada/.test(document.getElementById('mensaje-guardado').textContent));
    comprobar(JSON.stringify(JSON.parse(await p.textContent('#crudo'))) === JSON.stringify(antesDeRecargar),
      `[${modo}] tras recargar, «Continuar» recupera la partida exacta (día ${antesDeRecargar.tiempo.dia}, ${antesDeRecargar.tiempo.hora}:00)`);

    // Exportar (sin descargas → texto), otra partida, importar el texto
    await p.click('#exportar');
    await p.waitForFunction(() => document.getElementById('texto-partida').value.length > 50);
    const exportado = await p.inputValue('#texto-partida');
    await p.fill('#semilla-entrada', 'Otra');
    await p.click('#f-semilla button[type=submit]');
    await p.fill('#texto-partida', exportado);
    await p.click('#cargar-texto');
    await p.waitForFunction(() => /Importada/.test(document.getElementById('mensaje-guardado').textContent));
    comprobar(await p.textContent('#dato-nombre') === 'Vael', `[${modo}] importar el texto exportado recupera «Vael»`);

    // Importar como archivo, y un archivo que no es partida
    await p.setInputFiles('#importar', { name: 'partida.json', mimeType: 'application/json', buffer: Buffer.from(exportado) });
    await p.waitForFunction(() => /Importada .*partida\.json|Importada/.test(document.getElementById('mensaje-guardado').textContent));
    await p.setInputFiles('#importar', { name: 'malo.json', mimeType: 'application/json', buffer: Buffer.from('{"a":1}') });
    await p.waitForSelector('#mensaje-guardado.mal');
    comprobar(/no es una partida/.test(await p.textContent('#mensaje-guardado')), `[${modo}] un archivo ajeno se rechaza con un mensaje claro`);

    // Borrar con doble confirmación
    await p.waitForSelector('#auto-situacion[data-situacion="al día"]', { timeout: 10000 });
    await p.waitForSelector('[data-ranura=r1] button:has-text("Borrar")');
    const borrar = p.locator('[data-ranura=r1] .botones button').last(); // por posición: su texto cambia al confirmar
    await borrar.click();
    comprobar(/Seguro/.test(await borrar.textContent()), `[${modo}] borrar pide confirmación`);
    await borrar.click();
    await p.waitForFunction(() => /borrada/.test(document.getElementById('mensaje-guardado').textContent));
    comprobar(await p.textContent('[data-ranura=r1] p') === 'Vacía', `[${modo}] la ranura 1 queda vacía`);
    comprobar((await p.textContent('#avisos')).trim() === '', `[${modo}] sin avisos de error en pantalla`);

    if (capturas && modo === 'nube') await p.screenshot({ path: `${capturas}/guardado.png`, fullPage: true });
    await ctx.close();
  }

  if (capturas) {
    await pagina.click('[data-dado=d20]');
    await pagina.screenshot({ path: `${capturas}/escritorio.png`, fullPage: true });
    const movil = await navegador.newPage({ viewport: { width: 375, height: 800 } });
    await movil.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
    await movil.goto(url);
    await movil.waitForSelector('#app[data-listo=si]');
    const ancho = await movil.evaluate(() => document.documentElement.scrollWidth);
    comprobar(ancho <= 375, `En móvil no hay desbordamiento horizontal (${ancho}px)`);
    await movil.screenshot({ path: `${capturas}/movil.png`, fullPage: true });
  }
} finally {
  await navegador.close();
  servidor.close();
}

console.log(fallos.length ? `\n${fallos.length} comprobaciones fallidas` : '\nTodo correcto en el navegador');
process.exit(fallos.length ? 1 : 0);
