// ─────────────────────────────────────────────────────────────
// CATÁLOGO DE DATOS
// Carga los archivos de /datos (razas, clases, atributos, reglas)
// y los REVISA antes de usarlos. Si al ampliar el contenido se
// escribe mal un dato (un atributo que no existe, un número fuera
// de rango...), el juego lo dice claramente al arrancar en vez de
// fallar más tarde de forma misteriosa.
// ─────────────────────────────────────────────────────────────

import { INTENCIONES, CLAVES_RESPUESTA } from '../sistemas/gente.js';
import { TIPOS_HECHO } from '../sistemas/relato.js';
import { resolverFormula } from '../sistemas/progreso.js';
import { ICONOS } from '../interfaz/dibujos.js';

export const ARCHIVOS = [
  'juego', 'atributos', 'reglas', 'razas', 'clases',
  'objetos/rarezas', 'objetos/propiedades', 'objetos/armas', 'objetos/armaduras', 'objetos/otros', 'objetos/legendarios',
  'habilidades', 'enemigos', 'encuentros',
  'mundo/terrenos', 'mundo/continentes', 'mundo/lugares',
  'ia/director', 'ia/plantillas',
  'gente', 'ia/conversacion',
  'misiones', 'facciones', 'sucesos', 'situaciones', 'ia/aventura', 'improvisar', 'memoria', 'graficos',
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
    terrenos: porId(crudo['mundo/terrenos'].lista),
    continentes: porId(crudo['mundo/continentes'].lista),
    ordenContinentes: crudo['mundo/continentes'].lista.map((x) => x.id),
    continenteInicial: crudo['mundo/continentes'].inicial,
    tiposLugar: porId(crudo['mundo/lugares'].lista),
    director: crudo['ia/director'],
    plantillas: crudo['ia/plantillas'],
    gente: crudo.gente,
    conversacion: crudo['ia/conversacion'],
    misiones: crudo.misiones,
    facciones: crudo.facciones,
    sucesos: crudo.sucesos,
    situaciones: crudo.situaciones,
    aventura: crudo['ia/aventura'],
    improvisar: crudo.improvisar,
    memoria: crudo.memoria,
    graficos: crudo.graficos,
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
  p.push(...problemasMundo(c));
  p.push(...problemasNarrador(c));
  p.push(...problemasGente(c));
  p.push(...problemasMisiones(c));
  p.push(...problemasFacciones(c));
  p.push(...problemasSucesos(c));
  p.push(...problemasSituaciones(c));
  p.push(...problemasImprovisar(c));
  p.push(...problemasMemoria(c));
  p.push(...problemasGraficos(c));
  return p;
}

function problemasGraficos(c) {
  const g = c.graficos;
  if (!g) return ['falta graficos.json'];
  const p = [];
  for (const id of c.ordenRazas) if (!g.razas?.[id]) p.push(`graficos: falta el avatar de la raza ${id}`);
  for (const id of c.ordenClases) if (!g.clases?.[id]) p.push(`graficos: falta el avatar de la clase ${id}`);
  for (const [id, clave] of Object.entries(g.iconos ?? {})) {
    if (!c.objetos[id]) p.push(`graficos: icono para un objeto que no existe (${id})`);
    if (!ICONOS[clave]) p.push(`graficos: el icono «${clave}» no está dibujado`);
  }
  return p;
}

const CAMPOS_EFECTO = ['texto', 'oro', 'xp', 'pv', 'curar', 'objeto', 'cantidad', 'rareza', 'reputacion', 'horas', 'combate', 'revelar'];
const VALORES_PRUEBA = { nivel: 5, mitadNivel: 3, escala: 2, comp: 3, poder: 3, fue: 1, des: 1, con: 1, int: 1, sab: 1, car: 1 };

function problemasMemoria(c) {
  const M = c.memoria;
  if (!M) return ['falta memoria.json'];
  const p = [];
  for (const k of ['guardarEscenas', 'porCapitulo', 'maxCapitulos', 'fuenteMax', 'fuentesPendientes', 'maxHitos', 'maxConocidos', 'notasPorPersona']) {
    if (!Number.isInteger(M[k]) || M[k] < 1) p.push(`memoria.json: «${k}» no válido`);
  }
  if (M.guardarEscenas + M.porCapitulo > 40) p.push('memoria.json: guardarEscenas + porCapitulo no puede pasar de 40 (el máximo del relato)');
  for (const t of M.hitos ?? []) if (!TIPOS_HECHO.includes(t)) p.push(`memoria.json: tipo de hito desconocido «${t}»`);
  if (!Array.isArray(M.cronista?.reglas) || !Array.isArray(M.cronista?.palabras)) p.push('memoria.json: falta el cronista');
  return p;
}

