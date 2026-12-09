// Servidor local mínimo para probar el juego en el navegador (sin dependencias).
// Uso: node herramientas/servir.mjs [puerto]
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const TIPOS = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.webp': 'image/webp', '.mp3': 'audio/mpeg',
};

export function servir(puerto = 0) {
  const servidor = http.createServer(async (pet, res) => {
    const ruta = decodeURIComponent(new URL(pet.url, 'http://x').pathname);
    const archivo = normalize(join(RAIZ, ruta === '/' ? 'index.html' : ruta));
    if (!archivo.startsWith(RAIZ)) { res.writeHead(403).end(); return; }
    try {
      const contenido = await readFile(archivo);
      res.writeHead(200, { 'Content-Type': TIPOS[extname(archivo)] ?? 'application/octet-stream' }).end(contenido);
    } catch {
      res.writeHead(404).end('No encontrado');
    }
  });
  return new Promise((ok) => servidor.listen(puerto, '127.0.0.1', () => ok(servidor)));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const s = await servir(Number(process.argv[2] ?? 8080));
  console.log(`Sirviendo en http://127.0.0.1:${s.address().port}`);
}
