// ─────────────────────────────────────────────────────────────
// SISTEMA: MUNDO VIVO
// Tras cada cambio de la partida (juego.cambiar → trasCambio) se
// mira si han empezado sucesos nuevos desde la última vez. Para
// cada uno: se anota la noticia, se aplica lo que pasa una sola vez
// (lugares limpiados que se vuelven a llenar) y, si estás en ese
// continente, se cuenta en el relato.
// ─────────────────────────────────────────────────────────────

import { derivarSemilla, crearAzar } from '../nucleo/azar.js';
import { sucesoDe, periodoDeDia } from './sucesos.js';
import { generarContinente } from './mundo.js';
import { anotarNoticia } from './facciones.js';
import { anotarHecho } from './relato.js';

/** Vuelve a llenar `n` lugares ya limpiados del continente. Devuelve sus nombres. */
function repoblar(estado, continente, n, periodo, c) {
  const mapa = generarContinente(estado.semilla, continente, c);
  const limpios = mapa.lugares.filter((l) => c.tiposLugar[l.tipo].explorable && estado.mundo.lugares[l.id]?.despejado);
  const az = crearAzar({ s: derivarSemilla(estado.semilla, `repoblar:${continente}:${periodo}`) });
  const elegidos = az.barajar(limpios).slice(0, n);
  for (const l of elegidos) estado.mundo.lugares[l.id] = { ...estado.mundo.lugares[l.id], despejado: false };
  return elegidos.map((l) => l.nombre);
}

/** Aplica los sucesos que han empezado desde la última vez. Devuelve cuántos. */
export function avanzarMundo(estado, c) {
  if (!c.sucesos || !estado.mundo) return 0;
  const actual = periodoDeDia(estado.tiempo.dia, c);
  // Partida nueva o de antes de la etapa 9: se empieza a contar desde hoy.
  if (!Number.isInteger(estado.mundo.periodo) || !estado.jugador || !estado.mundo.continente) {
    estado.mundo.periodo = actual;
    return 0;
  }
  let n = 0;
  for (let p = estado.mundo.periodo + 1; p <= actual; p++) {
    for (const k of c.ordenContinentes) {
      const s = sucesoDe(estado.semilla, k, p, c);
      if (!s) continue;
      n += 1;
      const nombre = c.continentes[k].nombre;
      const llenos = s.def.repoblar ? repoblar(estado, k, s.def.repoblar, p, c) : [];
      const extra = llenos.length ? ` Vuelven a estar ocupados: ${llenos.join(', ')}.` : '';
      anotarNoticia(estado, 'mundo', `${nombre}, día ${s.desde}: ${s.def.nombre}.${extra}`, k, c);
      if (k === estado.mundo.continente && estado.tiempo.dia <= s.hasta) {
        anotarHecho(estado, 'suceso', { nombre: s.def.nombre, descripcion: s.def.descripcion + extra, continente: nombre });
      }
    }
  }
  estado.mundo.periodo = actual;
  return n;
}
