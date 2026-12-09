// Jugador automático sencillo para las pruebas de equilibrio: no es
// parte del juego. Elige una acción razonable entre las disponibles.

import { opcionesJugador } from '../../codigo/sistemas/combate.js';
import { calcularFicha } from '../../codigo/sistemas/personaje.js';

const LANZADORES = ['mago', 'brujo', 'bardo'];
const TRUCOS = ['rayo_escarcha', 'llama_sagrada', 'descarga_sobrenatural', 'burla_cruel'];
const GOLPES = ['golpe_demoledor', 'ataque_furtivo', 'disparo_certero', 'golpe_divino', 'proyectil_magico'];

export function elegirAccion(estado, c) {
  const k = estado.combate;
  const j = estado.jugador;
  const f = calcularFicha(j, c);
  const libres = opcionesJugador(estado, c).filter((o) => !o.motivo);
  const de = (pred) => libres.find((o) => pred(o.accion));
  const hab = (id, objetivo) => de((a) => a.tipo === 'habilidad' && a.id === id && (!objetivo || a.objetivo === objetivo));

  const enemigos = Object.values(k.luchadores).filter((l) => l.bando === 'enemigo' && !l.fuera);
  const cerca = enemigos.filter((l) => l.distancia === 'cuerpo').sort((a, b) => a.pv - b.pv);
  const objetivo = (cerca[0] ?? [...enemigos].sort((a, b) => a.pv - b.pv)[0])?.id;

  // 1. Curarse si va mal.
  if (j.pv < f.pvMax.valor * 0.4) {
    const cura = de((a) => a.tipo === 'habilidad' && c.habilidades[a.id].efecto.tipo === 'curar')
      ?? de((a) => a.tipo === 'objeto');
    if (cura) return cura.accion;
  }
  // 2. Acciones adicionales útiles.
  for (const id of ['marca_cazador', 'maleficio']) { const o = hab(id, objetivo); if (o) return o.accion; }
  { const o = hab('escudo_arcano') ?? hab('armadura_sombras') ?? (cerca.length ? hab('bendicion') : null); if (o) return o.accion; }
  { const o = hab('inspiracion'); if (o) return o.accion; }
  if (j.pv < f.pvMax.valor * 0.5) { const o = hab('segundo_aliento') ?? hab('palabra_curativa'); if (o) return o.accion; }

  // 3. Acercarse si pega cuerpo a cuerpo y su objetivo está lejos.
  const lanzador = LANZADORES.includes(j.clase);
  if (!lanzador && f.arma.modo === 'cuerpo' && !cerca.length) {
    const o = de((a) => a.tipo === 'acercarse' && a.objetivo === objetivo) ?? de((a) => a.tipo === 'acercarse');
    if (o) return o.accion;
  }
  // 4. Atacar (aprovechando vulnerabilidades).
  const vuln = c.enemigos[k.luchadores[objetivo]?.base]?.vulnerabilidades ?? [];
  for (const id of TRUCOS) {
    const h = c.habilidades[id];
    const o = h && vuln.includes(h.efecto.elemento) ? hab(id, objetivo) : null;
    if (o) return o.accion;
  }
  for (const id of GOLPES) { const o = hab(id, objetivo) ?? hab(id); if (o) return o.accion; }
  // Desde nivel 5 el truco del sacerdote (2d10+) pega más que su maza.
  if (lanzador || (j.clase === 'sacerdote' && j.nivel >= 5)) for (const id of TRUCOS) { const o = hab(id, objetivo) ?? hab(id); if (o) return o.accion; }
  const ataque = de((a) => a.tipo === 'atacar' && a.mano === 'principal' && a.objetivo === objetivo)
    ?? de((a) => a.tipo === 'atacar' && a.mano === 'principal');
  if (ataque) return ataque.accion;
  for (const id of TRUCOS) { const o = hab(id, objetivo) ?? hab(id); if (o) return o.accion; }
  const segunda = de((a) => a.tipo === 'atacar' && a.mano === 'secundaria');
  if (segunda) return segunda.accion;
  const guardia = de((a) => a.tipo === 'defender');
  if (guardia) return guardia.accion;
  return { tipo: 'fin_turno' };
}