function problemasImprovisar(c) {
  const I = c.improvisar;
  if (!I) return ['falta improvisar.json'];
  const p = [];
  const formula = (f, donde) => { try { resolverFormula(f, VALORES_PRUEBA); } catch { p.push(`${donde}: fórmula no válida «${f}»`); } };
  for (const [k, v] of Object.entries(I.dificultades ?? {})) if (!Number.isInteger(v)) p.push(`improvisar.json: dificultad «${k}» no válida`);
  for (const lista of ['premios', 'riesgos']) {
    if (!I[lista]?.nada) p.push(`improvisar.json: ${lista} necesita «nada»`);
    for (const [k, v] of Object.entries(I[lista] ?? {})) {
      const ef = v.efecto ?? {};
      for (const campo of ['oro', 'xp', 'pv', 'curar']) if (ef[campo] !== undefined) formula(ef[campo], `improvisar.json: ${lista}.${k}.${campo}`);
      if (ef.objeto && !c.objetos[ef.objeto]) p.push(`improvisar.json: ${lista}.${k}: objeto desconocido «${ef.objeto}»`);
    }
  }
  for (const a of c.atributos.lista) for (const cl of I.competentes?.[a.id] ?? []) if (!c.clases[cl]) p.push(`improvisar.json: clase desconocida «${cl}»`);
  const z = I.cazar;
  if (!z || !(z.dificultad in (I.dificultades ?? {})) || !(z.premio in (I.premios ?? {})) || !(z.riesgo in (I.riesgos ?? {}))) p.push('improvisar.json: «cazar» no es válido');
  if (!Number.isInteger(I.premiosPorDia) || !Number.isInteger(I.horas)) p.push('improvisar.json: faltan horas o premiosPorDia');
  return p;
}

