// ─────────────────────────────────────────────────────────────
// INTERFAZ: ¿QUÉ HACES?
// Debajo del relato, en el mapa: la situación que te ha salido al
// paso (con sus opciones), las sugerencias (de Claude, o del juego
// si no hay IA) y un cuadro para escribir lo que quieres hacer.
// Las reglas están en sistemas/aventura.js: aquí solo se pide.
// ─────────────────────────────────────────────────────────────

import { h } from './dom.js';
import { candidatas, sugerenciasDelJuego } from '../sistemas/aventura.js';
import { describirSituacion } from '../sistemas/situaciones.js';
import { tarjetaTirada } from './dado.js';

export function montarPanelAventura({ contenedor, catalogo: c, juego, eventos, autoguardado, aventurero, director }) {
  const entrada = h('textarea', {
    id: 'accion-libre', rows: 2, maxlength: c.aventura.maxMensaje,
    placeholder: 'Escribe lo que quieres hacer… (p. ej. «voy al bosque a buscar setas») · Intro para enviar', 'aria-label': 'Lo que quieres hacer',
  });
  const enviar = h('button', { type: 'submit', class: 'principal', id: 'hacer-accion' }, 'Hacer');
  const nota = h('p', { class: 'nota', id: 'nota-accion' });
  const formulario = h('form', { class: 'charla-form', id: 'accion-form' }, entrada, enviar, nota);
  const dinamico = h('div', { class: 'aventura-dinamico' });
  contenedor.replaceChildren(dinamico, formulario);

  const despues = () => { if (juego.leer().combate) location.hash = '#combate'; dibujar(); };

  formulario.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const texto = entrada.value;
    if (!texto.trim()) return;
    entrada.value = '';
    aventurero.escribir(texto).then((r) => {
      if (r === null && !entrada.value) entrada.value = texto; // no se envió: no se pierde
      despues();
    });
  });
  entrada.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter' && !ev.shiftKey && !ev.isComposing) { ev.preventDefault(); formulario.requestSubmit(); }
  });

  const elegir = (clave) => { aventurero.elegir(clave); despues(); };

  /** Sugerencias de Claude de la última escena, si siguen valiendo; si no, las del juego. */
  function sugerencias(estado) {
    const validas = new Set(candidatas(estado, c).map((x) => x.clave));
    const ultima = estado.relato.at(-1);
    const deClaude = (ultima?.sugerencias ?? []).filter((s) => validas.has(s.clave));
    if (deClaude.length) return { lista: deClaude, autor: 'Claude' };
    return { lista: sugerenciasDelJuego(estado, c), autor: 'juego' };
  }

  function dibujar() {
    const estado = juego.leer();
    const activo = autoguardado.activo && estado.jugador && estado.mundo.continente && !estado.combate;
    contenedor.hidden = !activo;
    const vacio = document.getElementById('aventura-vacia');
    if (vacio) {
      vacio.hidden = Boolean(activo) || Boolean(estado.combate && autoguardado.activo);
      if (autoguardado.activo && estado.jugador && !estado.mundo.continente) {
        vacio.replaceChildren('Tu viaje aún no ha empezado. ', h('a', { href: '#mapa' }, 'Ve al mapa para empezarlo'), '.');
      } else if (!activo) {
        vacio.replaceChildren('Todavía no hay personaje. ', h('a', { href: '#personaje' }, 'Empieza o continúa una partida'), ' para vivir la aventura.');
      }
    }
    if (estado.combate && autoguardado.activo && vacio) {
      vacio.hidden = false;
      vacio.replaceChildren('Estás en pleno combate. ', h('a', { href: '#combate' }, 'Vuelve a la pelea'), '.');
    }
    if (!activo) { dinamico.replaceChildren(); return; }
    const a = aventurero.info();
    const d = director.info();
    const conIA = estado.ajustes.narrador !== 'no' && a.disponible !== 'no';
    const sit = describirSituacion(estado, c);
    const partes = [h('h2', {}, '¿Qué haces?')];

    if (sit) {
      partes.push(h('section', { class: 'situacion', id: 'situacion' },
        h('h3', {}, sit.titulo),
        h('p', {}, sit.texto),
        h('div', { class: 'botones' }, sit.opciones.map((o) => h('button', {
          type: 'button', dataset: { opcion: o.id }, disabled: a.ocupado, onclick: () => elegir(`opcion:${o.id}`),
          title: o.tirada ? `Tirada de ${o.tirada.atributo} contra ${o.tirada.cd}` : '',
        }, o.texto, o.tirada ? h('small', {}, ` · ${o.tirada.atributo} ${o.tirada.cd}`) : null, o.especial ? h('small', {}, ` · ${o.especial}`) : null))),
        h('p', { class: 'nota' }, 'Si haces otra cosa, la dejas atrás.')));
    }

    const s = sugerencias(estado);
    const esperando = d.narrando && d.narrando.id === estado.relato.at(-1)?.id;
    const filtradas = sit ? s.lista.filter((x) => !x.clave.startsWith('opcion:')) : s.lista;
    if (filtradas.length) {
      partes.push(h('div', { class: 'sugerencias', id: 'sugerencias', dataset: { autor: s.autor } },
        h('span', { class: 'nota' }, esperando ? 'Sugerencias (Claude está pensando otras)…' : s.autor === 'Claude' ? 'Sugerencias de Claude:' : 'Sugerencias:'),
        filtradas.map((x) => h('button', {
          type: 'button', class: 'sugerencia', dataset: { sugerencia: x.clave }, disabled: a.ocupado, onclick: () => elegir(x.clave),
        }, x.texto))));
    }
    if (a.ocupado) partes.push(h('p', { class: 'nota pensando', id: 'interpretando' }, 'Claude interpreta lo que quieres hacer…'));
    if (a.resultado.tiradas?.length) {
      partes.push(h('div', { class: 'tiradas-vivas', id: 'tiradas-accion' },
        a.resultado.tiradas.map((t, i) => tarjetaTirada(t, { clave: `aventura:${a.resultado.id}:${i}`, grupo: 'aventura' }))));
    }
    const fallida = a.resultado.clase === 'bien' && a.resultado.tiradas?.some((t) => !t.exito);
    if (a.resultado.texto) partes.push(h('p', { class: `mensaje ${fallida ? 'neutro' : a.resultado.clase} espera-aventura`, role: 'status', id: 'resultado-accion' }, a.resultado.texto));
    if (a.motivo) partes.push(h('p', { class: 'nota aviso-narrador', id: 'aviso-accion' }, a.motivo));
    dinamico.replaceChildren(...partes);

    entrada.disabled = !conIA;
    enviar.disabled = !conIA || a.ocupado;
    nota.textContent = conIA
      ? 'Claude entiende lo que escribes y lo convierte en una acción del juego; el juego decide lo que pasa. Cada mensaje usa tu cuota de Claude.'
      : 'Sin IA se juega con las sugerencias y el mapa. Para escribir libremente, activa el narrador con Claude.';
  }

  eventos.escuchar('estado:cambiado', dibujar);
  eventos.escuchar('estado:reemplazado', dibujar);
  eventos.escuchar('director:cambio', dibujar);
  eventos.escuchar('aventurero:cambio', dibujar);
  eventos.escuchar('guardado:listo', dibujar);
  dibujar();
}
