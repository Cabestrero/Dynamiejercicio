// ─────────────────────────────────────────────────────────────
// INTERFAZ: PANEL DE GUARDADO
// Ranuras (guardar, cargar, borrar), exportar e importar.
// Solo muestra y pide: la lógica está en /guardado.
// ─────────────────────────────────────────────────────────────

import { leerArchivo } from '../guardado/paquete.js';
import { exportarPartida } from '../guardado/exportar.js';
import { DESCRIPCIONES } from '../guardado/conectar.js';
import { describirMomento } from '../sistemas/tiempo.js';

const TEXTO_SITUACION = {
  inactivo: 'Autoguardado: empieza o carga una partida para activarlo',
  pendiente: 'Autoguardado: cambios pendientes…',
  guardando: 'Autoguardado: guardando…',
  'al día': 'Autoguardado: al día',
  error: 'Autoguardado: falló',
};

const fecha = (ms) =>
  new Date(ms).toLocaleString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

export function montarPanelGuardado({ juego, eventos, gestor, tipo }) {
  const $ = (id) => document.getElementById(id);
  let ocupado = false;
  let repintarLuego = false; // un repintado esperando a que acabe una confirmación

  $('almacen-desc').textContent = DESCRIPCIONES[tipo];
  $('p-guardado').dataset.almacen = tipo;

  function mensaje(texto, clase = '') {
    $('mensaje-guardado').textContent = texto;
    $('mensaje-guardado').className = 'mensaje ' + clase;
  }

  /** Ejecuta una operación bloqueando los botones mientras dura. */
  async function operar(textoEspera, fn) {
    if (ocupado) return;
    ocupado = true;
    $('p-guardado').classList.add('ocupado');
    mensaje(textoEspera);
    try {
      await fn();
    } catch (error) {
      mensaje(error.message, 'mal');
    } finally {
      ocupado = false;
      $('p-guardado').classList.remove('ocupado');
    }
  }

  /** Botón peligroso: el primer clic pide confirmación, el segundo actúa. */
  function confirmarDosVeces(boton, accion) {
    if (boton.dataset.confirmar) {
      delete boton.dataset.confirmar;
      return accion();
    }
    const original = boton.textContent;
    boton.dataset.confirmar = '1';
    boton.textContent = '¿Seguro? Pulsa otra vez';
    setTimeout(() => {
      if (!boton.isConnected || !boton.dataset.confirmar) return;
      delete boton.dataset.confirmar;
      boton.textContent = original;
      if (repintarLuego) pintarRanuras();
    }, 4000);
  }

  function boton(texto, accion, { peligro = false } = {}) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = texto;
    if (peligro) b.className = 'peligro';
    b.addEventListener('click', () => (peligro ? confirmarDosVeces(b, accion) : accion()));
    return b;
  }

  /** Repinta las ranuras. Si hay una confirmación a medias, espera (salvo `forzar`). */
  async function pintarRanuras({ forzar = false } = {}) {
    if (!forzar && $('ranuras').querySelector('[data-confirmar]')) {
      repintarLuego = true;
      return null;
    }
    repintarLuego = false;
    const ranuras = await gestor.listar();
    const actual = juego.leer();
    $('ranuras').replaceChildren(
      ...ranuras.map((r) => {
        const li = document.createElement('li');
        li.dataset.ranura = r.id;
        const titulo = document.createElement('strong');
        titulo.textContent = r.nombre;
        const info = document.createElement('p');
        const acciones = document.createElement('div');
        acciones.className = 'botones';

        if (r.indice) {
          const s = r.indice.resumen;
          info.textContent = `${s.nombre} · ${describirMomento(s)} · guardada el ${fecha(r.indice.guardada)}`;
        } else {
          info.textContent = r.error ? `No se pudo leer: ${r.error}` : 'Vacía';
          info.className = 'vacio';
        }

        if (r.id !== 'auto') {
          const pisaOtra = r.indice && r.indice.resumen.id !== actual.meta.id;
          acciones.append(boton('Guardar aquí', () => guardar(r), { peligro: pisaOtra }));
        }
        if (r.indice) {
          acciones.append(boton('Cargar', () => cargar(r)));
          acciones.append(boton('Borrar', () => borrar(r), { peligro: true }));
        }
        li.append(titulo, info, acciones);
        return li;
      }),
    );
    return ranuras;
  }

  const guardar = (r) => operar(`Guardando en ${r.nombre}…`, async () => {
    await gestor.guardar(r.id, juego.leer());
    await pintarRanuras({ forzar: true });
    mensaje(`Partida guardada en ${r.nombre}.`, 'bien');
  });

  const cargar = (r) => operar(`Cargando ${r.nombre}…`, async () => {
    const { estado, pasos } = await gestor.cargar(r.id);
    juego.reemplazar(estado, `partida cargada de ${r.nombre}`, { desdeRanura: r.id });
    await pintarRanuras({ forzar: true });
    mensaje(`Cargada «${estado.meta.nombre}»${pasos.length ? ` (convertida: ${pasos.join(', ')})` : ''}.`, 'bien');
  });

  const borrar = (r) => operar(`Borrando ${r.nombre}…`, async () => {
    await gestor.borrar(r.id);
    await pintarRanuras({ forzar: true });
    mensaje(`${r.nombre} borrada.`, 'bien');
  });

  function cargarTexto(texto, origen) {
    const { estado, pasos } = leerArchivo(texto);
    juego.reemplazar(estado, `partida importada (${origen})`);
    mensaje(`Importada «${estado.meta.nombre}»${pasos.length ? ` (convertida: ${pasos.join(', ')})` : ''}.`, 'bien');
    pintarRanuras();
  }

  // ── Exportar e importar ───────────────────────────────────────
  $('exportar').addEventListener('click', () => operar('Preparando el archivo…', async () => {
    const r = await exportarPartida(juego.leer());
    $('texto-partida').value = r.texto;
    if (r.descargado) {
      mensaje('Archivo descargado. Guárdalo como copia de seguridad.', 'bien');
    } else {
      $('d-texto').open = true;
      mensaje(`${r.motivo} Tienes la partida como texto abajo: cópiala y guárdala.`);
    }
  }));

  $('importar').addEventListener('change', async (ev) => {
    const archivo = ev.target.files?.[0];
    ev.target.value = '';
    if (!archivo) return;
    await operar('Leyendo el archivo…', async () => cargarTexto(await archivo.text(), archivo.name));
  });

  $('cargar-texto').addEventListener('click', () =>
    operar('Leyendo el texto…', async () => cargarTexto($('texto-partida').value, 'texto pegado')));

  $('copiar-texto').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText($('texto-partida').value);
      mensaje('Texto copiado.', 'bien');
    } catch {
      $('texto-partida').select();
      mensaje('Texto seleccionado: pulsa Ctrl+C (o Copiar en el móvil).');
    }
  });

  // ── Reacciones ───────────────────────────────────────────────
  eventos.escuchar('autoguardado:situacion', ({ situacion, descripcion }) => {
    $('auto-situacion').textContent =
      situacion === 'error' ? `${TEXTO_SITUACION.error}: ${descripcion}` : TEXTO_SITUACION[situacion];
    $('auto-situacion').dataset.situacion = situacion;
    if (situacion === 'al día') pintarRanuras();
  });
  eventos.escuchar('estado:reemplazado', () => { if (!ocupado) pintarRanuras(); });

  $('p-guardado').classList.remove('cargando');
  return operar('Leyendo las partidas guardadas…', async () => {
    const ranuras = await pintarRanuras({ forzar: true });
    const auto = ranuras.find((r) => r.id === 'auto' && r.indice);
    mensaje(auto ? `Hay un autoguardado de «${auto.indice.resumen.nombre}»: pulsa Cargar en Autoguardado para continuar.` : '');
  });
}
