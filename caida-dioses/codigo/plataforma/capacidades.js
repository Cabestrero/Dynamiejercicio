// ─────────────────────────────────────────────────────────────
// PLATAFORMA
// Único lugar del juego que habla con Claude Artifacts
// (window.claude.use). Si mañana la plataforma cambia, solo se
// toca este archivo. Fuera de claude.ai (pruebas locales) todas
// las capacidades responden null y el juego usa sus alternativas.
// ─────────────────────────────────────────────────────────────

const pedidas = new Map();

async function esperarPlataforma(ms) {
  const fin = Date.now() + ms;
  while (!globalThis.claude?.use && Date.now() < fin) {
    await new Promise((ok) => setTimeout(ok, 100));
  }
  return globalThis.claude?.use ? globalThis.claude : null;
}

/**
 * Devuelve la capacidad (db, user, downloads...) o null si no está
 * disponible. Nunca tarda más de `espera` ms.
 */
export function usarCapacidad(nombre, espera = 10000) {
  if (!pedidas.has(nombre)) {
    const promesa = (async () => {
      const claude = await esperarPlataforma(1500);
      if (!claude) return null;
      let t;
      try {
        return await Promise.race([
          claude.use(nombre),
          new Promise((ok) => { t = setTimeout(() => ok(null), espera); }),
        ]);
      } catch {
        return null;
      } finally {
        clearTimeout(t);
      }
    })();
    pedidas.set(nombre, promesa);
  }
  return pedidas.get(nombre);
}
