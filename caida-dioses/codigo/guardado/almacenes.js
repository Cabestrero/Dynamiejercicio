// ─────────────────────────────────────────────────────────────
// ALMACENES
// Lugares donde se pueden guardar datos. Todos ofrecen las mismas
// cuatro operaciones, así el resto del juego no sabe (ni le importa)
// dónde acaban los datos:
//   leer(ruta) · escribir(ruta, datos) · borrar(ruta) · listar(coleccion)
//
//  - Nube: la base de datos del Artifact, en tu zona privada de claude.ai.
//  - Navegador: localStorage (solo este navegador; plan B).
//  - Memoria: se pierde al cerrar (pruebas, o si no hay nada más).
//
// Rutas relativas con "/": "ranura-auto" (documento),
// "trozos/auto/abc-0" (documento), "trozos/auto" (colección).
// ─────────────────────────────────────────────────────────────

const ESPERA_MAXIMA = 15000;

export class ErrorAlmacen extends Error {
  constructor(codigo, mensaje) {
    super(mensaje);
    this.codigo = codigo;
  }
}

const MENSAJES = {
  quota_exceeded: 'El espacio de guardado está lleno. Borra alguna ranura.',
  resource_exhausted: 'Demasiadas operaciones seguidas. Espera unos segundos.',
  invalid_argument: 'La base de datos rechazó los datos (puede que no tengas permiso para guardar aquí).',
  revoked: 'Se perdió la conexión con el almacenamiento. Recarga la página.',
  not_granted: 'El almacenamiento en claude.ai no está disponible en esta vista.',
  unavailable: 'El almacenamiento no responde ahora mismo. Inténtalo de nuevo.',
  tiempo: 'El almacenamiento tardó demasiado en responder.',
};

function traducirError(error) {
  if (error instanceof ErrorAlmacen) return error;
  const codigo = error?.code ?? 'unavailable';
  return new ErrorAlmacen(codigo, MENSAJES[codigo] ?? MENSAJES.unavailable);
}

function conLimite(promesa, ms = ESPERA_MAXIMA) {
  let t;
  return Promise.race([
    promesa,
    new Promise((_, no) => { t = setTimeout(() => no(new ErrorAlmacen('tiempo', MENSAJES.tiempo)), ms); }),
  ]).finally(() => clearTimeout(t));
}

/** Ejecuta una llamada a la nube; si falla por algo pasajero, reintenta una vez. */
async function llamar(fn) {
  try {
    return await conLimite(fn());
  } catch (error) {
    if (error?.code === 'unavailable') {
      await new Promise((ok) => setTimeout(ok, 400 + Math.random() * 800));
      try {
        return await conLimite(fn());
      } catch (segundo) {
        throw traducirError(segundo);
      }
    }
    throw traducirError(error);
  }
}

// ── Nube: base de datos del Artifact ──────────────────────────
export function crearAlmacenNube(db, idUsuario) {
  const base = `data/users/${idUsuario}`;
  return {
    tipo: 'nube',
    async leer(ruta) {
      const s = await llamar(() => db.doc(`${base}/${ruta}`).get());
      return s.exists ? structuredClone(s.data()) : null;
    },
    async escribir(ruta, datos) {
      await llamar(() => db.doc(`${base}/${ruta}`).set(datos));
    },
    async borrar(ruta) {
      await llamar(() => db.doc(`${base}/${ruta}`).delete());
    },
    async listar(coleccion) {
      const s = await llamar(() => db.collection(`${base}/${coleccion}`).get());
      return s.docs.map((d) => ({ id: d.id, datos: structuredClone(d.data()) }));
    },
  };
}

// ── Navegador: localStorage ───────────────────────────────────
export function crearAlmacenNavegador(storage, prefijo = 'caida-dioses/') {
  const envolver = (fn) => {
    try {
      return fn();
    } catch (error) {
      const lleno = error?.name === 'QuotaExceededError';
      throw new ErrorAlmacen(lleno ? 'quota_exceeded' : 'unavailable',
        lleno ? MENSAJES.quota_exceeded : 'El navegador no permite guardar datos.');
    }
  };
  return {
    tipo: 'navegador',
    async leer(ruta) {
      return envolver(() => {
        const t = storage.getItem(prefijo + ruta);
        return t === null ? null : JSON.parse(t);
      });
    },
    async escribir(ruta, datos) {
      envolver(() => storage.setItem(prefijo + ruta, JSON.stringify(datos)));
    },
    async borrar(ruta) {
      envolver(() => storage.removeItem(prefijo + ruta));
    },
    async listar(coleccion) {
      return envolver(() => {
        const inicio = `${prefijo}${coleccion}/`;
        const salida = [];
        for (let i = 0; i < storage.length; i++) {
          const clave = storage.key(i);
          if (clave?.startsWith(inicio) && !clave.slice(inicio.length).includes('/')) {
            salida.push({ id: clave.slice(inicio.length), datos: JSON.parse(storage.getItem(clave)) });
          }
        }
        return salida;
      });
    },
  };
}

// ── Memoria (pruebas y último recurso) ────────────────────────
// `fallarSi(operacion, ruta)` permite a las pruebas simular cortes.
export function crearAlmacenMemoria({ fallarSi } = {}) {
  const datos = new Map();
  const comprobar = (op, ruta) => {
    if (fallarSi?.(op, ruta)) throw new ErrorAlmacen('unavailable', `Fallo simulado al ${op} ${ruta}`);
  };
  return {
    tipo: 'memoria',
    datos, // visible para las pruebas
    async leer(ruta) {
      comprobar('leer', ruta);
      return datos.has(ruta) ? structuredClone(datos.get(ruta)) : null;
    },
    async escribir(ruta, valor) {
      comprobar('escribir', ruta);
      datos.set(ruta, structuredClone(valor));
    },
    async borrar(ruta) {
      comprobar('borrar', ruta);
      datos.delete(ruta);
    },
    async listar(coleccion) {
      comprobar('listar', coleccion);
      const inicio = coleccion + '/';
      return [...datos]
        .filter(([k]) => k.startsWith(inicio) && !k.slice(inicio.length).includes('/'))
        .map(([k, v]) => ({ id: k.slice(inicio.length), datos: structuredClone(v) }));
    },
  };
}