function problemasSituaciones(c) {
  const p = [];
  const S = c.situaciones;
  if (!S) return ['falta situaciones.json'];
  for (const k of ['viaje', 'buscar', 'acampar']) if (!(S.probabilidad?.[k] >= 0 && S.probabilidad[k] <= 1)) p.push(`situaciones.json: probabilidad «${k}» no válida`);
  const formula = (f, donde) => { try { resolverFormula(f, VALORES_PRUEBA); } catch { p.push(`${donde}: fórmula no válida «${f}»`); } };
  formula(S.hallazgoBuscar?.oro, 'situaciones.json: hallazgoBuscar');
  formula(S.hallazgoBuscar?.raciones, 'situaciones.json: hallazgoBuscar');
  const facciones = new Set((c.facciones?.lista ?? []).map((f) => f.id));
  const atributos = (c.atributos?.lista ?? []).map((a) => a.id);
  const efecto = (ef, donde) => {
    if (!ef || typeof ef.texto !== 'string' || !ef.texto) { p.push(`${donde}: falta el texto`); return; }
    for (const k of Object.keys(ef)) if (!CAMPOS_EFECTO.includes(k)) p.push(`${donde}: campo desconocido «${k}»`);
    for (const k of ['oro', 'xp', 'pv', 'curar']) if (ef[k] !== undefined) formula(ef[k], donde);
    if (ef.objeto && !c.objetos?.[ef.objeto]) p.push(`${donde}: objeto desconocido «${ef.objeto}»`);
    if (ef.rareza && !c.rarezas?.[ef.rareza]) p.push(`${donde}: rareza desconocida «${ef.rareza}»`);
    if (ef.combate && ef.combate !== 'zona' && !c.encuentros?.[ef.combate]) p.push(`${donde}: encuentro desconocido «${ef.combate}»`);
    if (ef.revelar && !c.tiposLugar?.[ef.revelar]) p.push(`${donde}: lugar desconocido «${ef.revelar}»`);
    for (const f of Object.keys(ef.reputacion ?? {})) if (!facciones.has(f)) p.push(`${donde}: facción desconocida «${f}»`);
    if (ef.horas !== undefined && !(Number.isInteger(ef.horas) && ef.horas > 0 && ef.horas <= 24)) p.push(`${donde}: horas no válidas`);
  };
  const ids = new Set();
  for (const s of S.lista ?? []) {
    const donde = `situaciones.json: «${s.id}»`;
    if (ids.has(s.id)) p.push(`${donde}: id repetido`);
    ids.add(s.id);
    if (!s.titulo || !s.texto) p.push(`${donde}: falta título o texto`);
    for (const t of s.terrenos ?? []) if (!c.terrenos?.[t]) p.push(`${donde}: terreno desconocido «${t}»`);
    if (!(Number.isInteger(s.nivel?.[0]) && s.nivel[1] >= s.nivel[0])) p.push(`${donde}: niveles no válidos`);
    if (!(s.opciones?.length >= 2)) p.push(`${donde}: necesita al menos dos opciones`);
    const ops = new Set();
    for (const o of s.opciones ?? []) {
      const d2 = `${donde}, opción «${o.id}»`;
      if (!o.id || ops.has(o.id) || o.id.includes(':')) p.push(`${d2}: id repetido o con «:»`);
      ops.add(o.id);
      if (!o.texto) p.push(`${d2}: falta el texto`);
      if (o.requiere?.faccion && (!facciones.has(o.requiere.faccion) || !c.facciones.niveles.some((n) => n.id === o.requiere.nivel))) p.push(`${d2}: requisito de facción no válido`);
      if (o.requiere?.objeto && !c.objetos?.[o.requiere.objeto]) p.push(`${d2}: objeto requerido desconocido`);
      if (o.tirada) {
        if (!atributos.includes(o.tirada.atributo) || !Number.isInteger(o.tirada.cd)) p.push(`${d2}: tirada no válida`);
        for (const cl of o.tirada.competentes ?? []) if (!c.clases?.[cl]) p.push(`${d2}: clase desconocida «${cl}»`);
        efecto(o.exito, `${d2} (éxito)`);
        efecto(o.fallo, `${d2} (fallo)`);
      } else efecto(o.efecto, d2);
    }
    if (!(s.opciones ?? []).some((o) => !o.requiere)) p.push(`${donde}: necesita una opción sin requisitos`);
  }
  if (!ids.size) p.push('situaciones.json no tiene situaciones');
  const a = c.aventura;
  if (!a || !Array.isArray(a.interprete) || !a.modelo || !Number.isInteger(a.maxMensaje) || !(a.sugerencias?.cuantas >= 1)) p.push('ia/aventura.json incompleto');
  return p;
}

function problemasSucesos(c) {
  const p = [];
  const S = c.sucesos;
  if (!S) return ['falta sucesos.json'];
  if (!(Number.isInteger(S.periodo) && S.periodo > 0)) p.push('sucesos.json: «periodo» no válido');
  if (!(S.probabilidad >= 0 && S.probabilidad <= 1)) p.push('sucesos.json: «probabilidad» debe ir de 0 a 1');
  const ids = new Set();
  for (const s of S.lista ?? []) {
    const donde = `sucesos.json: «${s.id}»`;
    if (ids.has(s.id)) p.push(`${donde}: id repetido`);
    ids.add(s.id);
    if (!s.nombre || !s.descripcion) p.push(`${donde}: falta nombre o descripción`);
    if (!(Number.isInteger(s.duracion?.[0]) && s.duracion[0] >= 1 && s.duracion[1] >= s.duracion[0])) p.push(`${donde}: duración no válida`);
    for (const k of ['precios', 'peligro', 'situaciones']) if (s[k] !== undefined && !(s[k] > 0 && s[k] <= 3)) p.push(`${donde}: «${k}» debe ir de 0 a 3`);
    if (s.repoblar !== undefined && !(Number.isInteger(s.repoblar) && s.repoblar > 0)) p.push(`${donde}: «repoblar» no válido`);
  }
  if (!ids.size) p.push('sucesos.json no tiene sucesos');
  return p;
}

