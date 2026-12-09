// ─────────────────────────────────────────────────────────────
// SISTEMA: COMBATE POR TURNOS
//
// Todo el combate vive en estado.combate, así que se guarda solo y
// una pelea a medias se puede cargar más tarde. Estas funciones
// reciben el BORRADOR del estado y el azar de la partida (dentro de
// juego.cambiar), igual que el resto de sistemas.
//
// Espacio: cada enemigo está «cuerpo a cuerpo» contigo o «lejos».
//   · Las armas cuerpo a cuerpo solo alcanzan a quien está junto a ti
//     (las arrojadizas también se pueden lanzar lejos).
//   · Disparar con enemigos encima da desventaja.
//   · Apartarte de quien te tiene trabado le permite atacarte al irte.
//
// Turno del jugador: un movimiento, una acción y una acción adicional,
// en el orden que quiera. Los enemigos juegan solos.
// Tiradas: d20 + bonificador contra la defensa; un 20 natural es
// crítico (dados de daño dobles) y un 1 natural siempre falla.
// ─────────────────────────────────────────────────────────────

import { anotarHecho } from './relato.js';
import { calcularFicha } from './personaje.js';
import { buscarObjeto, usarObjeto, tirarObjeto, recibirObjeto } from './inventario.js';
import { baseDe, generarObjeto, nombreObjeto } from './objetos.js';
import {
  habilidadesDe, usosRestantes, gastarUso, valoresFormula, tirarFormula, ganarExperiencia,
} from './progreso.js';
import { porVencidos, cambiarReputacion, anotarNoticia } from './facciones.js';
import { avanzarHoras } from './tiempo.js';

const MAX_REGISTRO = 400;

/**
 * Estados alterados. caduca: cuándo se descuenta una ronda
 *   'inicio' → al empezar el turno de quien lo sufre (ventajas propias),
 *   'fin'    → al terminar su turno (castigos: así le afectan ese turno),
 *   null     → dura todo el combate.
 */
export const ESTADOS = {
  envenenado: { nombre: 'Envenenado', caduca: 'fin', descripcion: 'Pierde vida al empezar su turno y ataca con desventaja.' },
  aturdido: { nombre: 'Aturdido', caduca: 'fin', descripcion: 'Pierde su turno y le atacan con ventaja.' },
  inmovilizado: { nombre: 'Inmovilizado', caduca: 'fin', descripcion: 'No puede moverse y le atacan con ventaja.' },
  desconcertado: { nombre: 'Desconcertado', caduca: 'fin', descripcion: 'Su próximo ataque tiene desventaja.' },
  marcado: { nombre: 'Marcado', caduca: null, descripcion: 'Tus ataques le hacen daño extra.' },
  maldito: { nombre: 'Maldito', caduca: null, descripcion: 'Tus ataques le hacen daño necrótico extra.' },
  defendiendo: { nombre: 'En guardia', caduca: 'inicio', defensa: true, descripcion: '+2 a la defensa.' },
  escudo_arcano: { nombre: 'Escudo arcano', caduca: 'inicio', defensa: true, descripcion: 'Defensa aumentada.' },
  sombras: { nombre: 'Envuelto en sombras', caduca: 'inicio', defensa: true, descripcion: 'Defensa aumentada.' },
  bendecido: { nombre: 'Bendecido', caduca: 'inicio', descripcion: 'Suma un dado a sus ataques.' },
  inspirado: { nombre: 'Inspirado', caduca: 'inicio', descripcion: 'Su próximo ataque suma un dado.' },
  destrabado: { nombre: 'Escurridizo', caduca: 'inicio', descripcion: 'Puede apartarse sin recibir ataques.' },
};

// ── Ayudantes ─────────────────────────────────────────────────

const activos = (k) => Object.values(k.luchadores).filter((l) => l.bando === 'enemigo' && !l.fuera);
const estadoDe = (l, id) => l.estados.find((e) => e.id === id) ?? null;
const bonoDefensa = (l) => l.estados.filter((e) => e.valor && ESTADOS[e.id]?.defensa).reduce((s, e) => s + e.valor, 0);
const conSigno = (v) => (v >= 0 ? `+ ${v}` : `− ${Math.abs(v)}`);

// ── Dados visibles ────────────────────────────────────────────
// Mientras se resuelve una acción, cada dado tirado se apunta en la
// «bandeja»; la siguiente línea del registro se lleva esos dados, así
// la pantalla puede dibujarlos junto a lo que pasó.
let bandeja = null;
const MAX_DADOS_LINEA = 40;

/** Envuelve el azar de la partida para apuntar cada dado que sale. */
function conBandeja(azar) {
  return {
    ...azar,
    dado(caras) {
      const v = azar.dado(caras);
      bandeja?.push({ c: caras, v });
      return v;
    },
    tirar(expresion) {
      const t = azar.tirar(expresion);
      const caras = Number(/d(\d+)/.exec(t.expresion)?.[1]);
      if (bandeja) for (const v of t.tiradas) bandeja.push({ c: caras, v });
      return t;
    },
  };
}

/** Ejecuta `fn` apuntando los dados (y deja la bandeja vacía al salir). */
function conDados(azar, fn) {
  const anterior = bandeja;
  bandeja = [];
  try {
    return fn(conBandeja(azar));
  } finally {
    bandeja = anterior;
  }
}

function anotar(k, texto, clase = '') {
  const linea = { ronda: k.ronda, texto, clase };
  if (bandeja?.length) linea.dados = bandeja.splice(0).slice(0, MAX_DADOS_LINEA);
  k.registro.push(linea);
  if (k.registro.length > MAX_REGISTRO) k.registro.splice(0, k.registro.length - MAX_REGISTRO);
}

function ponerEstado(l, estado) {
  l.estados = l.estados.filter((e) => e.id !== estado.id);
  const limpio = Object.fromEntries(Object.entries(estado).filter(([, v]) => v !== undefined));
  l.estados.push({ rondas: null, ...limpio });
}

function quitarEstado(l, id) {
  l.estados = l.estados.filter((e) => e.id !== id);
}

