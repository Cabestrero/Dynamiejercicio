// ─────────────────────────────────────────────────────────────
// SISTEMA: PERSONAJE
// Reglas de creación y cálculo de la ficha.
//
// Principio: la partida guarda lo MÍNIMO (nombre, raza, clase, reparto
// de puntos, nivel, vida actual) y todo lo demás se CALCULA a partir
// de los datos. Así, si se corrige el bono de una raza en razas.json,
// los personajes ya creados se benefician sin tocar sus partidas.
//
// Cada valor calculado lleva su DESGLOSE ("Defensa 13 = 10 base + 2
// Destreza + 1 Escurridizo") para que se pueda comprobar a mano.
// ─────────────────────────────────────────────────────────────

import { problemasReparto } from '../datos/catalogo.js';

export const NOMBRE_MIN = 2;
export const NOMBRE_MAX = 30;

/** Modificador clásico: (puntuación − 10) / 2, redondeando hacia abajo. */
export function modificador(puntuacion) {
  return Math.floor((puntuacion - 10) / 2);
}

export function textoModificador(m) {
  return m >= 0 ? `+${m}` : `−${Math.abs(m)}`;
}

/** Puntos gastados en un reparto (los valores fuera de la tabla no cuentan). */
export function puntosGastados(reparto, atributos) {
  return atributos.lista.reduce((suma, { id }) => suma + (atributos.reparto.costes[reparto[id]] ?? 0), 0);
}

/** Reparto inicial: todo al mínimo. */
export function repartoInicial(atributos) {
  return Object.fromEntries(atributos.lista.map(({ id }) => [id, atributos.reparto.minimo]));
}

/** ¿Se puede subir/bajar este atributo un punto? */
export function puedeCambiar(reparto, id, delta, atributos) {
  const nuevo = reparto[id] + delta;
  const { minimo, maximo, presupuesto, costes } = atributos.reparto;
  if (nuevo < minimo || nuevo > maximo) return false;
  const gasto = puntosGastados(reparto, atributos) - costes[reparto[id]] + costes[nuevo];
  return gasto <= presupuesto;
}

/** Puntuaciones finales con su desglose: reparto + raza (+ mejoras futuras). */
export function atributosFinales(personaje, catalogo) {
  const raza = catalogo.razas[personaje.raza];
  const { minimo, maximo } = catalogo.atributos.limites;
  const salida = {};
  for (const { id, nombre } of catalogo.atributos.lista) {
    const partes = [{ texto: 'Reparto', valor: personaje.reparto[id] }];
    const bono = raza?.bonos?.[id] ?? 0;
    if (bono) partes.push({ texto: raza.nombre, valor: bono });
    const bruto = partes.reduce((s, x) => s + x.valor, 0);
    const valor = Math.min(maximo, Math.max(minimo, bruto));
    salida[id] = { id, nombre, valor, mod: modificador(valor), partes };
  }
  return salida;
}

function efectosDeRaza(raza, tipo) {
  const partes = [];
  for (const rasgo of raza?.rasgos ?? []) {
    for (const e of rasgo.efectos ?? []) {
      if (e.tipo === tipo) partes.push({ texto: rasgo.nombre, valor: e.valor });
    }
  }
  return partes;
}

const sumar = (partes) => partes.reduce((s, x) => s + x.valor, 0);
const valorDe = (partes, min = -Infinity) => ({ valor: Math.max(min, sumar(partes)), partes });

