// ─────────────────────────────────────────────────────────────
// SISTEMA: PROGRESO
// Experiencia, subida de nivel, habilidades de clase con usos
// limitados y descanso. Las fórmulas de las habilidades viven en
// datos/habilidades.json; aquí solo se interpretan.
// ─────────────────────────────────────────────────────────────

import { calcularFicha } from './personaje.js';
import { avanzarHoras } from './tiempo.js';

// ── Experiencia y nivel ───────────────────────────────────────

/** Experiencia total necesaria para tener ese nivel (null si no existe). */
export function experienciaParaNivel(nivel, c) {
  return c.reglas.experienciaPorNivel[nivel - 1] ?? null;
}

/** { actual, desde, hasta, maximo } para dibujar la barra de experiencia. */
export function progresoNivel(jugador, c) {
  const maximo = jugador.nivel >= c.reglas.nivelMaximo;
  return {
    actual: jugador.experiencia,
    desde: experienciaParaNivel(jugador.nivel, c),
    hasta: maximo ? null : experienciaParaNivel(jugador.nivel + 1, c),
    maximo,
  };
}

/**
 * Suma experiencia y sube los niveles que toquen. La vida máxima nueva
 * se suma a la actual (subir de nivel no cura las heridas que ya tenías,
 * pero tampoco te deja con menos margen).
 * Devuelve la lista de niveles alcanzados, p. ej. [2, 3].
 */
export function ganarExperiencia(jugador, xp, c) {
  if (!Number.isInteger(xp) || xp < 0) throw new Error('Experiencia no válida');
  jugador.experiencia += xp;
  const niveles = [];
  while (jugador.nivel < c.reglas.nivelMaximo && jugador.experiencia >= experienciaParaNivel(jugador.nivel + 1, c)) {
    const antes = calcularFicha(jugador, c).pvMax.valor;
    jugador.nivel += 1;
    const despues = calcularFicha(jugador, c).pvMax.valor;
    jugador.pv = Math.max(1, jugador.pv + (despues - antes));
    niveles.push(jugador.nivel);
  }
  return niveles;
}

// ── Habilidades ───────────────────────────────────────────────

export function habilidadesDe(jugador, c) {
  return Object.values(c.habilidades).filter((h) => h.clase === jugador.clase && (h.nivelMinimo ?? 1) <= jugador.nivel);
}

/** null = a voluntad. */
export function usosMaximos(habilidad, nivel) {
  if (habilidad.usos === null) return null;
  const { base, extraCada } = habilidad.usos;
  return base + (extraCada ? Math.floor((nivel - 1) / extraCada) : 0);
}

export function usosRestantes(jugador, habilidad) {
  const max = usosMaximos(habilidad, jugador.nivel);
  if (max === null) return null;
  return Math.max(0, max - (jugador.usosGastados?.[habilidad.id] ?? 0));
}

export function gastarUso(jugador, habilidad) {
  if (habilidad.usos === null) return;
  if (usosRestantes(jugador, habilidad) <= 0) throw new Error(`${habilidad.nombre}: no quedan usos (descansa para recuperarlos)`);
  jugador.usosGastados[habilidad.id] = (jugador.usosGastados[habilidad.id] ?? 0) + 1;
}

// ── Fórmulas de dados ─────────────────────────────────────────

/** Números que pueden aparecer entre llaves en las fórmulas. */
export function valoresFormula(jugador, c, ficha = calcularFicha(jugador, c)) {
  const n = jugador.nivel;
  const v = {
    nivel: n,
    mitadNivel: Math.ceil(n / 2),
    escala: 1 + Math.floor((n - 1) / 4),
    comp: ficha.competencia,
    poder: ficha.poder?.valor ?? ficha.competencia,
  };
  for (const [id, a] of Object.entries(ficha.atributos)) v[id] = a.mod;
  return v;
}

/**
 * Convierte «{escala}d8+{sab}+{mitadNivel}» en «1d8+4» (o en un número
 * si no hay dados). Los modificadores negativos se restan bien.
 */
export function resolverFormula(formula, valores) {
  const texto = String(formula).replace(/\{(\w+)(?:\*(\d+))?\}/g, (_, clave, mult) => {
    if (!(clave in valores)) throw new Error(`Fórmula con un valor desconocido: {${clave}}`);
    return String(valores[clave] * (mult ? Number(mult) : 1));
  });
  const terminos = texto.replace(/\s+/g, '').replace(/\+-/g, '-').replace(/--/g, '+').match(/[+-]?[^+-]+/g) ?? [];
  let dados = null;
  let plano = 0;
  for (const t of terminos) {
    const m = /^([+-]?)(\d+)d(\d+)$/.exec(t);
    if (m) {
      if (dados) throw new Error(`Fórmula con dos tipos de dados: ${formula}`);
      dados = `${Math.max(1, Number(m[2]))}d${m[3]}`;
    } else if (/^[+-]?\d+$/.test(t)) {
      plano += Number(t);
    } else {
      throw new Error(`Fórmula no válida: ${formula}`);
    }
  }
  if (!dados) return { dados: null, plano, texto: String(plano) };
  return { dados: plano ? `${dados}${plano > 0 ? '+' : ''}${plano}` : dados, plano, texto: plano ? `${dados}${plano > 0 ? '+' : ''}${plano}` : dados };
}

/** Tira una fórmula ya resuelta. Devuelve { total, texto }. */
export function tirarFormula(formula, valores, azar, { critico = false } = {}) {
  const f = resolverFormula(formula, valores);
  if (!f.dados) return { total: f.plano, texto: String(f.plano), expresion: f.texto };
  let expresion = f.dados;
  if (critico) expresion = expresion.replace(/^(\d+)d/, (_, n) => `${Number(n) * 2}d`);
  const t = azar.tirar(expresion);
  return { total: t.total, texto: `${t.expresion} [${t.tiradas.join(', ')}]${t.modificador ? (t.modificador > 0 ? ' + ' : ' − ') + Math.abs(t.modificador) : ''}`, expresion: t.expresion };
}

// ── Descanso ──────────────────────────────────────────────────

/** Descanso largo: vida al máximo, habilidades recuperadas, pasan unas horas. */
export function descansar(estado, c) {
  if (estado.combate) throw new Error('No puedes descansar en mitad de un combate');
  const j = estado.jugador;
  if (!j) throw new Error('No hay personaje');
  const max = calcularFicha(j, c).pvMax.valor;
  const recuperado = max - j.pv;
  j.pv = max;
  j.usosGastados = {};
  avanzarHoras(estado, c.reglas.descanso.horas);
  return `Descansas ${c.reglas.descanso.horas} horas: recuperas ${recuperado} PV y todas tus habilidades.`;
}
