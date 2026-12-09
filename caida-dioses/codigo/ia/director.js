// ─────────────────────────────────────────────────────────────
// DIRECTOR DE JUEGO (IA)
// Cuando el juego anota una escena nueva, el director pide a Claude
// que la narre y guarda el texto en la escena. Reglas:
//   · La IA solo escribe texto narrativo. No cambia vida, oro,
//     objetos ni nada de las reglas: eso ya lo ha resuelto el código.
//   · Si no hay IA (sin permiso, sin conexión, fuera de claude.ai o
//     desactivada en los ajustes), la escena se narra con plantillas
//     y el juego sigue igual.
//   · Nunca reintenta solo: un error se explica y el jugador decide.
//   · Una consulta cada vez; si llegan escenas mientras escribe, se
//     narra después solo la más reciente.
// ─────────────────────────────────────────────────────────────

import { construirPrompt } from './contexto.js';
import { limpiarNarracion } from './validar.js';
import { fijarNarracion } from '../sistemas/relato.js';

const SIN_PERMISO = ['not_granted', 'sampling_disabled', 'not_declared', 'capability_disabled', 'capability_removed'];

function explicarError(e) {
  const code = e?.code ?? 'upstream_error';
  if (SIN_PERMISO.includes(code)) return { apagar: true, texto: 'Claude no tiene permiso para narrar en esta partida: se narra con plantillas.' };
  if (code === 'rate_limited') return { texto: 'Claude está ocupado o has llegado a tu límite de uso. Prueba más tarde con «Narrar».' };
  if (code === 'session_expired') return { texto: 'Tu sesión de Claude ha caducado: vuelve a entrar y pulsa «Narrar».' };
  if (code === 'refused' || code === 'empty_completion') return { texto: 'Claude no ha narrado esta escena: se muestra la versión de plantillas.' };
  if (code === 'cancelled') return { texto: '' };
  return { texto: 'Falló la conexión con Claude. Puedes reintentarlo con «Narrar».' };
}

/**
 * obtenerSample(): promesa con la función `sample` de la plataforma o null.
 * Devuelve { info(), narrar(id), detener() }. Avisa de sus cambios con el
 * evento «director:cambio».
 */
export function crearDirector({ juego, eventos, catalogo: c, obtenerSample }) {
  let sample; // undefined: sin preguntar todavía; null: no disponible
  let disponible = 'comprobando';
  let motivo = '';
  let actual = null; // { id, ctl, texto }
  let pendiente = null;
  const intentadas = new Set();

  const info = () => ({ disponible, motivo, narrando: actual ? { id: actual.id, texto: actual.texto } : null });
  const avisar = () => eventos.emitir('director:cambio', info());

  async function conseguir() {
    if (sample === undefined) {
      try { sample = (await obtenerSample()) ?? null; } catch { sample = null; }
      disponible = sample ? 'si' : 'no';
      if (!sample) motivo = 'La IA no está disponible aquí: se narra con plantillas.';
      avisar();
    }
    return sample;
  }

  const necesita = (estado, id) => {
    const e = estado.relato.find((x) => x.id === id);
    return Boolean(e && e.narracion === null && e.hechos.length);
  };

  async function narrar(id) {
    if (actual) { pendiente = id; return; }
    const s = await conseguir();
    if (!s || actual) { if (actual) pendiente = id; return; }
    const estado = juego.leer();
    if (estado.ajustes.narrador === 'no' || !estado.relato.some((e) => e.id === id)) return;
    let prompt;
    try { prompt = construirPrompt(estado, id, c); } catch { return; }
    const ctl = new AbortController();
    actual = { id, ctl, texto: '' };
    intentadas.add(id);
    motivo = '';
    avisar();
    try {
      const r = await s(prompt, {
        modelTier: c.director.modelo, signal: ctl.signal, cache: false,
        onText: ({ text }) => { if (actual?.ctl === ctl) { actual.texto = text; avisar(); } },
      });
      const limpio = limpiarNarracion(r?.text);
      if (!limpio) motivo = 'Claude no devolvió una narración útil: se muestra la versión de plantillas.';
      else {
        try { juego.cambiar('Narración', (b) => fijarNarracion(b, id, limpio)); } catch { /* la escena ya no está (se cargó otra partida) */ }
      }
    } catch (e) {
      const x = explicarError(e);
      motivo = x.texto;
      if (x.apagar) { sample = null; disponible = 'no'; }
    } finally {
      actual = null;
      avisar();
      if (pendiente !== null) {
        const p = pendiente;
        pendiente = null;
        const est = juego.leer();
        if (est.ajustes.narrador === 'auto' && necesita(est, p)) narrar(p);
      }
    }
  }

  // Narración automática de cada escena nueva.
  eventos.escuchar('estado:cambiado', () => {
    const estado = juego.leer();
    if (estado.ajustes?.narrador !== 'auto') return;
    const ultima = estado.relato?.at(-1);
    if (ultima && !intentadas.has(ultima.id) && necesita(estado, ultima.id)) {
      intentadas.add(ultima.id);
      narrar(ultima.id);
    }
  });
  // Al cargar otra partida, lo que ya estaba no se narra solo.
  const marcarExistentes = () => { for (const e of juego.leer().relato ?? []) intentadas.add(e.id); };
  eventos.escuchar('estado:reemplazado', () => { actual?.ctl.abort(); pendiente = null; marcarExistentes(); });
  marcarExistentes();

  return {
    info,
    /** Narrar (o volver a narrar) una escena a petición del jugador. */
    narrar: (id) => { motivo = ''; return narrar(id); },
    detener: () => actual?.ctl.abort(),
    comprobar: conseguir,
  };
}
