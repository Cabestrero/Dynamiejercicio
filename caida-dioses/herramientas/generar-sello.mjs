// Copia el sello del juego (codigo/interfaz/dibujos.js) dentro de index.html,
// para que se vea en la pantalla de carga antes de que arranque el código.
// Uso: node herramientas/generar-sello.mjs
import { readFile, writeFile } from 'node:fs/promises';
import { selloParaHtml } from '../codigo/interfaz/dibujos.js';

const ruta = new URL('../index.html', import.meta.url);
const html = await readFile(ruta, 'utf8');
const nuevo = html.replace(/<!-- sello:inicio -->[\s\S]*?<!-- sello:fin -->/, `<!-- sello:inicio -->${selloParaHtml()}<!-- sello:fin -->`);
if (nuevo === html) console.log('index.html ya estaba al día');
else { await writeFile(ruta, nuevo); console.log('Sello actualizado en index.html'); }
