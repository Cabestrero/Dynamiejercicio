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
import {
  RANURAS, nombreObjeto, propiedadesDe, encantamiento, pesoInventario, tieneRasgo,
} from './objetos.js';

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

/** Objetos equipados: [{ ranura, inst, base, nombre, props }]. */
export function equipados(personaje, catalogo) {
  const salida = [];
  for (const ranura of RANURAS) {
    const uid = personaje.equipo?.[ranura];
    if (!uid) continue;
    const inst = personaje.inventario?.find((o) => o.uid === uid);
    if (!inst || !catalogo.objetos[inst.base]) continue;
    salida.push({ ranura, inst, base: catalogo.objetos[inst.base], nombre: nombreObjeto(inst, catalogo), props: propiedadesDe(inst, catalogo) });
  }
  return salida;
}

/** Suma de una clase de efecto en todo lo equipado, como partes de desglose. */
function efectosEquipo(equipo, tipo, filtro = () => true) {
  const partes = [];
  for (const e of equipo) {
    for (const p of e.props) {
      if (p.efecto.tipo === tipo && filtro(p.efecto) && p.efecto.valor) partes.push({ texto: `${e.nombre}`, valor: p.efecto.valor });
    }
  }
  return partes;
}

/** Puntuaciones finales con su desglose: reparto + raza + objetos mágicos. */
export function atributosFinales(personaje, catalogo, equipo = equipados(personaje, catalogo)) {
  const raza = catalogo.razas[personaje.raza];
  const { minimo, maximo } = catalogo.atributos.limites;
  const salida = {};
  for (const { id, nombre } of catalogo.atributos.lista) {
    const partes = [{ texto: 'Reparto', valor: personaje.reparto[id] }];
    const bono = raza?.bonos?.[id] ?? 0;
    if (bono) partes.push({ texto: raza.nombre, valor: bono });
    partes.push(...efectosEquipo(equipo, 'atributo', (ef) => ef.atributo === id));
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

const PLURAL_ARMA = { sencilla: 'sencillas', marcial: 'marciales' };
const PLURAL_ARMADURA = { ligera: 'ligeras', media: 'medias', pesada: 'pesadas', escudo: 'escudos' };

export function competenteArma(clase, base) {
  if (clase.armas.includes(PLURAL_ARMA[base.categoria])) return true;
  return clase.armas.includes('ligeras') && (tieneRasgo(base, 'ligera') || tieneRasgo(base, 'sutil'));
}

export function competenteArmadura(clase, base) {
  return clase.armaduras.includes(PLURAL_ARMADURA[base.categoria]);
}

/** Ataque y daño con el arma de una ranura (o a puñetazos). */
function calcularArma(e, { atr, competencia, clase, raza, manoLibre }) {
  if (!e) {
    return {
      nombre: 'Sin arma (puños)', modo: 'cuerpo', tipoDano: 'contundente', extras: [], extrasDados: [], alImpactar: [], rasgos: [],
      atributo: 'fue', modAtributo: atr.fue.mod, competente: true,
      ataque: valorDe([{ texto: 'Competencia', valor: competencia }, { texto: 'Fuerza', valor: atr.fue.mod }]),
      dano: { dados: null, ...valorDe([{ texto: 'Golpe', valor: 1 }, { texto: 'Fuerza', valor: atr.fue.mod }], 1) },
    };
  }
  const b = e.base;
  let atributo = b.modo === 'distancia' ? 'des' : 'fue';
  if (tieneRasgo(b, 'sutil') && atr.des.mod > atr.fue.mod) atributo = 'des';
  const competente = competenteArma(clase, b);
  const ench = e.inst.rareza && b.tipo === 'arma' ? e.encantamiento : 0;

  const ataque = [];
  if (competente) ataque.push({ texto: 'Competencia', valor: competencia });
  ataque.push({ texto: atr[atributo].nombre, valor: atr[atributo].mod });
  if (ench) ataque.push({ texto: 'Encantamiento', valor: ench });
  for (const p of e.props) if (p.efecto.tipo === 'ataque' && p.efecto.valor) ataque.push({ texto: p.nombre, valor: p.efecto.valor });
  if (raza.tamano === 'pequeño' && tieneRasgo(b, 'pesada')) ataque.push({ texto: 'Pequeño con arma pesada', valor: -2 });

  const dados = b.versatil && manoLibre ? b.versatil : b.dano;
  const dano = [{ texto: atr[atributo].nombre, valor: atr[atributo].mod }];
  if (ench) dano.push({ texto: 'Encantamiento', valor: ench });
  for (const p of e.props) if (p.efecto.tipo === 'dano' && p.efecto.valor) dano.push({ texto: p.nombre, valor: p.efecto.valor });

  const extrasDados = e.props.filter((p) => p.efecto.tipo === 'dano_extra').map((p) => ({ dados: p.efecto.dano, elemento: p.efecto.elemento }));
  return {
    nombre: e.nombre, modo: b.modo, tipoDano: b.tipoDano, competente, aDosManos: Boolean(b.versatil && manoLibre),
    extras: extrasDados.map((x) => `${x.dados} ${x.elemento}`),
    extrasDados,
    alImpactar: e.props.filter((p) => p.efecto.tipo === 'al_impactar').map((p) => ({ ...p.efecto, nombre: p.nombre })),
    rasgos: b.rasgos ?? [],
    atributo,
    modAtributo: atr[atributo].mod,
    ataque: valorDe(ataque),
    dano: { dados, ...valorDe(dano) },
  };
}

/** Todos los valores calculados de la ficha. */
export function calcularFicha(personaje, catalogo) {
  const raza = catalogo.razas[personaje.raza];
  const clase = catalogo.clases[personaje.clase];
  const equipo = equipados(personaje, catalogo).map((e) => ({ ...e, encantamiento: encantamiento(e.inst, catalogo) }));
  const ranura = (r) => equipo.find((e) => e.ranura === r) ?? null;
  const atr = atributosFinales(personaje, catalogo, equipo);
  const nivel = personaje.nivel;
  const competencia = catalogo.reglas.competenciaPorNivel[nivel - 1];

  // Vida: nivel 1 = dado completo; cada nivel más = media del dado redondeada arriba.
  const medio = Math.floor(clase.dadoGolpe / 2) + 1;
  const pvPartes = [{ texto: `Dado de golpe (d${clase.dadoGolpe})`, valor: clase.dadoGolpe }];
  if (nivel > 1) pvPartes.push({ texto: `${nivel - 1} niveles × ${medio}`, valor: (nivel - 1) * medio });
  if (atr.con.mod) pvPartes.push({ texto: `Constitución × ${nivel}`, valor: atr.con.mod * nivel });
  for (const e of efectosDeRaza(raza, 'pv_por_nivel')) pvPartes.push({ texto: `${e.texto} × ${nivel}`, valor: e.valor * nivel });
  const aguante = catalogo.reglas.aguanteHeroico;
  if (aguante) pvPartes.push({ texto: 'Aguante de héroe', valor: aguante.base + aguante.porNivel * (nivel - 1) });
  pvPartes.push(...efectosEquipo(equipo, 'pv_max'));

  // Defensa: armadura (o 10) + Destreza según el tipo + escudo + magia + rasgos.
  const armadura = ranura('armadura');
  const escudo = ranura('manoSecundaria')?.base.tipo === 'escudo' ? ranura('manoSecundaria') : null;
  const defensa = [];
  if (armadura) {
    defensa.push({ texto: armadura.base.nombre, valor: armadura.base.defensa });
    const des = armadura.base.categoria === 'ligera' ? atr.des.mod
      : armadura.base.categoria === 'media' ? Math.min(2, atr.des.mod) : 0;
    if (des) defensa.push({ texto: armadura.base.categoria === 'media' && atr.des.mod > 2 ? 'Destreza (máx. +2)' : 'Destreza', valor: des });
    if (armadura.encantamiento) defensa.push({ texto: 'Encantamiento de la armadura', valor: armadura.encantamiento });
  } else {
    defensa.push({ texto: 'Base', valor: catalogo.reglas.defensaBase });
    if (atr.des.mod) defensa.push({ texto: 'Destreza', valor: atr.des.mod });
  }
  if (escudo) {
    defensa.push({ texto: escudo.base.nombre, valor: escudo.base.defensa });
    if (escudo.encantamiento) defensa.push({ texto: 'Encantamiento del escudo', valor: escudo.encantamiento });
  }
  defensa.push(...efectosEquipo(equipo, 'defensa'), ...efectosDeRaza(raza, 'defensa'));

  // Carga: Fuerza × 5 kg.
  const carga = { peso: pesoInventario(personaje, catalogo), capacidad: atr.fue.valor * 5 };
  carga.sobrecargado = carga.peso > carga.capacidad;

  const iniciativa = [{ texto: 'Destreza', valor: atr.des.mod }, ...efectosDeRaza(raza, 'iniciativa'), ...efectosEquipo(equipo, 'iniciativa')];
  for (const e of [armadura, escudo]) {
    if (e?.base.fuerzaMinima && atr.fue.valor < e.base.fuerzaMinima) {
      iniciativa.push({ texto: `${e.base.nombre} (pide Fuerza ${e.base.fuerzaMinima})`, valor: -2 });
    }
  }
  if (carga.sobrecargado) iniciativa.push({ texto: 'Sobrecarga', valor: -2 });

  const principal = ranura('armaPrincipal');
  const secundaria = ranura('manoSecundaria');
  const contexto = { atr, competencia, clase, raza, manoLibre: !secundaria };

  const resistencias = [
    ...(raza.rasgos ?? []).flatMap((r) => (r.efectos ?? []).filter((x) => x.tipo === 'resistencia').map((x) => x.elemento)),
    ...equipo.flatMap((e) => e.props.filter((p) => p.efecto.tipo === 'resistencia').map((p) => p.efecto.elemento)),
  ];

  return {
    raza,
    clase,
    nivel,
    atributos: atr,
    competencia,
    equipo,
    carga,
    resistencias: [...new Set(resistencias)],
    pvMax: valorDe(pvPartes, 1),
    defensa: valorDe(defensa),
    iniciativa: valorDe(iniciativa),
    arma: calcularArma(principal, contexto),
    armaSecundaria: secundaria?.base.tipo === 'arma' ? calcularArma(secundaria, { ...contexto, manoLibre: false }) : null,
    poder: clase.magia
      ? valorDe([{ texto: 'Competencia', valor: competencia }, { texto: atr[clase.magia].nombre, valor: atr[clase.magia].mod }])
      : null,
    rasgos: [
      ...(raza.rasgos ?? []).map((r) => ({ ...r, origen: raza.nombre })),
      ...(clase.rasgos ?? []).map((r) => ({ ...r, origen: clase.nombre })),
    ],
  };
}

/** La vida actual no puede superar la máxima (p. ej. al quitarse un objeto del Roble). */
export function ajustarVida(personaje, catalogo) {
  personaje.pv = Math.min(personaje.pv, calcularFicha(personaje, catalogo).pvMax.valor);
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
    oro: 0,
    inventario: [],
    equipo: Object.fromEntries(RANURAS.map((r) => [r, null])),
    contadorObjetos: 0,
    equipoInicialRecibido: false,
    usosGastados: {},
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
  for (const o of personaje.inventario ?? []) {
    if (!catalogo.objetos[o.base]) p.push(`El objeto «${o.base}» ya no existe en los datos`);
    if (!catalogo.rarezas[o.rareza]) p.push(`La rareza «${o.rareza}» ya no existe en los datos`);
    if (o.unico && !catalogo.legendarios[o.unico]) p.push(`La reliquia «${o.unico}» ya no existe en los datos`);
  }
  return p;
}
