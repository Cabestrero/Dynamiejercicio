// ─────────────────────────────────────────────────────────────
// CATÁLOGO DE DATOS
// Carga los archivos de /datos (razas, clases, atributos, reglas)
// y los REVISA antes de usarlos. Si al ampliar el contenido se
// escribe mal un dato (un atributo que no existe, un número fuera
// de rango...), el juego lo dice claramente al arrancar en vez de
// fallar más tarde de forma misteriosa.
// ─────────────────────────────────────────────────────────────

export const ARCHIVOS = [
  'juego', 'atributos', 'reglas', 'razas', 'clases',
  'objetos/rarezas', 'objetos/propiedades', 'objetos/armas', 'objetos/armaduras', 'objetos/otros', 'objetos/legendarios',
  'habilidades', 'enemigos', 'encuentros',
];

const CATEGORIA_A_TIPO = { ligera: 'armadura', media: 'armadura', pesada: 'armadura', escudo: 'escudo' };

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
    rarezas: porId(crudo['objetos/rarezas'].lista),
    ordenRarezas: crudo['objetos/rarezas'].lista.map((r) => r.id),
    propiedades: porId(crudo['objetos/propiedades'].lista),
    legendarios: porId(crudo['objetos/legendarios'].lista),
    // Todos los objetos base en un solo índice, cada uno con su tipo.
    objetos: porId([
      ...crudo['objetos/armas'].lista.map((o) => ({ ...o, tipo: 'arma' })),
      ...crudo['objetos/armaduras'].lista.map((o) => ({ ...o, tipo: CATEGORIA_A_TIPO[o.categoria] ?? 'desconocido' })),
      ...crudo['objetos/otros'].lista,
    ]),
    habilidades: porId(crudo.habilidades.lista),
    enemigos: porId(crudo.enemigos.lista),
    encuentros: porId(crudo.encuentros.lista),
    ordenEncuentros: crudo.encuentros.lista.map((e) => e.id),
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

  const efectosValidos = ['iniciativa', 'defensa', 'pv_por_nivel', 'resistencia'];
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
        if (e.tipo === 'resistencia' ? !e.elemento : !entero(e.valor)) p.push(`${donde}: efecto «${e.tipo}» incompleto`);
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

  if (!Array.isArray(reglas?.experienciaPorNivel) || reglas.experienciaPorNivel.length < reglas?.nivelMaximo
    || reglas.experienciaPorNivel.some((v, i, a) => !entero(v) || (i > 0 && v <= a[i - 1]))) {
    p.push('reglas.json: experienciaPorNivel debe cubrir todos los niveles y crecer');
  }
  p.push(...problemasObjetos(c));
  p.push(...problemasCombate(c));
  return p;
}

const ESTADOS = ['envenenado', 'aturdido', 'inmovilizado', 'desconcertado', 'marcado', 'maldito', 'defendiendo', 'escudo_arcano', 'sombras', 'bendecido', 'inspirado', 'destrabado'];
const EFECTOS_HABILIDAD = ['curar', 'ataque_arma', 'ataque_magico', 'impacto_automatico', 'salvacion', 'estado_propio', 'estado_objetivo'];
// Dados con marcadores: «{escala}d8+{sab}», «{nivel*5}», «1d10+{nivel}».
const DADOS_FORMULA = /^(\d+|\{\w+(\*\d+)?\})(d\d+)?([+-](\d+|\{\w+(\*\d+)?\}))*$/;

