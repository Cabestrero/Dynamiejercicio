// ─────────────────────────────────────────────────────────────
// CRONISTA (IA)
// Cuando el relato cierra un capítulo de la crónica (sistemas/
// memoria.js), el cronista pide a Claude un resumen breve con título.
// Así la memoria larga de la campaña es legible y cabe en los
// encargos del narrador. Reglas de siempre:
//   · Solo texto; nunca cambia nada del juego.
//   · Sin IA, el capítulo se queda con el resumen del juego.
//   · Una consulta cada vez, nunca se reintenta sola.
// ─────────────────────────────────────────────────────────────

import { limpiarNarracion } from './validar.js';
import { explicarError } from './errores.js';
import { capituloPendiente, fijarCapitulo } from '../sistemas/memoria.js';

/** El encargo para resumir un capítulo. */
export function promptCronista(estado, k, c) {
  const C = c.memoria.cronista;
  const j = estado.jugador;
  return [
    'Eres el CRONISTA de una campaña de rol. Resumes un tramo de la aventura para el libro de la campaña.',
    `PERSONAJE: ${j.nombre}, ${c.razas[j.raza].nombre.toLowerCase()} ${c.clases[j.clase].nombre.toLowerCase()}.`,
    'REGLAS:',
    ...C.reglas.map((r) => `- ${r}`),
    `- Entre ${C.palabras[0]} y ${C.palabras[1]} palabras.`,
    `LO QUE PASÓ DEL DÍA ${k.desde} AL DÍA ${k.hasta} (texto del juego; es la verdad):`,
    k.fuente,
    'Tu respuesta (TÍTULO: … y el resumen):',
  ].join('\n');
}

/** Separa «TÍTULO: …» del resumen. */
export function leerCronica(texto) {
  const t = typeof texto === 'string' ? texto.trim() : '';
  const m = /^\s*[*_#]*\s*T[ÍI]TULO\s*:\s*(.+)$/im.exec(t);
  const titulo = m ? m[1].replace(/[*_«»"]/g, '').trim().slice(0, 60) : null;
  const cuerpo = m ? t.replace(m[0], '') : t;
  return { titulo, texto: limpiarNarracion(cuerpo, 900) };
}

export function crearCronista({ juego, eventos, catalogo: c, obtenerSample }) {
  let sample;
  let ocupado = null; // número de capítulo
  let motivo = '';
  const intentados = new Set();
  const info = () => ({ ocupado, motivo });
  const avisar = () => eventos.emitir('cronista:cambio', info());

  async function escribir(n) {
    if (ocupado !== null) return;
    // Se marca antes de esperar a nada: así varios cambios seguidos no piden dos veces lo mismo.
    intentados.add(n);
    ocupado = n;
    motivo = '';
    if (sample === undefined) { try { sample = (await obtenerSample()) ?? null; } catch { sample = null; } }
    const estado = juego.leer();
    const k = estado.memoria?.capitulos.find((x) => x.n === n);
    if (!sample || !k?.fuente || estado.ajustes.narrador === 'no') {
      ocupado = null;
      if (!sample) motivo = 'Claude no está disponible: el capítulo se queda con el resumen del juego.';
      avisar();
      return;
    }
    avisar();
    try {
      const r = await sample(promptCronista(estado, k, c), { modelTier: c.memoria.cronista.modelo, cache: false });
      const { titulo, texto } = leerCronica(r?.text);
      if (!texto) motivo = 'Claude no devolvió un resumen útil: se queda el del juego.';
      else {
        try { juego.cambiar('Crónica', (b) => fijarCapitulo(b, n, titulo, texto)); } catch { /* ya no está */ }
      }
    } catch (e) {
      const x = explicarError(e);
      motivo = x.texto;
      if (x.apagar) sample = null;
    } finally {
      ocupado = null;
      avisar();
    }
  }

  eventos.escuchar('estado:cambiado', () => {
    const estado = juego.leer();
    if (estado.ajustes?.narrador !== 'auto') return;
    const k = capituloPendiente(estado);
    if (k && !intentados.has(k.n)) escribir(k.n);
  });
  eventos.escuchar('estado:reemplazado', () => {
    for (const k of juego.leer().memoria?.capitulos ?? []) intentados.add(k.n);
  });
  for (const k of juego.leer().memoria?.capitulos ?? []) intentados.add(k.n);

  return { info, escribir: (n) => { motivo = ''; return escribir(n); } };
}
