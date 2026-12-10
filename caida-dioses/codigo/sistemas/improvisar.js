// ─────────────────────────────────────────────────────────────
// SISTEMA: ACCIONES IMPROVISADAS
// Para todo lo que no está en la lista de acciones: trepar a un muro,
// pescar en el río, cantar en la taberna, forzar una puerta…
// Claude describe el intento con valores de listas cerradas
// (datos/improvisar.json): atributo, dificultad, premio y riesgo.
// Aquí se comprueba, se tira el dado y se aplica un efecto acotado.
// Claude nunca decide si sale bien ni cuánto se gana.
// ─────────────────────────────────────────────────────────────

import { avanzarHoras } from './tiempo.js';
import { anotarHecho } from './relato.js';
import { mapaActual, lugarActual, nivelZona, descubiertas, distanciaHex, revelarZona } from './mundo.js';
import { tiradaAtributo, aplicarEfectos, combateDeEfecto, resumenTirada } from './situaciones.js';
import { gentePresente, llamarGuardia } from './gente.js';
import { anotarNoticia } from './facciones.js';

const ATRIBUTOS = ['fue', 'des', 'con', 'int', 'sab', 'car'];

/** Limpia lo que propone Claude. Devuelve el intento válido o null. */
export function validarIntento(datos, c) {
  const I = c.improvisar;
  if (!I || !datos || typeof datos !== 'object') return null;
  const texto = String(datos.intento ?? '').replace(/\s+/g, ' ').trim().slice(0, 120);
  if (!texto) return null;
  const atributo = String(datos.atributo ?? '').toLowerCase().slice(0, 3);
  const dificultad = String(datos.dificultad ?? '').toLowerCase();
  const premio = String(datos.premio ?? 'nada').toLowerCase();
  const riesgo = String(datos.riesgo ?? 'nada').toLowerCase();
  if (!ATRIBUTOS.includes(atributo) || !(dificultad in I.dificultades) || !(premio in I.premios) || !(riesgo in I.riesgos)) return null;
  const faccion = c.facciones?.lista.some((f) => f.id === datos.faccion) ? datos.faccion : null;
  return { intento: texto, atributo, dificultad, premio, riesgo, faccion };
}

/** Lo que el jugador puede intentar ahora mismo (para el texto de ayuda). */
export function puedeImprovisar(estado) {
  return Boolean(estado.jugador && estado.mundo.continente && !estado.combate);
}

function revelarPista(estado, c) {
  const mapa = mapaActual(estado, c);
  const vistas = descubiertas(estado, mapa);
  const l = mapa.lugares.filter((x) => !vistas[x.y * mapa.ancho + x.x])
    .sort((a, b) => distanciaHex(estado.mundo.posicion, a) - distanciaHex(estado.mundo.posicion, b))[0];
  if (!l) return null;
  revelarZona(estado, mapa, l.x, l.y, 1);
  return `descubres en el mapa ${l.nombre}`;
}

/** Ejecuta el intento (ya validado). Devuelve el texto del resultado. */
export function improvisar(estado, intento, azar, c) {
  if (!puedeImprovisar(estado)) throw new Error('Ahora no puedes hacer eso');
  const I = c.improvisar;
  const mapa = mapaActual(estado, c);
  const { x, y } = estado.mundo.posicion;
  const l = lugarActual(estado, c);
  const nivel = l?.nivel ?? nivelZona(mapa, x, y, c);
  const seguro = Boolean(l && c.tiposLugar[l.tipo].seguro);
  let { premio, riesgo } = intento;
  // Lo que no tiene sentido aquí se rebaja.
  if (riesgo === 'combate' && seguro) riesgo = 'herida';
  const guardia = riesgo === 'guardia' ? gentePresente(estado, c).find((p) => p.oficio === 'guardia') : null;
  if (riesgo === 'guardia' && !guardia) riesgo = seguro ? 'herida' : 'combate';
  if ((premio === 'reputacion' || riesgo === 'reputacion') && !intento.faccion) {
    if (premio === 'reputacion') premio = 'nada';
    if (riesgo === 'reputacion') riesgo = 'nada';
  }
  // Límite de premios por día.
  const hoy = estado.tiempo.dia;
  if (!estado.improvisado || estado.improvisado.dia !== hoy) estado.improvisado = { dia: hoy, premios: 0 };
  const agotado = premio !== 'nada' && estado.improvisado.premios >= I.premiosPorDia;

  avanzarHoras(estado, I.horas);
  const cd = I.dificultades[intento.dificultad] + Math.floor(nivel / 4);
  const t = tiradaAtributo(estado, intento.atributo, cd, I.competentes[intento.atributo], azar, c);
  const textos = [t.texto];
  let efectos = [];
  let combate = null;

  if (t.exito) {
    if (agotado) {
      textos.push('Sale bien, aunque hoy ya no sacas nada más de esto.');
    } else if (premio !== 'nada') {
      estado.improvisado.premios++;
      const ef = { ...(I.premios[premio].efecto ?? {}) };
      if (premio === 'reputacion') ef.reputacion = { [intento.faccion]: I.premios.reputacion.efecto.reputacion };
      efectos = aplicarEfectos(estado, ef, nivel, azar, c);
      if (premio === 'pista') { const p = revelarPista(estado, c); if (p) efectos.push(p); }
    }
  } else if (riesgo === 'guardia') {
    textos.push(llamarGuardia(estado, guardia, `intentar ${intento.intento}`, azar, c));
    combate = 'la guardia';
  } else if (riesgo !== 'nada') {
    const ef = { ...(I.riesgos[riesgo].efecto ?? {}) };
    if (riesgo === 'reputacion') ef.reputacion = { [intento.faccion]: I.riesgos.reputacion.efecto.reputacion };
    efectos = aplicarEfectos(estado, ef, nivel, azar, c);
    if (riesgo === 'combate') combate = combateDeEfecto(estado, ef, nivel, azar, c);
  }
  if (t.exito && riesgo === 'guardia' && l) {
    anotarNoticia(estado, 'fechoria', `Dicen que en ${l.nombre} alguien consiguió ${intento.intento} sin que la guardia se enterase.`, estado.mundo.continente, c);
  }
  anotarHecho(estado, 'intento', {
    intento: intento.intento, atributo: t.atributo, tirada: t.exito ? 'éxito' : 'fallo', dado: resumenTirada(t), exito: t.exito || null, efectos: efectos.join(', ') || null,
    combate: combate && combate !== 'la guardia' ? combate : null, enTerreno: c.terrenos[mapa.terreno[y * mapa.ancho + x]].en,
    lugar: l?.nombre ?? null,
  });
  if (efectos.length) textos.push(`(${efectos.join(', ')})`);
  if (combate && combate !== 'la guardia') textos.push(`¡Combate: ${combate}!`);
  return `Intentas ${intento.intento}. ${textos.join(' ')}`;
}