/** Resta una ronda a los estados que caducan en ese momento. */
function descontar(l, momento) {
  l.estados = l.estados
    .map((e) => (ESTADOS[e.id]?.caduca === momento && e.rondas !== null ? { ...e, rondas: e.rondas - 1 } : e))
    .filter((e) => e.rondas === null || e.rondas > 0);
}

/** d20 con ventaja / desventaja (si hay ambas, se anulan). */
function tirarD20(azar, ventaja, desventaja) {
  if (ventaja !== desventaja) {
    const a = azar.dado(20); const b = azar.dado(20);
    const valor = ventaja ? Math.max(a, b) : Math.min(a, b);
    // Marca como descartado el dado que no cuenta.
    if (bandeja?.length >= 2) bandeja[bandeja.length - (a === valor ? 1 : 2)].x = true;
    return { valor, texto: `d20 con ${ventaja ? 'ventaja' : 'desventaja'} (${a}, ${b})` };
  }
  const v = azar.dado(20);
  return { valor: v, texto: `d20 (${v})` };
}

function tirarDanoDados(expresion, azar, critico) {
  const e = critico ? expresion.replace(/^(\d*)d/, (_, n) => `${(Number(n) || 1) * 2}d`) : expresion;
  return azar.tirar(e);
}

function salvacionJugador(j, f, atributo, cd, azar, c) {
  const clase = c.clases[j.clase];
  const mod = f.atributos[atributo].mod + (clase.atributosClave.includes(atributo) ? f.competencia : 0);
  const d = azar.dado(20);
  return { exito: d + mod >= cd, texto: `salvación de ${f.atributos[atributo].nombre}: d20 (${d}) ${conSigno(mod)} = ${d + mod} contra ${cd}` };
}

function salvacionEnemigo(l, cd, azar, c) {
  const base = c.enemigos[l.base];
  const d = azar.dado(20);
  return { exito: d + base.salvacion >= cd, texto: `salvación: d20 (${d}) ${conSigno(base.salvacion)} = ${d + base.salvacion} contra ${cd}` };
}

const cdJugador = (f) => 8 + (f.poder?.valor ?? f.competencia);

// ── Daño ──────────────────────────────────────────────────────

/**
 * Aplica daño por partes ({ cantidad, tipo }), con resistencias (mitad)
 * y vulnerabilidades (doble). Devuelve el total y el texto.
 */
function aplicarDano(estado, objetivo, partes, c) {
  const k = estado.combate;
  let resist = [];
  let vuln = [];
  if (objetivo.bando === 'jugador') {
    resist = calcularFicha(estado.jugador, c).resistencias;
  } else {
    const base = c.enemigos[objetivo.base];
    resist = base.resistencias ?? [];
    vuln = base.vulnerabilidades ?? [];
  }
  let total = 0;
  const textos = [];
  for (const p of partes) {
    let n = Math.max(0, p.cantidad);
    let nota = '';
    if (resist.includes(p.tipo)) { n = Math.floor(n / 2); nota = ' (resiste: mitad)'; }
    else if (vuln.includes(p.tipo)) { n *= 2; nota = ' (vulnerable: doble)'; }
    total += n;
    textos.push(`${n} ${p.tipo}${nota}`);
  }
  if (objetivo.bando === 'jugador') {
    estado.jugador.pv = Math.max(0, estado.jugador.pv - total);
  } else {
    objetivo.pv = Math.max(0, objetivo.pv - total);
    if (objetivo.pv === 0) {
      objetivo.fuera = 'muerto';
      objetivo.estados = [];
    }
  }
  return { total, texto: textos.join(' + '), cayo: objetivo.bando === 'enemigo' && objetivo.fuera === 'muerto' };
}

/** Anota la caída de un enemigo DESPUÉS del golpe que la causó. */
function anotarCaida(k, objetivo, r) {
  if (r.cayo) anotar(k, `${objetivo.nombre} cae.`, 'bien');
}

// ── Inicio ────────────────────────────────────────────────────

export function iniciarCombate(estado, encuentroId, azar, c, opciones = {}) {
  return conDados(azar, (az) => iniciar(estado, encuentroId, az, c, opciones));
}

/**
 * opciones.origen: de dónde viene la pelea ('mapa', 'lugar'…), para volver allí.
 * opciones.alGanar: { lugar, tesoro } → al ganar se marca el lugar como
 * despejado y se entrega un tesoro de esa rareza mínima.
 */
function iniciar(estado, encuentroId, azar, c, { origen = null, alGanar = null } = {}) {
  const j = estado.jugador;
  if (!j) throw new Error('No hay personaje');
  if (estado.combate) throw new Error('Ya hay un combate en curso');
  if (j.pv <= 0) throw new Error('Estás demasiado malherido para luchar: descansa primero');
  const enc = c.encuentros[encuentroId];
  if (!enc) throw new Error(`Encuentro desconocido: ${encuentroId}`);

  const f = calcularFicha(j, c);
  const luchadores = {
    jugador: { id: 'jugador', nombre: j.nombre, bando: 'jugador', estados: [], iniciativa: 0 },
  };
  let n = 0;
  for (const g of enc.enemigos) {
    const base = c.enemigos[g.id];
    for (let i = 0; i < g.cantidad; i++) {
      n += 1;
      const pv = Math.max(1, azar.tirar(base.pv).total);
      luchadores[`e${n}`] = {
        id: `e${n}`, base: g.id, nombre: g.cantidad > 1 ? `${base.nombre} ${i + 1}` : base.nombre, bando: 'enemigo',
        pv, pvMax: pv, distancia: enc.distancia ?? 'lejos', estados: [], fuera: null, iniciativa: 0,
      };
    }
  }

  const textos = [];
  for (const l of Object.values(luchadores)) {
    const mod = l.bando === 'jugador' ? f.iniciativa.valor : c.enemigos[l.base].iniciativa;
    const d = azar.dado(20);
    l.iniciativa = d + mod;
    textos.push(`${l.nombre} ${l.iniciativa}`);
  }
  const orden = Object.values(luchadores)
    .sort((a, b) => b.iniciativa - a.iniciativa || (a.bando === 'jugador' ? -1 : b.bando === 'jugador' ? 1 : 0))
    .map((l) => l.id);

  estado.combate = {
    encuentro: encuentroId, nombre: enc.nombre, ronda: 1, turno: 0, orden, luchadores,
    recursos: null, registro: [], resultado: null, origen, alGanar,
  };
  const k = estado.combate;
  bandeja.length = 0; // la vida de los enemigos y la iniciativa no se muestran como dados
  anotar(k, enc.descripcion, 'info');
  if ((enc.distancia ?? 'lejos') === 'cuerpo') anotar(k, '¡Te sorprenden encima de ti!', 'mal');
  anotar(k, `Iniciativa: ${textos.join(', ')}.`, 'info');
  anotar(k, '— Ronda 1 —', 'ronda');
  empezarTurnos(estado, azar, c);
  return `Empieza el combate: ${enc.nombre}.`;
}

