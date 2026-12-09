// ─────────────────────────────────────────────────────────────
// SISTEMA: MEMORIA DE LA CAMPAÑA (etapa 10)
// La IA no recuerda nada entre consultas, y el relato solo guarda las
// escenas recientes. Aquí se guarda lo que debe durar:
//   · CAPÍTULOS de la crónica: cuando el relato crece, las escenas
//     más antiguas se cierran en un capítulo con un resumen del juego
//     (siempre) y, si se puede, otro escrito por Claude (ia/cronista.js).
//   · HITOS: lo importante (niveles, capítulos de la historia, fama,
//     encargos, travesías…), que nunca se olvida.
//   · GENTE CONOCIDA: con quién has hablado y lo que recuerda de ti.
// Todo es determinista y cabe en la partida guardada.
// ─────────────────────────────────────────────────────────────

import { textoVisible } from '../ia/plantillas.js';

const recortar = (t, n) => (t.length > n ? `${t.slice(0, n - 1)}…` : t);
const unir = (lista) => (lista.length < 2 ? lista.join('') : `${lista.slice(0, -1).join(', ')} y ${lista.at(-1)}`);
const distintos = (lista) => [...new Set(lista.filter(Boolean))];
const rellenar = (t, datos) => t.replace(/\{(\w+)\}/g, (_, k) => String(datos?.[k] ?? '…'));

/** Una línea corta para un hecho que merece ser hito (o null). */
function textoHito(h) {
  switch (h.tipo) {
    case 'capitulo': return h.final ? `Terminaste la historia: «${h.titulo}».` : `Cerraste el capítulo «${h.titulo}».`;
    case 'nivel': return `Alcanzaste el nivel ${h.nivel}.`;
    case 'fama': return `${h.faccion}: pasaste a ${h.nivel}.`;
    case 'encargo': return `Cumpliste el encargo «${h.titulo}» de ${h.quien}.`;
    case 'fallido': return `Fallaste el encargo «${h.titulo}» de ${h.quien}.`;
    case 'altercado': return `La guardia de ${h.lugar} te atacó por ${h.motivo}.`;
    case 'travesia': return `Cruzaste el mar de ${h.desde} a ${h.hacia}.`;
    case 'descubrimiento': return ['capital', 'santuario', 'mazmorra', 'puerto'].some((t) => h.tipoLugar?.includes(t)) ? `Descubriste ${h.lugar} (${h.tipoLugar}).` : null;
    case 'victoria': return h.despejado ? `Limpiaste ${h.despejado}.` : null;
    default: return null;
  }
}

/** Resumen del juego (sin IA) de un grupo de escenas. */
export function resumenDeEscenas(escenas) {
  const hechos = escenas.flatMap((e) => e.hechos);
  const de = (tipo) => hechos.filter((h) => h.tipo === tipo);
  const frases = [];
  const terrenos = distintos(de('viaje').flatMap((h) => h.terrenos ?? []));
  const llegadas = distintos(de('viaje').filter((h) => h.llegado).map((h) => h.destino));
  if (llegadas.length) frases.push(`Viajaste a ${unir(llegadas.slice(0, 4))}${terrenos.length ? ` cruzando ${unir(terrenos.slice(0, 3))}` : ''}.`);
  else if (terrenos.length) frases.push(`Recorriste ${unir(terrenos.slice(0, 4))}.`);
  const descubiertos = distintos(de('descubrimiento').map((h) => h.lugar));
  if (descubiertos.length) frases.push(`Descubriste ${unir(descubiertos.slice(0, 4))}.`);
  const travesias = de('travesia').map((h) => h.hacia);
  if (travesias.length) frases.push(`Embarcaste rumbo a ${unir(distintos(travesias))}.`);
  const victorias = distintos(de('victoria').map((h) => h.encuentro?.toLowerCase()));
  if (victorias.length) frases.push(`Venciste a ${unir(victorias.slice(0, 4))}.`);
  if (de('derrota').length) frases.push(`Caíste ${de('derrota').length === 1 ? 'una vez' : `${de('derrota').length} veces`} y despertaste malherido.`);
  const situaciones = distintos(de('situacion').map((h) => h.titulo?.toLowerCase()));
  if (situaciones.length) frases.push(`Te salió al paso ${unir(situaciones.slice(0, 3))}.`);
  const intentos = de('intento').filter((h) => h.exito).map((h) => h.intento);
  if (intentos.length) frases.push(`Conseguiste ${unir(distintos(intentos).slice(0, 3))}.`);
  for (const h of hechos) {
    const t = ['capitulo', 'encargo', 'fallido', 'altercado', 'nivel'].includes(h.tipo) ? textoHito(h) : null;
    if (t) frases.push(t);
  }
  return recortar(frases.join(' ') || 'Días tranquilos, sin nada que destacar.', 900);
}

/** Apunta un hito (sin repetir el último igual). */
function anotarHito(estado, dia, texto, c) {
  const m = estado.memoria;
  if (m.hitos.at(-1)?.texto === texto) return;
  m.hitos.push({ dia, texto });
  if (m.hitos.length > c.memoria.maxHitos) m.hitos.splice(0, m.hitos.length - c.memoria.maxHitos);
}

/**
 * Si el relato ha crecido, cierra las escenas más antiguas en un capítulo.
 * Se llama tras cada cambio de la partida (trasCambio en main.js).
 */
