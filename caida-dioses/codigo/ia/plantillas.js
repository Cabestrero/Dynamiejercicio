// ─────────────────────────────────────────────────────────────
// NARRACIÓN SIN IA
// Convierte los hechos de una escena en prosa con las plantillas de
// datos/ia/plantillas.json. Es el respaldo del director: funciona
// siempre, sin permisos y sin conexión. No usa el azar de la
// partida (la variante se elige con la escena), así que narrar
// nunca cambia la suerte del jugador.
// ─────────────────────────────────────────────────────────────

function hashTexto(texto) {
  let h = 0x811c9dc5;
  for (const ch of texto) { h ^= ch.codePointAt(0); h = Math.imul(h, 0x01000193); }
  return h >>> 0;
}

function lista(v) {
  if (!Array.isArray(v)) return v;
  if (v.length <= 1) return v.join('');
  return `${v.slice(0, -1).join(', ')} y ${v.at(-1)}`;
}

const presente = (v) => v !== undefined && v !== null && v !== false && v !== '' && v !== 0 && !(Array.isArray(v) && !v.length);

/** Rellena una plantilla con los datos de un hecho. */
export function rellenar(plantilla, datos) {
  // Bloques condicionales [si campo: ...] y [no campo: ...], de dentro hacia fuera.
  let texto = plantilla;
  const bloque = /\[(si|no) (\w+): ((?:[^[\]])*)\]/;
  for (let i = 0; i < 50 && bloque.test(texto); i++) {
    texto = texto.replace(bloque, (_, modo, campo, dentro) => ((modo === 'si') === presente(datos[campo]) ? dentro : ''));
  }
  texto = texto.replace(/\{(\w+)\}/g, (_, campo) => {
    const mayuscula = /^[A-Z]/.test(campo);
    const clave = mayuscula ? campo[0].toLowerCase() + campo.slice(1) : campo;
    const v = lista(datos[clave]);
    const s = v === undefined || v === null ? '' : String(v);
    return mayuscula ? s.charAt(0).toUpperCase() + s.slice(1) : s;
  });
  return texto.replace(/\s+/g, ' ').replace(/\s+([.,:;])/g, '$1').trim();
}

/** Texto de un hecho (sin IA). */
export function textoHecho(hecho, semilla, c) {
  const variantes = c.plantillas.tipos[hecho.tipo];
  if (!variantes?.length) return '';
  return rellenar(variantes[hashTexto(`${semilla}:${hecho.tipo}`) % variantes.length], hecho);
}

/** Texto de una escena entera (sin IA). */
export function textoEscena(escena, c) {
  return escena.hechos.map((h, i) => textoHecho(h, `${escena.id}:${i}`, c)).filter(Boolean).join(' ');
}

/** Lo que se muestra: la narración de la IA si la hay, o la de las plantillas. */
export function textoVisible(escena, c) {
  return escena.narracion ?? textoEscena(escena, c);
}

/** Lo que dice una línea de conversación: lo que escribió la IA o su plantilla. */
export function textoLinea(linea, c, semilla = '') {
  if (typeof linea.texto === 'string') return linea.texto;
  const variantes = c.conversacion?.plantillas?.[linea.clave];
  if (!variantes?.length) return '…';
  return rellenar(variantes[hashTexto(`${semilla}:${linea.id}:${linea.clave}`) % variantes.length], linea.datos ?? {});
}
