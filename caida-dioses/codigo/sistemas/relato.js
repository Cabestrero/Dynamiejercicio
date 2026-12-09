// ─────────────────────────────────────────────────────────────
// SISTEMA: RELATO
// Los sistemas anotan aquí los HECHOS de lo que acaba de pasar
// (llegas a un pueblo, te asaltan unos lobos, ganas un combate...).
// Todos los hechos de una misma acción del jugador forman una ESCENA.
//
// La escena guarda datos, no prosa: el narrador (con IA o con
// plantillas) los convierte después en texto. La IA solo puede
// escribir el campo «narracion» de una escena: nunca toca reglas,
// vida, oro ni nada más de la partida.
// ─────────────────────────────────────────────────────────────

export const MAX_ESCENAS = 40;
export const MAX_NARRACION = 1500;
export const MODOS_NARRADOR = ['auto', 'pedir', 'no'];
/** Tipos de hecho que anotan los sistemas (cada uno necesita plantillas). */
export const TIPOS_HECHO = ['inicio', 'viaje', 'descubrimiento', 'emboscada', 'explorar', 'victoria', 'derrota', 'huida', 'nivel', 'descanso', 'travesia', 'hambre', 'altercado', 'encargo', 'fallido', 'capitulo', 'fama', 'pasoLibre', 'suceso', 'situacion', 'desenlace', 'intento', 'espera', 'gesto'];

/**
 * Anota un hecho en la escena de la acción en curso (la crea si hace falta).
 * `datos` debe llevar ya los nombres resueltos (texto), no identificadores.
 */
export function anotarHecho(estado, tipo, datos = {}) {
  if (!TIPOS_HECHO.includes(tipo)) throw new Error(`Tipo de hecho desconocido: ${tipo}`);
  if (!estado.relato) return null;
  let escena = estado.relato.at(-1);
  if (!escena || escena.id !== estado.meta.cambios) {
    escena = {
      id: estado.meta.cambios, // una escena por cambio de la partida
      dia: estado.tiempo.dia,
      hora: estado.tiempo.hora,
      donde: null,
      hechos: [],
      narracion: null,
    };
    estado.relato.push(escena);
    if (estado.relato.length > MAX_ESCENAS) estado.relato.splice(0, estado.relato.length - MAX_ESCENAS);
  }
  escena.hechos.push({ tipo, ...datos });
  // El momento y el sitio de la escena son los del último hecho.
  escena.dia = estado.tiempo.dia;
  escena.hora = estado.tiempo.hora;
  const m = estado.mundo;
  escena.donde = m?.continente ? { continente: m.continente, x: m.posicion.x, y: m.posicion.y } : null;
  return escena;
}

export function buscarEscena(estado, id) {
  return estado.relato.find((e) => e.id === id) ?? null;
}

/** Guarda el texto del narrador en una escena. Solo texto, ya revisado y con límite. */
export function fijarNarracion(estado, id, texto, sugerencias = null) {
  const e = buscarEscena(estado, id);
  if (!e) throw new Error('Esa escena ya no está en el relato');
  if (typeof texto !== 'string' || !texto.trim()) throw new Error('Narración vacía');
  e.narracion = texto.trim().slice(0, MAX_NARRACION);
  // Sugerencias de Claude (ya comprobadas): solo claves y textos cortos.
  if (Array.isArray(sugerencias) && sugerencias.length) {
    e.sugerencias = sugerencias.slice(0, 4).map((s) => ({ clave: String(s.clave).slice(0, 60), texto: String(s.texto).slice(0, 80) }));
  } else delete e.sugerencias;
}

export function cambiarNarrador(estado, modo) {
  if (!MODOS_NARRADOR.includes(modo)) throw new Error(`Modo de narrador desconocido: ${modo}`);
  estado.ajustes.narrador = modo;
}
