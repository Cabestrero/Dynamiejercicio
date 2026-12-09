// ─────────────────────────────────────────────────────────────
// ARRANQUE
// Une las piezas: carga los datos, crea el tablón de eventos y la
// partida, ejecuta la autocomprobación y monta la interfaz.
// Este archivo debe seguir siendo corto: aquí no hay reglas de juego.
// ─────────────────────────────────────────────────────────────

import { crearEventos } from './nucleo/eventos.js';
import { crearEstadoInicial } from './nucleo/estado.js';
import { crearJuego } from './nucleo/juego.js';
import { interpretarSemilla } from './nucleo/azar.js';
import { autocomprobar } from './nucleo/autocomprobacion.js';
import { montarTaller } from './interfaz/taller.js';
import { montarPanelGuardado } from './interfaz/panel-guardado.js';
import { conectarAlmacen } from './guardado/conectar.js';
import { crearGestorGuardado } from './guardado/ranuras.js';
import { activarAutoguardado } from './guardado/autoguardado.js';
import { usarCapacidad } from './plataforma/capacidades.js';
import { cargarCatalogo } from './datos/catalogo.js';
import { activarVistas } from './interfaz/vistas.js';
import { montarVistaPersonaje } from './interfaz/vista-personaje.js';
import { montarVistaInventario } from './interfaz/vista-inventario.js';
import { montarVistaCombate } from './interfaz/vista-combate.js';
import { montarVistaMapa } from './interfaz/vista-mapa.js';
import { montarPanelRelato } from './interfaz/panel-relato.js';
import { crearDirector } from './ia/director.js';
import { crearConversador } from './ia/conversador.js';
import { montarPanelConversacion } from './interfaz/panel-conversacion.js';
import { revisarPlazos } from './sistemas/misiones.js';
import { avanzarMundo } from './sistemas/mundo-vivo.js';
import { archivarRelato } from './sistemas/memoria.js';
import { montarVistaMisiones } from './interfaz/vista-misiones.js';
import { montarVistaMundo } from './interfaz/vista-mundo.js';
import { crearAventurero } from './ia/aventurero.js';
import { montarPanelAventura } from './interfaz/panel-aventura.js';
import { montarBarraEstado } from './interfaz/barra-estado.js';
import { crearCronista } from './ia/cronista.js';
import { montarPanelLibro } from './interfaz/panel-libro.js';

async function cargarDatos(ruta) {
  const respuesta = await fetch(ruta);
  if (!respuesta.ok) throw new Error(`No se pudo leer ${ruta} (${respuesta.status})`);
  return respuesta.json();
}

async function arrancar() {
  const catalogo = await cargarCatalogo((nombre) => cargarDatos(`datos/${nombre}.json`));
  window.__carga?.paso('Despertando el mundo…', 0.45);
  const datos = catalogo.juego;

  const eventos = crearEventos({
    alFallar: (error, nombre) => {
      console.error(error);
      window.__mostrarError?.(`Fallo al atender "${nombre}": ${error.message}`);
    },
  });

  const juego = crearJuego({
    estado: crearEstadoInicial({ semilla: interpretarSemilla(datos.semillaPorDefecto), nombre: datos.semillaPorDefecto }),
    eventos,
    trasCambio: (borrador) => { revisarPlazos(borrador, catalogo); avanzarMundo(borrador, catalogo); archivarRelato(borrador, catalogo); },
  });

  const comprobaciones = autocomprobar({ datos, catalogo });
  window.__carga?.paso('Buscando tus partidas…', 0.7);
  activarVistas({ porDefecto: 'personaje' });

  montarTaller({ raiz: document.getElementById('app'), datos, juego, eventos, comprobaciones });

  window.__motorListo = true;
  eventos.emitir('motor:listo', { version: datos.versionMotor });

  // Guardado: se conecta después de mostrar la pantalla (puede tardar).
  usarCapacidad('downloads'); // se pide ya para que exportar responda al instante
  const { almacen, tipo } = await conectarAlmacen();
  window.__carga?.paso('Preparando la aventura…', 0.9);
  const gestor = crearGestorGuardado({ almacen, eventos });
  const autoguardado = activarAutoguardado({ juego, eventos, gestor });
  montarVistaPersonaje({ contenedor: document.getElementById('personaje'), catalogo, juego, eventos, gestor, autoguardado });
  montarBarraEstado({ contenedor: document.getElementById('barra-estado'), catalogo, juego, eventos, autoguardado });
  const director = crearDirector({ juego, eventos, catalogo, obtenerSample: () => usarCapacidad('sample') });
  montarPanelRelato({ contenedor: document.getElementById('relato'), catalogo, juego, eventos, autoguardado, director });
  const aventurero = crearAventurero({ juego, eventos, catalogo, obtenerSample: () => usarCapacidad('sample') });
  montarPanelAventura({ contenedor: document.getElementById('que-haces'), catalogo, juego, eventos, autoguardado, aventurero, director });
  const cronista = crearCronista({ juego, eventos, catalogo, obtenerSample: () => usarCapacidad('sample') });
  montarPanelLibro({ contenedor: document.getElementById('libro'), catalogo, juego, eventos, autoguardado, cronista });
  const conversador = crearConversador({ juego, eventos, catalogo, obtenerSample: () => usarCapacidad('sample') });
  montarPanelConversacion({ contenedor: document.getElementById('conversacion'), catalogo, juego, eventos, autoguardado, conversador });
  montarVistaMapa({ contenedor: document.getElementById('mapa'), catalogo, juego, eventos, autoguardado });
  montarVistaMisiones({ contenedor: document.getElementById('misiones'), catalogo, juego, eventos, autoguardado });
  montarVistaMundo({ contenedor: document.getElementById('mundo'), catalogo, juego, eventos, autoguardado });
  montarVistaInventario({ contenedor: document.getElementById('inventario'), catalogo, juego, eventos, autoguardado });
  montarVistaCombate({ contenedor: document.getElementById('combate'), catalogo, juego, eventos, autoguardado });
  await montarPanelGuardado({ juego, eventos, gestor, tipo });
  eventos.emitir('guardado:listo', { descripcion: `almacén: ${tipo}` });
  window.__carga?.listo();
}

arrancar().catch((error) => {
  console.error(error);
  window.__mostrarError?.(`El motor no pudo arrancar: ${error.message}`);
});
