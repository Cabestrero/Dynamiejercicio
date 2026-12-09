# La caída de los dioses

RPG de fantasía medieval para un jugador, con director de juego por IA, que se publica como **Claude Artifact**.

Etapa actual: **1 · Guardado**. Todavía no hay juego, solo el motor sobre el que se construirá, con una pantalla de pruebas (el "taller del motor").

| Etapa | Estado |
|---|---|
| 0 · Cimientos (azar, eventos, estado, gestor de cambios) | Hecha |
| 1 · Guardado (nube, ranuras, autoguardado, exportar/importar, versiones) | Hecha |

## Cómo está organizado

```
caida-dioses/
├── index.html              Estructura de la pantalla (sin lógica)
├── estilos/base.css        Aspecto visual
├── datos/                  CONTENIDO del juego, sin lógica
│   └── juego.json          Título, versión y etapa
├── codigo/
│   ├── main.js             Arranque: une las piezas (debe seguir siendo corto)
│   ├── nucleo/             El corazón; casi nunca cambiará
│   │   ├── azar.js         Dados y azar con semilla (reproducible)
│   │   ├── eventos.js      Tablón de avisos entre sistemas
│   │   ├── estado.js       Forma de la partida y su validación
│   │   ├── juego.js        Única puerta para cambiar la partida
│   │   └── autocomprobacion.js  Pruebas rápidas al abrir la página
│   ├── guardado/           Guardar y cargar partidas
│   │   ├── paquete.js      Partida ↔ texto, huella antidaños, archivos exportados
│   │   ├── migraciones.js  Conversión de partidas de versiones antiguas
│   │   ├── almacenes.js    Dónde se guarda: nube, navegador o memoria
│   │   ├── ranuras.js      Ranuras, trozos y guardado a prueba de cortes
│   │   ├── autoguardado.js Guarda solo tras los cambios
│   │   ├── conectar.js     Elige el mejor almacén disponible
│   │   └── exportar.js     Copia de seguridad en archivo .json
│   ├── plataforma/
│   │   └── capacidades.js  ÚNICO punto que habla con Claude Artifacts
│   ├── sistemas/           Reglas del juego, una por archivo
│   │   └── tiempo.js       Reloj y calendario (primer sistema)
│   └── interfaz/           Pantallas: muestran y piden, nunca deciden
│       ├── taller.js       Pantalla de pruebas del motor
│       └── panel-guardado.js  Ranuras, exportar e importar
├── pruebas/                Pruebas automáticas (Node)
└── herramientas/           Servidor local y prueba en navegador
```

Carpetas que se añadirán en etapas futuras: `codigo/ia/` (etapa 6) y más archivos en `sistemas/` y `datos/`.

## Cómo se guardan las partidas

- **Dónde:** en la base de datos del Artifact, dentro de la zona privada de cada jugador (`data/users/<id>/`). Nadie más puede leerla, ni siquiera el dueño del Artifact ni Claude con sus herramientas. Si no hay sesión de claude.ai, se usa el navegador (`localStorage`) y la pantalla lo avisa.
- **Ranuras:** Autoguardado y tres ranuras manuales. El autoguardado se activa al empezar o cargar una partida, nunca al abrir la página, así que abrir el juego no pisa la partida anterior.
- **Trozos:** cada documento de la nube admite como mucho 256 KB, así que la partida se parte en trozos de 60 000 caracteres.
- **A prueba de cortes:** primero se escriben los trozos nuevos, después el índice y al final se borran los viejos. Si algo falla, la ranura conserva la copia anterior completa.
- **Huella:** cada partida lleva una huella. Si un trozo se daña o falta, la carga se rechaza con un mensaje claro en lugar de cargar datos corruptos.
- **Versiones:** si cambia la forma de la partida, se sube `VERSION_ESTADO` y se añade una conversión en `migraciones.js`. Las partidas antiguas se convierten al cargarlas.
- **Copia de seguridad:** «Exportar partida» descarga un `.json`, o lo muestra como texto si la descarga no está disponible. Se recupera con «Importar archivo» o pegando el texto.

## Las cinco reglas de la arquitectura

1. **La partida es un único objeto de datos simples.** Guardar consiste en guardar ese objeto. Dentro no puede haber funciones, fechas como objeto ni valores `undefined`, y `validarEstado` lo comprueba.
2. **Solo `juego.cambiar()` modifica la partida.** Trabaja sobre una copia: si algo falla, la partida queda intacta, incluida la suerte.
3. **Todo el azar sale de `azar.js` y su estado se guarda con la partida.** Misma semilla y mismas acciones dan siempre el mismo resultado.
4. **Los sistemas no se llaman entre sí para avisarse; usan eventos.** Así se pueden añadir o cambiar sin romper los demás.
5. **La interfaz y la IA no deciden reglas.** Muestran, interpretan y piden cambios; el código decide.

## Cómo se prueba

Requiere Node 20 o posterior. Desde la carpeta `caida-dioses/`:

```bash
npm test
```

```bash
npm run probar-navegador
```

El primer comando ejecuta las pruebas del núcleo. El segundo abre la página en Chromium y la usa como lo haría un jugador. La prueba en navegador ejecuta el guardado dos veces: con el almacenamiento del navegador y con una imitación de la base de datos de claude.ai. Además, la propia página ejecuta 10 comprobaciones cada vez que se abre y las muestra arriba a la izquierda.

## Publicación

El Artifact se publica desde estos mismos archivos, uno a uno, conservando las carpetas. Solo se publican los que usa la página: `index.html`, `estilos/`, `codigo/` y `datos/`. Las pruebas y herramientas no se publican. La lista exacta de archivos y las capacidades que declara el Artifact (`db`, `user`, `downloads`) están en `publicar.json`.
