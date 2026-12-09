// ─────────────────────────────────────────────────────────────
// REVISIÓN DE LO QUE ESCRIBE LA IA
// Nada de lo que devuelve la IA se usa tal cual: se limpia de formato,
// se recorta a un tamaño máximo y se descarta si no parece narración.
// En pantalla se muestra siempre como texto, nunca como código HTML.
// ─────────────────────────────────────────────────────────────

import { MAX_NARRACION } from '../sistemas/relato.js';

/** Devuelve la narración limpia, o null si no sirve. */
export function limpiarNarracion(texto, maximo = MAX_NARRACION, minimo = 20) {
  if (typeof texto !== 'string') return null;
  let t = texto.replace(/\r/g, '');
  t = t.replace(/```[\s\S]*?```/g, ' ');                   // bloques de código
  t = t.replace(/<[^>]*>/g, ' ');                           // etiquetas HTML
  t = t.replace(/^\s{0,3}#{1,6}\s+.*$/gm, '');              // títulos markdown
  t = t.replace(/^\s*(?:[-*•]|\d+[.)])\s+/gm, '');          // viñetas de lista
  t = t.replace(/(\*\*|__|\*|_|`)/g, '');                   // negritas, cursivas, código
  t = t.split(/\n\s*\n/).map((p) => p.replace(/\s+/g, ' ').trim()).filter(Boolean).slice(0, 3).join('\n\n');
  t = t.replace(/^["«“'](.*)["»”']$/s, '$1').trim();        // comillas alrededor de todo
  if (t.length > maximo) {
    const corte = t.slice(0, maximo);
    const fin = Math.max(corte.lastIndexOf('. '), corte.lastIndexOf('.\n'), corte.lastIndexOf('! '), corte.lastIndexOf('? '));
    t = fin > maximo * 0.5 ? corte.slice(0, fin + 1) : `${corte.trimEnd()}…`;
  }
  return t.length >= minimo ? t : null;
}
