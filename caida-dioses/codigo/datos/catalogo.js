// ─────────────────────────────────────────────────────────────
// CATÁLOGO DE DATOS
// Carga los archivos de /datos (razas, clases, atributos, reglas)
// y los REVISA antes de usarlos. Si al ampliar el contenido se
// escribe mal un dato (un atributo que no existe, un número fuera
// de rango...), el juego lo dice claramente al arrancar en vez de
// fallar más tarde de forma misteriosa.
// ─────────────────────────────────────────────────────────────

export const ARCHIVOS = ['juego', 'atributos', 'reglas', 'razas', 'clases'];

/** `leer(nombre)` devuelve el JSON de datos/<nombre>.json. */
export async function cargarCatalogo(leer) {
  const entradas = await Promise.all(ARCHIVOS.map(async (n) => [n, await leer(n)]));
  const crudo = Object.fromEntries(entradas);
  const catalogo = {
    juego: crudo.juego,
    atributos: crudo.atributos,
    reglas: crudo.reglas,
    razas: porId(crudo.razas.lista),
    clases: porId(crudo.clases.lista),
    ordenRazas: crudo.razas.lista.map((r) => r.id),
    ordenClases: crudo.clases.lista.map((c) => c.id),
  };
  return catalogo;
}

function porId(lista) {
  return Object.fromEntries(lista.map((x) => [x.id, x]));
}

/** Devuelve la lista de problemas encontrados (vacía si todo está bien). */
export function validarCatalogo(c) {
  const p = [];
  const ids = c.atributos?.lista?.map((a) => a.id) ?? [];
  const esAtributo = (id) => ids.includes(id);
  const entero = (v) => Number.isInteger(v);

  if (ids.length !== 6) p.push('atributos.json debe tener 6 atributos');
  const rep = c.atributos?.reparto;
  if (!rep || !entero(rep.presupuesto) || !entero(rep.minimo) || !entero(rep.maximo) || rep.minimo > rep.maximo) {
    p.push('atributos.json: el reparto no es válido');
  } else {
    for (let v = rep.minimo; v <= rep.maximo; v++) {
      if (!entero(rep.costes?.[v])) p.push(`atributos.json: falta el coste de ${v}`);
    }
  }
  const lim = c.atributos?.limites;
  if (!lim || !entero(lim.minimo) || !entero(lim.maximo)) p.push('atributos.json: faltan los límites');

  const reglas = c.reglas;
  if (!reglas || !entero(reglas.defensaBase)) p.push('reglas.json: falta defensaBase');
  if (!Array.isArray(reglas?.competenciaPorNivel) || reglas.competenciaPorNivel.length < reglas?.nivelMaximo) {
    p.push('reglas.json: competenciaPorNivel debe cubrir todos los niveles');
  }

  const efectosValidos = ['iniciativa', 'defensa', 'pv_por_nivel'];
  for (const [id, r] of Object.entries(c.razas ?? {})) {
    const donde = `raza «${id}»`;
    if (!r.nombre || !r.resumen || !r.trasfondo) p.push(`${donde}: falta nombre, resumen o trasfondo`);
    for (const [a, v] of Object.entries(r.bonos ?? {})) {
      if (!esAtributo(a)) p.push(`${donde}: bono a un atributo que no existe (${a})`);
      if (!entero(v) || Math.abs(v) > 3) p.push(`${donde}: bono de ${a} fuera de rango`);
    }
    for (const rasgo of r.rasgos ?? []) {
      if (!rasgo.nombre || !rasgo.descripcion) p.push(`${donde}: rasgo sin nombre o descripción`);
      for (const e of rasgo.efectos ?? []) {
        if (!efectosValidos.includes(e.tipo)) p.push(`${donde}: efecto desconocido «${e.tipo}»`);
        if (!entero(e.valor)) p.push(`${donde}: efecto «${e.tipo}» sin valor entero`);
      }
    }
  }
  if (!Object.keys(c.razas ?? {}).length) p.push('razas.json no tiene razas');

  for (const [id, k] of Object.entries(c.clases ?? {})) {
    const donde = `clase «${id}»`;
    if (!k.nombre || !k.resumen || !k.trasfondo) p.push(`${donde}: falta nombre, resumen o trasfondo`);
    if (![6, 8, 10, 12].includes(k.dadoGolpe)) p.push(`${donde}: dado de golpe no válido`);
    if (!k.atributosClave?.every(esAtributo)) p.push(`${donde}: atributos clave no válidos`);
    if (k.magia !== null && !esAtributo(k.magia)) p.push(`${donde}: atributo de magia no válido`);
    if (rep && k.repartoSugerido) {
      const err = problemasReparto(k.repartoSugerido, c.atributos);
      if (err.length) p.push(`${donde}: reparto sugerido no válido (${err.join('; ')})`);
    }
  }
  if (!Object.keys(c.clases ?? {}).length) p.push('clases.json no tiene clases');

  return p;
}

/** Comprueba un reparto de puntos de creación. */
export function problemasReparto(reparto, atributos) {
  const { presupuesto, minimo, maximo, costes } = atributos.reparto;
  const p = [];
  let gasto = 0;
  for (const { id, nombre } of atributos.lista) {
    const v = reparto?.[id];
    if (!Number.isInteger(v) || v < minimo || v > maximo) {
      p.push(`${nombre} debe estar entre ${minimo} y ${maximo}`);
    } else {
      gasto += costes[v];
    }
  }
  if (Object.keys(reparto ?? {}).some((k) => !atributos.lista.some((a) => a.id === k))) {
    p.push('Hay atributos que no existen');
  }
  if (gasto > presupuesto) p.push(`Se gastan ${gasto} puntos de ${presupuesto}`);
  return p;
}
