// ─────────────────────────────────────────────────────────────
// ACCIONES LIBRES CON IA
// Lleva lo que el jugador hace en la aventura:
//   · Texto libre: Claude (INTÉRPRETE) elige una acción de la lista
//     cerrada; el código (sistemas/aventura.js) la ejecuta. Una
//     consulta rápida por mensaje. Después el director narra la
//     escena como siempre (y propone sugerencias).
//   · Sugerencias y botones: la acción ya se sabe: no hay consulta.
//   · Sin IA: solo sugerencias del juego y botones.
// Una consulta cada vez y nunca se reintenta sola.
// ─────────────────────────────────────────────────────────────

import { promptAccion, leerAccion } from './acciones.js';
import { explicarError } from './errores.js';
import { ejecutar, candidatas } from '../sistemas/aventura.js';

const OPCIONES_ERROR = {
  accion: 'Hacer', que: 'interpretar lo que escribes', respaldo: 'usa las sugerencias o el mapa',
  rechazo: 'Claude no ha querido interpretar eso. Dilo de otra forma o usa las sugerencias.',
};

export function crearAventurero({ juego, eventos, catalogo: c, obtenerSample }) {
  let sample;
  let disponible = 'comprobando';
  let motivo = '';
  let ocupado = false;
  let ctl = null;
  let resultado = { texto: '', clase: '' };
  let numero = 0; // cada resultado lleva su número (para animar sus dados una sola vez)

  const info = () => ({ disponible, motivo, ocupado, resultado });
  const avisar = () => eventos.emitir('aventurero:cambio', info());
  const conIA = () => juego.leer().ajustes?.narrador !== 'no';

  async function conseguir() {
    if (sample === undefined) {
      try { sample = (await obtenerSample()) ?? null; } catch { sample = null; }
      disponible = sample ? 'si' : 'no';
      avisar();
    }
    return sample;
  }

  /** Ejecuta una clave de acción. Devuelve true si se hizo. */
  function hacer(clave, descripcion = 'Acción', intento = null) {
    try {
      let tiradas = [];
      const texto = juego.cambiar(descripcion, (b, azar) => {
        const antes = b.relato.at(-1);
        const ya = antes?.hechos.length ?? 0;
        const hecho = ejecutar(b, clave, azar, c, intento);
        // Las tiradas de esta acción (para enseñar el dado).
        const esc = b.relato.at(-1);
        if (esc) tiradas = esc.hechos.slice(esc === antes ? ya : 0).filter((x) => x.dado).map((x) => ({ ...x.dado }));
        return hecho;
      });
      resultado = { texto: typeof texto === 'string' ? texto : '', clase: 'bien', tiradas, id: ++numero };
      return true;
    } catch (e) {
      resultado = { texto: e.message, clase: 'mal' };
      return false;
    } finally {
      avisar();
    }
  }

  eventos.escuchar('estado:reemplazado', () => { ctl?.abort(); motivo = ''; resultado = { texto: '', clase: '' }; avisar(); });

  return {
    info,
    comprobar: conseguir,

    /** Sugerencia o botón: la acción ya se sabe. */
    elegir(clave) {
      if (ocupado) return false;
      motivo = '';
      return hacer(clave);
    },

    /** Texto libre: Claude lo interpreta y el juego lo ejecuta. Devuelve true, false o null (no se envió). */
    async escribir(texto) {
      const limpio = String(texto ?? '').trim();
      if (!limpio || ocupado) return null;
      motivo = '';
      if (!conIA()) { motivo = 'Con el narrador «Sin IA» se juega con las sugerencias y el mapa.'; avisar(); return null; }
      const s = await conseguir();
      if (!s) { motivo = 'Escribir libremente necesita a Claude, que no está disponible: usa las sugerencias.'; avisar(); return null; }
      let prompt;
      const estado = juego.leer();
      try { prompt = promptAccion(estado, limpio, c); } catch (e) { motivo = e.message; avisar(); return null; }
      ctl = new AbortController();
      ocupado = true;
      resultado = { texto: '', clase: '' };
      avisar();
      let clave;
      try {
        const r = await s(prompt, { modelTier: c.aventura.modelo, signal: ctl.signal, cache: false });
        clave = leerAccion(juego.leer(), r?.text, c);
      } catch (e) {
        const x = explicarError(e, OPCIONES_ERROR);
        motivo = x.texto;
        if (x.apagar) { sample = null; disponible = 'no'; }
        return null;
      } finally {
        ocupado = false;
        ctl = null;
        avisar();
      }
      if (!clave) {
        const ideas = candidatas(juego.leer(), c).slice(0, 3).map((x) => x.texto.toLowerCase()).join('; ');
        resultado = { texto: `Eso no se puede hacer en este mundo (o sería hacer trampas). Prueba, por ejemplo: ${ideas || "moverte por el mapa"}.`, clase: "mal" };
        avisar();
        return false;
      }
      return typeof clave === 'string' ? hacer(clave) : hacer('intentar', 'Intento', clave.intento);
    },

    detener: () => ctl?.abort(),
  };
}
