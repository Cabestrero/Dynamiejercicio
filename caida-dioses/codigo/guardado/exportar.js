// ─────────────────────────────────────────────────────────────
// EXPORTAR
// Copia de seguridad en un archivo .json que el jugador guarda donde
// quiera. Si la descarga no está disponible, se devuelve el texto
// para que la interfaz lo muestre y se pueda copiar a mano.
// (Importar está en paquete.js: leerArchivo.)
// ─────────────────────────────────────────────────────────────

import { usarCapacidad } from '../plataforma/capacidades.js';
import { crearArchivo } from './paquete.js';

export function nombreArchivo(estado, fecha = new Date()) {
  const limpio = estado.meta.nombre
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'partida';
  const dia = `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, '0')}-${String(fecha.getDate()).padStart(2, '0')}`;
  return `caida-dioses-${limpio}-dia${estado.tiempo.dia}-${dia}.json`;
}

export async function exportarPartida(estado) {
  const texto = crearArchivo(estado);
  const descargas = await usarCapacidad('downloads', 3000);
  if (!descargas) return { descargado: false, texto, motivo: 'La descarga de archivos no está disponible aquí.' };
  try {
    await descargas.save({ filename: nombreArchivo(estado), data: texto });
    return { descargado: true, texto };
  } catch (error) {
    const motivo = error?.code === 'declined' ? 'Descarga cancelada.' : 'No se pudo descargar el archivo.';
    return { descargado: false, texto, motivo };
  }
}
