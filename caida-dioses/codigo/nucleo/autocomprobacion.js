// ─────────────────────────────────────────────────────────────
// AUTOCOMPROBACIÓN
// Pruebas rápidas que se ejecutan en el navegador al abrir el juego.
// Si algo del núcleo falla en el Artifact real, se ve en pantalla.
// (Las pruebas completas están en /pruebas y se ejecutan con Node.)
// ─────────────────────────────────────────────────────────────

import { crearAzar, nuevoEstadoAzar } from './azar.js';
import { crearEstadoInicial, validarEstado, clonar } from './estado.js';
import { crearEventos } from './eventos.js';
import { crearJuego } from './juego.js';
import { crearArchivo, leerArchivo, trocear } from '../guardado/paquete.js';
import { validarCatalogo } from '../datos/catalogo.js';
import { crearPersonaje, calcularFicha } from '../sistemas/personaje.js';
import { darEquipoInicial, recibirObjeto } from '../sistemas/inventario.js';
import { generarObjeto, nombreObjeto } from '../sistemas/objetos.js';
import { iniciarCombate, actuar, opcionesJugador, cerrarCombate } from '../sistemas/combate.js';
import { textoEscena } from '../ia/plantillas.js';
import { construirPrompt } from '../ia/contexto.js';
import { limpiarNarracion } from '../ia/validar.js';
import { TIPOS_HECHO } from '../sistemas/relato.js';
import { gentePresente, empezarConversacion, hablar, CLAVES_RESPUESTA } from '../sistemas/gente.js';
import { textoLinea } from '../ia/plantillas.js';
import { promptPersonaje } from '../ia/charla.js';
import { generarContinente, entrarEnMundo, mapaActual, mover, vecinos, motivoCasilla } from '../sistemas/mundo.js';
import { ofertaDe, describirCapitulo, lugarDeObjetivo, revisarPlazos } from '../sistemas/misiones.js';
import { candidatas, ejecutar } from '../sistemas/aventura.js';
import { cambiarReputacion, reputacion } from '../sistemas/facciones.js';
import { avanzarMundo } from '../sistemas/mundo-vivo.js';
import { leerAccion } from '../ia/acciones.js';
import { anotarHecho } from '../sistemas/relato.js';
import { archivarRelato, memoriaParaPrompt } from '../sistemas/memoria.js';