// ── Turnos ────────────────────────────────────────────────────

function pasarTurno(k) {
  descontar(k.luchadores[k.orden[k.turno]], 'fin');
  k.turno += 1;
  if (k.turno >= k.orden.length) {
    k.turno = 0;
    k.ronda += 1;
    anotar(k, `— Ronda ${k.ronda} —`, 'ronda');
  }
}

/** Juega los turnos de los enemigos hasta que le toque al jugador o acabe el combate. */
function empezarTurnos(estado, azar, c) {
  const k = estado.combate;
  for (let vueltas = 0; vueltas < 500; vueltas++) {
    if (k.resultado) return;
    const l = k.luchadores[k.orden[k.turno]];
    if (l.fuera) { pasarTurno(k); continue; }

    descontar(l, 'inicio');
    const veneno = estadoDe(l, 'envenenado');
    if (veneno?.dados) {
      const t = azar.tirar(veneno.dados);
      const r = aplicarDano(estado, l, [{ cantidad: t.total, tipo: 'veneno' }], c);
      anotar(k, `El veneno quema a ${l.nombre}: ${r.texto}.`, l.bando === 'jugador' ? 'mal' : 'bien');
      anotarCaida(k, l, r);
      comprobarFin(estado, azar, c);
      if (k.resultado) return;
      if (l.fuera) { pasarTurno(k); continue; }
    }
    if (estadoDe(l, 'aturdido')) {
      anotar(k, `${l.nombre} está aturdido y pierde el turno.`, l.bando === 'jugador' ? 'mal' : 'bien');
      pasarTurno(k);
      continue;
    }
    if (l.bando === 'jugador') {
      k.recursos = { movimiento: true, accion: true, adicional: true, atacoConArma: false };
      return;
    }
    turnoEnemigo(estado, l, azar, c);
    if (k.resultado) return;
    pasarTurno(k);
  }
  throw new Error('El combate no avanza (demasiados turnos seguidos sin jugador)');
}

// ── Enemigos ──────────────────────────────────────────────────

function turnoEnemigo(estado, l, azar, c) {
  const k = estado.combate;
  const base = c.enemigos[l.base];
  const inmovil = Boolean(estadoDe(l, 'inmovilizado'));

  if (base.comportamiento === 'cobarde' && l.pv <= l.pvMax * 0.3 && !inmovil) {
    l.fuera = 'huido';
    anotar(k, `${l.nombre} huye despavorido.`, 'bien');
    comprobarFin(estado, azar, c);
    return;
  }

  const cuerpo = base.ataques.find((a) => a.alcance === 'cuerpo');
  const distancia = base.ataques.find((a) => a.alcance === 'distancia');
  let ataque = null;
  if (l.distancia === 'cuerpo') {
    ataque = cuerpo ?? distancia;
  } else if (base.comportamiento === 'distancia' && distancia) {
    ataque = distancia;
  } else if (cuerpo && !inmovil) {
    l.distancia = 'cuerpo';
    anotar(k, `${l.nombre} se lanza contra ti.`, 'enemigo');
    ataque = cuerpo;
  } else if (distancia) {
    ataque = distancia;
  }
  if (!ataque) {
    anotar(k, `${l.nombre} no puede alcanzarte.`, 'info');
    return;
  }
  for (let i = 0; i < (base.ataquesPorTurno ?? 1); i++) {
    ataqueEnemigo(estado, l, ataque, azar, c);
    if (k.resultado) return;
  }
}

function ataqueEnemigo(estado, l, ataque, azar, c) {
  const k = estado.combate;
  const j = estado.jugador;
  const yo = k.luchadores.jugador;
  const f = calcularFicha(j, c);
  const defensa = f.defensa.valor + bonoDefensa(yo);

  const desconcertado = estadoDe(l, 'desconcertado');
  const ventaja = Boolean(estadoDe(yo, 'aturdido') || estadoDe(yo, 'inmovilizado'));
  const desventaja = Boolean(estadoDe(l, 'envenenado') || desconcertado || (ataque.alcance === 'distancia' && l.distancia === 'cuerpo'));
  if (desconcertado) quitarEstado(l, 'desconcertado');

  const d = tirarD20(azar, ventaja, desventaja);
  const total = d.valor + ataque.ataque;
  const critico = d.valor === 20;
  const impacta = d.valor !== 1 && (critico || total >= defensa);
  const tirada = `${d.texto} ${conSigno(ataque.ataque)} = ${total} contra tu defensa ${defensa}`;
  if (!impacta) {
    anotar(k, `${l.nombre} te ataca con ${ataque.nombre.toLowerCase()}: ${tirada}. Falla.`, 'bien');
    return;
  }
  const t = tirarDanoDados(ataque.dano, azar, critico);
  const r = aplicarDano(estado, yo, [{ cantidad: t.total, tipo: ataque.tipoDano }], c);
  anotar(k, `${l.nombre} te ataca con ${ataque.nombre.toLowerCase()}: ${tirada}. ${critico ? '¡CRÍTICO! ' : ''}Te hace ${r.texto} (${t.expresion} [${t.tiradas.join(', ')}]).`, 'mal');

  if (ataque.efecto && j.pv > 0) {
    const s = salvacionJugador(j, f, ataque.efecto.salvacion, ataque.efecto.cd, azar, c);
    if (s.exito) {
      anotar(k, `Resistes: ${s.texto}.`, 'bien');
    } else {
      ponerEstado(yo, { id: ataque.efecto.estado, rondas: ataque.efecto.rondas, dados: ataque.efecto.dados });
      anotar(k, `Quedas ${ESTADOS[ataque.efecto.estado].nombre.toLowerCase()}: ${s.texto}.`, 'mal');
    }
  }
  comprobarFin(estado, azar, c);
}