export function archivarRelato(estado, c) {
  const M = c.memoria;
  if (!M || !estado.memoria) return 0;
  let cerrados = 0;
  while (estado.relato.length >= M.guardarEscenas + M.porCapitulo) {
    const viejas = estado.relato.splice(0, M.porCapitulo);
    const m = estado.memoria;
    const n = (m.capitulos.at(-1)?.n ?? 0) + 1;
    for (const e of viejas) {
      for (const h of e.hechos) {
        if (!M.hitos.includes(h.tipo)) continue;
        const t = textoHito(h);
        if (t) anotarHito(estado, e.dia, t, c);
      }
    }
    const fuente = recortar(viejas.map((e) => `Día ${e.dia}: ${textoVisible(e, c)}`).join('\n'), M.fuenteMax);
    m.capitulos.push({
      n, desde: viejas[0].dia, hasta: viejas.at(-1).dia, titulo: null, resumen: resumenDeEscenas(viejas), narracion: null, fuente,
    });
    // Solo los últimos capítulos sin resumir conservan el texto completo.
    const pendientes = m.capitulos.filter((k) => k.narracion === null && k.fuente !== null);
    for (const k of pendientes.slice(0, -M.fuentesPendientes)) k.fuente = null;
    if (m.capitulos.length > M.maxCapitulos) m.capitulos.splice(0, m.capitulos.length - M.maxCapitulos);
    cerrados++;
  }
  return cerrados;
}

/** Guarda el resumen que Claude ha escrito de un capítulo. */
export function fijarCapitulo(estado, n, titulo, texto) {
  const k = estado.memoria.capitulos.find((x) => x.n === n);
  if (!k) throw new Error('Ese capítulo ya no está en la crónica');
  if (typeof texto !== 'string' || !texto.trim()) throw new Error('Resumen vacío');
  k.narracion = texto.trim().slice(0, 1200);
  k.titulo = typeof titulo === 'string' && titulo.trim() ? titulo.trim().slice(0, 60) : null;
  k.fuente = null;
}

/** El capítulo que el cronista debería escribir ahora (el más antiguo pendiente), o null. */
export function capituloPendiente(estado) {
  return estado.memoria?.capitulos.find((k) => k.narracion === null && k.fuente) ?? null;
}

// ── Gente conocida ───────────────────────────────────────────

/** Apunta que conoces a alguien y, si hay, una nota de lo que ha pasado. */
export function recordarPersona(estado, pnj, nota, c) {
  const M = c.memoria;
  if (!M || !estado.memoria) return;
  const m = estado.memoria;
  const hoy = estado.tiempo.dia;
  let p = m.conocidos[pnj.id];
  if (!p) {
    p = {
      nombre: pnj.nombre, oficio: pnj.oficioNombre, raza: pnj.razaNombre ?? '', lugar: pnj.lugarNombre ?? null,
      continente: estado.mundo.continente, primera: hoy, ultima: hoy, notas: [],
    };
    m.conocidos[pnj.id] = p;
    const ids = Object.keys(m.conocidos);
    if (ids.length > M.maxConocidos) {
      const viejo = ids.sort((a, b) => m.conocidos[a].ultima - m.conocidos[b].ultima)[0];
      delete m.conocidos[viejo];
    }
  }
  p.ultima = hoy;
  if (nota) {
    const texto = `Día ${hoy}: ${nota}`;
    if (!p.notas.some((x) => x.endsWith(nota) && x.startsWith(`Día ${hoy}:`))) p.notas.push(texto);
    if (p.notas.length > M.notasPorPersona) p.notas.splice(0, p.notas.length - M.notasPorPersona);
  }
}

/** Nota para una línea de conversación según su clave (o null). */
export function notaDeLinea(linea, c) {
  const t = c.memoria?.notas?.[linea?.clave];
  return t ? rellenar(t, linea.datos) : null;
}

/** Lo que recuerda alguien de ti, para el encargo de Claude. */
export function recuerdosDe(estado, pnjId, c) {
  const p = estado.memoria?.conocidos?.[pnjId];
  if (!p) return [];
  return p.notas.slice(-c.memoria.enPrompt.notas);
}

/** Gente conocida, de la más reciente a la más antigua. */
export function gente(estado) {
  return Object.entries(estado.memoria?.conocidos ?? {}).map(([id, p]) => ({ id, ...p })).sort((a, b) => b.ultima - a.ultima);
}

// ── Para los encargos de Claude ──────────────────────────────

/** Todos los hitos: los guardados y los de las escenas aún en el relato. */
export function hitosTodos(estado, c) {
  const recientes = [];
  for (const e of estado.relato ?? []) {
    for (const h of e.hechos) {
      if (!c.memoria?.hitos.includes(h.tipo)) continue;
      const t = textoHito(h);
      if (t && recientes.at(-1)?.texto !== t) recientes.push({ dia: e.dia, texto: t });
    }
  }
  return [...(estado.memoria?.hitos ?? []), ...recientes];
}

/** Líneas con la memoria de la campaña para el narrador (vacío si aún no hay). */
export function memoriaParaPrompt(estado, c) {
  const m = estado.memoria;
  if (!m || !c.memoria) return [];
  const { capitulos, hitos } = c.memoria.enPrompt;
  const partes = [];
  const caps = m.capitulos.slice(-capitulos);
  if (caps.length) {
    partes.push('LA CAMPAÑA HASTA AHORA (crónica de capítulos anteriores, para que haya continuidad; no la repitas):');
    for (const k of caps) partes.push(`- Días ${k.desde}–${k.hasta}${k.titulo ? `, «${k.titulo}»` : ''}: ${recortar(k.narracion ?? k.resumen, 700)}`);
  }
  const hs = hitosTodos(estado, c).slice(-hitos);
  if (hs.length) {
    partes.push('HITOS DEL PERSONAJE:');
    for (const x of hs) partes.push(`- Día ${x.dia}: ${x.texto}`);
  }
  return partes;
}