function problemasFacciones(c) {
  const p = [];
  const F = c.facciones;
  if (!F) return ['falta facciones.json'];
  const niveles = F.niveles ?? [];
  if (!niveles.length || niveles[0].desde !== -100) p.push('facciones.json: los niveles deben empezar en -100');
  for (let i = 1; i < niveles.length; i++) if (!(niveles[i].desde > niveles[i - 1].desde)) p.push('facciones.json: niveles desordenados');
  if (!niveles.some((n) => n.id === 'enemigo')) p.push('facciones.json: falta el nivel «enemigo»');
  if (!niveles.some((n) => n.id === F.dejanPasar)) p.push('facciones.json: «dejanPasar» no es un nivel');
  for (const k of ['actitud', 'matarMiembro', 'matarRival', 'gusta', 'maximoPorCombate']) if (typeof F[k] !== 'number') p.push(`facciones.json: falta «${k}»`);
  for (const k of ['difusion', 'olvido', 'maximo', 'porConversacion']) if (!Number.isInteger(F.noticias?.[k])) p.push(`facciones.json: falta noticias.${k}`);
  const ids = (F.lista ?? []).map((f) => f.id);
  const oficios = new Set((c.gente?.oficios ?? []).map((o) => o.id));
  const vistos = new Set();
  for (const f of F.lista ?? []) {
    const donde = `facciones.json: «${f.id}»`;
    if (!f.nombre || !f.descripcion) p.push(`${donde}: falta nombre o descripción`);
    for (const o of f.oficios ?? []) {
      if (!oficios.has(o)) p.push(`${donde}: oficio desconocido «${o}»`);
      if (vistos.has(o)) p.push(`${donde}: el oficio «${o}» ya es de otra facción`);
      vistos.add(o);
    }
    for (const r of Object.keys(f.inicial ?? {})) if (!c.razas?.[r]) p.push(`${donde}: raza desconocida «${r}»`);
    for (const e of [...(f.miembros ?? []), ...(f.gustan ?? [])]) if (!c.enemigos?.[e]) p.push(`${donde}: enemigo desconocido «${e}»`);
    for (const r of f.rivales ?? []) if (!ids.includes(r)) p.push(`${donde}: rival desconocido «${r}»`);
  }
  for (const [k, v] of Object.entries(F.acciones ?? {})) {
    if (typeof v === 'number') continue;
    for (const id of Object.keys(v)) if (!ids.includes(id)) p.push(`facciones.json: acción «${k}»: facción desconocida «${id}»`);
  }
  for (const k of ['encargo', 'encargoFallido', 'encargoAbandonado', 'despejar', 'capitulo', 'jefe', 'altercado']) if (F.acciones?.[k] === undefined) p.push(`facciones.json: falta la acción «${k}»`);
  return p;
}

const TIPOS_ENCARGO = ['limpiar', 'cazar', 'llevar', 'explorar'];

