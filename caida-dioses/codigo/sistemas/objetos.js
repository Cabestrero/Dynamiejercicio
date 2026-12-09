// ─────────────────────────────────────────────────────────────
// SISTEMA: OBJETOS
// Qué es cada objeto concreto que lleva el jugador.
//
// Un objeto en la partida es una INSTANCIA pequeña:
//   { uid, base, rareza, propiedades: [ids], unico?, cantidad? }
// y todo lo demás (nombre, daño, defensa, valor, efectos) se calcula
// desde /datos/objetos. «base» es el tipo de objeto (espada_larga),
// «unico» marca una reliquia legendaria.
//
// El generador usa el azar con semilla de la partida: el mismo botín
// sale igual con la misma semilla.
// ─────────────────────────────────────────────────────────────

export const RANURAS = ['armaPrincipal', 'manoSecundaria', 'armadura', 'amuleto', 'anillo'];

export const NOMBRE_RANURA = {
  armaPrincipal: 'Mano principal',
  manoSecundaria: 'Mano secundaria',
  armadura: 'Armadura',
  amuleto: 'Amuleto',
  anillo: 'Anillo',
};

export const NOMBRE_TIPO = {
  arma: 'Arma', armadura: 'Armadura', escudo: 'Escudo', accesorio: 'Accesorio', consumible: 'Consumible', varios: 'Varios',
};

const PESO_TIPO = { arma: 40, armadura: 22, escudo: 8, accesorio: 12, consumible: 18 };

export function baseDe(inst, c) {
  const b = c.objetos[inst.base];
  if (!b) throw new Error(`Objeto desconocido: ${inst.base}`);
  return b;
}

export function esApilable(base) {
  return base.tipo === 'consumible' || base.tipo === 'varios';
}

export function esEquipable(base) {
  return ['arma', 'armadura', 'escudo', 'accesorio'].includes(base.tipo);
}

export function tieneRasgo(base, rasgo) {
  return (base.rasgos ?? []).includes(rasgo);
}

/** Encantamiento (+N) según la rareza; solo armas, armaduras y escudos. */
export function encantamiento(inst, c) {
  const b = baseDe(inst, c);
  if (!['arma', 'armadura', 'escudo'].includes(b.tipo)) return 0;
  return c.rarezas[inst.rareza]?.encantamiento ?? 0;
}

/**
 * Propiedades mágicas ya resueltas:
 * [{ nombre, descripcion, efecto: { tipo, valor?, atributo?, dano?, elemento? } }]
 */
export function propiedadesDe(inst, c) {
  const resolver = (prop, valor) => ({
    nombre: prop.nombre,
    descripcion: prop.descripcion,
    efecto: { ...prop.efecto, valores: undefined, valor: valor ?? prop.efecto.valores?.[inst.rareza] ?? prop.efecto.valor },
  });
  if (inst.unico) {
    const leg = c.legendarios[inst.unico];
    return (leg?.propiedades ?? []).map((p) => {
      if (p.propiedad) return resolver(c.propiedades[p.propiedad], p.valor);
      return { nombre: p.nombre, descripcion: p.descripcion, efecto: { ...p.efecto } };
    });
  }
  return (inst.propiedades ?? []).map((id) => resolver(c.propiedades[id]));
}

export function nombreObjeto(inst, c) {
  if (inst.unico) return c.legendarios[inst.unico]?.nombre ?? 'Reliquia desconocida';
  const b = baseDe(inst, c);
  const props = propiedadesDe(inst, c);
  const ench = encantamiento(inst, c);
  return [b.nombre, props[0]?.nombre, ench ? `+${ench}` : null].filter(Boolean).join(' ');
}

export function valorObjeto(inst, c) {
  const b = baseDe(inst, c);
  const unidad = b.tipo === 'consumible' ? b.valor : b.valor * (c.rarezas[inst.rareza]?.multiplicadorValor ?? 1);
  return unidad * (inst.cantidad ?? 1);
}

export function pesoObjeto(inst, c) {
  return baseDe(inst, c).peso * (inst.cantidad ?? 1);
}

