// Abre el juego en Chromium, lo usa como un jugador y comprueba que todo responde.
// Uso: node herramientas/probar-navegador.mjs [carpeta-de-capturas]
import { createRequire } from 'node:module';
import { servir } from './servir.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const capturas = process.argv[2];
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
