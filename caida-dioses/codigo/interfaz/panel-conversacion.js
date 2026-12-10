// ─────────────────────────────────────────────────────────────
// INTERFAZ: GENTE Y CONVERSACIONES
// Encima del mapa, cuando estás en un lugar habitado: quién hay y
// la conversación en curso. Se puede escribir libremente (lo
// interpreta Claude) o usar los botones (funcionan siempre, también
// sin IA). Las reglas están en sistemas/gente.js: aquí solo se
// muestra y se pide.
// ─────────────────────────────────────────────────────────────

import { h } from './dom.js';
import { gentePresente, conversacionActual, buscarPnj, actitudDe, terminarConversacion } from '../sistemas/gente.js';
import { nivelActitud } from '../sistemas/trato.js';
import { lugarActual } from '../sistemas/mundo.js';
import { textoLinea } from '../ia/plantillas.js';
import { pendientesCon } from '../sistemas/misiones.js';
import { dibujarDado } from './vista-combate.js';
import { tarjetaTirada } from './dado.js';
import { nombreFaccion } from '../sistemas/facciones.js';

const BOTONES = ['charlar', 'rumor', 'regatear', 'favor', 'trabajo', 'aceptar', 'entregar', 'amenazar', 'despedirse'];

export function montarPanelConversacion({ contenedor, catalogo: c, juego, eventos, autoguardado, conversador }) {
  let aviso = { texto: '', clase: '' };
  // Para animar solo las tiradas nuevas: cada conversación lleva un número,
  // y las líneas que ya estaban al cargar la partida no ruedan.
  let charla = null;
  let charlas = 0;
  let cargando = true;
  function seguirCharla(k) {
    if (!k) { charla = null; return null; }
    if (!charla || charla.pnj !== k.pnj || k.lineas.length < charla.n) {
      charla = { pnj: k.pnj, numero: ++charlas, desde: cargando ? Math.max(0, ...k.lineas.map((x) => x.id)) : 0 };
    }
    charla.n = k.lineas.length;
    return charla;
  }

  const dinamico = h('div', { class: 'charla-dinamico' });
  const entrada = h('textarea', {
    id: 'mensaje-charla', rows: 2, maxlength: c.conversacion.maxMensaje,
    placeholder: 'Escribe lo que dices o haces… (Intro para enviar)', 'aria-label': 'Lo que dices',
  });
  const enviar = h('button', { type: 'submit', class: 'principal', id: 'enviar-charla' }, 'Decir');
  const nota = h('p', { class: 'nota', id: 'nota-charla' });
  const formulario = h('form', { class: 'charla-form', id: 'charla-form' }, entrada, enviar, nota);
  formulario.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const texto = entrada.value;
    if (!texto.trim()) return;
    entrada.value = '';
    aviso = { texto: '', clase: '' };
    conversador.escribir(texto).then((r) => {
      if (r === null && !entrada.value) entrada.value = texto; // no se envió: se recupera para no perderlo
      despues(r?.aviso);
    });
  });
  entrada.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter' && !ev.shiftKey && !ev.isComposing) { ev.preventDefault(); formulario.requestSubmit(); }
  });
  contenedor.replaceChildren(dinamico, formulario);

  function despues(texto) {
    if (texto) aviso = { texto, clase: 'mal' };
    if (juego.leer().combate) location.hash = '#combate';
    dibujar();
  }

  function boton(texto, accion, attrs = {}) {
    return h('button', { type: 'button', ...attrs, onclick: accion }, texto);
  }

  function lineaHTML(l, k, pnj, d) {
    if (l.quien === 'sistema') {
      if (l.tirada && charla) {
        return h('li', { class: 'charla-sistema con-tirada' },
          tarjetaTirada(l.tirada, { clave: `charla:${charla.numero}:${l.id}`, grupo: 'charla', tam: 52, animar: l.id > charla.desde }));
      }
      return h('li', { class: 'charla-sistema' },
        l.dados ? h('span', { class: 'dados-linea' }, l.dados.map((x) => dibujarDado(x))) : null,
        h('span', {}, l.texto));
    }
    if (l.quien === 'jugador') return h('li', { class: `charla-jugador${l.accion ? ' accion' : ''}` }, h('p', {}, l.texto));
    const escribiendo = d.respuesta?.id === l.id;
    const texto = escribiendo && d.respuesta.texto ? d.respuesta.texto : textoLinea(l, c, k.pnj);
    const ultimaTirada = charla ? Math.max(-1, ...k.lineas.filter((x) => x.tirada && x.id > charla.desde).map((x) => x.id)) : -1;
    const espera = ultimaTirada >= 0 && l.id > ultimaTirada ? ' espera-charla' : '';
    return h('li', { class: `charla-pnj${escribiendo ? ' escribiendo' : ''}${espera}`, dataset: { linea: String(l.id), autor: typeof l.texto === 'string' ? 'Claude' : 'plantillas' } },
      h('b', {}, pnj.nombre), h('p', {}, texto));
  }

  function dibujar() {
    const estado = juego.leer();
    const gente = autoguardado.activo ? gentePresente(estado, c) : [];
    const k = autoguardado.activo ? conversacionActual(estado, c) : null;
    seguirCharla(k);
    if (autoguardado.activo) cargando = false;
    const l = autoguardado.activo && estado.mundo.continente && !estado.combate ? lugarActual(estado, c) : null;
    const proscrito = l ? estado.mundo.lugares[l.id]?.proscrito : null;
    const buscado = proscrito && proscrito > estado.tiempo.dia;
    contenedor.hidden = !gente.length && !buscado;
    if (contenedor.hidden) { dinamico.replaceChildren(); formulario.hidden = true; return; }
    const d = conversador.info();
    const conIA = estado.ajustes.narrador !== 'no' && d.disponible !== 'no';

    const partes = [h('h2', {}, `Gente de ${l.nombre}`)];
    if (buscado) {
      partes.push(h('p', { class: 'mensaje mal', id: 'aviso-buscado' }, `La guardia te busca: nadie te atenderá aquí hasta el día ${proscrito}.`));
      dinamico.replaceChildren(...partes);
      formulario.hidden = true;
      return;
    }

    partes.push(h('ul', { class: 'lista-gente', id: 'lista-gente' }, gente.map((p) => {
      const activo = k?.pnj === p.id;
      return h('li', { class: activo ? 'activo' : '' },
        h('span', {}, h('strong', {}, p.nombre), h('small', {}, ` ${p.oficioNombre} · ${p.razaNombre.toLowerCase()}${p.faccion ? ` · ${nombreFaccion(p.faccion, c)}` : ''}`),
          h('span', { class: `actitud actitud-${p.nivel}`, title: `Actitud: ${p.actitud}` }, p.nivelNombre),
          p.descuento ? h('span', { class: 'actitud actitud-amigable' }, `−${Math.round(p.descuento * 100)} %`) : null,
          pendientesCon(estado, p.id).length ? h('span', { class: 'actitud marca-encargo', title: 'Puedes cobrar o entregar un encargo' }, '★ encargo') : null),
        boton(activo && !k.cerrada ? 'Hablando' : 'Hablar', () => { aviso = { texto: '', clase: '' }; conversador.empezar(p.id).then(() => dibujar()); }, {
          dataset: { hablar: p.oficio }, disabled: !p.habla || Boolean(d.ocupado) || (activo && !k.cerrada), title: p.habla ? '' : p.rechazo ? `${p.nombre} no habla con enemigos de ${nombreFaccion(p.faccion, c)}` : `${p.nombre} no quiere hablar contigo`,
        }));
    })));

    if (k) {
      const pnj = buscarPnj(estado, k.pnj, c);
      const oficio = c.gente.oficios.find((o) => o.id === pnj.oficio);
      const nivel = nivelActitud(actitudDe(estado, pnj, c), c);
      const registro = h('ol', { class: 'charla-registro', id: 'charla', 'aria-live': 'polite' },
        k.lineas.map((x) => lineaHTML(x, k, pnj, d)),
        d.ocupado === 'interpretando' ? h('li', { class: 'charla-sistema pensando' }, 'Claude interpreta lo que dices…') : null);
      partes.push(h('section', { class: 'charla', id: 'conversacion-activa' },
        h('p', { class: 'nota charla-quien' }, `${pnj.nombre}, ${pnj.oficioNombre}. ${pnj.rasgo.charAt(0).toUpperCase()}${pnj.rasgo.slice(1)}. Actitud: ${nivel.nombre.toLowerCase()}.`),
        registro));
      const acciones = [];
      if (k.cerrada) {
        acciones.push(boton('Cerrar', () => { try { juego.cambiar('Cerrar conversación', (b) => terminarConversacion(b)); } catch { /* nada */ } }, { id: 'cerrar-charla' }));
      } else {
        for (const id of BOTONES) {
          if (id === 'regatear' && !oficio.servicio) continue;
          if (id === 'favor' && !oficio.favor) continue;
          if (id === 'aceptar' && !k.oferta) continue;
          if (id === 'entregar' && !pendientesCon(estado, pnj.id).length) continue;
          const def = c.gente.intenciones.find((i) => i.id === id);
          acciones.push(boton(def.boton, () => { aviso = { texto: '', clase: '' }; conversador.accion(id).then(despues); }, {
            dataset: { intencion: id }, disabled: Boolean(d.ocupado), class: id === 'amenazar' ? 'peligro' : ['aceptar', 'entregar'].includes(id) ? 'principal' : '',
          }));
        }
        if (k.pendiente === 'atacar') {
          acciones.push(boton('Atacar', () => { conversador.atacar().then(despues); }, { id: 'confirmar-ataque', class: 'peligro', disabled: Boolean(d.ocupado) }));
        }
      }
      partes.push(h('div', { class: 'botones charla-botones' }, acciones));
      formulario.hidden = k.cerrada;
      entrada.disabled = !conIA;
      enviar.disabled = !conIA || Boolean(d.ocupado);
      nota.textContent = conIA
        ? 'Claude interpreta lo que escribes y el juego decide el resultado. Cada mensaje usa tu cuota de Claude.'
        : 'Sin IA se habla con los botones. Para escribir libremente, activa el narrador con Claude.';
      requestAnimationFrame(() => { registro.scrollTop = registro.scrollHeight; });
    } else {
      formulario.hidden = true;
      partes.push(h('p', { class: 'nota' }, 'Habla con alguien para pedir rumores, trabajo, regatear o pedir un favor. Lo que piensen de ti cambia sus precios.'));
    }
    if (d.motivo) partes.push(h('p', { class: 'nota aviso-narrador', id: 'aviso-charla' }, d.motivo));
    if (aviso.texto) partes.push(h('p', { class: `mensaje ${aviso.clase}`, role: 'status' }, aviso.texto));
    dinamico.replaceChildren(...partes);
  }

  eventos.escuchar('estado:cambiado', dibujar);
  eventos.escuchar('estado:reemplazado', () => { aviso = { texto: '', clase: '' }; charla = null; cargando = true; dibujar(); });
  eventos.escuchar('conversador:cambio', dibujar);
  eventos.escuchar('guardado:listo', dibujar);
  dibujar();
}
