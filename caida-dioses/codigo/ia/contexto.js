// ─────────────────────────────────────────────────────────────
// CONTEXTO PARA EL DIRECTOR
// La IA no recuerda nada entre consultas: en cada una hay que
// mandarle quién es el jugador, dónde está, qué ha pasado antes y
// qué hechos debe narrar ahora. Aquí se construye ese texto a
// partir de la partida, sin modificarla.
// ─────────────────────────────────────────────────────────────

import { calcularFicha } from '../sistemas/personaje.js';
import { describirMomento } from '../sistemas/tiempo.js';
import { generarContinente, lugarEn } from '../sistemas/mundo.js';
import { textoEscena, textoVisible } from './plantillas.js';
import { bloqueSugerencias } from './acciones.js';
import { memoriaParaPrompt } from '../sistemas/memoria.js';

const recortar = (t, n) => (t.length > n ? `${t.slice(0, n - 1)}…` : t);

/** Qué hay en el sitio de la escena (o null si fue fuera del mapa). */
export function sitioEscena(estado, escena, c) {
  if (!escena.donde) return null;
  const mapa = generarContinente(estado.semilla, escena.donde.continente, c);
  const { x, y } = escena.donde;
  const t = c.terrenos[mapa.terreno[y * mapa.ancho + x]];
  const l = lugarEn(mapa, x, y);
  const def = c.continentes[mapa.id];
  return {
    continente: `${def.nombre} (${def.apodo})`, descripcionContinente: def.descripcion,
    terreno: t.nombre, descripcionTerreno: t.descripcion ?? '',
    lugar: l ? `${l.nombre}, ${c.tiposLugar[l.tipo].nombre.toLowerCase()}` : null,
  };
}

/** El texto completo que se manda a Claude para narrar una escena. */
export function construirPrompt(estado, escenaId, c) {
  const d = c.director;
  const escena = estado.relato.find((e) => e.id === escenaId);
  if (!escena) throw new Error('Esa escena ya no está en el relato');
  const j = estado.jugador;
  const partes = [];
  partes.push('Eres el narrador de un juego de rol para un solo jugador. El juego ya ha resuelto todas las reglas; tu trabajo es solo contar la escena.');
  partes.push(`MUNDO: ${d.mundo}`);
  partes.push(`ESTILO: ${d.estilo}`);

  if (j) {
    const f = calcularFicha(j, c);
    const salud = j.pv <= f.pvMax.valor / 4 ? 'muy malherido' : j.pv < f.pvMax.valor / 2 ? 'herido' : j.pv < f.pvMax.valor ? 'con algún rasguño' : 'en plena forma';
    partes.push(`PERSONAJE: ${j.nombre}, ${c.razas[j.raza].nombre.toLowerCase()} ${c.clases[j.clase].nombre.toLowerCase()} de nivel ${j.nivel}, ${salud}.`);
  }
  const sitio = sitioEscena(estado, escena, c);
  const momento = describirMomento({ dia: escena.dia, hora: escena.hora });
  if (sitio) {
    partes.push(`DÓNDE: ${sitio.lugar ? `${sitio.lugar}; ` : ''}terreno: ${sitio.terreno.toLowerCase()} (${sitio.descripcionTerreno}). Continente: ${sitio.continente}. ${sitio.descripcionContinente}`);
  }
  partes.push(`CUÁNDO: ${momento}.`);

  partes.push(...memoriaParaPrompt(estado, c));

  const previas = estado.relato.filter((e) => e.id < escena.id).slice(-d.escenasPrevias);
  if (previas.length) {
    partes.push('LO NARRADO JUSTO ANTES (para dar continuidad; no lo repitas):');
    for (const e of previas) partes.push(`- ${recortar(textoVisible(e, c), 500)}`);
  }

  partes.push('HECHOS DE ESTA ESCENA, en orden (datos del juego; son la verdad):');
  for (const h of escena.hechos) partes.push(`- ${JSON.stringify(h)}`);
  partes.push(`Resumen literal de esos hechos: ${textoEscena(escena, c)}`);

  partes.push('REGLAS:');
  for (const r of d.reglas) partes.push(`- ${r}`);
  partes.push(`- Entre ${d.palabras[0]} y ${d.palabras[1]} palabras.`);
  const sugerencias = estado.relato.at(-1)?.id === escena.id ? bloqueSugerencias(estado, c) : null;
  if (sugerencias) {
    partes.push(sugerencias);
    partes.push('Responde con el texto de la narración y, al final, la línea de SUGERENCIAS. Nada más.');
  } else partes.push('Responde únicamente con el texto de la narración.');
  return partes.join('\n');
}
