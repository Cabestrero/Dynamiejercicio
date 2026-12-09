# La caída de los dioses

RPG de fantasía medieval para un jugador, con director de juego por IA, que se publica como **Claude Artifact**.

Etapa actual: **0 · Cimientos**. Todavía no hay juego, solo el motor sobre el que se construirá, con una pantalla de pruebas (el "taller del motor").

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
│   ├── sistemas/           Reglas del juego, una por archivo
│   │   └── tiempo.js       Reloj y calendario (primer sistema)
│   └── interfaz/           Pantallas: muestran y piden, nunca deciden
│       └── taller.js       Pantalla de pruebas de la etapa 0
├── pruebas/                Pruebas automáticas (Node)
└── herramientas/           Servidor local y prueba en navegador
```

Carpetas que se añadirán en etapas futuras: `codigo/guardado/` (etapa 1), `codigo/ia/` (etapa 6) y más archivos en `sistemas/` y `datos/`.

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

El primer comando ejecuta las pruebas del núcleo. El segundo abre la página en Chromium y la usa como lo haría un jugador. Además, la propia página ejecuta 8 comprobaciones cada vez que se abre y las muestra arriba a la izquierda.

## Publicación

El Artifact se publica desde estos mismos archivos, uno a uno, conservando las carpetas. Solo se publican los que usa la página: `index.html`, `estilos/`, `codigo/` y `datos/`. Las pruebas y herramientas no se publican. La lista exacta está en `publicar.json`.
