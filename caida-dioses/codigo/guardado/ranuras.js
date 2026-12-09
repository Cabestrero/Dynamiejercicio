// ─────────────────────────────────────────────────────────────
// RANURAS DE GUARDADO
// Cada ranura guarda una partida en dos partes:
//   · un ÍNDICE pequeño (ranura-<id>): resumen, huella y qué trozos leer;
//   · los TROZOS del texto de la partida (trozos/<id>/<generación>-<n>),
//     porque cada documento de la nube admite como mucho 256 KB.
//
// Guardado a prueba de cortes (la nube no tiene transacciones):
//   1. se escriben los trozos NUEVOS con una "generación" nueva,
//   2. se cambia el índice para que apunte a ellos,
//   3. se borran los trozos viejos.
// Si algo falla en 1 o 2, el índice sigue apuntando a la copia
// anterior, que está completa. Nunca queda una partida a medias.
//
// Todas las operaciones van en fila: nunca dos a la vez.
// ─────────────────────────────────────────────────────────────

import { serializar, deserializar, trocear } from './paquete.js';

export const RANURAS = [
  { id: 'auto', nombre: 'Autoguardado' },
  { id: 'r1', nombre: 'Ranura 1' },
  { id: 'r2', nombre: 'Ranura 2' },
  { id: 'r3', nombre: 'Ranura 3' },
];

// 60 000 caracteres ocupan como mucho ~180 KB al guardarse: margen de sobra bajo 256 KB.
export const TAM_TROZO = 60000;

const rutaIndice = (ranura) => `ranura-${ranura}`;
const rutaTrozos = (ranura) => `trozos/${ranura}`;

function nuevaGeneracion() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

export function crearGestorGuardado({ almacen, eventos, tamTrozo = TAM_TROZO, ahora = () => Date.now() }) {
  let fila = Promise.resolve();
  const enFila = (fn) => {
    const p = fila.then(fn);
    fila = p.catch(() => {});
    return p;
  };
  const avisar = (nombre, datos) => eventos?.emitir(nombre, datos);
  const comprobarRanura = (ranura) => {
    if (!RANURAS.some((r) => r.id === ranura)) throw new Error(`Ranura desconocida: ${ranura}`);
  };

  async function limpiar(ranura, generacionActual) {
    try {
      const docs = await almacen.listar(rutaTrozos(ranura));
      for (const d of docs) {
        if (!generacionActual || !d.id.startsWith(generacionActual + '-')) {
          await almacen.borrar(`${rutaTrozos(ranura)}/${d.id}`);
        }
      }
    } catch {
      // Limpieza opcional: si falla, se reintenta en el siguiente guardado.
    }
  }

  return {
    tipo: almacen.tipo,

    /** Lista las ranuras con su índice (o null si están vacías). */
    listar() {
      return enFila(async () => {
        const salida = [];
        for (const r of RANURAS) {
          try {
            salida.push({ ...r, indice: await almacen.leer(rutaIndice(r.id)) });
          } catch (error) {
            salida.push({ ...r, indice: null, error: error.message });
          }
        }
        return salida;
      });
    },

    guardar(ranura, estado) {
      return enFila(async () => {
        comprobarRanura(ranura);
        const { texto, huella, resumen } = serializar(estado);
        const generacion = nuevaGeneracion();
        const trozos = trocear(texto, tamTrozo);
        try {
          for (let i = 0; i < trozos.length; i++) {
            await almacen.escribir(`${rutaTrozos(ranura)}/${generacion}-${i}`, { texto: trozos[i] });
          }
          const indice = {
            ranura, generacion, trozos: trozos.length, huella, tamano: texto.length, guardada: ahora(), resumen,
          };
          await almacen.escribir(rutaIndice(ranura), indice);
          await limpiar(ranura, generacion);
          avisar('guardado:hecho', { ranura, descripcion: `${resumen.nombre} en ${ranura}` });
          return indice;
        } catch (error) {
          avisar('guardado:fallido', { ranura, descripcion: error.message });
          throw error;
        }
      });
    },

    cargar(ranura) {
      return enFila(async () => {
        comprobarRanura(ranura);
        const indice = await almacen.leer(rutaIndice(ranura));
        if (!indice) throw new Error('Esa ranura está vacía');
        const partes = await Promise.all(
          Array.from({ length: indice.trozos }, (_, i) =>
            almacen.leer(`${rutaTrozos(ranura)}/${indice.generacion}-${i}`)),
        );
        if (partes.some((p) => !p || typeof p.texto !== 'string')) {
          throw new Error('La partida guardada está incompleta (falta algún trozo)');
        }
        const { estado, pasos } = deserializar(partes.map((p) => p.texto).join(''), indice.huella);
        avisar('guardado:cargado', { ranura, descripcion: `${estado.meta.nombre} desde ${ranura}` });
        return { estado, pasos, indice };
      });
    },

    borrar(ranura) {
      return enFila(async () => {
        comprobarRanura(ranura);
        await almacen.borrar(rutaIndice(ranura)); // primero el índice: la ranura pasa a verse vacía
        await limpiar(ranura, null);
        avisar('guardado:borrado', { ranura, descripcion: ranura });
      });
    },
  };
}