// ── Final ─────────────────────────────────────────────────────

function comprobarFin(estado, azar, c) {
  const k = estado.combate;
  if (k.resultado) return;
  if (estado.jugador.pv <= 0) terminar(estado, 'derrota', azar, c);
  else if (!activos(k).length) terminar(estado, 'victoria', azar, c);
}

function terminar(estado, tipo, azar, c) {
  const k = estado.combate;
  const j = estado.jugador;
  k.recursos = null;
  const enemigos = Object.values(k.luchadores).filter((l) => l.bando === 'enemigo');

  if (k.origen === 'practica') {
    // Entrenamiento: ni experiencia ni botín, pero tampoco castigo al perder.
    if (tipo === 'derrota') j.pv = Math.max(1, j.pv);
    k.resultado = { tipo, practica: true, xp: 0, oro: 0, objetos: [], niveles: [], oroPerdido: 0, horas: 0 };
    anotar(k, tipo === 'victoria' ? '¡Victoria! (entrenamiento: sin recompensa)' : tipo === 'derrota' ? 'Te rindes. Era solo un entrenamiento.' : 'Te retiras del entrenamiento.', tipo === 'derrota' ? 'mal' : 'bien');
    return;
  }

  if (tipo === 'victoria') {
    const muertos = enemigos.filter((l) => l.fuera === 'muerto');
    const huidos = enemigos.filter((l) => l.fuera === 'huido');
    // Para las cacerías: cuántos enemigos de cada tipo has vencido.
    const vencidos = estado.misiones?.vencidos;
    if (vencidos) for (const l of muertos) vencidos[l.base] = (vencidos[l.base] ?? 0) + 1;
    if (k.alGanar?.historia && estado.misiones?.historia) estado.misiones.historia.jefe = true;
    const fama = c.facciones ? porVencidos(estado, muertos.map((l) => l.base), c) : [];
    const xp = muertos.reduce((s, l) => s + c.enemigos[l.base].xp, 0)
      + Math.floor(huidos.reduce((s, l) => s + c.enemigos[l.base].xp, 0) / 2);
    let oro = 0;
    const objetos = [];
    for (const l of muertos) {
      const botin = c.enemigos[l.base].botin ?? {};
      if (botin.oro) oro += azar.tirar(botin.oro).total;
      if (botin.objeto && azar.siguiente() < botin.objeto) {
        const o = generarObjeto(azar, c, botin.rareza ? { rareza: botin.rareza } : {});
        const uid = recibirObjeto(j, o, c);
        const inst = buscarObjeto(j, uid);
        objetos.push({ uid, nombre: nombreObjeto({ ...inst, cantidad: 1 }, c), rareza: inst.rareza });
      }
    }
    // Lugar del mapa limpiado: queda despejado y se lleva su tesoro.
    const g = k.alGanar;
    let tesoro = false;
    if (g?.lugar) {
      estado.mundo.lugares[g.lugar] = { visitado: true, despejado: true };
      if (g.oro) oro += azar.tirar(g.oro).total;
      if (g.tesoro) {
        const uid = recibirObjeto(j, generarObjeto(azar, c, { rareza: g.tesoro }), c);
        const inst = buscarObjeto(j, uid);
        objetos.push({ uid, nombre: nombreObjeto({ ...inst, cantidad: 1 }, c), rareza: inst.rareza, tesoro: true });
      }
      tesoro = true;
    }
    j.oro += oro;
    const niveles = ganarExperiencia(j, xp, c);
    k.resultado = { tipo, xp, oro, objetos, niveles };
    if (tesoro) k.resultado.despejado = g.nombre ?? g.lugar;
    anotar(k, `¡Victoria! Ganas ${xp} de experiencia${oro ? ` y ${oro} de oro` : ''}.`, 'bien');
    if (tesoro) anotar(k, `${g.nombre ?? 'El lugar'} queda despejado.`, 'bien');
    if (tesoro && c.facciones) {
      fama.push(...cambiarReputacion(estado, c.facciones.acciones.despejar, c));
      anotarNoticia(estado, 'hazana', `Limpiaste ${g.nombre ?? 'un lugar peligroso'}.`, estado.mundo.continente, c);
    }
    if (fama.length) anotar(k, `Reputación: ${fama.join(', ')}.`, 'info');
    for (const o of objetos) anotar(k, `${o.tesoro ? 'Tesoro' : 'Botín'}: ${o.nombre}.`, 'bien');
    for (const n of niveles) anotar(k, `¡Subes a nivel ${n}!`, 'bien');
    anotarHecho(estado, 'victoria', {
      encuentro: k.nombre, vencidos: muertos.map((l) => l.nombre), huidos: huidos.map((l) => l.nombre),
      objetos: objetos.map((o) => o.nombre), oro, despejado: tesoro ? (g.nombre ?? null) : null, pvRestante: j.pv,
    });
    for (const n of niveles) anotarHecho(estado, 'nivel', { nivel: n });
  } else if (tipo === 'derrota') {
    const perdido = Math.floor(j.oro * c.reglas.derrota.oroPerdido);
    j.oro -= perdido;
    j.pv = 1;
    avanzarHoras(estado, c.reglas.derrota.horas);
    k.resultado = { tipo, oroPerdido: perdido, horas: c.reglas.derrota.horas };
    anotar(k, `Caes al suelo. Despiertas ${c.reglas.derrota.horas} horas después, con 1 PV${perdido ? ` y ${perdido} de oro menos` : ''}.`, 'mal');
    anotarHecho(estado, 'derrota', { encuentro: k.nombre, oroPerdido: perdido, horas: c.reglas.derrota.horas });
  } else {
    k.resultado = { tipo: 'huida' };
    anotar(k, 'Consigues escapar.', 'info');
    anotarHecho(estado, 'huida', { encuentro: k.nombre });
  }
}