function problemasCombate(c) {
  const p = [];
  const atributo = (id) => c.atributos.lista.some((a) => a.id === id);
  for (const [id, h] of Object.entries(c.habilidades ?? {})) {
    const donde = `habilidad «${id}»`;
    if (!c.clases[h.clase]) p.push(`${donde}: clase desconocida «${h.clase}»`);
    if (!h.nombre || !h.descripcion) p.push(`${donde}: falta nombre o descripción`);
    if (!['accion', 'adicional'].includes(h.coste)) p.push(`${donde}: coste no válido`);
    if (!['propio', 'enemigo'].includes(h.objetivo)) p.push(`${donde}: objetivo no válido`);
    if (h.usos !== null && !(Number.isInteger(h.usos?.base) && h.usos.base >= 1)) p.push(`${donde}: usos no válidos`);
    const e = h.efecto ?? {};
    if (!EFECTOS_HABILIDAD.includes(e.tipo)) p.push(`${donde}: efecto desconocido «${e.tipo}»`);
    for (const k of ['dados', 'danoExtra', 'danoContraTipos']) if (e[k] && !DADOS_FORMULA.test(e[k])) p.push(`${donde}: fórmula «${e[k]}» no válida`);
    if (e.estado && !ESTADOS.includes(e.estado)) p.push(`${donde}: estado desconocido «${e.estado}»`);
    if (e.alFallar && !ESTADOS.includes(e.alFallar.estado)) p.push(`${donde}: estado desconocido`);
  }
  for (const id of Object.keys(c.clases ?? {})) {
    if (!Object.values(c.habilidades ?? {}).some((h) => h.clase === id)) p.push(`clase «${id}»: no tiene habilidades de combate`);
  }
  for (const [id, en] of Object.entries(c.enemigos ?? {})) {
    const donde = `enemigo «${id}»`;
    if (!en.nombre || !en.descripcion) p.push(`${donde}: falta nombre o descripción`);
    if (!DADOS.test(en.pv ?? '')) p.push(`${donde}: pv no válidos`);
    for (const k of ['defensa', 'iniciativa', 'salvacion', 'xp', 'nivel']) if (!Number.isInteger(en[k])) p.push(`${donde}: ${k} no válido`);
    if (!['cuerpo', 'distancia', 'cobarde'].includes(en.comportamiento)) p.push(`${donde}: comportamiento no válido`);
    if (!en.ataques?.length) p.push(`${donde}: sin ataques`);
    for (const a of en.ataques ?? []) {
      if (!['cuerpo', 'distancia'].includes(a.alcance) || !Number.isInteger(a.ataque) || !DADOS.test(a.dano ?? '') || !a.tipoDano) {
        p.push(`${donde}: ataque «${a.nombre}» incompleto`);
      }
      if (a.efecto && (!ESTADOS.includes(a.efecto.estado) || !atributo(a.efecto.salvacion) || !Number.isInteger(a.efecto.cd))) {
        p.push(`${donde}: efecto del ataque «${a.nombre}» no válido`);
      }
    }
    if (en.botin?.oro && !DADOS.test(en.botin.oro)) p.push(`${donde}: oro del botín no válido`);
    if (en.botin?.rareza && !c.rarezas[en.botin.rareza]) p.push(`${donde}: rareza del botín no válida`);
  }
  for (const [id, e] of Object.entries(c.encuentros ?? {})) {
    const donde = `encuentro «${id}»`;
    if (!e.nombre || !e.descripcion) p.push(`${donde}: falta nombre o descripción`);
    if (!Array.isArray(e.nivel) || e.nivel.length !== 2 || e.nivel[0] > e.nivel[1]) p.push(`${donde}: niveles no válidos`);
    if (!e.enemigos?.length) p.push(`${donde}: sin enemigos`);
    for (const g of e.enemigos ?? []) {
      if (!c.enemigos[g.id]) p.push(`${donde}: enemigo desconocido «${g.id}»`);
      if (!Number.isInteger(g.cantidad) || g.cantidad < 1) p.push(`${donde}: cantidad no válida`);
    }
    if (e.distancia && !['cuerpo', 'lejos'].includes(e.distancia)) p.push(`${donde}: distancia no válida`);
  }
  return p;
}

const DADOS = /^\d+d\d+([+-]\d+)?$/;
const RASGOS_ARMA = ['ligera', 'sutil', 'dos_manos', 'pesada', 'arrojadiza', 'alcance'];
const EFECTOS_OBJETO = ['ataque', 'dano', 'defensa', 'iniciativa', 'pv_max', 'atributo', 'dano_extra', 'resistencia', 'al_impactar', 'especial'];

