// ─────────────────────────────────────────────────────────────
// INTERFAZ: GRÁFICOS
// Convierte los dibujos (interfaz/dibujos.js) en SVG de la página:
// avatares de personaje, iconos de objetos y el sello del juego.
// ─────────────────────────────────────────────────────────────

import { dibujoAvatar, dibujoIcono, dibujoLogo, claveIcono, hijosDe } from './dibujos.js';

const SVG = 'http://www.w3.org/2000/svg';
let contador = 0;

function crear(nodo) {
  if (typeof nodo === 'string') return document.createTextNode(nodo);
  const [tag, attrs = {}, ...hijos] = nodo;
  const el = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== null && v !== undefined && v !== false) el.setAttribute(k, String(v));
  for (const hijo of hijosDe(hijos)) el.append(crear(hijo));
  return el;
}

/** Retrato del personaje (raza + clase), en un medallón. */
export function avatar({ raza, clase }, c, { tam = 64, titulo = null, clase: cls = '' } = {}) {
  const R = c.graficos.razas[raza];
  const K = c.graficos.clases[clase];
  if (!R || !K) return null;
  const el = crear(dibujoAvatar(R, K, `av${++contador}`));
  el.setAttribute('width', tam);
  el.setAttribute('height', tam);
  if (cls) el.setAttribute('class', `avatar ${cls}`);
  el.setAttribute('aria-label', titulo ?? `${c.razas[raza].nombre}, ${c.clases[clase].nombre.toLowerCase()}`);
  return el;
}

/** Icono de un objeto (instancia de la mochila o id de un objeto base). */
export function icono(objeto, c, { tam = 28 } = {}) {
  const id = typeof objeto === 'string' ? objeto : objeto.base;
  const base = c.objetos[id];
  const el = crear(dibujoIcono(claveIcono(id, base, c.graficos), { liquido: c.graficos.liquidos?.[id] }));
  el.setAttribute('width', tam);
  el.setAttribute('height', tam);
  const rareza = typeof objeto === 'string' ? null : objeto.rareza;
  const caja = document.createElement('span');
  caja.className = `icono-objeto${rareza ? ` rareza-borde-${rareza}` : ''}`;
  caja.append(el);
  return caja;
}

/** El sello del juego. */
export function logo({ tam = 120 } = {}) {
  const el = crear(dibujoLogo(`logo${++contador}`));
  el.setAttribute('width', tam);
  el.setAttribute('height', tam);
  return el;
}