export function autocomprobar({ datos, catalogo }) {
  const resultados = [];
  const probar = (nombre, fn) => {
    try {
      const detalle = fn();
      resultados.push({ nombre, ok: true, detalle: detalle ?? '' });
    } catch (error) {
      resultados.push({ nombre, ok: false, detalle: error.message });
    }
  };

  probar('Módulos del núcleo cargados', () => 'azar, eventos, estado, juego, guardado, personaje');

  probar('Datos del juego leídos', () => {
    if (!datos?.titulo) throw new Error('juego.json no tiene título');
    return `juego.json · etapa ${datos.etapa}`;
  });

  probar('Misma semilla, mismas tiradas', () => {
    const a = crearAzar(nuevoEstadoAzar(12345));
    const b = crearAzar(nuevoEstadoAzar(12345));
    const sa = Array.from({ length: 50 }, () => a.dado(20));
    const sb = Array.from({ length: 50 }, () => b.dado(20));
    if (sa.join() !== sb.join()) throw new Error('Las secuencias no coinciden');
    return '50 tiradas idénticas';
  });

  probar('Los dados respetan sus límites', () => {
    const az = crearAzar(nuevoEstadoAzar(7));
    for (let i = 0; i < 2000; i++) {
      const v = az.dado(6);
      if (v < 1 || v > 6) throw new Error(`d6 dio ${v}`);
    }
    return '2000 tiradas de d6 entre 1 y 6';
  });

  probar('El estado inicial es válido y guardable', () => {
    const e = crearEstadoInicial({ semilla: 1 });
    const problemas = validarEstado(e);
    if (problemas.length) throw new Error(problemas.join('; '));
    const ida = JSON.parse(JSON.stringify(e));
    if (JSON.stringify(ida) !== JSON.stringify(e)) throw new Error('No sobrevive a JSON');
    return 'pasa por JSON sin perder nada';
  });

  probar('Un cambio fallido no altera la partida', () => {
    const juego = crearJuego({ estado: crearEstadoInicial({ semilla: 99 }), eventos: crearEventos() });
    const antes = JSON.stringify(juego.leer());
    try {
      juego.cambiar('prueba', (b, azar) => { azar.dado(20); b.tiempo.dia = 5; throw new Error('a propósito'); });
    } catch { /* esperado */ }
    if (JSON.stringify(juego.leer()) !== antes) throw new Error('El estado cambió');
    return 'ni el día ni la suerte se alteran';
  });

  probar('Leer el estado no permite modificarlo', () => {
    const juego = crearJuego({ estado: crearEstadoInicial({ semilla: 3 }), eventos: crearEventos() });
    const copia = juego.leer();
    copia.tiempo.dia = 999;
    if (juego.leer().tiempo.dia === 999) throw new Error('Se modificó por fuera');
    return 'la lectura es una copia';
  });

  probar('Copias independientes del estado', () => {
    const e = crearEstadoInicial({ semilla: 5 });
    const c = clonar(e);
    c.cronica.push('x');
    if (e.cronica.length) throw new Error('La copia comparte datos');
    return 'structuredClone disponible';
  });

  probar('Exportar e importar conserva la partida', () => {
    const e = crearEstadoInicial({ semilla: 21, nombre: 'Prueba ñ 🐉' });
    e.cronica.push({ tipo: 'mundo', texto: 'Cayó el primer dios', dia: 1, continente: null });
    const vuelta = leerArchivo(crearArchivo(e)).estado;
    if (JSON.stringify(vuelta) !== JSON.stringify(e)) throw new Error('La partida importada difiere');
    return 'con acentos y emoji';
  });

  probar('Trocear para la nube no pierde nada', () => {
    const texto = 'Vael🐉'.repeat(500);
    if (trocear(texto, 97).join('') !== texto) throw new Error('El texto reconstruido difiere');
    return 'reconstrucción exacta';
  });

  if (catalogo) {
    probar('Datos de razas, clases y atributos correctos', () => {
      const problemas = validarCatalogo(catalogo);
      if (problemas.length) throw new Error(problemas.join(' · '));
      return `${catalogo.ordenRazas.length} razas, ${catalogo.ordenClases.length} clases`;
    });

    probar('Todas las combinaciones de raza y clase dan una ficha válida', () => {
      let n = 0;
      for (const raza of catalogo.ordenRazas) {
        for (const clase of catalogo.ordenClases) {
          const reparto = catalogo.clases[clase].repartoSugerido;
          const p = crearPersonaje({ nombre: 'Prueba', raza, clase, reparto }, catalogo);
          const f = calcularFicha(p, catalogo);
          if (!(f.pvMax.valor >= 1) || p.pv !== f.pvMax.valor) throw new Error(`${raza}/${clase}: vida incorrecta`);
          if (!Number.isFinite(f.defensa.valor)) throw new Error(`${raza}/${clase}: defensa incorrecta`);
          n++;
        }
      }
      return `${n} combinaciones`;
    });

    probar('Equipo inicial y botín generan personajes válidos', () => {
      const az = crearAzar(nuevoEstadoAzar(99));
      let objetos = 0;
      for (const clase of catalogo.ordenClases) {
        const p = crearPersonaje({ nombre: 'Prueba', raza: 'humano', clase, reparto: catalogo.clases[clase].repartoSugerido }, catalogo);
        darEquipoInicial(p, catalogo);
        if (!p.equipo.armaPrincipal) throw new Error(`${clase}: sin arma inicial`);
        for (let i = 0; i < 25; i++) {
          const o = generarObjeto(az, catalogo);
          if (!nombreObjeto(o, catalogo)) throw new Error('Objeto sin nombre');
          recibirObjeto(p, o, catalogo);
          objetos++;
        }
        const e = crearEstadoInicial({ semilla: 1 });
        e.jugador = p;
        const problemas = validarEstado(e);
        if (problemas.length) throw new Error(`${clase}: ${problemas[0]}`);
        calcularFicha(p, catalogo);
      }
      return `${objetos} objetos generados`;
    });

    probar('Un combate se juega de principio a fin con cada clase', () => {
      let rondas = 0;
      for (const clase of catalogo.ordenClases) {
        const e = crearEstadoInicial({ semilla: 7 });
        e.jugador = crearPersonaje({ nombre: 'Prueba', raza: 'humano', clase, reparto: catalogo.clases[clase].repartoSugerido }, catalogo);
        darEquipoInicial(e.jugador, catalogo);
        const az = crearAzar(e.azar);
        iniciarCombate(e, catalogo.ordenEncuentros[0], az, catalogo);
        for (let i = 0; i < 300 && !e.combate.resultado; i++) {
          const libres = opcionesJugador(e, catalogo).filter((o) => !o.motivo);
          const o = libres.find((x) => x.accion.tipo === 'atacar') ?? libres.find((x) => x.accion.tipo === 'acercarse') ?? libres.find((x) => x.accion.tipo === 'fin_turno');
          actuar(e, o.accion, az, catalogo);
          const problemas = validarEstado(e);
          if (problemas.length) throw new Error(`${clase}: ${problemas[0]}`);
        }
        if (!e.combate.resultado) throw new Error(`${clase}: el combate no termina`);
        rondas += e.combate.ronda;
        cerrarCombate(e);
      }
      return `8 combates, ${rondas} rondas`;
    });

    probar('Los cinco continentes se generan igual con la misma semilla', () => {
      let lugares = 0;
      for (const id of catalogo.ordenContinentes) {
        const a = generarContinente(77, id, catalogo);
        const b = generarContinente(78, id, catalogo);
        if (a.terreno.join() === b.terreno.join()) throw new Error(`${id}: semillas distintas dan el mismo mapa`);
        if (a !== generarContinente(77, id, catalogo)) throw new Error(`${id}: el mapa no se reutiliza`);
        if (a.distancia.some((d, i) => (d < 0) !== (a.terreno[i] === 'mar'))) throw new Error(`${id}: hay tierra inalcanzable`);
        lugares += a.lugares.length;
      }
      return `5 continentes, ${lugares} lugares`;
    });

    probar('Se empieza el viaje y se camina por el mapa', () => {
      const e = crearEstadoInicial({ semilla: 77 });
      e.jugador = crearPersonaje({ nombre: 'Prueba', raza: 'humano', clase: 'guerrero', reparto: catalogo.clases.guerrero.repartoSugerido }, catalogo);
      darEquipoInicial(e.jugador, catalogo);
      entrarEnMundo(e, catalogo);
      const az = crearAzar(e.azar);
      const mapa = mapaActual(e, catalogo);
      let pasos = 0;
      for (let i = 0; i < 6 && !e.combate; i++) {
        const { x, y } = e.mundo.posicion;
        const libres = vecinos(x, y, mapa.ancho, mapa.alto).filter(([a, b]) => !motivoCasilla(mapa, a, b, catalogo));
        mover(e, ...libres[i % libres.length], az, catalogo);
        pasos += 1;
        const problemas = validarEstado(e);
        if (problemas.length) throw new Error(problemas[0]);
      }
      return `${pasos} pasos por ${mapa.nombre}`;
    });

    probar('El narrador sin IA cuenta cada escena y prepara el encargo para Claude', () => {
      const faltan = TIPOS_HECHO.filter((t) => !catalogo.plantillas.tipos[t]?.length);
      if (faltan.length) throw new Error(`sin plantillas: ${faltan.join(', ')}`);
      const e = crearEstadoInicial({ semilla: 91 });
      e.jugador = crearPersonaje({ nombre: 'Prueba', raza: 'elfo', clase: 'mago', reparto: catalogo.clases.mago.repartoSugerido }, catalogo);
      darEquipoInicial(e.jugador, catalogo);
      entrarEnMundo(e, catalogo);
      const az = crearAzar(e.azar);
      const mapa = mapaActual(e, catalogo);
      for (let i = 0; i < 8 && !e.combate; i++) {
        e.meta.cambios += 1;
        const { x, y } = e.mundo.posicion;
        const libres = vecinos(x, y, mapa.ancho, mapa.alto).filter(([a, b]) => !motivoCasilla(mapa, a, b, catalogo));
        mover(e, ...libres[i % libres.length], az, catalogo);
      }
      if (!e.relato.length) throw new Error('no se anotó ninguna escena');
      let mayor = 0;
      for (const escena of e.relato) {
        const texto = textoEscena(escena, catalogo);
        if (!texto || /[{}[\]]|undefined|null|NaN/.test(texto)) throw new Error(`escena mal contada: «${texto}»`);
        const encargo = construirPrompt(e, escena.id, catalogo);
        if (/undefined|NaN/.test(encargo)) throw new Error('el encargo para Claude tiene huecos');
        mayor = Math.max(mayor, encargo.length);
      }
      if (mayor > 12000) throw new Error(`encargo demasiado largo (${mayor} caracteres)`);
      if (limpiarNarracion('**Hola**, viajero. El camino sigue al norte entre la niebla.', 1500) !== 'Hola, viajero. El camino sigue al norte entre la niebla.') throw new Error('la limpieza de respuestas falla');
      return `${e.relato.length} escenas; encargo máximo ${mayor} caracteres`;
    });

    probar('Se puede hablar con la gente sin IA y sin romper la partida', () => {
      const faltan = CLAVES_RESPUESTA.filter((k) => !catalogo.conversacion.plantillas[k]?.length);
      if (faltan.length) throw new Error(`sin respuestas: ${faltan.join(', ')}`);
      const e = crearEstadoInicial({ semilla: 17 });
      e.jugador = crearPersonaje({ nombre: 'Prueba', raza: 'humano', clase: 'bardo', reparto: catalogo.clases.bardo.repartoSugerido }, catalogo);
      darEquipoInicial(e.jugador, catalogo);
      entrarEnMundo(e, catalogo);
      const az = crearAzar(e.azar);
      const gente = gentePresente(e, catalogo);
      if (!gente.length) throw new Error('no hay nadie en el lugar de inicio');
      let lineas = 0;
      for (const p of gente) {
        empezarConversacion(e, p.id, catalogo);
        for (const intencion of ['charlar', 'rumor', 'regatear', 'favor', 'otro', 'despedirse']) {
          hablar(e, { intencion }, az, catalogo);
          if (e.combate) throw new Error('una charla educada acabó en pelea');
        }
        for (const l of e.conversacion.lineas) {
          const t = l.quien === 'pnj' ? textoLinea(l, catalogo, e.conversacion.pnj) : l.texto;
          if (!t || /[{}[\]]|undefined|NaN/.test(t)) throw new Error(`línea mal escrita: «${t}»`);
          lineas += 1;
        }
        const ultima = e.conversacion.lineas.findLast((l) => l.quien === 'pnj');
        if (/undefined|NaN/.test(promptPersonaje(e, ultima.id, catalogo))) throw new Error('el encargo para Claude tiene huecos');
        const problemas = validarEstado(e);
        if (problemas.length) throw new Error(problemas[0]);
      }
      return `${gente.length} personas, ${lineas} líneas`;
    });

    probar('Las misiones se generan bien y caducan a su plazo', () => {
      for (const cap of catalogo.misiones.historia) {
        if (!lugarDeObjetivo(21, cap.objetivo, catalogo)) throw new Error(`el capítulo «${cap.titulo}» no tiene lugar`);
      }
      const e = crearEstadoInicial({ semilla: 23 });
      e.jugador = crearPersonaje({ nombre: 'Prueba', raza: 'humano', clase: 'guerrero', reparto: catalogo.clases.guerrero.repartoSugerido }, catalogo);
      darEquipoInicial(e.jugador, catalogo);
      entrarEnMundo(e, catalogo);
      const az = crearAzar(e.azar);
      const cap = describirCapitulo(e, catalogo);
      if (!cap || cap.numero !== 1) throw new Error('la historia no empieza en el capítulo 1');
      const tipos = new Set();
      let aceptado = null;
      for (const p of gentePresente(e, catalogo)) {
        const o = ofertaDe(e, p, catalogo);
        if (!o) continue;
        tipos.add(o.tipo);
        if (/[{}]|undefined|NaN/.test(o.titulo + o.pide)) throw new Error(`encargo mal escrito: «${o.pide}»`);
        if (!aceptado) {
          empezarConversacion(e, p.id, catalogo);
          hablar(e, { intencion: 'trabajo' }, az, catalogo);
          hablar(e, { intencion: 'aceptar' }, az, catalogo);
          aceptado = e.misiones.activas[0] ?? null;
        }
      }
      if (!aceptado) throw new Error('nadie ofrece trabajo en el lugar de inicio');
      e.tiempo.dia = aceptado.plazo + 1;
      revisarPlazos(e, catalogo);
      if (e.misiones.activas.length || e.misiones.hechas.at(-1)?.resultado !== 'fallida') throw new Error('el plazo no se cumple');
      const problemas = validarEstado(e);
      if (problemas.length) throw new Error(problemas[0]);
      return `${catalogo.misiones.historia.length} capítulos; encargos aquí: ${[...tipos].join(', ')}`;
    });

    probar('Acciones libres, situaciones, facciones y mundo vivo', () => {
      const e = crearEstadoInicial({ semilla: 29 });
      e.jugador = crearPersonaje({ nombre: 'Prueba', raza: 'humano', clase: 'explorador', reparto: catalogo.clases.explorador.repartoSugerido }, catalogo);
      darEquipoInicial(e.jugador, catalogo);
      entrarEnMundo(e, catalogo);
      const az = crearAzar(e.azar);
      if (candidatas(e, catalogo).length < 3) throw new Error('pocas acciones posibles');
      if (leerAccion(e, '{"accion":"ir:norte"}', catalogo) !== 'ir:norte') throw new Error('el intérprete no acepta un rumbo');
      if (leerAccion(e, '{"accion":"dar_oro"}', catalogo) !== null) throw new Error('el intérprete acepta claves inventadas');
      let hechas = 0;
      for (let i = 0; i < 25; i++) {
        e.combate = null;
        e.jugador.pv = Math.max(e.jugador.pv, 1);
        const lista = candidatas(e, catalogo).filter((x) => !/^(hablar|zarpar)/.test(x.clave));
        if (!lista.length) break;
        try { ejecutar(e, az.elegir(lista).clave, az, catalogo); hechas++; } catch { /* no posible ahora */ }
      }
      e.combate = null;
      const antes = reputacion(e, 'gremio', catalogo);
      cambiarReputacion(e, { gremio: 25 }, catalogo);
      if (reputacion(e, 'gremio', catalogo) !== Math.min(100, antes + 25)) throw new Error('la reputación no cambia bien');
      avanzarMundo(e, catalogo);
      e.tiempo.dia += 30;
      avanzarMundo(e, catalogo);
      const problemas = validarEstado(e);
      if (problemas.length) throw new Error(problemas[0]);
      return `${hechas} acciones seguidas sin fallos; ${catalogo.situaciones.lista.length} situaciones, ${catalogo.facciones.lista.length} facciones`;
    });

    probar('Memoria de campaña: capítulos e hitos', () => {
      const e = crearEstadoInicial({ semilla: 31 });
      e.jugador = crearPersonaje({ nombre: 'Prueba', raza: 'humano', clase: 'guerrero', reparto: catalogo.clases.guerrero.repartoSugerido }, catalogo);
      entrarEnMundo(e, catalogo);
      const M = catalogo.memoria;
      for (let i = 0; i < M.guardarEscenas + M.porCapitulo * 2; i++) {
        e.meta.cambios++;
        e.tiempo.dia++;
        anotarHecho(e, i === 1 ? 'nivel' : 'espera', i === 1 ? { nivel: 2 } : { horas: 1, lugar: null, enTerreno: 'en la llanura', noche: null });
        archivarRelato(e, catalogo);
      }
      if (e.memoria.capitulos.length < 2) throw new Error('el relato largo no se archiva');
      if (!memoriaParaPrompt(e, catalogo).some((l) => /nivel 2/.test(l))) throw new Error('los hitos no llegan al narrador');
      const problemas = validarEstado(e);
      if (problemas.length) throw new Error(problemas[0]);
      return `${e.memoria.capitulos.length} capítulos archivados; ${e.relato.length} escenas recientes a mano`;
    });
  }

  return resultados;
}
