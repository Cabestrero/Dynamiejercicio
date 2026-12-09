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

async function cargarDatos(ruta) {
  const respuesta = await fetch(ruta);
  if (!respuesta.ok) throw new Error(`No se pudo leer ${ruta} (${respuesta.status})`);
  return respuesta.json();
}

async function arrancar() {
  const datos = await cargarDatos('datos/juego.json');

  const eventos = crearEventos({
    alFallar: (error, nombre) => {
      console.error(error);
      window.__mostrarError?.(`Fallo al atender "${nombre}": ${error.message}`);
    },
  });

  const juego = crearJuego({
    estado: crearEstadoInicial({ semilla: interpretarSemilla(datos.semillaPorDefecto), nombre: datos.semillaPorDefecto }),
    eventos,
  });

  const comprobaciones = autocomprobar({ datos });

  montarTaller({ raiz: document.getElementById('app'), datos, juego, eventos, comprobaciones });

  window.__motorListo = true;
  eventos.emitir('motor:listo', { version: datos.versionMotor });

  // Guardado: se conecta después de mostrar la pantalla (puede tardar).
  usarCapacidad('downloads'); // se pide ya para que exportar responda al instante
  const { almacen, tipo } = await conectarAlmacen();
  const gestor = crearGestorGuardado({ almacen, eventos });
  activarAutoguardado({ juego, eventos, gestor });
  await montarPanelGuardado({ juego, eventos, gestor, tipo });
  eventos.emitir('guardado:listo', { descripcion: `almacén: ${tipo}` });
}

arrancar().catch((error) => {
  console.error(error);
  window.__mostrarError?.(`El motor no pudo arrancar: ${error.message}`);
});
