// ─────────────────────────────────────────────────────────────
// CONVERSACIONES CON IA
// Lleva las conversaciones con los personajes:
//   · Texto libre: Claude (INTÉRPRETE) dice qué intenta el jugador;
//     el código (sistemas/gente.js) resuelve el resultado; Claude
//     (PERSONAJE) le pone voz. Dos consultas rápidas por mensaje.
//   · Botones: la intención ya se sabe; solo se pide la voz.
//   · Sin IA (sin permiso, sin conexión o narrador «Sin IA»): solo
//     botones, y el personaje responde con plantillas.
// Una consulta cada vez y nunca se reintenta sola.
// ─────────────────────────────────────────────────────────────

import { promptInterprete, promptPersonaje, leerIntencion } from './charla.js';
import { limpiarNarracion } from './validar.js';
import { explicarError } from './errores.js';
import { empezarConversacion, hablar, confirmarAtaque, fijarRespuesta, MAX_RESPUESTA } from '../sistemas/gente.js';

const OPCIONES_ERROR = {
  accion: 'Enviar', que: 'hablar', respaldo: 'habla con los botones',
  rechazo: 'Claude no ha querido interpretar ese mensaje. Dilo de otra forma o usa los botones.',
};

export function crearConversador({ juego, eventos, catalogo: c, obtenerSample }) {
  let sample; // undefined: sin preguntar; null: no disponible
  let disponible = 'comprobando';
  let motivo = '';
  let ocupado = null; // 'interpretando' | 'respondiendo'
  let actual = null; // { id, ctl, texto }

  const info = () => ({ disponible, motivo, ocupado, respuesta: actual?.id ? { id: actual.id, texto: actual.texto } : null });
  const avisar = () => eventos.emitir('conversador:cambio', info());
  const conIA = () => juego.leer().ajustes?.narrador !== 'no';

  async function conseguir() {
    if (sample === undefined) {
      try { sample = (await obtenerSample()) ?? null; } catch { sample = null; }
      disponible = sample ? 'si' : 'no';
      avisar();
    }
    return sample;
  }

  function hacer(descripcion, fn) {
    try {
      return { ok: true, r: juego.cambiar(descripcion, fn) };
    } catch (error) {
      motivo = error.message;
      avisar();
      return { ok: false };
    }
  }

  function fallo(e, opciones) {
    const x = explicarError(e, opciones);
    motivo = x.texto;
    if (x.apagar) { sample = null; disponible = 'no'; }
  }

  /** Pone voz (con Claude) a una línea del personaje. Sin IA se queda la plantilla. */
  async function responder(id) {
    if (!conIA() || ocupado) return;
    const s = await conseguir();
    if (!s || ocupado) return;
    let prompt;
    try { prompt = promptPersonaje(juego.leer(), id, c); } catch { return; }
    const ctl = new AbortController();
    ocupado = 'respondiendo';
    actual = { id, ctl, texto: '' };
    avisar();
    try {
      const r = await s(prompt, {
        modelTier: c.conversacion.modelo, signal: ctl.signal, cache: false,
        onText: ({ text }) => { if (actual?.ctl === ctl) { actual.texto = text; avisar(); } },
      });
      const limpio = limpiarNarracion(r?.text, MAX_RESPUESTA, 2);
      if (!limpio) motivo = 'Claude no respondió nada útil: se muestra la respuesta sencilla.';
      else {
        try { juego.cambiar('Respuesta', (b) => fijarRespuesta(b, id, limpio)); } catch { /* la conversación ya terminó */ }
      }
    } catch (e) {
      fallo(e, { ...OPCIONES_ERROR, accion: 'un botón', rechazo: 'Claude no ha querido dar voz a esta respuesta: se muestra la versión sencilla.' });
    } finally {
      ocupado = null;
      actual = null;
      avisar();
    }
  }

  async function responderUltima() {
    const k = juego.leer().conversacion;
    const l = k?.lineas.findLast((x) => x.quien === 'pnj');
    if (l && l.texto === null) await responder(l.id);
  }

  // Al cargar otra partida, lo que estuviera escribiendo Claude ya no sirve.
  eventos.escuchar('estado:reemplazado', () => { actual?.ctl.abort(); motivo = ''; });

  return {
    info,
    comprobar: conseguir,

    async empezar(pnjId) {
      if (ocupado) return false;
      motivo = '';
      const x = hacer('Hablar', (b) => empezarConversacion(b, pnjId, c));
      if (x.ok) await responderUltima();
      return x.ok;
    },

    /** Una intención elegida con un botón. Devuelve el aviso del juego (p. ej. si ataca la guardia). */
    async accion(intencion) {
      if (ocupado) return null;
      motivo = '';
      const x = hacer('Hablar', (b, azar) => hablar(b, { intencion }, azar, c));
      if (x.ok) await responderUltima();
      return x.ok ? (x.r ?? '') : null;
    },

    async atacar() {
      if (ocupado) return null;
      motivo = '';
      const x = hacer('Atacar', (b, azar) => confirmarAtaque(b, azar, c));
      return x.ok ? x.r : null;
    },

    /** Texto libre: Claude lo interpreta, el código lo resuelve y Claude responde. */
    async escribir(texto) {
      const limpio = String(texto ?? '').trim();
      if (!limpio || ocupado) return null;
      motivo = '';
      if (!conIA()) { motivo = 'Con el narrador «Sin IA» se habla con los botones.'; avisar(); return null; }
      const s = await conseguir();
      if (!s) { motivo = 'Escribir libremente necesita a Claude, que no está disponible: habla con los botones.'; avisar(); return null; }
      let prompt;
      try { prompt = promptInterprete(juego.leer(), limpio, c); } catch (e) { motivo = e.message; avisar(); return null; }
      const ctl = new AbortController();
      ocupado = 'interpretando';
      actual = { id: null, ctl, texto: '' };
      avisar();
      let leida;
      try {
        const r = await s(prompt, { modelTier: c.conversacion.modelo, signal: ctl.signal, cache: false });
        leida = leerIntencion(r?.text);
      } catch (e) {
        fallo(e, OPCIONES_ERROR);
        return null;
      } finally {
        ocupado = null;
        actual = null;
        avisar();
      }
      const x = hacer('Hablar', (b, azar) => hablar(b, { intencion: leida.intencion, tono: leida.tono, texto: limpio }, azar, c));
      if (!x.ok) return null;
      await responderUltima();
      return { ...leida, aviso: x.r ?? '' };
    },

    detener: () => actual?.ctl.abort(),
  };
}
