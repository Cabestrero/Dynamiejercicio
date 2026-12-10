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
  // Claude simulado: interpreta, responde como personaje o narra (en dos trozos) y apunta lo que se le pidió.
  const sample = async (input, op = {}) => {
    const s = String(input);
    (window.__prompts ||= []).push(s);
    await new Promise((ok) => setTimeout(ok, 40));
    if (/LO QUE QUIERE HACER EL JUGADOR/.test(s)) {
      const pedido = s.split('LO QUE QUIERE HACER EL JUGADOR').pop();
      if (/trepo/i.test(pedido)) return { text: JSON.stringify({ accion: 'intentar', intento: 'trepar al campanario', atributo: 'des', dificultad: 'normal', premio: 'nada', riesgo: 'nada' }), truncated: false };
      const accion = /guardia/.test(pedido) ? 'hablar:guardia' : 'otro';
      return { text: JSON.stringify({ accion }), truncated: false };
    }
    if (/Eres el CRONISTA/.test(s)) return { text: 'TÍTULO: Capítulo de prueba\\nRecorriste los caminos y volviste con historias que contar.', truncated: false };
    if (/INTÉRPRETE/.test(s)) return { text: JSON.stringify({ intencion: 'rumor', tono: 'amable' }), truncated: false };
    const t = /PERSONAJE QUE HABLA/.test(s)
      ? 'Respuesta de prueba: dicen que el camino del norte no es seguro.'
      : 'Narración de prueba: la niebla se abre ante ti y el camino sigue hacia el norte.'
        + (/SUGERENCIAS:/.test(s) ? '\\nSUGERENCIAS: ' + (/\\n- ([a-z_]+(?::[a-z_]+)?): /.exec(s)?.[1] ?? 'buscar') + '=Probar suerte aquí | volar=Echar a volar' : '');
    op.onText?.({ text: t.slice(0, 25), delta: t.slice(0, 25) });
    await new Promise((ok) => setTimeout(ok, 40));
    op.onText?.({ text: t, delta: t.slice(25) });
    return { text: t, truncated: false, modelTierApplied: 'quick' };
  };
  window.claude = { use: async (nombre) => ({ db, user, sample })[nombre] ?? null };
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

  await pagina.goto(url + '#taller');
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
  comprobar(crudo.version === 9 && crudo.semilla > 0, 'El estado en bruto es JSON válido');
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
    await p.goto(url + '#taller');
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

  // ── Personaje (etapa 2) ─────────────────────────────────────
  {
    const ctx = await navegador.newContext({ viewport: { width: 1280, height: 900 } });
    await ctx.addInitScript(SIMULADOR_NUBE);
    const p = await ctx.newPage();
    p.on('pageerror', (e) => erroresConsola.push(`[personaje] ${e.message}`));
    await p.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
    await p.goto(url);
    await p.waitForSelector('#nueva-partida', { timeout: 15000 });
    comprobar(await p.isVisible('#personaje') && !(await p.isVisible('#app')), '[personaje] la vista por defecto es Personaje');
    if (capturas) await p.screenshot({ path: `${capturas}/carga.png` });
    await p.waitForSelector('#pantalla-carga', { state: 'hidden', timeout: 8000 });
    comprobar(true, '[carga] la pantalla de carga se retira sola cuando el juego está listo');
    comprobar(await p.locator('.emblema use').count() === 1 && await p.locator('#sello').count() === 1, '[carga] la cabecera muestra el sello del juego');
    comprobar(await p.locator('#continuar').count() === 0, '[personaje] sin partidas guardadas no se ofrece Continuar');

    await p.click('#nueva-partida');
    await p.waitForSelector('.tarjeta[data-id=elfo]');
    comprobar(await p.isDisabled('#paso-siguiente'), '[personaje] no se avanza sin elegir raza');
    await p.click('.tarjeta[data-id=elfo]');
    comprobar(/Memoria antigua/.test(await p.textContent('.explicacion')), '[personaje] elegir raza muestra su trasfondo y rasgos');
    await p.click('#paso-siguiente');
    await p.click('.tarjeta[data-id=mago]');
    comprobar(/Elfo · Mago · nivel 1/.test(await p.textContent('.vista-previa')), '[personaje] la vista previa se construye en vivo');
    comprobar(await p.locator('.tarjeta svg.avatar').count() === 8, '[gráficos] cada clase se elige viendo su avatar');
    comprobar(await p.locator('.vista-previa svg.avatar').count() === 1, '[gráficos] la vista previa muestra el avatar elegido');
    await p.click('#paso-siguiente');

    comprobar(await p.textContent('#puntos-restantes') === '27', '[personaje] empiezan 27 puntos por repartir');
    for (let i = 0; i < 3; i++) await p.click('tr[data-atributo=int] .mas');
    comprobar(await p.textContent('#puntos-restantes') === '24', '[personaje] subir Inteligencia a 11 cuesta 3 puntos');
    comprobar(await p.textContent('tr[data-atributo=int] .final') === '12', '[personaje] 11 + 1 de elfo = 12');
    comprobar(await p.isDisabled('tr[data-atributo=fue] .menos'), '[personaje] no se puede bajar de 8');
    await p.click('#reparto-sugerido');
    comprobar(await p.textContent('#puntos-restantes') === '0', '[personaje] el reparto sugerido gasta los 27 puntos');
    comprobar(await p.textContent('tr[data-atributo=int] .final') === '16', '[personaje] Inteligencia final 15 + 1 = 16');
    comprobar(await p.isDisabled('tr[data-atributo=int] .mas'), '[personaje] sin puntos no se puede subir más');
    await p.click('#paso-siguiente');

    await p.click('#crear-personaje');
    comprobar(/nombre/.test(await p.textContent('#error-creacion')), '[personaje] sin nombre no se crea y se explica por qué');
    await p.fill('#nombre-personaje', 'Ithil <b>Valar</b>');
    await p.click('#crear-personaje');
    comprobar(/letras/.test(await p.textContent('#error-creacion')), '[personaje] un nombre con símbolos se rechaza');
    await p.fill('#nombre-personaje', "Ithil d'Aren");
    await p.click('#crear-personaje');
    await p.waitForSelector('.ficha-cabecera h3');
    comprobar(await p.textContent('.ficha-cabecera h3') === "Ithil d'Aren", '[personaje] ficha creada con su nombre');
    comprobar(/Elfo, mago/.test(await p.getAttribute('.ficha-cabecera svg.avatar', 'aria-label')), '[gráficos] la ficha muestra el avatar del elfo mago');
    // Elfo mago: CON 14−1=13 (+1) → 6+1 = 7 PV; DES 13+2=15 (+2) → defensa 12; iniciativa +2 +1 Sentidos agudos
    comprobar(/13 \/ 13/.test(await p.textContent('.vida-texto')), '[personaje] vida 13/13 (d6 + 1 de Constitución + 6 de aguante de héroe)');
    comprobar(/^Defensa12/.test(await p.textContent('[data-cifra=defensa]')), '[personaje] defensa 12 (10 + 2 de Destreza)');
    comprobar(/\+3/.test(await p.textContent('[data-cifra=iniciativa] .cifra-valor')), '[personaje] iniciativa +3 (Destreza + Sentidos agudos)');
    comprobar(/\+5/.test(await p.textContent('[data-cifra=poder] .cifra-valor')), '[personaje] poder mágico +5 (competencia + Inteligencia)');
    comprobar(/Sentidos agudos/.test(await p.textContent('[data-cifra=iniciativa] .desglose')), '[personaje] cada valor muestra su desglose');

    await p.waitForFunction(() => /al día/.test(document.getElementById('auto-situacion').textContent), null, { timeout: 10000 });
    if (capturas) await p.screenshot({ path: `${capturas}/ficha.png`, fullPage: true });
    await p.reload();
    await p.waitForSelector('#continuar', { timeout: 15000 });
    comprobar(/Ithil d'Aren/.test(await p.textContent('#continuar')), '[personaje] tras recargar se ofrece «Continuar: Ithil d\'Aren»');
    await p.click('#continuar');
    await p.waitForSelector('.ficha-cabecera h3');
    comprobar(/Elfo · Mago/.test(await p.textContent('.ficha-cabecera p')), '[personaje] continuar recupera el personaje');

    // ── Inventario (etapa 3) ──
    comprobar(/Bastón/.test(await p.textContent('[data-cifra=arma]')), '[inventario] el mago empieza con el bastón en la mano');
    comprobar(/1d8/.test(await p.textContent('[data-cifra=arma] .cifra-valor')), '[inventario] bastón versátil a dos manos: 1d8');
    await p.click('[data-ir=inventario]');
    await p.waitForSelector('.inventario');
    comprobar(await p.textContent('[data-dato=oro] dd') === '15', '[inventario] oro inicial del mago: 15');
    comprobar(/Bastón/.test(await p.textContent('[data-ranura=armaPrincipal]')), '[inventario] bastón en la mano principal');
    comprobar(await p.locator('.lista-objetos .icono-objeto svg').count() >= 3, '[gráficos] los objetos de la mochila llevan icono');
    comprobar(await p.locator('#recibir-equipo').count() === 0, '[inventario] un personaje nuevo ya trae su equipo');
    await p.click('.herramientas summary');
    await p.selectOption('#prueba-rareza', 'legendaria');
    await p.selectOption('#prueba-tipo', 'arma');
    await p.click('#generar-objeto');
    await p.waitForFunction(() => /Recibes/.test(document.getElementById('mensaje-inventario').textContent));
    comprobar(await p.locator('.detalle h3 .rareza-legendaria').count() === 1, '[inventario] el objeto legendario se muestra en su color');
    comprobar((await p.textContent('.detalle .historia')).length > 40, '[inventario] la reliquia trae su historia');
    comprobar(await p.locator('.detalle .comparacion').count() === 1, '[inventario] se compara la ficha antes y después');
    await p.click('#accion-equipar');
    await p.waitForFunction(() => /equipado/.test(document.getElementById('mensaje-inventario').textContent));
    comprobar(await p.locator('[data-ranura=armaPrincipal] .rareza-legendaria').count() === 1, '[inventario] la reliquia queda en la mano principal');
    await p.selectOption('#prueba-rareza', 'comun');
    await p.selectOption('#prueba-tipo', 'armadura');
    await p.click('#generar-objeto');
    await p.waitForSelector('.detalle .nota.aviso');
    comprobar(await p.isDisabled('#accion-equipar'), '[inventario] un mago no puede ponerse armadura');
    comprobar(/no sabe llevar/.test(await p.textContent('.detalle .nota.aviso')), '[inventario] y se explica por qué');
    await p.click('#recibir-dano');
    await p.waitForFunction(() => /8 \/ 13/.test(document.querySelector('[data-dato=pv] dd').textContent));
    await p.selectOption('#prueba-rareza', 'rara');
    await p.selectOption('#prueba-tipo', 'consumible');
    await p.click('#generar-objeto');
    await p.click('#accion-usar');
    await p.waitForFunction(() => /recuperas/.test(document.getElementById('mensaje-inventario').textContent));
    comprobar(await p.textContent('[data-dato=pv] dd') === '13 / 13', '[inventario] la poción mayor cura hasta el máximo');
    comprobar(await p.locator('button.objeto').count() === 7, '[inventario] la poción usada desaparece: quedan 7 objetos');
    await p.click('[data-filtro=armas]');
    comprobar(await p.locator('button.objeto').count() === 3, '[inventario] el filtro Armas muestra 3 armas');
    await p.click('[data-filtro=todo]');
    await p.click('[data-quitar=armaPrincipal]');
    await p.waitForFunction(() => /vacía/.test(document.querySelector('[data-ranura=armaPrincipal]').textContent));
    comprobar(true, '[inventario] quitar deja la ranura vacía');
    comprobar(/\+1 · 1$/.test((await p.textContent('[data-dato=ataque] dd')).trim()), `[inventario] sin arma: puñetazo de 1 (${await p.textContent('[data-dato=ataque] dd')})`);
    comprobar(!/null|undefined|NaN/.test(await p.textContent('#inventario')), '[inventario] no aparece «null» ni «undefined» en pantalla');
    if (capturas) await p.screenshot({ path: `${capturas}/inventario.png`, fullPage: true });
    comprobar((await p.textContent('#avisos')).trim() === '', '[inventario] sin avisos de error en pantalla');
    await p.click('[data-ir=personaje]');
    await p.waitForSelector('.acciones-ficha button');
    comprobar(!/null|undefined|NaN/.test(await p.textContent('#personaje')), '[personaje] la ficha sin arma no muestra «null»');

    // ── Mapa (etapa 5) ──
    // Si algo sale al paso, se juega el combate y se vuelve al mapa.
    const resolverCombate = async () => {
      if (!(await p.evaluate(() => location.hash === '#combate'))) return false;
      await p.waitForSelector('.campo');
      for (let i = 0; i < 120 && !(await p.locator('#resultado-combate').count()); i++) {
        const rayo = p.locator('button[data-accion=habilidad][data-id=rayo_escarcha]:not([disabled])');
        const fin = p.locator('button[data-accion=fin_turno]');
        if (await rayo.count()) await rayo.click(); else if (await fin.count()) await fin.click();
        await p.waitForTimeout(20);
      }
      await p.click('#cerrar-combate');
      await p.waitForSelector('#mapa-svg');
      return true;
    };
    await p.click('[data-ir=mapa]');
    await p.waitForSelector('#mapa-svg');
    comprobar(/Valdris/.test(await p.textContent('.mapa-cabecera h2')), '[mapa] el viaje empieza en Valdris');
    comprobar(await p.locator('#mapa-svg polygon').count() === 26 * 18, '[mapa] el continente tiene 26 × 18 casillas');
    const niebla = await p.locator('#mapa-svg polygon.niebla').count();
    comprobar(niebla > 300, `[mapa] casi todo está bajo la niebla al empezar (${niebla})`);
    comprobar(await p.locator('#posada').count() === 1, '[mapa] el elfo empieza en un sitio con posada');
    comprobar(await p.locator('[data-lugar]').count() >= 1, '[mapa] la lista muestra los lugares conocidos');
    const lugarInicio = await p.getAttribute('[data-lugar]', 'data-lugar');
    const momento0 = await p.textContent('[data-dato=momento]');
    await p.click('.rumbo:not([disabled])');
    await p.waitForFunction(() => location.hash === '#combate' || /Avanzas/.test(document.getElementById('mensaje-mapa')?.textContent ?? ''));
    if (await resolverCombate()) comprobar(true, '[mapa] un encuentro en el camino lleva al combate y vuelve al mapa');
    comprobar(await p.textContent('[data-dato=momento]') !== momento0, '[mapa] moverse hace pasar el tiempo');
    const niebla2 = await p.locator('#mapa-svg polygon.niebla').count();
    comprobar(niebla2 < niebla, `[mapa] moverse descubre terreno (${niebla} → ${niebla2})`);
    await p.click(`[data-lugar="${lugarInicio}"]`);
    comprobar(await p.locator('#mapa-svg polygon.elegida').count() === 1, '[mapa] el lugar elegido se marca en el mapa');
    await p.click('#ir');
    await p.waitForFunction(() => location.hash === '#combate' || /Avanzas|Llegas/.test(document.getElementById('mensaje-mapa')?.textContent ?? ''));
    if (await resolverCombate()) { await p.click(`[data-lugar="${lugarInicio}"]`); await p.click('#ir'); }
    await p.waitForSelector('#posada');
    comprobar(true, '[mapa] volver al pueblo de inicio');
    const raciones0 = await p.textContent('[data-dato=raciones]');
    await p.click('[data-comprar=raciones]');
    await p.waitForFunction(() => /Compras/.test(document.getElementById('mensaje-mapa')?.textContent ?? ''));
    comprobar(await p.textContent('[data-dato=raciones]') !== raciones0, `[mapa] comprar raciones en el mercado (${raciones0} → ${await p.textContent('[data-dato=raciones]')})`);
    await p.click('#posada');
    await p.waitForFunction(() => /posada/.test(document.getElementById('mensaje-mapa')?.textContent ?? ''));
    comprobar(/PV 13 \/ 13/.test(await p.textContent('[data-dato=pv-mapa]')), '[mapa] dormir en la posada deja la vida completa');
    if (capturas) await p.screenshot({ path: `${capturas}/mapa.png`, fullPage: true });
    await p.click('#ver-todo');
    comprobar(await p.locator('#mapa-svg.todo').count() === 1, '[mapa] se puede ver el continente entero');
    if (capturas) await p.screenshot({ path: `${capturas}/mapa-todo.png` });
    await p.click('#ver-todo');
    comprobar(!/null|undefined|NaN/.test(await p.textContent('#mapa')), '[mapa] no aparece «null» en pantalla');

    // ── Relato (etapa 6) ──
    comprobar(!(await p.isVisible('#relato')), '[relato] el mapa ya no lleva el relato: está en Aventura');
    await p.click('[data-ir=aventura]');
    await p.waitForSelector('#relato:not([hidden])');
    comprobar(await p.isVisible('#barra-estado') && /PV/.test(await p.textContent('#barra-estado')), '[aventura] la barra de estado muestra vida, oro y lugar');
    comprobar(await p.locator('#barra-estado svg.avatar').count() === 1, '[gráficos] la barra de estado lleva el avatar del personaje');
    comprobar(await p.isVisible('#relato'), '[relato] el relato se ve en la pestaña Aventura');
    await p.waitForFunction(() => document.getElementById('escena-actual')?.dataset.autor === 'Claude', null, { timeout: 5000 });
    comprobar(/Narración de prueba/.test(await p.textContent('#escena-actual')), '[relato] Claude narra la última escena');
    comprobar(/Claude/.test(await p.textContent('#estado-narrador')), '[relato] el narrador indica que es Claude');
    comprobar(!/\bnull\b|undefined/.test(await p.textContent('#relato')), '[relato] sin textos "null" ni "undefined"');
    comprobar(await p.locator('#diario li').count() >= 1, '[relato] las escenas anteriores quedan en el diario');
    const prompts = await p.evaluate(() => window.__prompts ?? []);
    comprobar(prompts.length >= 1 && prompts.every((x) => /HECHOS DE ESTA ESCENA/.test(x) && /Ithil/.test(x) && !/undefined/.test(x)), `[relato] se pidieron ${prompts.length} narraciones con su contexto`);
    await p.selectOption('#modo-narrador', 'no');
    await p.click('[data-ir=mapa]');
    await p.click('#posada');
    await p.click('[data-ir=aventura]');
    await p.waitForFunction(() => document.getElementById('escena-actual')?.dataset.autor === 'plantillas');
    comprobar(/noche|Duermes/.test(await p.textContent('#escena-actual')), '[relato] sin IA, la escena se narra con plantillas');
    comprobar(prompts.length === (await p.evaluate(() => window.__prompts.length)), '[relato] sin IA no se consulta a Claude');
    comprobar(await p.locator('#narrar').count() === 0, '[relato] sin IA no se ofrece narrar con Claude');
    await p.selectOption('#modo-narrador', 'auto');
    await p.click('#narrar');
    await p.waitForFunction(() => document.getElementById('escena-actual')?.dataset.autor === 'Claude');
    comprobar(true, '[relato] «Narrar con Claude» narra la escena a petición');
    if (capturas) await p.screenshot({ path: `${capturas}/relato.png` });

    // ── Gente y conversaciones (etapa 7) ──
    comprobar(await p.isVisible('#conversacion'), '[gente] en el pueblo hay gente con quien hablar');
    comprobar(await p.locator('#lista-gente li').count() === 3, '[gente] en un pueblo: posada, mercado y guardia');
    await p.click('[data-hablar=posadero]');
    await p.waitForSelector('#conversacion-activa');
    await p.waitForFunction(() => document.querySelector('#charla .charla-pnj')?.dataset.autor === 'Claude', null, { timeout: 5000 });
    comprobar(/Respuesta de prueba/.test(await p.textContent('#charla')), '[gente] Claude da voz al saludo');
    const antesCharla = await p.evaluate(() => window.__prompts.length);
    await p.fill('#mensaje-charla', '¿Sabes de algún lugar interesante por aquí?');
    await p.press('#mensaje-charla', 'Enter');
    await p.waitForFunction(() => document.querySelectorAll('#charla .charla-pnj[data-autor=Claude]').length >= 2, null, { timeout: 5000 });
    comprobar(/lugar interesante/.test(await p.textContent('#charla')), '[gente] lo que escribes aparece en la conversación');
    const encargos = (await p.evaluate(() => window.__prompts)).slice(antesCharla);
    comprobar(encargos.length === 2 && /INTÉRPRETE/.test(encargos[0]) && /RESULTADO/.test(encargos[1]) && /lugar interesante/.test(encargos[0]),
      `[gente] un mensaje = interpretar + responder (${encargos.length} consultas)`);
    comprobar(await p.locator('#charla .charla-sistema').count() >= 1, '[gente] el juego muestra la tirada o el resultado');
    comprobar(await p.inputValue('#mensaje-charla') === '', '[gente] el cuadro de texto se vacía al enviar');
    await p.selectOption('#modo-narrador', 'no');
    await p.waitForFunction(() => document.getElementById('mensaje-charla')?.disabled);
    const antesBotones = await p.evaluate(() => window.__prompts.length);
    const pnjAntes = await p.locator('#charla .charla-pnj').count();
    await p.click('[data-intencion=charlar]');
    await p.waitForFunction((n) => document.querySelectorAll('#charla .charla-pnj').length > n, pnjAntes);
    comprobar(await p.evaluate(() => [...document.querySelectorAll('#charla .charla-pnj')].at(-1).dataset.autor) === 'plantillas'
      && antesBotones === (await p.evaluate(() => window.__prompts.length)), '[gente] sin IA, los botones funcionan y responde la plantilla');
    await p.selectOption('#modo-narrador', 'auto');
    comprobar(!/\bnull\b|undefined|NaN/.test(await p.textContent('#conversacion')), '[gente] sin textos «null» ni «undefined»');
    if (capturas) await p.screenshot({ path: `${capturas}/gente.png` });
    await p.click('[data-intencion=despedirse]');
    await p.waitForSelector('#cerrar-charla');
    await p.click('#cerrar-charla');
    await p.waitForFunction(() => !document.getElementById('conversacion-activa'));
    comprobar(true, '[gente] despedirse y cerrar la conversación');

    // ── Misiones (etapa 8) ──
    comprobar(await p.locator('#mapa-svg .marca-historia').count() === 1, '[misiones] el objetivo de la historia está marcado con ★ en el mapa');
    await p.selectOption('#modo-narrador', 'no');
    let aceptado = false;
    for (const oficio of ['guardia', 'mercader', 'posadero']) {
      await p.click(`[data-hablar=${oficio}]`);
      await p.waitForSelector('[data-intencion=trabajo]:not([disabled])');
      await p.click('[data-intencion=trabajo]');
      await p.waitForFunction(() => /Encargo ofrecido|trabajo|encargo/i.test([...document.querySelectorAll('#charla .charla-sistema, #charla .charla-pnj')].at(-1)?.textContent ?? ''));
      if (await p.locator('[data-intencion=aceptar]').count()) {
        await p.click('[data-intencion=aceptar]');
        await p.waitForFunction(() => /Encargo aceptado/.test(document.getElementById('charla')?.textContent ?? ''));
        aceptado = true;
      }
      await p.click('[data-intencion=despedirse]');
      await p.click('#cerrar-charla');
      if (aceptado) break;
    }
    comprobar(aceptado, '[misiones] pedir trabajo en el pueblo y aceptar un encargo');
    await p.selectOption('#modo-narrador', 'auto');
    await p.click('[data-ir=misiones]');
    await p.waitForSelector('#historia');
    comprobar(/capítulo 1 de 11/.test(await p.textContent('#historia')), '[misiones] la historia empieza en el capítulo 1 de 11');
    comprobar(await p.locator('#encargos [data-encargo]').count() === 1, '[misiones] el encargo aparece en la lista');
    comprobar(/Quedan? \d+ días?|último día/.test(await p.textContent('#encargos')), '[misiones] se ve el plazo');
    comprobar(!/\bnull\b|undefined|NaN/.test(await p.textContent('#misiones')), '[misiones] sin textos «null» ni «undefined»');
    comprobar(!(await p.isVisible('#relato')), '[misiones] el relato no estorba aquí');
    if (capturas) await p.screenshot({ path: `${capturas}/misiones.png`, fullPage: true });
    await p.click('#encargos .peligro');
    await p.click('#encargos .peligro');
    await p.waitForSelector('#hechas');
    comprobar(await p.locator('#encargos [data-encargo]').count() === 0 && /abandonada/.test(await p.textContent('#hechas')), '[misiones] abandonar un encargo');
    await p.click('[data-ir=mapa]');
    await p.waitForSelector('#mapa-svg');

    // ── Aventura y mundo vivo (etapa 9) ──
    await p.click('[data-ir=aventura]');
    await p.waitForSelector('#que-haces:not([hidden]) #sugerencias');
    comprobar(/¿Qué haces\?/.test(await p.textContent('#que-haces')), '[aventura] el panel «¿Qué haces?» se ve en Aventura');
    comprobar(await p.locator('#sugerencias [data-sugerencia]').count() > 0, '[aventura] hay sugerencias de acciones');
    await p.click('#narrar');
    await p.waitForSelector('#sugerencias[data-autor=Claude]');
    const sugClaude = await p.locator('#sugerencias [data-sugerencia]').allTextContents();
    comprobar(sugClaude.length === 1 && sugClaude[0] === 'Probar suerte aquí', '[aventura] Claude propone sugerencias con la narración y las inválidas se descartan');
    comprobar(!/SUGERENCIAS/.test(await p.textContent('#relato')), '[aventura] la línea de sugerencias no aparece en el relato');
    await p.fill('#accion-libre', 'Quiero volar hasta la luna');
    await p.click('#hacer-accion');
    await p.waitForSelector('#resultado-accion.mal');
    comprobar(/no se puede hacer en este mundo/.test(await p.textContent('#resultado-accion')), '[aventura] lo imposible se rechaza con ideas de lo que sí se puede hacer');
    await p.fill('#accion-libre', 'Trepo al campanario para ver el pueblo');
    await p.click('#hacer-accion');
    await p.waitForSelector('#tiradas-accion .tirada-viva');
    const rodaba = await p.evaluate(() => document.documentElement.classList.contains('rodando-aventura')
      && getComputedStyle(document.getElementById('resultado-accion')).visibility === 'hidden');
    comprobar(rodaba, '[dados] al intentar algo, el dado rueda y el resultado espera');
    if (capturas) await p.screenshot({ path: `${capturas}/dado-rodando.png`, clip: { x: 0, y: 200, width: 1280, height: 700 } });
    await p.waitForSelector('#tiradas-accion .dado-rodante.parado', { timeout: 5000 });
    const tirada = await p.evaluate(() => ({
      numero: Number(document.querySelector('#tiradas-accion .dado20-numero').textContent),
      cuenta: document.querySelector('#tiradas-accion .tirada-cuenta b').textContent,
      visible: getComputedStyle(document.getElementById('resultado-accion')).visibility === 'visible',
      texto: document.getElementById('resultado-accion').textContent,
    }));
    comprobar(tirada.visible && String(tirada.numero) === tirada.cuenta && tirada.texto.includes(`d20 (${tirada.numero})`),
      `[dados] el dado se para en el número que sacó el juego (${tirada.numero}) y aparece el resultado`);
    if (capturas) await p.screenshot({ path: `${capturas}/dado.png`, clip: { x: 0, y: 200, width: 1280, height: 700 } });
    await p.fill('#accion-libre', 'Voy a charlar con la guardia del pueblo');
    await p.click('#hacer-accion');
    await p.waitForSelector('#conversacion-activa');
    comprobar(true, '[aventura] escribir una acción libre la interpreta y la ejecuta (hablar con la guardia)');
    comprobar(await p.isVisible('#libro') && /Libro de la campaña/.test(await p.textContent('#libro')), '[memoria] el libro de la campaña se ve junto a la aventura');
    if (capturas) await p.screenshot({ path: `${capturas}/aventura.png`, fullPage: true });
    await p.click('[data-intencion=despedirse]');
    await p.click('#cerrar-charla');
    await p.waitForFunction(() => !document.getElementById('conversacion-activa'));
    await p.selectOption('#modo-narrador', 'no');
    await p.waitForSelector('#accion-libre[disabled]');
    comprobar(await p.locator('#sugerencias [data-sugerencia]').count() > 0, '[aventura] sin IA el cuadro de texto se desactiva y siguen las sugerencias');
    await p.selectOption('#modo-narrador', 'auto');
    comprobar(/Guardia/.test(await p.textContent('#lista-gente')), '[mundo] la gente muestra su facción');
    await p.click('[data-ir=mundo]');
    await p.waitForSelector('#facciones');
    comprobar(await p.locator('#facciones [data-faccion]').count() === 5, '[mundo] se ven las 5 facciones con tu reputación');
    comprobar(await p.locator('#conocidos [data-conocido]').count() >= 1, '[memoria] quien te ha hablado aparece en «Gente que conoces»');
    comprobar(!/\bnull\b|undefined|NaN/.test(await p.textContent('#mundo')), '[mundo] sin textos «null» ni «undefined»');
    comprobar(!(await p.isVisible('#que-haces')), '[aventura] fuera de Aventura el panel no se ve');
    if (capturas) await p.screenshot({ path: `${capturas}/mundo.png`, fullPage: true });
    await p.click('[data-ir=mapa]');
    await p.waitForSelector('#mapa-svg');
    await p.click('[data-ir=inventario]');
    await p.waitForSelector('.inventario');
    comprobar(!(await p.isVisible('#relato')), '[relato] en el inventario no se muestra');
    comprobar(!(await p.isVisible('#conversacion')), '[gente] en el inventario no se muestra');
    await p.click('[data-ir=mapa]');
    comprobar((await p.textContent('#avisos')).trim() === '', '[mapa] sin avisos de error en pantalla');

    // ── Combate (etapa 4) ──
    comprobar(/Rayo de escarcha/.test(await p.textContent('#personaje')), '[combate] la ficha muestra las habilidades del mago');
    comprobar(/0 \/ 100/.test(await p.textContent('[data-dato=experiencia]')), '[combate] la ficha muestra la experiencia: 0 / 100');
    await p.click('[data-ir=combate]');
    await p.click('#practica summary');
    await p.waitForSelector('.encuentros');
    comprobar(await p.locator('.encuentro').count() === 29, '[combate] hay 29 encuentros de entrenamiento');
    comprobar(await p.locator('.habilidades li').count() === 3, '[combate] el mago tiene 3 habilidades');
    comprobar(/descansado/.test(await p.textContent('#nota-descanso')), '[combate] con todo lleno, estás descansado');
    await p.click('[data-luchar=ratas]');
    await p.waitForSelector('.campo');
    comprobar(await p.locator('.zona.cerca button.enemigo').count() === 3, '[combate] las ratas empiezan junto a ti');
    comprobar(await p.locator('[data-ir=combate].en-curso').count() === 1, '[combate] la pestaña avisa de que hay un combate');
    comprobar(/Iniciativa/.test(await p.textContent('#registro-combate')), '[combate] el registro muestra la iniciativa');
    await p.click('[data-ir=inventario]');
    await p.waitForSelector('#aviso-combate');
    comprobar(true, '[combate] en combate el inventario no deja cambiar de equipo');
    await p.click('[data-ir=combate]');
    for (let i = 0; i < 80; i++) {
      if (await p.locator('#resultado-combate').count()) break;
      const rayo = p.locator('button[data-accion=habilidad][data-id=rayo_escarcha]:not([disabled])');
      const fin = p.locator('button[data-accion=fin_turno]');
      if (await rayo.count()) await rayo.click();
      else if (await fin.count()) await fin.click();
      await p.waitForTimeout(20);
    }
    await p.waitForSelector('#resultado-combate', { timeout: 5000 });
    const resultado = await p.textContent('#resultado-combate h3');
    comprobar(/Victoria|Derrota/.test(resultado), `[combate] el combate termina: ${resultado}`);
    comprobar(/Entrenamiento/.test(await p.textContent('#resultado-combate')), '[combate] el entrenamiento no da recompensas');
    comprobar(/vulnerable|resiste|Impactas|Fallas/.test(await p.textContent('#registro-combate')), '[combate] el registro detalla cada tirada');
    comprobar(await p.locator('#registro-combate .dado.d20').count() > 0, '[combate] el registro dibuja los d20 tirados');
    comprobar(await p.locator('#ultima-tirada .dado').count() > 0, '[combate] se ve la última tirada en grande');
    if (capturas) await p.screenshot({ path: `${capturas}/combate.png`, fullPage: true });
    await p.click('#cerrar-combate');
    await p.waitForSelector('.encuentros');
    comprobar(await p.locator('[data-ir=combate].en-curso').count() === 0, '[combate] al cerrar se vuelve a la lista de encuentros');
    comprobar(await p.locator('#descansar').count() === 0, '[combate] en el mapa no se descansa desde aquí');

    // Combate a medias: se guarda y se recupera al volver.
    await p.click('[data-luchar=lobos]');
    await p.waitForSelector('.campo');
    await p.waitForFunction(() => /al día/.test(document.getElementById('auto-situacion').textContent), null, { timeout: 10000 });
    const rondaAntes = await p.textContent('.ronda');
    await p.reload();
    await p.waitForSelector('#combate .inicio a[href="#personaje"]', { timeout: 15000 });
    comprobar(true, '[combate] al abrir en la pestaña Combate sin partida, se ofrece ir a Personaje');
    await p.click('#combate .inicio a[href="#personaje"]');
    await p.waitForSelector('#continuar', { timeout: 15000 });
    await p.click('#continuar');
    await p.click('[data-ir=combate]');
    await p.waitForSelector('.campo');
    comprobar(await p.textContent('.ronda') === rondaAntes, `[combate] un combate a medias se recupera al continuar (${rondaAntes})`);
    for (let i = 0; i < 80 && !(await p.locator('#resultado-combate').count()); i++) {
      const huir = p.locator('button[data-accion=huir]:not([disabled])');
      if (await huir.count()) await huir.click();
      else await p.locator('button[data-accion=fin_turno]').click();
      await p.waitForTimeout(20);
    }
    await p.click('#cerrar-combate');
    await p.waitForSelector('.encuentros', { state: 'attached' });
    comprobar(!/null|undefined|NaN/.test(await p.textContent('#combate')), '[combate] no aparece «null» en pantalla');
    comprobar((await p.textContent('#avisos')).trim() === '', '[combate] sin avisos de error en pantalla');
    await p.click('[data-ir=personaje]');
    await p.waitForSelector('.acciones-ficha button');

    const borrar = p.locator('.acciones-ficha button');
    await borrar.click();
    await borrar.click();
    await p.waitForSelector('.tarjeta[data-id=elfo]');
    comprobar(true, '[personaje] borrar el personaje vuelve a la creación');

    if (capturas) {
      const movil = await ctx.newPage();
      await movil.setViewportSize({ width: 375, height: 800 });
      await movil.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
      await movil.goto(url);
      await movil.waitForSelector('#nueva-partida', { timeout: 15000 }); // pestaña nueva: almacenamiento simulado vacío
      await movil.click('#nueva-partida');
      await movil.click('.tarjeta[data-id=enano]');
      await movil.click('#paso-siguiente');
      await movil.click('.tarjeta[data-id=guerrero]');
      await movil.click('#paso-siguiente');
      await movil.click('#reparto-sugerido');
      const ancho = await movil.evaluate(() => document.documentElement.scrollWidth);
      comprobar(ancho <= 375, `[personaje] reparto en móvil sin desbordar (${ancho}px)`);
      await movil.screenshot({ path: `${capturas}/movil-reparto.png`, fullPage: true });
      await movil.click('#paso-siguiente');
      await movil.fill('#nombre-personaje', 'Brokk');
      await movil.click('#crear-personaje');
      await movil.waitForSelector('.ficha-cabecera h3');
      const ancho2 = await movil.evaluate(() => document.documentElement.scrollWidth);
      comprobar(ancho2 <= 375, `[personaje] ficha en móvil sin desbordar (${ancho2}px)`);
      await movil.screenshot({ path: `${capturas}/movil-ficha.png`, fullPage: true });
      await movil.click('[data-ir=inventario]');
      await movil.waitForSelector('.inventario');
      await movil.click('[data-ranura=armaPrincipal] button.enlace');
      const ancho3 = await movil.evaluate(() => document.documentElement.scrollWidth);
      comprobar(ancho3 <= 375, `[inventario] en móvil sin desbordar (${ancho3}px)`);
      await movil.screenshot({ path: `${capturas}/movil-inventario.png`, fullPage: true });
      await movil.click('[data-ir=mapa]');
      await movil.waitForSelector('#mapa-svg');
      const ancho5 = await movil.evaluate(() => document.documentElement.scrollWidth);
      comprobar(ancho5 <= 375, `[mapa] en móvil sin desbordar (${ancho5}px)`);
      await movil.screenshot({ path: `${capturas}/movil-mapa.png`, fullPage: true });
      await movil.click('[data-ir=aventura]');
      await movil.waitForSelector('#relato:not([hidden])');
      const ancho6 = await movil.evaluate(() => document.documentElement.scrollWidth);
      comprobar(ancho6 <= 375, `[aventura] en móvil sin desbordar (${ancho6}px)`);
      await movil.screenshot({ path: `${capturas}/movil-aventura.png`, fullPage: true });
      await movil.click('[data-ir=combate]');
      await movil.click('#practica summary');
      await movil.click('[data-luchar=lobos]');
      await movil.waitForSelector('.campo');
      const ancho4 = await movil.evaluate(() => document.documentElement.scrollWidth);
      comprobar(ancho4 <= 375, `[combate] en móvil sin desbordar (${ancho4}px)`);
      await movil.screenshot({ path: `${capturas}/movil-combate.png`, fullPage: true });
    }
    await ctx.close();
  }

  if (capturas) {
    await pagina.click('[data-dado=d20]');
    await pagina.screenshot({ path: `${capturas}/escritorio.png`, fullPage: true });
    const movil = await navegador.newPage({ viewport: { width: 375, height: 800 } });
    await movil.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
    await movil.goto(url + '#taller');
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
