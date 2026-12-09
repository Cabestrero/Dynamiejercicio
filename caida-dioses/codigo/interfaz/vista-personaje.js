// ─────────────────────────────────────────────────────────────
// INTERFAZ: VISTA «PERSONAJE»
// Decide qué se ve según la situación de la partida:
//   · INICIO    si aún no se ha empezado ni cargado nada en esta visita,
//   · CREACIÓN  si la partida no tiene personaje,
//   · FICHA     si ya lo tiene.
// ─────────────────────────────────────────────────────────────

import { h, botonConfirmar } from './dom.js';
import { montarCreacion } from './creacion.js';
import { dibujarFicha } from './ficha.js';
import { crearEstadoInicial } from '../nucleo/estado.js';
import { interpretarSemilla } from '../nucleo/azar.js';
import { crearPersonaje, problemasPersonaje } from '../sistemas/personaje.js';
import { describirMomento } from '../sistemas/tiempo.js';
import { darEquipoInicial } from '../sistemas/inventario.js';
import { entrarEnMundo } from '../sistemas/mundo.js';
import { crearMundo } from '../nucleo/estado.js';

function semillaAleatoria() {
  const v = new Uint32Array(1);
  crypto.getRandomValues(v);
  return v[0];
}

export function montarVistaPersonaje({ contenedor, catalogo, juego, eventos, gestor, autoguardado }) {
  let modo = null;

  const mensaje = (texto, clase = '') => h('p', { class: `mensaje ${clase}`, role: 'status' }, texto);

  // ── Inicio ───────────────────────────────────────────────────
  async function dibujarInicio() {
    modo = 'inicio';
    const salida = h('p', { class: 'mensaje', role: 'status' });
    const semilla = h('input', { id: 'semilla-nueva', autocomplete: 'off', spellcheck: 'false', placeholder: 'al azar' });
    const continuar = h('div', { class: 'continuar' }, h('p', { class: 'nota' }, 'Buscando partidas guardadas…'));

    const nueva = () => {
      try {
        const texto = semilla.value.trim();
        const valor = texto ? interpretarSemilla(texto) : semillaAleatoria();
        juego.reemplazar(crearEstadoInicial({ semilla: valor, nombre: 'Nueva partida' }), 'nueva partida');
      } catch (error) {
        salida.textContent = error.message;
        salida.className = 'mensaje mal';
      }
    };

    contenedor.replaceChildren(h('div', { class: 'inicio' },
      h('h2', {}, 'Comienza tu historia'),
      h('p', { class: 'entrada' }, 'Los dioses han caído. Sus cuerpos yacen repartidos por cinco continentes, y lo que queda de su poder cambia el mundo. Elige quién serás en él.'),
      continuar,
      h('div', { class: 'nueva' },
        h('button', { type: 'button', class: 'principal', id: 'nueva-partida', onclick: nueva }, 'Nueva partida'),
        h('details', {},
          h('summary', {}, 'Elegir la semilla del mundo (opcional)'),
          h('label', { for: 'semilla-nueva', class: 'etiqueta' }, 'Semilla: un número o una palabra. La misma semilla genera el mismo mundo.'),
          semilla)),
      salida));

    try {
      const auto = (await gestor.listar()).find((r) => r.id === 'auto' && r.indice);
      if (modo !== 'inicio') return;
      if (!auto) {
        continuar.replaceChildren();
        return;
      }
      const s = auto.indice.resumen;
      continuar.replaceChildren(
        h('button', { type: 'button', class: 'principal', id: 'continuar', onclick: async (ev) => {
          ev.currentTarget.disabled = true;
          try {
            const { estado } = await gestor.cargar('auto');
            juego.reemplazar(estado, 'partida cargada de Autoguardado', { desdeRanura: 'auto' });
          } catch (error) {
            ev.currentTarget.disabled = false;
            salida.textContent = error.message;
            salida.className = 'mensaje mal';
          }
        } }, `Continuar: ${s.nombre}`),
        h('p', { class: 'nota' }, describirMomento(s)),
      );
    } catch (error) {
      continuar.replaceChildren(mensaje(`No se pudieron leer las partidas: ${error.message}`, 'mal'));
    }
  }

  // ── Creación ─────────────────────────────────────────────────
  function dibujarCreacion() {
    if (modo === 'creacion') return; // no reiniciar el borrador por cambios ajenos
    modo = 'creacion';
    montarCreacion({
      contenedor,
      catalogo,
      alCrear: (eleccion) => {
        juego.cambiar('Crear personaje', (b) => {
          b.jugador = crearPersonaje(eleccion, catalogo);
          darEquipoInicial(b.jugador, catalogo);
          entrarEnMundo(b, catalogo);
          b.meta.nombre = b.jugador.nombre;
          return b.jugador.nombre;
        });
      },
    });
  }

  // ── Ficha ────────────────────────────────────────────────────
  function dibujarVistaFicha(jugador) {
    modo = 'ficha';
    const problemas = problemasPersonaje(jugador, catalogo);
    if (problemas.length) {
      contenedor.replaceChildren(mensaje(`El personaje no encaja con los datos actuales: ${problemas.join('. ')}`, 'mal'));
      return;
    }
    contenedor.replaceChildren(
      dibujarFicha(jugador, catalogo),
      h('div', { class: 'acciones-ficha' },
        h('p', { class: 'nota' }, 'Mientras el juego está en construcción puedes borrar el personaje para probar otras combinaciones.'),
        botonConfirmar('Borrar personaje', () => juego.cambiar('Borrar personaje', (b) => { b.jugador = null; b.combate = null; b.mundo = crearMundo(); }))),
    );
  }

  function dibujar() {
    const estado = juego.leer();
    if (!autoguardado.activo) { if (modo !== 'inicio') dibujarInicio(); }
    else if (!estado.jugador) dibujarCreacion();
    else dibujarVistaFicha(estado.jugador);
  }

  eventos.escuchar('estado:reemplazado', () => { modo = null; dibujar(); });
  eventos.escuchar('estado:cambiado', dibujar);
  dibujar();
}