/** Cierra el combate ya terminado (tras ver el resultado). */
export function cerrarCombate(estado) {
  if (!estado.combate) throw new Error('No hay combate');
  if (!estado.combate.resultado) throw new Error('El combate aún no ha terminado');
  const r = estado.combate.resultado;
  estado.combate = null;
  return r;
}

// ── Acciones del jugador ──────────────────────────────────────

function armaDe(f, mano) {
  return mano === 'secundaria' ? f.armaSecundaria : f.arma;
}

/** ¿Puede esa arma alcanzar al objetivo? Devuelve el motivo si no. */
function alcance(arma, objetivo) {
  if (arma.modo === 'distancia') return null;
  if (objetivo.distancia === 'cuerpo') return null;
  if (arma.rasgos.includes('arrojadiza')) return null;
  return `${objetivo.nombre} está lejos: acércate primero`;
}

const COSTE = { acercarse: 'movimiento', apartarse: 'movimiento', defender: 'accion', huir: 'accion', objeto: 'accion' };
const NOMBRE_COSTE = { movimiento: 'el movimiento', accion: 'la acción', adicional: 'la acción adicional' };

function costeDe(a, c) {
  if (a.tipo === 'atacar') return a.mano === 'secundaria' ? 'adicional' : 'accion';
  if (a.tipo === 'habilidad') return c.habilidades[a.id]?.coste;
  return COSTE[a.tipo] ?? null;
}

/** Motivo por el que no se puede hacer `a` ahora (null = se puede). */
export function comprobarAccion(estado, a, c) {
  const k = estado.combate;
  if (!k) return 'No hay combate';
  if (k.resultado) return 'El combate ha terminado';
  if (k.orden[k.turno] !== 'jugador' || !k.recursos) return 'No es tu turno';
  if (a.tipo === 'fin_turno') return null;
  const coste = costeDe(a, c);
  if (!coste) return 'Acción desconocida';
  if (!k.recursos[coste]) return `Ya has usado ${NOMBRE_COSTE[coste]} este turno`;

  const j = estado.jugador;
  const yo = k.luchadores.jugador;
  const f = calcularFicha(j, c);
  const objetivo = a.objetivo ? k.luchadores[a.objetivo] : null;
  const exigeObjetivo = () => {
    if (!objetivo || objetivo.bando !== 'enemigo') return 'Elige un enemigo';
    if (objetivo.fuera) return `${objetivo.nombre} ya no está en combate`;
    return null;
  };

  switch (a.tipo) {
    case 'acercarse':
      if (estadoDe(yo, 'inmovilizado')) return 'Estás inmovilizado';
      return exigeObjetivo() ?? (objetivo.distancia === 'cuerpo' ? `Ya estás junto a ${objetivo.nombre}` : null);
    case 'apartarse':
      if (estadoDe(yo, 'inmovilizado')) return 'Estás inmovilizado';
      return activos(k).some((l) => l.distancia === 'cuerpo') ? null : 'No tienes a nadie encima';
    case 'atacar': {
      const arma = armaDe(f, a.mano);
      if (!arma) return 'No llevas arma en la mano secundaria';
      if (a.mano === 'secundaria' && !k.recursos.atacoConArma) return 'Primero ataca con la mano principal';
      return exigeObjetivo() ?? alcance(arma, objetivo);
    }
    case 'habilidad': {
      const h = c.habilidades[a.id];
      if (!h || !habilidadesDe(j, c).includes(h)) return 'Habilidad no disponible';
      if (usosRestantes(j, h) === 0) return 'No quedan usos: descansa para recuperarlos';
      const e = h.efecto;
      if (h.objetivo === 'enemigo') {
        const m = exigeObjetivo();
        if (m) return m;
      }
      if (e.tipo === 'curar' && j.pv >= f.pvMax.valor) return 'Ya tienes la vida completa';
      if (e.tipo === 'estado_objetivo' && estadoDe(objetivo, e.estado)) return `${objetivo.nombre} ya está ${ESTADOS[e.estado].nombre.toLowerCase()}`;
      if (e.tipo === 'ataque_arma') {
        if (e.requiere === 'cuerpo' && f.arma.modo !== 'cuerpo') return 'Necesitas un arma cuerpo a cuerpo';
        if (e.requiere === 'distancia' && f.arma.modo !== 'distancia') return 'Necesitas un arma a distancia';
        if (e.requiere === 'sutil_o_distancia' && f.arma.modo !== 'distancia' && !f.arma.rasgos.some((r) => r === 'sutil' || r === 'ligera')) {
          return 'Necesitas un arma sutil, ligera o a distancia';
        }
        if (e.requiere === 'cuerpo' && objetivo.distancia !== 'cuerpo') return `${objetivo.nombre} está lejos: acércate primero`;
        return alcance(f.arma, objetivo);
      }
      return null;
    }
    case 'objeto': {
      const inst = buscarObjeto(j, a.uid);
      if (!inst) return 'Ese objeto no está en el inventario';
      const b = baseDe(inst, c);
      if (b.tipo !== 'consumible') return 'Ese objeto no se puede usar';
      if (b.quita) return estadoDe(yo, b.quita) ? null : `No estás ${ESTADOS[b.quita]?.nombre.toLowerCase() ?? b.quita}`;
      if (!b.cura) return 'Ese objeto no tiene efecto en combate';
      return j.pv >= f.pvMax.valor ? 'Ya tienes la vida completa' : null;
    }
    case 'defender':
    case 'huir':
      return null;
    default:
      return 'Acción desconocida';
  }
}