function problemasMisiones(c) {
  const p = [];
  const m = c.misiones;
  if (!m) return ['falta misiones.json'];
  for (const k of ['maxActivos', 'periodo', 'maxHechas']) if (!(Number.isInteger(m[k]) && m[k] > 0)) p.push(`misiones.json: «${k}» no válido`);
  for (const k of ['cumplida', 'fallida', 'abandonada', 'destinatario']) if (!Number.isInteger(m.actitud?.[k])) p.push(`misiones.json: falta actitud.${k}`);
  const oficios = new Set((c.gente?.oficios ?? []).map((o) => o.id));
  for (const t of TIPOS_ENCARGO) {
    const e = (m.encargos ?? []).find((x) => x.id === t);
    if (!e) { p.push(`misiones.json: falta el encargo «${t}»`); continue; }
    if (!e.nombre || !(e.oro > 0) || !(e.xp > 0) || !(e.plazo?.base > 0) || !(e.plazo?.porCasilla >= 0)) p.push(`misiones.json: encargo «${t}» incompleto`);
    if (!e.oficios?.length) p.push(`misiones.json: nadie ofrece «${t}»`);
    for (const o of e.oficios ?? []) if (!oficios.has(o)) p.push(`misiones.json: encargo «${t}»: oficio desconocido «${o}»`);
    if (!m.textos?.[t]?.titulo || !m.textos?.[t]?.pide) p.push(`misiones.json: faltan los textos de «${t}»`);
  }
  for (const e of m.encargos ?? []) if (!TIPOS_ENCARGO.includes(e.id)) p.push(`misiones.json: tipo de encargo desconocido «${e.id}»`);
  const caps = m.historia ?? [];
  if (!caps.length) p.push('misiones.json: falta la historia');
  const vistos = new Set();
  caps.forEach((cap, i) => {
    const donde = `misiones.json: capítulo ${i + 1} («${cap.id}»)`;
    if (vistos.has(cap.id)) p.push(`${donde}: id repetido`);
    vistos.add(cap.id);
    if (!cap.titulo || !cap.encargo || !cap.cierre) p.push(`${donde}: faltan textos`);
    const o = cap.objetivo ?? {};
    if (!['visitar', 'despejar', 'jefe'].includes(o.tipo)) p.push(`${donde}: tipo de objetivo no válido`);
    if (!c.continentes?.[o.continente]) p.push(`${donde}: continente desconocido «${o.continente}»`);
    if (!c.tiposLugar?.[o.lugar]) p.push(`${donde}: lugar desconocido «${o.lugar}»`);
    if (!['cerca', 'lejos'].includes(o.cual)) p.push(`${donde}: «cual» debe ser cerca o lejos`);
    if (o.tipo === 'jefe' && !c.encuentros?.[o.encuentro]) p.push(`${donde}: encuentro desconocido «${o.encuentro}»`);
    if (o.tipo === 'jefe' && i !== caps.length - 1) p.push(`${donde}: el jefe debe ser el último capítulo`);
    const r = cap.recompensa ?? {};
    if (!Number.isInteger(r.oro ?? 0) || !Number.isInteger(r.xp ?? 0)) p.push(`${donde}: recompensa no válida`);
    if (r.objeto && !c.rarezas?.[r.objeto]) p.push(`${donde}: rareza de la recompensa no válida`);
  });
  return p;
}

const SERVICIOS_TRATO = ['posada', 'mercado', 'barco'];

function problemasGente(c) {
  const p = [];
  const g = c.gente ?? {};
  const niveles = g.actitud?.niveles ?? [];
  if (!niveles.length || niveles[0].desde !== -100) p.push('gente.json: los niveles de actitud deben empezar en -100');
  for (let i = 1; i < niveles.length; i++) if (!(niveles[i].desde > niveles[i - 1].desde)) p.push('gente.json: niveles de actitud desordenados');
  for (const n of niveles) if (!n.id || !n.nombre || !(n.precio > 0) || typeof n.habla !== 'boolean') p.push(`gente.json: nivel de actitud «${n.id}» incompleto`);
  if (!(g.actitud?.recuperacionDiaria >= 0)) p.push('gente.json: falta recuperacionDiaria');
  for (const t of ['rumor', 'regatear', 'favor', 'amenazar']) if (!Number.isInteger(g.tiradas?.cd?.[t])) p.push(`gente.json: falta la dificultad de «${t}»`);
  for (const cl of g.tiradas?.competentes ?? []) if (!c.clases[cl]) p.push(`gente.json: clase desconocida «${cl}»`);
  if (!g.efectos || !Number.isInteger(g.efectos.llamarGuardias) || !Number.isInteger(g.efectos.proscritoDias)) p.push('gente.json: faltan los efectos');
  if (!g.guardias?.length) p.push('gente.json: faltan los encuentros de guardias');
  for (const id of g.guardias ?? []) if (!c.encuentros[id]) p.push(`gente.json: encuentro de guardias desconocido «${id}»`);
  const intenciones = (g.intenciones ?? []).map((i) => i.id);
  for (const i of INTENCIONES) if (!intenciones.includes(i)) p.push(`gente.json: falta la intención «${i}»`);
  for (const i of g.intenciones ?? []) if (!i.boton || !i.jugador || !i.descripcion) p.push(`gente.json: intención «${i.id}» incompleta`);
  const ids = new Set();
  for (const o of g.oficios ?? []) {
    const donde = `gente.json: oficio «${o.id}»`;
    if (ids.has(o.id) || o.id.includes(':')) p.push(`${donde}: id repetido o con «:»`);
    ids.add(o.id);
    if (!o.nombre?.m || !o.nombre?.f || !o.sabe) p.push(`${donde}: falta nombre o «sabe»`);
    for (const l of o.lugares ?? []) if (!c.tiposLugar?.[l]) p.push(`${donde}: lugar desconocido «${l}»`);
    for (const l of o.rumorTipos ?? []) if (!c.tiposLugar?.[l]) p.push(`${donde}: tipo de rumor desconocido «${l}»`);
    if (o.servicio !== null && !SERVICIOS_TRATO.includes(o.servicio)) p.push(`${donde}: servicio no válido`);
    if (!Number.isInteger(o.rumores) || o.rumores < 0) p.push(`${donde}: rumores no válido`);
    if (o.favor && !(o.favor.tipo === 'curar' || (o.favor.tipo === 'objeto' && c.objetos[o.favor.objeto]))) p.push(`${donde}: favor no válido`);
  }
  for (const s of SERVICIOS_TRATO) if ((g.oficios ?? []).filter((o) => o.servicio === s).length > 1) p.push(`gente.json: dos oficios atienden «${s}»`);
  for (const [k, lista] of Object.entries(g.razasPorContinente ?? {})) {
    if (!c.continentes[k]) p.push(`gente.json: continente desconocido «${k}»`);
    for (const r of lista) if (!c.razas[r]) p.push(`gente.json: raza desconocida «${r}»`);
  }
  for (const k of Object.keys(c.continentes ?? {})) if (!g.razasPorContinente?.[k]?.length) p.push(`gente.json: faltan razas para «${k}»`);
  if (!(g.nombres?.m?.length >= 5 && g.nombres?.f?.length >= 5) || !(g.rasgos?.length >= 3)) p.push('gente.json: faltan nombres o rasgos');
  const k = c.conversacion ?? {};
  if (!['quick', 'default', 'complex'].includes(k.modelo)) p.push('conversacion.json: modelo no válido');
  if (!(k.maxMensaje >= 50) || !(k.lineasPrevias >= 1) || !k.interprete?.length || !k.personaje?.length) p.push('conversacion.json: faltan reglas o límites');
  for (const clave of CLAVES_RESPUESTA) {
    const v = k.plantillas?.[clave];
    if (!Array.isArray(v) || !v.length || v.some((x) => typeof x !== 'string' || !x.trim())) p.push(`conversacion.json: faltan plantillas para «${clave}»`);
  }
  return p;
}

