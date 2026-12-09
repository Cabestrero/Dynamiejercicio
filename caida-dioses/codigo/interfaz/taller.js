// ─────────────────────────────────────────────────────────────
// INTERFAZ: TALLER DEL MOTOR (etapa 0)
// Pantalla de diagnóstico para ver y probar el núcleo.
// Regla de la interfaz: MUESTRA el estado y PIDE cambios al juego;
// nunca decide reglas ni modifica el estado por su cuenta.
// ─────────────────────────────────────────────────────────────

import { crearAzar, nuevoEstadoAzar, interpretarSemilla } from '../nucleo/azar.js';
import { crearEstadoInicial } from '../nucleo/estado.js';
import { avanzarHoras, describirMomento } from '../sistemas/tiempo.js';

const MAX_REGISTRO = 40;
const MAX_TIRADAS = 10;

export function montarTaller({ raiz, datos, juego, eventos, comprobaciones }) {
  const $ = (id) => document.getElementById(id);
  const tiradas = [];
  const registro = [];

  $('etapa').textContent = `Etapa ${datos.etapa} · ${datos.nombreEtapa} · motor ${datos.versionMotor}`;
  $('semilla-entrada').value = datos.semillaPorDefecto;

  // ── Comprobaciones ──────────────────────────────────────────
  const fallos = comprobaciones.filter((c) => !c.ok).length;
  $('resumen-comprobaciones').textContent = fallos
    ? `${fallos} de ${comprobaciones.length} comprobaciones han fallado`
    : `Las ${comprobaciones.length} comprobaciones han pasado`;
  $('resumen-comprobaciones').dataset.estado = fallos ? 'mal' : 'bien';
  $('comprobaciones').replaceChildren(
    ...comprobaciones.map((c) => {
      const li = document.createElement('li');
      li.dataset.estado = c.ok ? 'bien' : 'mal';
      const nombre = document.createElement('strong');
      nombre.textContent = c.nombre;
      const detalle = document.createElement('span');
      detalle.textContent = c.detalle;
      li.append(nombre, detalle);
      return li;
    }),
  );

  // ── Partida ─────────────────────────────────────────────────
  function pintarPartida() {
    const e = juego.leer();
    $('dato-nombre').textContent = e.meta.nombre;
    $('dato-semilla').textContent = String(e.semilla);
    $('dato-momento').textContent = describirMomento(e.tiempo);
    $('dato-cambios').textContent = String(e.meta.cambios);
    $('dato-version').textContent = `v${e.version}`;
    const huella = crearAzar(nuevoEstadoAzar(e.semilla));
    $('huella').textContent = Array.from({ length: 8 }, () => huella.dado(20)).join(' · ');
    $('crudo').textContent = JSON.stringify(e, null, 2);
  }

  $('f-semilla').addEventListener('submit', (ev) => {
    ev.preventDefault();
    try {
      const texto = $('semilla-entrada').value.trim();
      const semilla = interpretarSemilla(texto);
      juego.reemplazar(crearEstadoInicial({ semilla, nombre: texto }), `nueva partida con semilla "${texto}"`);
      $('error-semilla').textContent = '';
    } catch (error) {
      $('error-semilla').textContent = error.message;
    }
  });

  for (const boton of document.querySelectorAll('[data-horas]')) {
    boton.addEventListener('click', () => {
      const horas = Number(boton.dataset.horas);
      juego.cambiar(horas === 1 ? 'Pasa una hora' : `Pasan ${horas} horas`, (b) => avanzarHoras(b, horas));
    });
  }

  // ── Dados ───────────────────────────────────────────────────
  function tirar(expresion) {
    try {
      const r = juego.cambiar(`Tirada de ${expresion}`, (_b, azar) => azar.tirar(expresion));
      tiradas.unshift(r);
      tiradas.length = Math.min(tiradas.length, MAX_TIRADAS);
      $('error-dados').textContent = '';
      pintarTiradas();
    } catch (error) {
      $('error-dados').textContent = error.message;
    }
  }

  function pintarTiradas() {
    const lista = $('tiradas');
    if (!tiradas.length) {
      const li = document.createElement('li');
      li.className = 'vacio';
      li.textContent = 'Aún no hay tiradas en esta partida.';
      lista.replaceChildren(li);
      return;
    }
    lista.replaceChildren(
      ...tiradas.map((t) => {
        const li = document.createElement('li');
        const total = document.createElement('b');
        total.textContent = String(t.total);
        const det = document.createElement('span');
        const mod = t.modificador ? ` ${t.modificador > 0 ? '+' : '−'} ${Math.abs(t.modificador)}` : '';
        det.textContent = `${t.expresion}  [${t.tiradas.join(', ')}]${mod}`;
        li.append(total, det);
        return li;
      }),
    );
  }

  for (const boton of document.querySelectorAll('[data-dado]')) {
    boton.addEventListener('click', () => tirar(boton.dataset.dado));
  }
  $('f-dados').addEventListener('submit', (ev) => {
    ev.preventDefault();
    tirar($('expresion').value);
  });

  // ── Registro de eventos ─────────────────────────────────────
  function pintarRegistro() {
    $('registro').replaceChildren(
      ...registro.map((r) => {
        const li = document.createElement('li');
        const n = document.createElement('code');
        n.textContent = r.nombre;
        const d = document.createElement('span');
        d.textContent = r.texto;
        li.append(n, d);
        return li;
      }),
    );
  }

  eventos.escuchar('*', (datosEvento, nombre) => {
    const texto = datosEvento.descripcion ?? datosEvento.motivo ?? (datosEvento.version ? `versión ${datosEvento.version}` : '');
    registro.unshift({ nombre, texto });
    registro.length = Math.min(registro.length, MAX_REGISTRO);
    pintarRegistro();
  });
  eventos.escuchar('estado:cambiado', pintarPartida);
  eventos.escuchar('estado:reemplazado', () => {
    tiradas.length = 0;
    pintarTiradas();
    pintarPartida();
  });

  // ── Copiar el estado ────────────────────────────────────────
  $('copiar').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText($('crudo').textContent);
      $('copiar').textContent = 'Copiado';
    } catch {
      const sel = window.getSelection();
      sel.selectAllChildren($('crudo'));
      $('copiar').textContent = 'Seleccionado: pulsa Ctrl+C';
    }
    setTimeout(() => { $('copiar').textContent = 'Copiar'; }, 2500);
  });

  pintarPartida();
  pintarTiradas();
  raiz.dataset.listo = 'si';
}
