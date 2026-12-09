// ─────────────────────────────────────────────────────────────
// PAQUETE DE PARTIDA
// Convierte el estado en texto para guardarlo y al revés,
// con todas las comprobaciones al cargar:
//   formato reconocido → huella intacta → conversión de versión → validación.
// El mismo paquete sirve para el archivo exportado y para la base de datos.
// ─────────────────────────────────────────────────────────────

import { validarEstado } from '../nucleo/estado.js';
import { migrar } from './migraciones.js';

export const FORMATO = 'caida-dioses/partida';

/** Huella (FNV-1a de 32 bits, en hexadecimal) para detectar datos dañados. */
export function huella(texto) {
  let h = 0x811c9dc5;
  for (let i = 0; i < texto.length; i++) {
    h ^= texto.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

/** Resumen corto para listar partidas sin cargarlas enteras. */
export function resumir(estado) {
  return {
    id: estado.meta.id,
    nombre: estado.meta.nombre,
    version: estado.version,
    semilla: estado.semilla,
    dia: estado.tiempo.dia,
    hora: estado.tiempo.hora,
    cambios: estado.meta.cambios,
  };
}

/** Estado → texto JSON + resumen + huella. Rechaza estados no válidos. */
export function serializar(estado) {
  const problemas = validarEstado(estado);
  if (problemas.length) throw new Error('No se guarda una partida no válida: ' + problemas.join('; '));
  const texto = JSON.stringify(estado);
  return { texto, huella: huella(texto), resumen: resumir(estado) };
}

/** Texto JSON del estado → estado listo para jugar (convertido y validado). */
export function deserializar(texto, huellaEsperada) {
  if (huellaEsperada && huella(texto) !== huellaEsperada) {
    throw new Error('La partida guardada está dañada (la huella no coincide)');
  }
  let datos;
  try {
    datos = JSON.parse(texto);
  } catch {
    throw new Error('La partida guardada no es legible (JSON dañado)');
  }
  const { estado, pasos } = migrar(datos);
  const problemas = validarEstado(estado);
  if (problemas.length) throw new Error('La partida no es válida: ' + problemas.join('; '));
  return { estado, pasos };
}

/** Archivo exportable: un único JSON autocontenido. */
export function crearArchivo(estado, ahora = Date.now()) {
  const { texto, huella: h, resumen } = serializar(estado);
  return JSON.stringify({ formato: FORMATO, exportada: ahora, resumen, huella: h, estado: texto }, null, 1);
}

/** Lee un archivo exportado (o el texto pegado). */
export function leerArchivo(contenido) {
  let sobre;
  try {
    sobre = JSON.parse(String(contenido).trim());
  } catch {
    throw new Error('El archivo no es una partida (no es JSON)');
  }
  if (sobre?.formato !== FORMATO || typeof sobre.estado !== 'string') {
    throw new Error('El archivo no es una partida de La caída de los dioses');
  }
  return deserializar(sobre.estado, sobre.huella);
}

/**
 * Parte un texto en trozos de como mucho `tam` unidades, sin cortar
 * nunca un carácter doble (emoji y similares) por la mitad.
 */
export function trocear(texto, tam) {
  if (!(tam >= 2)) throw new Error('trocear: tamaño no válido');
  const trozos = [];
  let i = 0;
  while (i < texto.length) {
    let fin = Math.min(i + tam, texto.length);
    const ultimo = texto.charCodeAt(fin - 1);
    if (fin < texto.length && ultimo >= 0xd800 && ultimo <= 0xdbff) fin -= 1; // mitad alta de un par
    trozos.push(texto.slice(i, fin));
    i = fin;
  }
  return trozos.length ? trozos : [''];
}
