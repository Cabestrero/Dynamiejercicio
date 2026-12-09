// ─────────────────────────────────────────────────────────────
// ELEGIR DÓNDE GUARDAR
// Orden de preferencia:
//   1. Nube (claude.ai, zona privada del jugador): lo normal.
//   2. Navegador (localStorage): si no hay sesión o la nube no responde.
//   3. Memoria: si no hay nada más (exportar es entonces imprescindible).
// ─────────────────────────────────────────────────────────────

import { usarCapacidad } from '../plataforma/capacidades.js';
import { crearAlmacenNube, crearAlmacenNavegador, crearAlmacenMemoria } from './almacenes.js';

export const DESCRIPCIONES = {
  nube: 'Las partidas se guardan en tu espacio privado de claude.ai: puedes continuar desde otro dispositivo.',
  navegador: 'Sin conexión con claude.ai: las partidas se guardan solo en este navegador. Exporta para no perderlas.',
  memoria: 'No hay dónde guardar: la partida se perderá al cerrar. Usa «Exportar partida».',
};

export async function conectarAlmacen() {
  const [db, user] = await Promise.all([usarCapacidad('db'), usarCapacidad('user')]);
  if (db && user) {
    try {
      const id = await user.id();
      if (id) return { almacen: crearAlmacenNube(db, id), tipo: 'nube' };
    } catch {
      // seguimos con el plan B
    }
  }
  try {
    const prueba = 'caida-dioses/__prueba';
    localStorage.setItem(prueba, '1');
    localStorage.removeItem(prueba);
    return { almacen: crearAlmacenNavegador(localStorage), tipo: 'navegador' };
  } catch {
    return { almacen: crearAlmacenMemoria(), tipo: 'memoria' };
  }
}
