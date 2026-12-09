// ─────────────────────────────────────────────────────────────
// INTERFAZ: VISTA «MISIONES»
// El capítulo de la historia en curso, los encargos que llevas (con
// su plazo) y los que ya terminaste. Las reglas están en
// sistemas/misiones.js: aquí solo se muestran y se piden.
// ─────────────────────────────────────────────────────────────

import { h, botonConfirmar } from './dom.js';
import { describirCapitulo, continuarHistoria, describirEncargo, abandonarEncargo } from '../sistemas/misiones.js';

const RESULTADO = { cumplida: 'cumplida', fallida: 'fallida (se pasó el plazo)', abandonada: 'abandonada' };

export function montarVistaMisiones({ contenedor, catalogo: c, juego, eventos, autoguardado }) {
  let aviso = { texto: '', clase: '' };

  function hacer(descripcion, fn) {
    try {
      const r = juego.cambiar(descripcion, fn);
      aviso = { texto: typeof r === 'string' ? r : `${descripcion}: hecho.`, clase: 'bien' };
    } catch (error) {
      aviso = { texto: error.message, clase: 'mal' };
    }
    dibujar();
  }

  function bloqueHistoria(estado) {
    const h0 = estado.misiones.historia;
    if (h0.terminada) {
      return h('section', { class: 'inv-bloque capitulo', id: 'historia' },
        h('h3', {}, 'La historia'),
        h('p', { class: 'lore' }, 'Has llegado al final: el sueño del Padre se deshizo y el mundo es ahora de quienes lo habitan.'),
        h('p', { class: 'nota' }, 'Puedes seguir viajando, aceptando encargos y explorando con este personaje.'));
    }
    const d = describirCapitulo(estado, c);
    const lejos = d.objetivo.continente !== estado.mundo.continente;
    return h('section', { class: 'inv-bloque capitulo', id: 'historia' },
      h('p', { class: 'nota' }, `Historia · capítulo ${d.numero} de ${d.total}`),
      h('h3', {}, d.titulo),
      h('p', { class: 'lore' }, d.encargo),
      h('p', { class: `objetivo${d.cumplido ? ' hecho' : ''}`, id: 'objetivo-historia' }, `${d.cumplido ? '✔' : '★'} ${d.progreso}`),
      lejos && !d.cumplido ? h('p', { class: 'nota' }, `Está en ${d.continente}: tendrás que llegar en barco desde un puerto.`) : null,
      !lejos && !d.cumplido ? h('p', { class: 'nota' }, 'Está marcado con ★ en el mapa, aunque aún no lo hayas descubierto.') : null,
      h('p', { class: 'nota' }, `Recompensa: ${d.recompensa}.`),
      d.cumplido
        ? h('div', { class: 'botones' }, h('button', {
          type: 'button', class: 'principal', id: 'continuar-historia',
          onclick: () => hacer('Continuar la historia', (b, azar) => continuarHistoria(b, azar, c)),
        }, d.numero === d.total ? 'Terminar la historia' : 'Continuar la historia'))
        : null);
  }

  function tarjetaEncargo(estado, m) {
    const d = describirEncargo(estado, m, c);
    const plazo = d.quedan > 1 ? `Quedan ${d.quedan} días (hasta el día ${d.plazo}).`
      : d.quedan === 1 ? `Queda 1 día (hasta el día ${d.plazo}).` : `Hoy es el último día.`;
    return h('li', { class: `encargo${d.cumplido ? ' hecho' : ''}${d.quedan <= 1 ? ' urgente' : ''}`, dataset: { encargo: m.id } },
      h('h4', {}, d.titulo),
      h('p', { class: 'nota' }, `Te lo encargó ${d.pnjNombre}, en ${d.origenNombre}.`),
      h('p', {}, d.pide),
      h('p', { class: 'objetivo' }, `${d.cumplido ? '✔' : '★'} ${d.siguientePaso}`),
      h('p', { class: 'plazo' }, plazo),
      h('p', { class: 'nota' }, `Recompensa: ${d.recompensaTexto}.`),
      h('div', { class: 'botones' }, botonConfirmar('Abandonar', () => hacer(`Abandonar ${d.titulo}`, (b) => abandonarEncargo(b, m.id, c)), { clase: 'peligro' })));
  }

  function dibujar() {
    const estado = juego.leer();
    if (!autoguardado.activo || !estado.jugador) {
      contenedor.replaceChildren(h('div', { class: 'inicio' },
        h('h2', {}, 'Misiones'),
        h('p', {}, 'Todavía no hay personaje. ', h('a', { href: '#personaje' }, 'Empieza o continúa una partida'), '.')));
      return;
    }
    if (!estado.mundo.continente) {
      contenedor.replaceChildren(h('div', { class: 'inicio' },
        h('h2', {}, 'Misiones'),
        h('p', {}, 'Tu historia empieza cuando salgas de viaje. ', h('a', { href: '#mapa' }, 'Ir al mapa'), '.')));
      return;
    }
    const M = estado.misiones;
    const activas = M.activas;
    contenedor.replaceChildren(...[
      h('header', { class: 'inv-cabecera' }, h('div', {}, h('h2', {}, 'Misiones'),
        h('p', { class: 'nota' }, `Día ${estado.tiempo.dia}. La historia te lleva por los cinco continentes; los encargos te los da la gente de los lugares habitados.`))),
      aviso.texto ? h('p', { class: `mensaje ${aviso.clase}`, role: 'status', id: 'mensaje-misiones' }, aviso.texto) : null,
      h('div', { class: 'misiones-rejilla' },
        bloqueHistoria(estado),
        h('section', { class: 'inv-bloque', id: 'encargos' },
          h('h3', {}, `Encargos (${activas.length} de ${c.misiones.maxActivos})`),
          activas.length
            ? h('ul', { class: 'lista-encargos' }, activas.map((m) => tarjetaEncargo(estado, m)))
            : h('p', { class: 'nota' }, 'No llevas ningún encargo. Habla con la gente de un pueblo, puerto o capital y pídele trabajo.'),
          h('p', { class: 'nota' }, 'Cuando lo cumplas, vuelve a hablar con quien te lo encargó y pulsa «Entregar / cobrar». Si se pasa el plazo, el encargo falla y le sentará mal.')),
        M.hechas.length
          ? h('details', { class: 'inv-bloque hechas', id: 'hechas' },
            h('summary', {}, `Terminados (${M.hechas.length})`),
            h('ul', { class: 'lista-hechas' }, [...M.hechas].reverse().map((x) => h('li', { class: `resultado-${x.resultado}` },
              h('strong', {}, x.titulo), h('small', {}, ` · ${x.pnjNombre} · día ${x.dia} · ${RESULTADO[x.resultado] ?? x.resultado}`)))))
          : null),
    ].filter(Boolean));
  }

  eventos.escuchar('estado:reemplazado', () => { aviso = { texto: '', clase: '' }; dibujar(); });
  eventos.escuchar('estado:cambiado', dibujar);
  eventos.escuchar('guardado:listo', dibujar);
  dibujar();
}