function problemasNarrador(c) {
  const p = [];
  const d = c.director ?? {};
  if (!['quick', 'default', 'complex'].includes(d.modelo)) p.push('director.json: modelo no válido');
  if (!Array.isArray(d.palabras) || !(d.palabras[0] > 0 && d.palabras[1] >= d.palabras[0])) p.push('director.json: palabras no válidas');
  if (!Number.isInteger(d.escenasPrevias) || d.escenasPrevias < 0) p.push('director.json: escenasPrevias no válido');
  if (!d.mundo || !d.estilo || !d.reglas?.length) p.push('director.json: faltan mundo, estilo o reglas');
  for (const t of TIPOS_HECHO) {
    const v = c.plantillas?.tipos?.[t];
    if (!Array.isArray(v) || !v.length || v.some((x) => typeof x !== 'string' || !x.trim())) p.push(`plantillas.json: faltan plantillas para «${t}»`);
    for (const x of v ?? []) {
      let profundidad = 0;
      for (const ch of x) { if (ch === '[') profundidad++; if (ch === ']') profundidad--; if (profundidad < 0) break; }
      if (profundidad !== 0) p.push(`plantillas.json: corchetes desparejados en «${t}»`);
    }
  }
  if (!Object.values(c.terrenos ?? {}).every((t) => typeof t.en === 'string' && t.en)) p.push('terrenos.json: falta «en» en algún terreno');
  return p;
}

const SERVICIOS = ['posada', 'mercado', 'barco', 'templo'];