/**
 * Todas las acciones posibles este turno, con su motivo si no se
 * pueden hacer. La pantalla las muestra; las pruebas juegan con ellas.
 */
export function opcionesJugador(estado, c) {
  const k = estado.combate;
  if (!k || k.resultado) return [];
  const j = estado.jugador;
  const f = calcularFicha(j, c);
  const enemigos = activos(k);
  const lista = [];
  // texto: frase completa; corto: para un botón cuando el objetivo ya está elegido.
  const meter = (grupo, texto, accion, detalle = '', corto = texto) => {
    lista.push({ grupo, texto, corto, detalle, accion, motivo: comprobarAccion(estado, accion, c) });
  };

  for (const e of enemigos) meter('movimiento', `Acercarte a ${e.nombre}`, { tipo: 'acercarse', objetivo: e.id }, 'Para atacarle cuerpo a cuerpo.', 'Acercarte');
  meter('movimiento', 'Apartarte', { tipo: 'apartarse' }, 'Quien te tenga trabado puede atacarte al irte.');

  for (const e of enemigos) {
    meter('accion', `Atacar a ${e.nombre} con ${f.arma.nombre.toLowerCase()}`, { tipo: 'atacar', objetivo: e.id, mano: 'principal' },
      `${f.arma.ataque.valor >= 0 ? '+' : ''}${f.arma.ataque.valor} al ataque`, `Atacar con ${f.arma.nombre.toLowerCase()}`);
  }
  for (const h of habilidadesDe(j, c)) {
    const usos = usosRestantes(j, h);
    const detalle = `${h.descripcion}${usos === null ? ' (a voluntad)' : ` (quedan ${usos})`}`;
    if (h.objetivo === 'enemigo') {
      for (const e of enemigos) meter(h.coste, `${h.nombre}: ${e.nombre}`, { tipo: 'habilidad', id: h.id, objetivo: e.id }, detalle, h.nombre);
    } else {
      meter(h.coste, h.nombre, { tipo: 'habilidad', id: h.id }, detalle);
    }
  }
  const vistos = new Set();
  for (const o of j.inventario) {
    const b = baseDe(o, c);
    if (b.tipo !== 'consumible' || vistos.has(o.uid)) continue;
    vistos.add(o.uid);
    meter('accion', `Usar ${nombreObjeto({ ...o, cantidad: 1 }, c).toLowerCase()}${o.cantidad > 1 ? ` (${o.cantidad})` : ''}`, { tipo: 'objeto', uid: o.uid }, b.descripcion ?? '');
  }
  meter('accion', 'Ponerte en guardia', { tipo: 'defender' }, '+2 a la defensa hasta tu siguiente turno.');
  meter('accion', 'Huir', { tipo: 'huir' }, 'Sin nadie encima escapas seguro; si no, tirada de Destreza.');

  if (f.armaSecundaria) {
    for (const e of enemigos) {
      meter('adicional', `Atacar a ${e.nombre} con ${f.armaSecundaria.nombre.toLowerCase()} (segunda mano)`, { tipo: 'atacar', objetivo: e.id, mano: 'secundaria' },
        'Solo después de atacar con la mano principal.', `Atacar con ${f.armaSecundaria.nombre.toLowerCase()}`);
    }
  }
  meter('turno', 'Terminar turno', { tipo: 'fin_turno' });
  return lista;
}

/** Ejecuta una acción del jugador; si no le queda nada útil, pasa el turno. */
export function actuar(estado, a, azar, c) {
  return conDados(azar, (az) => actuarConDados(estado, a, az, c));
}

function actuarConDados(estado, a, azar, c) {
  const motivo = comprobarAccion(estado, a, c);
  if (motivo) throw new Error(motivo);
  const k = estado.combate;

  if (a.tipo !== 'fin_turno') {
    k.recursos[costeDe(a, c)] = false;
    ejecutar(estado, a, azar, c);
    comprobarFin(estado, azar, c);
  }
  if (k.resultado) return k.resultado;

  // El turno pasa solo cuando ya no queda nada útil: sin acción, sin
  // acción adicional disponible y sin la opción de apartarse.
  const libres = opcionesJugador(estado, c).filter((o) => !o.motivo);
  const util = libres.some((o) => o.grupo === 'accion' || o.grupo === 'adicional' || o.accion.tipo === 'apartarse');
  if (a.tipo === 'fin_turno' || !util) {
    k.recursos = null;
    pasarTurno(k);
    empezarTurnos(estado, azar, c);
  }
  return k.resultado;
}