/** Todos los valores calculados de la ficha. */
export function calcularFicha(personaje, catalogo) {
  const raza = catalogo.razas[personaje.raza];
  const clase = catalogo.clases[personaje.clase];
  const atr = atributosFinales(personaje, catalogo);
  const nivel = personaje.nivel;
  const competencia = catalogo.reglas.competenciaPorNivel[nivel - 1];

  // Vida: nivel 1 = dado completo; cada nivel más = media del dado redondeada arriba.
  const medio = Math.floor(clase.dadoGolpe / 2) + 1;
  const pvPartes = [{ texto: `Dado de golpe (d${clase.dadoGolpe})`, valor: clase.dadoGolpe }];
  if (nivel > 1) pvPartes.push({ texto: `${nivel - 1} niveles × ${medio}`, valor: (nivel - 1) * medio });
  if (atr.con.mod) pvPartes.push({ texto: `Constitución × ${nivel}`, valor: atr.con.mod * nivel });
  for (const e of efectosDeRaza(raza, 'pv_por_nivel')) pvPartes.push({ texto: `${e.texto} × ${nivel}`, valor: e.valor * nivel });

  const defensa = [{ texto: 'Base', valor: catalogo.reglas.defensaBase }];
  if (atr.des.mod) defensa.push({ texto: 'Destreza', valor: atr.des.mod });
  defensa.push(...efectosDeRaza(raza, 'defensa'));

  const iniciativa = [{ texto: 'Destreza', valor: atr.des.mod }, ...efectosDeRaza(raza, 'iniciativa')];

  const ataque = (id, nombre) => valorDe([{ texto: 'Competencia', valor: competencia }, { texto: nombre, valor: atr[id].mod }]);

  return {
    raza,
    clase,
    nivel,
    atributos: atr,
    competencia,
    pvMax: valorDe(pvPartes, 1),
    defensa: valorDe(defensa),
    iniciativa: valorDe(iniciativa),
    ataqueCuerpo: ataque('fue', 'Fuerza'),
    ataqueDistancia: ataque('des', 'Destreza'),
    poder: clase.magia ? ataque(clase.magia, atr[clase.magia].nombre) : null,
    rasgos: [
      ...(raza.rasgos ?? []).map((r) => ({ ...r, origen: raza.nombre })),
      ...(clase.rasgos ?? []).map((r) => ({ ...r, origen: clase.nombre })),
    ],
  };
}

export function limpiarNombre(nombre) {
  return String(nombre ?? '').replace(/\s+/g, ' ').trim();
}

/** Problemas que impiden crear el personaje (vacío = se puede crear). */
export function problemasCreacion({ nombre, raza, clase, reparto }, catalogo) {
  const p = [];
  const n = limpiarNombre(nombre);
  if (n.length < NOMBRE_MIN || n.length > NOMBRE_MAX) p.push(`El nombre debe tener entre ${NOMBRE_MIN} y ${NOMBRE_MAX} letras`);
  else if (!/^[\p{L}][\p{L}\p{M}' -]*$/u.test(n)) p.push('El nombre solo puede tener letras, espacios, guiones y apóstrofos');
  if (!catalogo.razas[raza]) p.push('Elige una raza');
  if (!catalogo.clases[clase]) p.push('Elige una clase');
  p.push(...problemasReparto(reparto, catalogo.atributos));
  return p;
}

/** Crea los datos del personaje que se guardan en la partida. */
export function crearPersonaje(eleccion, catalogo) {
  const p = problemasCreacion(eleccion, catalogo);
  if (p.length) throw new Error(p.join('. '));
  const personaje = {
    nombre: limpiarNombre(eleccion.nombre),
    raza: eleccion.raza,
    clase: eleccion.clase,
    reparto: { ...eleccion.reparto },
    nivel: 1,
    experiencia: 0,
    pv: 0,
  };
  personaje.pv = calcularFicha(personaje, catalogo).pvMax.valor; // empieza con la vida completa
  return personaje;
}

/** Revisa un personaje guardado contra el catálogo actual. */
export function problemasPersonaje(personaje, catalogo) {
  if (personaje === null) return [];
  const p = [];
  if (!catalogo.razas[personaje.raza]) p.push(`La raza «${personaje.raza}» ya no existe en los datos`);
  if (!catalogo.clases[personaje.clase]) p.push(`La clase «${personaje.clase}» ya no existe en los datos`);
  if (!Number.isInteger(personaje.nivel) || personaje.nivel < 1 || personaje.nivel > catalogo.reglas.nivelMaximo) {
    p.push('Nivel fuera de rango');
  }
  return p;
}