function problemasObjetos(c) {
  const p = [];
  const rarezas = c.rarezas ?? {};
  const objetos = c.objetos ?? {};
  if (!Object.keys(rarezas).length) return ['objetos/rarezas.json no tiene rarezas'];
  for (const [id, r] of Object.entries(rarezas)) {
    if (!r.nombre || !/^#[0-9a-f]{6}$/i.test(r.color ?? '')) p.push(`rareza «${id}»: falta nombre o color`);
    for (const k of ['encantamiento', 'propiedades', 'propiedadesAccesorio', 'multiplicadorValor', 'probabilidad']) {
      if (!Number.isInteger(r[k]) || r[k] < 0) p.push(`rareza «${id}»: ${k} no válido`);
    }
  }
  for (const [id, o] of Object.entries(objetos)) {
    const donde = `objeto «${id}»`;
    if (!o.nombre) p.push(`${donde}: sin nombre`);
    if (!(o.peso >= 0) || !(o.valor >= 0)) p.push(`${donde}: peso o valor no válidos`);
    if (o.tipo === 'arma') {
      if (!['sencilla', 'marcial'].includes(o.categoria)) p.push(`${donde}: categoría de arma no válida`);
      if (!['cuerpo', 'distancia'].includes(o.modo)) p.push(`${donde}: modo no válido`);
      if (!DADOS.test(o.dano ?? '') || (o.versatil && !DADOS.test(o.versatil))) p.push(`${donde}: daño no válido`);
      for (const r of o.rasgos ?? []) if (!RASGOS_ARMA.includes(r)) p.push(`${donde}: rasgo desconocido «${r}»`);
    } else if (o.tipo === 'armadura' || o.tipo === 'escudo') {
      if (!Number.isInteger(o.defensa)) p.push(`${donde}: defensa no válida`);
    } else if (o.tipo === 'consumible') {
      if (!rarezas[o.rareza]) p.push(`${donde}: rareza no válida`);
      if (o.cura && !DADOS.test(o.cura)) p.push(`${donde}: curación no válida`);
    } else if (o.tipo === 'accesorio') {
      if (!['amuleto', 'anillo'].includes(o.ranura)) p.push(`${donde}: ranura no válida`);
    } else if (o.tipo !== 'varios') {
      p.push(`${donde}: tipo desconocido «${o.tipo}»`);
    }
  }
  for (const [id, pr] of Object.entries(c.propiedades ?? {})) {
    const donde = `propiedad «${id}»`;
    if (!pr.nombre || !pr.descripcion) p.push(`${donde}: falta nombre o descripción`);
    if (!EFECTOS_OBJETO.includes(pr.efecto?.tipo)) p.push(`${donde}: efecto desconocido`);
    for (const r of Object.keys(pr.efecto?.valores ?? {})) if (!rarezas[r]) p.push(`${donde}: rareza desconocida «${r}»`);
    if (pr.efecto?.tipo === 'atributo' && !c.atributos.lista.some((a) => a.id === pr.efecto.atributo)) p.push(`${donde}: atributo no válido`);
  }
  for (const [id, l] of Object.entries(c.legendarios ?? {})) {
    const donde = `legendario «${id}»`;
    if (!objetos[l.base]) p.push(`${donde}: objeto base desconocido «${l.base}»`);
    if (!l.nombre || !l.historia) p.push(`${donde}: falta nombre o historia`);
    for (const pr of l.propiedades ?? []) {
      if (pr.propiedad && !c.propiedades[pr.propiedad]) p.push(`${donde}: propiedad desconocida «${pr.propiedad}»`);
      if (!pr.propiedad && (!pr.nombre || !EFECTOS_OBJETO.includes(pr.efecto?.tipo))) p.push(`${donde}: propiedad propia incompleta`);
    }
  }
  for (const [id, k] of Object.entries(c.clases ?? {})) {
    for (const e of k.equipoInicial ?? []) if (!objetos[e.objeto]) p.push(`clase «${id}»: equipo inicial desconocido «${e.objeto}»`);
    if (!Number.isInteger(k.oroInicial)) p.push(`clase «${id}»: falta oroInicial`);
  }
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
