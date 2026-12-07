// Generador aleatorio DETERMINISTA y VERIFICABLE basado en contador.
// valor_n = splitmix32(seed, n). Con la semilla de la campaña y el índice de cada tirada,
// cualquiera puede recomputar el resultado (ver verifyRoll). Ni la IA ni la interfaz deciden resultados.

export interface RngState { seed: number; counter: number }

export interface RollRecord {
  id: number;            // índice del contador usado (primer dado)
  notation: string;      // p.ej. "1d20+3"
  dice: number[];        // resultados individuales
  kept?: number;         // en ventaja/desventaja, el dado conservado
  modifier: number;
  total: number;
  purpose: string;
  day?: number;
  /** Metadatos para la interfaz (bandeja de dados): tiradas del protagonista. */
  actor?: 'pc'; target?: number; success?: boolean; crit?: 'exito' | 'fracaso' | null;
}

export function splitmix32(seed: number, n: number): number {
  let z = (seed + Math.imul(n + 1, 0x9e3779b9)) | 0;
  z = Math.imul(z ^ (z >>> 16), 0x85ebca6b);
  z = Math.imul(z ^ (z >>> 13), 0xc2b2ae35);
  z = z ^ (z >>> 16);
  return (z >>> 0) / 4294967296;
}

export class Rng {
  seed: number; counter: number; log: RollRecord[] = [];
  constructor(state: RngState) { this.seed = state.seed; this.counter = state.counter; }
  /** Número entero en [1, sides] */
  die(sides: number): number {
    const v = splitmix32(this.seed, this.counter++);
    return 1 + Math.floor(v * sides);
  }
  float(): number { return splitmix32(this.seed, this.counter++); }
  state(): RngState { return { seed: this.seed, counter: this.counter }; }
  record(r: Omit<RollRecord, 'id'> & { id?: number }): RollRecord {
    const rec = { ...r, id: r.id ?? this.counter } as RollRecord;
    this.log.push(rec);
    return rec;
  }
}

/** Recalcula los dados de una tirada a partir de semilla e índice: prueba de que no se manipuló. */
export function verifyDice(seed: number, startIndex: number, sides: number[]): number[] {
  return sides.map((s, i) => 1 + Math.floor(splitmix32(seed, startIndex + i) * s));
}

export function newSeed(): number {
  try {
    const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] | 0;
  } catch { return (Date.now() ^ 0x5bd1e995) | 0; }
}