function ejecutar(estado, a, azar, c) {
  const k = estado.combate;
  const j = estado.jugador;
  const yo = k.luchadores.jugador;
  const objetivo = a.objetivo ? k.luchadores[a.objetivo] : null;

  switch (a.tipo) {
    case 'acercarse':
      objetivo.distancia = 'cuerpo';
      anotar(k, `Te acercas a ${objetivo.nombre}.`, 'jugador');
      return;
    case 'apartarse': {
      const trabados = activos(k).filter((l) => l.distancia === 'cuerpo');
      if (estadoDe(yo, 'destrabado')) {
        anotar(k, 'Te escurres entre los golpes y te apartas.', 'jugador');
      } else {
        anotar(k, 'Te apartas de tus enemigos.', 'jugador');
        for (const l of trabados) {
          const golpe = c.enemigos[l.base].ataques.find((x) => x.alcance === 'cuerpo');
          if (golpe && !estadoDe(l, 'aturdido')) {
            anotar(k, `${l.nombre} aprovecha que te vas:`, 'enemigo');
            ataqueEnemigo(estado, l, golpe, azar, c);
            if (k.resultado) return;
          }
        }
      }
      for (const l of trabados) l.distancia = 'lejos';
      return;
    }
    case 'atacar':
      ataqueJugador(estado, objetivo, { mano: a.mano }, azar, c);
      if (a.mano === 'principal') k.recursos.atacoConArma = true;
      return;
    case 'habilidad':
      usarHabilidad(estado, c.habilidades[a.id], objetivo, azar, c);
      return;
    case 'objeto': {
      const inst = buscarObjeto(j, a.uid);
      const b = baseDe(inst, c);
      if (b.quita) {
        quitarEstado(yo, b.quita);
        tirarObjeto(j, a.uid, c, 1);
        anotar(k, `Usas ${b.nombre.toLowerCase()}: ya no estás ${ESTADOS[b.quita].nombre.toLowerCase()}.`, 'bien');
      } else {
        anotar(k, usarObjeto(j, a.uid, azar, c).texto + '.', 'bien');
      }
      return;
    }
    case 'defender':
      ponerEstado(yo, { id: 'defendiendo', rondas: 1, valor: 2 });
      anotar(k, 'Te pones en guardia (+2 a la defensa).', 'jugador');
      return;
    case 'huir': {
      const trabados = activos(k).filter((l) => l.distancia === 'cuerpo' && !estadoDe(l, 'aturdido'));
      if (!trabados.length) {
        terminar(estado, 'huida', azar, c);
        return;
      }
      const f = calcularFicha(j, c);
      const clase = c.clases[j.clase];
      const mod = f.atributos.des.mod + (clase.atributosClave.includes('des') ? f.competencia : 0);
      const cd = 10 + 2 * trabados.length;
      const d = azar.dado(20);
      if (d + mod >= cd) {
        anotar(k, `Intentas huir: d20 (${d}) ${conSigno(mod)} = ${d + mod} contra ${cd}. Lo consigues.`, 'jugador');
        terminar(estado, 'huida', azar, c);
      } else {
        anotar(k, `Intentas huir: d20 (${d}) ${conSigno(mod)} = ${d + mod} contra ${cd}. No hay hueco.`, 'mal');
      }
      return;
    }
    default:
      throw new Error('Acción desconocida');
  }
}

/** Bonificadores pasajeros al ataque: bendición e inspiración. */
function bonosAtaque(yo, azar) {
  const partes = [];
  const bendicion = estadoDe(yo, 'bendecido');
  if (bendicion?.dados) partes.push({ texto: 'bendición', valor: azar.tirar(bendicion.dados).total });
  const inspiracion = estadoDe(yo, 'inspirado');
  if (inspiracion?.dados) {
    partes.push({ texto: 'inspiración', valor: azar.tirar(inspiracion.dados).total });
    quitarEstado(yo, 'inspirado');
  }
  return partes;
}

/** Daño extra por marcas puestas en el objetivo. */
function danoMarcas(objetivo, tipoArma, azar, critico) {
  const partes = [];
  for (const id of ['marcado', 'maldito']) {
    const m = estadoDe(objetivo, id);
    if (m?.dados) partes.push({ cantidad: tirarDanoDados(m.dados, azar, critico).total, tipo: m.elemento ?? tipoArma });
  }
  return partes;
}

function ataqueJugador(estado, objetivo, { mano = 'principal', ventaja = false, danoExtra = null, elemento = null, contra = null, nombre = null } = {}, azar, c) {
  const k = estado.combate;
  const j = estado.jugador;
  const yo = k.luchadores.jugador;
  const f = calcularFicha(j, c);
  const arma = armaDe(f, mano);
  const base = c.enemigos[objetivo.base];

  const conVentaja = ventaja || Boolean(estadoDe(objetivo, 'aturdido') || estadoDe(objetivo, 'inmovilizado'));
  const trabado = activos(k).some((l) => l.distancia === 'cuerpo' && !estadoDe(l, 'aturdido'));
  const conDesventaja = Boolean(estadoDe(yo, 'envenenado')) || (arma.modo === 'distancia' && trabado);
  const d = tirarD20(azar, conVentaja, conDesventaja);
  const bonos = bonosAtaque(yo, azar);
  const total = d.valor + arma.ataque.valor + bonos.reduce((s, b) => s + b.valor, 0);
  const critico = d.valor === 20;
  const impacta = d.valor !== 1 && (critico || total >= base.defensa);
  const etiqueta = nombre ?? `Atacas a ${objetivo.nombre} con ${arma.nombre.toLowerCase()}`;
  const tirada = `${d.texto} ${conSigno(arma.ataque.valor)}${bonos.map((b) => ` + ${b.valor} ${b.texto}`).join('')} = ${total} contra defensa ${base.defensa}`;
  if (!impacta) {
    anotar(k, `${etiqueta}: ${tirada}. Fallas.`, 'jugador');
    return false;
  }

  const partes = [];
  let valor = arma.dano.valor;
  if (mano === 'secundaria') valor -= Math.max(0, arma.modAtributo);
  if (arma.dano.dados) {
    const t = tirarDanoDados(arma.dano.dados, azar, critico);
    partes.push({ cantidad: Math.max(1, t.total + valor), tipo: arma.tipoDano });
  } else {
    partes.push({ cantidad: Math.max(1, valor), tipo: arma.tipoDano });
  }
  for (const x of arma.extrasDados) partes.push({ cantidad: tirarDanoDados(x.dados, azar, critico).total, tipo: x.elemento });
  partes.push(...danoMarcas(objetivo, arma.tipoDano, azar, critico));
  const valores = valoresFormula(j, c, f);
  if (danoExtra) partes.push({ cantidad: tirarFormula(danoExtra, valores, azar, { critico }).total, tipo: elemento ?? arma.tipoDano });
  if (contra && contra.tipos.includes(base.tipo)) partes.push({ cantidad: tirarFormula(contra.dados, valores, azar, { critico }).total, tipo: elemento ?? arma.tipoDano });

  const r = aplicarDano(estado, objetivo, partes, c);
  anotar(k, `${etiqueta}: ${tirada}. ${critico ? '¡CRÍTICO! ' : ''}Impactas: ${r.texto}.`, 'jugador');
  anotarCaida(k, objetivo, r);

  for (const efecto of arma.alImpactar) {
    if (objetivo.fuera || (base.inmuneA ?? []).includes(efecto.estado)) continue;
    const s = salvacionEnemigo(objetivo, efecto.cd, azar, c);
    if (!s.exito) {
      ponerEstado(objetivo, { id: efecto.estado, rondas: efecto.rondas });
      anotar(k, `${efecto.nombre}: ${objetivo.nombre} queda ${ESTADOS[efecto.estado].nombre.toLowerCase()} (${s.texto}).`, 'bien');
    }
  }
  return true;
}