function problemasMundo(c) {
  const p = [];
  const m = c.reglas?.mundo;
  if (!m || !(m.ancho >= 10 && m.alto >= 8 && m.vista >= 1 && m.mar > 0 && m.mar < 0.8)) p.push('reglas.json: falta o no es válido el bloque «mundo»');
  const terrenos = c.terrenos ?? {};
  if (!terrenos.mar || terrenos.mar.transitable) p.push('terrenos.json: falta el terreno «mar» (no transitable)');
  for (const [id, t] of Object.entries(terrenos)) {
    if (!t.nombre || !/^#[0-9a-f]{6}$/i.test(t.color ?? '')) p.push(`terreno «${id}»: falta nombre o color`);
    if (t.transitable && !(Number.isInteger(t.horas) && t.horas >= 1)) p.push(`terreno «${id}»: horas no válidas`);
    if (!(t.peligro >= 0 && t.peligro < 1)) p.push(`terreno «${id}»: peligro no válido`);
  }
  if (!c.continentes?.[c.continenteInicial]) p.push('continentes.json: el continente inicial no existe');
  for (const [id, k] of Object.entries(c.continentes ?? {})) {
    const donde = `continente «${id}»`;
    if (!k.nombre || !k.descripcion) p.push(`${donde}: falta nombre o descripción`);
    if (!Array.isArray(k.nivel) || k.nivel[0] > k.nivel[1] || k.nivel[0] < 1) p.push(`${donde}: niveles no válidos`);
    if (!Number.isInteger(k.pasaje) || !(k.precios > 0)) p.push(`${donde}: pasaje o precios no válidos`);
    if (!k.biomas?.length || k.biomas.at(-1).eMin !== undefined || k.biomas.at(-1).mMin !== undefined) p.push(`${donde}: la última regla de biomas debe valer para todo`);
    for (const b of k.biomas ?? []) if (!terrenos[b.t] || b.t === 'mar') p.push(`${donde}: terreno de bioma no válido «${b.t}»`);
    for (const [raza, t] of Object.entries(k.inicioPorRaza ?? {})) if (!c.razas[raza] || !terrenos[t]) p.push(`${donde}: inicio de raza no válido`);
    for (const r of ['ruinas', 'mazmorra']) if (!c.rarezas[k.tesoro?.[r]]) p.push(`${donde}: rareza del tesoro de ${r} no válida`);
    if (!DADOS.test(k.tesoro?.oro ?? '')) p.push(`${donde}: oro del tesoro no válido`);
    if (!(k.silabas?.inicio?.length >= 3 && k.silabas?.fin?.length >= 3)) p.push(`${donde}: faltan sílabas para los nombres`);
  }
  for (const t of ['capital', 'puerto', 'pueblo', 'santuario', 'ruinas', 'mazmorra', 'cadaver']) {
    if (!c.tiposLugar?.[t]) p.push(`lugares.json: falta el tipo «${t}»`);
  }
  for (const [id, l] of Object.entries(c.tiposLugar ?? {})) {
    const donde = `lugar «${id}»`;
    if (!l.nombre || !l.simbolo || !l.descripcion) p.push(`${donde}: falta nombre, símbolo o descripción`);
    if (!Number.isInteger(l.cuantos) || l.cuantos < 0) p.push(`${donde}: cuantos no válido`);
    for (const s of l.servicios ?? []) if (!SERVICIOS.includes(s)) p.push(`${donde}: servicio desconocido «${s}»`);
    if ((l.servicios ?? []).includes('posada') && !Number.isInteger(l.posada)) p.push(`${donde}: falta el precio de la posada`);
    for (const o of l.tienda?.objetos ?? []) if (!c.objetos[o]) p.push(`${donde}: la tienda vende un objeto desconocido «${o}»`);
  }
  for (const [id, e] of Object.entries(c.encuentros ?? {})) {
    for (const t of e.terrenos ?? []) if (!terrenos[t]) p.push(`encuentro «${id}»: terreno desconocido «${t}»`);
    for (const l of e.lugares ?? []) if (!c.tiposLugar?.[l]?.explorable) p.push(`encuentro «${id}»: lugar no explorable «${l}»`);
    if (!Array.isArray(e.terrenos) || !Array.isArray(e.lugares)) p.push(`encuentro «${id}»: faltan terrenos o lugares`);
  }
  // Cada terreno de cada continente tiene algún encuentro que pueda salir.
  for (const k of Object.values(c.continentes ?? {})) {
    for (const b of k.biomas ?? []) {
      if (!Object.values(c.encuentros ?? {}).some((e) => e.terrenos?.includes(b.t))) p.push(`terreno «${b.t}»: ningún encuentro puede salir allí`);
    }
  }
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