export function pesoInventario(jugador, c) {
  const total = (jugador.inventario ?? []).reduce((s, o) => s + pesoObjeto(o, c), 0);
  return Math.round(total * 100) / 100;
}

/** Línea corta para listas: «Arma marcial · 1d8 cortante». */
export function lineaObjeto(inst, c) {
  const b = baseDe(inst, c);
  if (b.tipo === 'arma') {
    return `Arma ${b.categoria} · ${b.dano}${b.versatil ? ` (${b.versatil} a dos manos)` : ''} ${b.tipoDano}${b.modo === 'distancia' ? ' · a distancia' : ''}`;
  }
  if (b.tipo === 'armadura') return `Armadura ${b.categoria} · defensa ${b.defensa}`;
  if (b.tipo === 'escudo') return `Escudo · +${b.defensa} defensa`;
  if (b.tipo === 'accesorio') return b.ranura === 'amuleto' ? 'Amuleto' : 'Anillo';
  if (b.tipo === 'consumible') return b.cura ? `Consumible · cura ${b.cura}` : 'Consumible';
  return 'Varios';
}

// ── Generación de botín ───────────────────────────────────────

/** Tipo de objeto que puede salir con esta rareza. */
function tiposPosibles(rareza, c) {
  if (rareza === 'legendaria') {
    const tipos = new Set(Object.values(c.legendarios).map((l) => c.objetos[l.base].tipo));
    if (Object.values(c.objetos).some((o) => o.tipo === 'consumible' && o.rareza === rareza)) tipos.add('consumible');
    return [...tipos];
  }
  return Object.keys(PESO_TIPO).filter((t) => {
    if (t === 'accesorio') return rareza !== 'comun';
    if (t === 'consumible') return Object.values(c.objetos).some((o) => o.tipo === 'consumible' && o.rareza === rareza);
    return true;
  });
}

/**
 * Crea un objeto al azar (sin uid: lo pone el inventario al recibirlo).
 * opciones: { rareza, tipo } para forzarlos.
 */
export function generarObjeto(azar, c, { rareza, tipo } = {}) {
  const r = rareza ?? azar.elegirConPeso(c.ordenRarezas.map((id) => ({ valor: id, peso: c.rarezas[id].probabilidad })));
  if (!c.rarezas[r]) throw new Error(`Rareza desconocida: ${r}`);
  const posibles = tiposPosibles(r, c);
  if (tipo && !posibles.includes(tipo)) throw new Error(`No hay objetos de tipo «${tipo}» con rareza ${c.rarezas[r].nombre}`);
  const t = tipo ?? azar.elegirConPeso(posibles.map((x) => ({ valor: x, peso: PESO_TIPO[x] ?? 10 })));

  if (t === 'consumible') {
    const base = azar.elegir(Object.values(c.objetos).filter((o) => o.tipo === 'consumible' && o.rareza === r));
    return { base: base.id, rareza: r, propiedades: [], cantidad: 1 };
  }

  if (r === 'legendaria') {
    const leg = azar.elegir(Object.values(c.legendarios).filter((l) => c.objetos[l.base].tipo === t));
    return { base: leg.base, rareza: r, propiedades: [], unico: leg.id };
  }

  const base = azar.elegir(Object.values(c.objetos).filter((o) => o.tipo === t));
  const cuantas = t === 'accesorio' ? c.rarezas[r].propiedadesAccesorio : c.rarezas[r].propiedades;
  const candidatas = Object.values(c.propiedades).filter((p) =>
    p.aplicaA.includes(t) && (!p.efecto.valores || p.efecto.valores[r] !== undefined));
  const propiedades = azar.barajar(candidatas).slice(0, cuantas).map((p) => p.id);
  return { base: base.id, rareza: r, propiedades };
}

/** Objeto corriente de un tipo base concreto (equipo inicial, tiendas). */
export function objetoBasico(baseId, c, cantidad = 1) {
  const b = c.objetos[baseId];
  if (!b) throw new Error(`Objeto desconocido: ${baseId}`);
  const inst = { base: baseId, rareza: b.tipo === 'consumible' ? b.rareza : 'comun', propiedades: [] };
  if (esApilable(b)) inst.cantidad = cantidad;
  return inst;
}