function usarHabilidad(estado, h, objetivo, azar, c) {
  const k = estado.combate;
  const j = estado.jugador;
  const yo = k.luchadores.jugador;
  const f = calcularFicha(j, c);
  const valores = valoresFormula(j, c, f);
  const e = h.efecto;
  gastarUso(j, h);

  switch (e.tipo) {
    case 'curar': {
      const t = tirarFormula(e.dados, valores, azar);
      const antes = j.pv;
      j.pv = Math.min(f.pvMax.valor, j.pv + t.total);
      anotar(k, `${h.nombre}: ${t.texto} = ${t.total}. Recuperas ${j.pv - antes} PV.`, 'bien');
      return;
    }
    case 'ataque_arma':
      ataqueJugador(estado, objetivo, {
        mano: 'principal', ventaja: e.ventaja, danoExtra: e.danoExtra, elemento: e.elemento,
        contra: e.contraTipos ? { tipos: e.contraTipos, dados: e.danoContraTipos } : null,
        nombre: `${h.nombre} contra ${objetivo.nombre}`,
      }, azar, c);
      k.recursos.atacoConArma = true;
      return;
    case 'ataque_magico': {
      const base = c.enemigos[objetivo.base];
      const poder = f.poder?.valor ?? f.competencia;
      const ventaja = Boolean(estadoDe(objetivo, 'aturdido') || estadoDe(objetivo, 'inmovilizado'));
      const d = tirarD20(azar, ventaja, Boolean(estadoDe(yo, 'envenenado')));
      const bonos = bonosAtaque(yo, azar);
      const total = d.valor + poder + bonos.reduce((s, b) => s + b.valor, 0);
      const critico = d.valor === 20;
      const tirada = `${d.texto} ${conSigno(poder)}${bonos.map((b) => ` + ${b.valor} ${b.texto}`).join('')} = ${total} contra defensa ${base.defensa}`;
      if (d.valor === 1 || (!critico && total < base.defensa)) {
        anotar(k, `${h.nombre} contra ${objetivo.nombre}: ${tirada}. Fallas.`, 'jugador');
        return;
      }
      const partes = [{ cantidad: tirarFormula(e.dados, valores, azar, { critico }).total, tipo: e.elemento }, ...danoMarcas(objetivo, e.elemento, azar, critico)];
      const r = aplicarDano(estado, objetivo, partes, c);
      anotar(k, `${h.nombre} contra ${objetivo.nombre}: ${tirada}. ${critico ? '¡CRÍTICO! ' : ''}Impactas: ${r.texto}.`, 'jugador');
      anotarCaida(k, objetivo, r);
      return;
    }
    case 'impacto_automatico': {
      let total = 0;
      const tiradas = [];
      for (let i = 0; i < e.veces; i++) {
        const t = tirarFormula(e.dados, valores, azar);
        total += t.total;
        tiradas.push(t.total);
      }
      const r = aplicarDano(estado, objetivo, [{ cantidad: total, tipo: e.elemento }, ...danoMarcas(objetivo, e.elemento, azar, false)], c);
      anotar(k, `${h.nombre} contra ${objetivo.nombre}: ${e.veces} impactos (${tiradas.join(' + ')}). Daño: ${r.texto}.`, 'jugador');
      anotarCaida(k, objetivo, r);
      return;
    }
    case 'salvacion': {
      const s = salvacionEnemigo(objetivo, cdJugador(f), azar, c);
      if (s.exito) {
        anotar(k, `${h.nombre} contra ${objetivo.nombre}: lo resiste (${s.texto}).`, 'jugador');
        return;
      }
      const t = tirarFormula(e.dados, valores, azar);
      const r = aplicarDano(estado, objetivo, [{ cantidad: t.total, tipo: e.elemento }, ...danoMarcas(objetivo, e.elemento, azar, false)], c);
      anotar(k, `${h.nombre} contra ${objetivo.nombre}: no lo resiste (${s.texto}). Daño: ${r.texto}.`, 'jugador');
      anotarCaida(k, objetivo, r);
      if (e.alFallar && !objetivo.fuera) {
        ponerEstado(objetivo, { id: e.alFallar.estado, rondas: e.alFallar.rondas });
        anotar(k, `${objetivo.nombre} queda ${ESTADOS[e.alFallar.estado].nombre.toLowerCase()}.`, 'bien');
      }
      return;
    }
    case 'estado_propio':
      ponerEstado(yo, { id: e.estado, rondas: e.rondas, valor: e.valor, dados: e.dados });
      anotar(k, `${h.nombre}: ${ESTADOS[e.estado].descripcion.toLowerCase()}`, 'jugador');
      return;
    case 'estado_objetivo':
      ponerEstado(objetivo, { id: e.estado, rondas: null, dados: e.dados, elemento: e.elemento });
      anotar(k, `${h.nombre}: ${objetivo.nombre} queda ${ESTADOS[e.estado].nombre.toLowerCase()}.`, 'jugador');
      return;
    default:
      throw new Error(`Efecto de habilidad desconocido: ${e.tipo}`);
  }
}

// ── Para la pantalla ──────────────────────────────────────────

/** Quién juega ahora: 'jugador', el id de un enemigo o null si acabó. */
export function turnoActual(estado) {
  const k = estado.combate;
  if (!k || k.resultado) return null;
  return k.orden[k.turno];
}

/** Defensa con los estados de combate (para mostrarla). */
export function defensaEnCombate(estado, c) {
  const yo = estado.combate?.luchadores.jugador;
  const base = calcularFicha(estado.jugador, c).defensa.valor;
  if (!yo) return base;
  return base + bonoDefensa(yo);
}
