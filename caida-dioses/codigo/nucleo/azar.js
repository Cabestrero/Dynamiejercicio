// ─────────────────────────────────────────────────────────────
// AZAR CON SEMILLA
// Todo el azar del juego pasa por aquí. Con la misma semilla y el
// mismo punto de partida, las tiradas salen SIEMPRE iguales. Eso
// permite: repetir un error para corregirlo, regenerar el mundo sin
// guardarlo entero y que cargar una partida no "cambie la suerte".
//
// El estado del generador es un único número entero ({ s }) que vive
// dentro del estado de la partida, así se guarda con ella.
// ─────────────────────────────────────────────────────────────

const MAX_DADOS = 100;
const MAX_CARAS = 1000;

/** Convierte un texto (p. ej. "Ceniza") en una semilla numérica estable. */
export function semillaDesdeTexto(texto) {
  // FNV-1a de 32 bits: rápido y estable entre navegadores.
  let h = 0x811c9dc5;
  for (const c of String(texto)) {
    h ^= c.codePointAt(0);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/**
 * Semilla a partir de lo que escribe el jugador: un número entero se
 * usa tal cual; cualquier otro texto se convierte con semillaDesdeTexto.
 */
export function interpretarSemilla(entrada) {
  const texto = String(entrada ?? '').trim();
  if (!texto) throw new Error('Escribe una semilla (un número o una palabra)');
  if (/^\d{1,10}$/.test(texto) && Number(texto) <= 0xffffffff) return Number(texto);
  return semillaDesdeTexto(texto);
}

/**
 * Deriva una semilla independiente para un propósito concreto
 * ("mundo", "continente:2", "botín"...). Así generar el mundo no
 * altera las tiradas de combate, y viceversa.
 */
export function derivarSemilla(semilla, etiqueta) {
  return semillaDesdeTexto(`${semilla >>> 0}::${etiqueta}`);
}

/** Crea el contenedor de estado del generador para una semilla. */
export function nuevoEstadoAzar(semilla) {
  return { s: semilla >>> 0 };
}

/**
 * Crea un generador que lee y escribe en `contenedor.s`.
 * El contenedor suele ser `estado.azar` de la partida.
 */
export function crearAzar(contenedor) {
  if (!contenedor || typeof contenedor.s !== 'number') {
    throw new Error('crearAzar necesita un contenedor con { s: número }');
  }

  // mulberry32: generador pequeño, rápido y de calidad suficiente para juego.
  function siguiente() {
    let t = (contenedor.s = (contenedor.s + 0x6d2b79f5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296; // [0, 1)
  }

  /** Entero entre min y max, ambos incluidos. */
  function entero(min, max) {
    if (!Number.isInteger(min) || !Number.isInteger(max) || max < min) {
      throw new Error(`entero(${min}, ${max}): rango no válido`);
    }
    return min + Math.floor(siguiente() * (max - min + 1));
  }

  function dado(caras) {
    return entero(1, caras);
  }

  /** true con probabilidad p (0 a 1). */
  function probabilidad(p) {
    return siguiente() < p;
  }

  function elegir(lista) {
    if (!lista.length) throw new Error('elegir: la lista está vacía');
    return lista[entero(0, lista.length - 1)];
  }

  /** Elige según pesos: [{ valor, peso }, ...]. */
  function elegirConPeso(opciones) {
    const total = opciones.reduce((a, o) => a + o.peso, 0);
    if (!(total > 0)) throw new Error('elegirConPeso: los pesos deben sumar más de 0');
    let r = siguiente() * total;
    for (const o of opciones) {
      r -= o.peso;
      if (r < 0) return o.valor;
    }
    return opciones[opciones.length - 1].valor;
  }

  /** Devuelve una copia barajada (no modifica la original). */
  function barajar(lista) {
    const copia = [...lista];
    for (let i = copia.length - 1; i > 0; i--) {
      const j = entero(0, i);
      [copia[i], copia[j]] = [copia[j], copia[i]];
    }
    return copia;
  }

  /** Tira una expresión de dados como "2d6+3", "d20" o "1d8-1". */
  function tirar(expresion) {
    const e = interpretarDados(expresion);
    const tiradas = Array.from({ length: e.cantidad }, () => dado(e.caras));
    const total = tiradas.reduce((a, b) => a + b, 0) + e.modificador;
    return { expresion: e.texto, tiradas, modificador: e.modificador, total };
  }

  return { siguiente, entero, dado, probabilidad, elegir, elegirConPeso, barajar, tirar };
}

/** Analiza "2d6+3" → { cantidad: 2, caras: 6, modificador: 3, texto: "2d6+3" }. */
export function interpretarDados(expresion) {
  const limpio = String(expresion).replace(/\s+/g, '').toLowerCase();
  const m = /^(\d*)d(\d+)([+-]\d+)?$/.exec(limpio);
  if (!m) throw new Error(`Expresión de dados no válida: "${expresion}" (ejemplos: d20, 2d6+3)`);
  const cantidad = m[1] === '' ? 1 : Number(m[1]);
  const caras = Number(m[2]);
  const modificador = m[3] ? Number(m[3]) : 0;
  if (cantidad < 1 || cantidad > MAX_DADOS) throw new Error(`Número de dados fuera de rango (1-${MAX_DADOS})`);
  if (caras < 2 || caras > MAX_CARAS) throw new Error(`Caras fuera de rango (2-${MAX_CARAS})`);
  const texto = `${cantidad}d${caras}${modificador > 0 ? '+' + modificador : modificador < 0 ? modificador : ''}`;
  return { cantidad, caras, modificador, texto };
}
