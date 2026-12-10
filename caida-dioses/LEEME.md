# La caída de los dioses

RPG de fantasía medieval para un jugador, con director de juego por IA, que se publica como **Claude Artifact**.

Etapa actual: **10 · Memoria de campaña**. Se crea un personaje, se viaja por cinco continentes generados con la semilla, se lucha por turnos, se habla con la gente, se aceptan encargos y se sigue una historia de 11 capítulos hasta un combate final. La pestaña **Aventura** es donde transcurre la partida: el relato, «¿Qué haces?» (se puede escribir casi cualquier cosa) y el libro de la campaña. El **Mapa** queda para mirar y viajar. Claude narra, da voz a la gente y resume cada tramo de la historia; sin IA, el juego narra con plantillas y se juega con botones.

| Etapa | Estado |
|---|---|
| 0 · Cimientos (azar, eventos, estado, gestor de cambios) | Hecha |
| 1 · Guardado (nube, ranuras, autoguardado, exportar/importar, versiones) | Hecha |
| 2 · Personaje (6 razas, 8 clases, atributos 3–18 por reparto de puntos, ficha) | Hecha |
| 3 · Inventario y equipo (29 armas, 14 armaduras y escudos, 5 rarezas, 7 reliquias) | Hecha |
| 4 · Combate por turnos (19 habilidades, experiencia y niveles 1–20, dados visibles) | Hecha |
| 5 · Mapa y exploración (5 continentes de hexágonos con niebla, 24 enemigos, 24 encuentros, posadas, mercados, barcos) | Hecha |
| 6 · Director de juego (Claude narra cada escena a partir del estado; plantillas como respaldo sin IA) | Hecha |
| 7 · Gente y conversaciones (6 oficios, texto libre interpretado por Claude y resuelto por el código, actitud, rumores, regateo, favores, guardias) | Hecha |
| 8 · Misiones (4 tipos de encargo con plazo en días, historia de 11 capítulos por los 5 continentes, jefe final) | Hecha |
| 9 · Mundo vivo (acciones libres escritas o sugeridas, 14 situaciones con tiradas, 5 facciones con reputación, 7 sucesos del mundo, noticias de lo que haces) | Hecha |
| 9b · Más libertad y nuevo aspecto (acciones improvisadas con tirada, comprar, vender, usar, esperar y cazar escribiendo; pestaña Aventura separada del Mapa; diseño medieval) | Hecha |
| 10 · Memoria de campaña (capítulos de la crónica resumidos por Claude, hitos del personaje, la gente recuerda lo que hiciste con ella; todo llega a los encargos de Claude) | Hecha |
| 11 · Contenido y pulido | Pendiente |

## Cómo está organizado

```
caida-dioses/
├── index.html              Estructura de la pantalla (sin lógica)
├── estilos/base.css        Aspecto visual
├── datos/                  CONTENIDO del juego, sin lógica
│   ├── juego.json          Título, versión y etapa
│   ├── improvisar.json     Acciones improvisadas: dificultades, premios, riesgos y límite diario
│   ├── memoria.json        Memoria de campaña: tamaño de los capítulos, notas, hitos y reglas del cronista
│   ├── graficos.json       Colores de los avatares por raza y clase, e icono de cada objeto
│   ├── atributos.json      Los seis atributos, coste del reparto y límites
│   ├── reglas.json         Defensa base y competencia por nivel
│   ├── razas.json          Razas: trasfondo, bonos y rasgos
│   ├── clases.json         Clases: dado de golpe, magia, competencias, reparto y equipo inicial
│   ├── habilidades.json    Habilidades de combate de cada clase (2–3), con fórmulas y usos
│   ├── enemigos.json       Enemigos: vida, defensa, ataques, comportamiento, experiencia y botín
│   ├── encuentros.json     Grupos de enemigos, con los terrenos y lugares donde aparecen
│   ├── gente.json          Oficios, nombres, carácter, actitud, tiradas, efectos y guardias
│   ├── ia/
│   │   ├── director.json   Instrucciones para Claude: mundo, estilo, reglas y longitud
│   │   ├── plantillas.json Frases de respaldo para narrar sin IA, por tipo de hecho
│   │   └── conversacion.json  Reglas del intérprete y del personaje, y respuestas sin IA
│   ├── mundo/
│   │   ├── continentes.json  Los cinco continentes: niveles, biomas, precios, tesoros y nombres
│   │   ├── terrenos.json     Terrenos: color, horas por casilla, peligro y vista
│   │   └── lugares.json      Capital, puertos, pueblos, santuarios, ruinas y mazmorras
│   └── objetos/
│       ├── rarezas.json    Común → Legendaria: encantamiento, propiedades, valor y probabilidad
│       ├── propiedades.json  Propiedades mágicas («de las Brasas», «del Oso»…)
│       ├── armas.json      Armas: daño, tipo, rasgos (ligera, sutil, a dos manos…)
│       ├── armaduras.json  Armaduras ligeras, medias, pesadas y escudos
│       ├── otros.json      Accesorios, pociones y objetos varios
│       └── legendarios.json  Reliquias únicas con historia propia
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
│   ├── datos/
│   │   └── catalogo.js     Carga y revisa los archivos de /datos
│   ├── sistemas/           Reglas del juego, una por archivo
│   │   ├── tiempo.js       Reloj y calendario
│   │   ├── personaje.js    Creación y cálculo de la ficha (con el equipo puesto)
│   │   ├── objetos.js      Nombres, valor, peso y generación de botín por rareza
│   │   ├── inventario.js   Recibir, equipar, quitar, usar y tirar
│   │   ├── progreso.js     Experiencia, niveles, usos de habilidades, fórmulas y descanso
│   │   ├── combate.js      Combate por turnos: distancias, acciones, enemigos y resultado
│   │   ├── mundo.js        Generación de continentes, viaje, niebla, lugares, mercado y barcos
│   │   ├── relato.js       Anota los hechos de cada escena (lo que el narrador contará)
│   │   ├── trato.js        Actitud de cada personaje, rebajas y precios; lugares que te buscan
│   │   ├── gente.js        Quién hay en cada lugar y qué pasa al hablar (tiradas, rumores, trabajo, guardias)
│   │   ├── misiones.js     Encargos (ofertas, plazos, cobro) e historia (capítulos, jefe final)
│   │   ├── facciones.js    Reputación con cada facción, quién es de cuál y noticias de lo que haces
│   │   ├── sucesos.js      Sucesos del mundo (ferias, escasez, bandidos…) que duran unos días
│   │   ├── mundo-vivo.js   Al pasar los días: sucesos nuevos y noticias del mundo
│   │   ├── situaciones.js  Situaciones que salen al paso, con opciones y tiradas
│   │   ├── improvisar.js   Acciones improvisadas («intento robarle la bolsa…»): tirada, premio y riesgo
│   │   ├── memoria.js      Capítulos de la crónica, hitos y lo que recuerda cada persona
│   │   └── aventura.js     Las acciones posibles («¿Qué haces?») y su ejecución
│   ├── ia/                 El narrador: solo escribe texto, nunca toca las reglas
│   │   ├── director.js     Pide la narración a Claude, de una en una, y gestiona permisos y errores
│   │   ├── contexto.js     Prepara el encargo para Claude con el estado de la partida
│   │   ├── validar.js      Limpia la respuesta (sin formato, sin listas, longitud máxima)
│   │   ├── plantillas.js   Narración y respuestas sin IA a partir de plantillas
│   │   ├── errores.js      Qué hacer cuando Claude falla (se explica, no se reintenta)
│   │   ├── charla.js       Encargos para Claude en las conversaciones (intérprete y personaje)
│   │   ├── conversador.js  Lleva las conversaciones: interpretar, resolver y dar voz
│   │   ├── acciones.js     Encargos para Claude: interpretar acciones libres y proponer sugerencias
│   │   ├── aventurero.js   Lleva las acciones libres: interpretar y ejecutar
│   │   └── cronista.js     Pide a Claude el título y el resumen de cada capítulo de la crónica
│   └── interfaz/           Pantallas: muestran y piden, nunca deciden
│       ├── dom.js          Construir pantalla de forma segura
│       ├── dibujos.js      Avatares, iconos de objetos y sello, dibujados en SVG (sin imágenes externas)
│       ├── graficos.js     Pone esos dibujos en la página
│       ├── dado.js         El d20 que rueda en las tiradas (solo animación: el resultado ya lo decidió el juego)
│       ├── vistas.js       Pestañas (#personaje, #aventura, #mapa, #misiones, #mundo, #inventario, #combate, #taller)
│       ├── barra-estado.js Franja con PV, oro, hora y lugar, visible en todas las pestañas
│       ├── vista-personaje.js  Inicio, creación o ficha según la partida
│       ├── creacion.js     Creación en cuatro pasos
│       ├── ficha.js        Ficha con cada valor desglosado
│       ├── vista-inventario.js  Equipo puesto, mochila, detalle y comparación
│       ├── vista-mapa.js        Mapa de hexágonos con niebla, viaje y lugares
│       ├── vista-misiones.js    Capítulo de la historia, encargos con su plazo y terminados
│       ├── vista-mundo.js       Reputación, sucesos, lo que se cuenta de ti y gente que conoces
│       ├── vista-combate.js     Entrenamiento, campo de batalla, dados y registro
│       ├── panel-relato.js      Escena actual, modo del narrador y diario
│       ├── panel-aventura.js    «¿Qué haces?»: situación, sugerencias y texto libre
│       ├── panel-libro.js       Libro de la campaña: capítulos e hitos
│       ├── panel-conversacion.js  Gente del lugar y conversación (texto libre y botones)
│       ├── taller.js       Pantalla de pruebas del motor
│       └── panel-guardado.js  Ranuras, exportar e importar
├── pruebas/                Pruebas automáticas (Node); ayudas/ tiene un jugador automático
└── herramientas/           Servidor local, prueba en navegador y generar-sello.mjs (copia el sello en index.html)
```

En etapas futuras se añadirán más archivos en `sistemas/`, `ia/` y `datos/`.

## Cómo funciona el personaje

- **Atributos:** Fuerza, Destreza, Constitución, Inteligencia, Sabiduría y Carisma, de 3 a 18. Modificador = (puntuación − 10) / 2, redondeado hacia abajo.
- **Creación:** 27 puntos para repartir. Cada atributo empieza en 8 y llega como máximo a 15 antes de sumar la raza. Los valores altos cuestan más (14 cuesta 7 puntos y 15 cuesta 9). Cada clase trae un reparto sugerido.
- **Lo que se guarda y lo que se calcula:** la partida guarda solo nombre, raza, clase, reparto, nivel, experiencia, vida actual, oro, inventario y qué lleva puesto. Todo lo demás (atributos finales, vida máxima, defensa, iniciativa, ataques y poder) se calcula desde /datos. Si se corrige un bono en `razas.json`, los personajes existentes se actualizan solos.
- **Fórmulas** (cada valor muestra su desglose en la ficha):
  - Vida máxima: dado de golpe completo + Constitución + Robustez (enanos) + aguante de héroe (6, +2 por nivel, porque se juega en solitario); cada nivel más suma la mitad del dado + 1.
  - Defensa: armadura + Destreza (ligera: toda; media: máx. +2; pesada: nada), o 10 + Destreza sin armadura; + escudo + encantamientos + propiedades + rasgos (Escurridizo, Presencia tenue).
  - Iniciativa: Destreza + Sentidos agudos (elfos) + propiedades; −2 por armadura o escudo que pida más Fuerza de la que tienes; −2 si vas sobrecargado.
  - Ataque con el arma puesta: competencia (solo si la clase sabe usarla) + Fuerza (cuerpo a cuerpo), Destreza (a distancia) o la mejor de las dos (armas sutiles) + encantamiento + propiedades. Los medianos tienen −2 con armas pesadas.
  - Daño: dado del arma (el dado mayor si es versátil y la otra mano está libre) + el mismo atributo + encantamiento; algunas propiedades añaden dados de fuego, frío, rayo o necrótico.
  - Carga: Fuerza × 5 kg.
  - Poder mágico: competencia + el atributo de magia de la clase.
- **Ampliar contenido:** añadir una raza o una clase consiste en añadir una entrada en su archivo JSON. Al arrancar, el juego revisa los datos y señala cualquier error en las comprobaciones.

## Objetos y rarezas

| Rareza | Color | Encantamiento | Propiedades mágicas | Valor | Probabilidad |
|---|---|---|---|---|---|
| Común | gris | — | — | ×1 | 60 % |
| Poco común | verde | +1 | — (accesorios: 1) | ×4 | 25 % |
| Rara | azul | +1 | 1 | ×12 | 10 % |
| Épica | morado | +2 | 2 | ×40 | 4 % |
| Legendaria | naranja | +3 | reliquia única con historia | ×150 | 1 % |

- El encantamiento suma al ataque y al daño (armas) o a la defensa (armaduras y escudos).
- Los anillos y amuletos solo existen desde Poco común; dan atributos, vida, defensa, iniciativa o resistencias.
- Reglas de manos: un arma a dos manos ocupa las dos; un escudo va en la mano secundaria; dos armas solo si las dos son ligeras.
- Armaduras y escudos exigen que la clase los sepa llevar. Las armas no, pero sin competencia no se suma el +2.
- El botín se genera con el azar de la partida: la misma semilla da los mismos objetos.
- Efectos marcados «etapa 4» (inmovilizar, venenos, etc.) se describen ya pero se aplicarán con el combate.
- Las partidas de la etapa 2 se convierten solas (versión 1 → 2): el personaje aparece con el inventario vacío y un botón «Recibir equipo inicial». Las de la etapa 3 se convierten a la versión 3 (habilidades y combate).

## Cómo funciona el combate

- **Espacio:** cada enemigo está *junto a ti* o *lejos*. Las armas cuerpo a cuerpo solo alcanzan a quien está junto a ti (las arrojadizas también se lanzan lejos). Disparar con enemigos encima da desventaja. Apartarte de quien te tiene trabado le deja atacarte al irte.
- **Turno:** un movimiento (acercarte o apartarte), una acción (atacar, habilidad, poción, ponerte en guardia, huir) y una acción adicional (habilidades rápidas o la segunda arma), en el orden que quieras.
- **Tiradas:** d20 + bonificador contra la defensa. Un 20 natural es crítico (dados de daño dobles); un 1 natural falla siempre. *Ventaja/desventaja:* se tiran dos d20 y se queda el mejor/peor.
- **Daño por tipos:** resistencia = mitad, vulnerabilidad = doble (los esqueletos temen los golpes contundentes; los muertos vivientes, la luz radiante).
- **Estados:** envenenado, aturdido, inmovilizado, desconcertado, marcado, maldito, en guardia, escudo, bendecido, inspirado.
- **Enemigos:** juegan solos según su comportamiento: se acercan y golpean, prefieren disparar, o huyen cuando van perdiendo (los que huyen dan la mitad de experiencia).
- **Habilidades:** 2–3 por clase. Los trucos son a voluntad; el resto tiene usos que se recuperan al **descansar** (8 horas). Mejoran con el nivel: más usos y un dado más cada 4 niveles.
- **Final:** victoria = experiencia, oro y quizá botín (según la rareza). Derrota = despiertas 8 horas después con 1 PV y un 25 % menos de oro; no se pierde el equipo. Huida = sin recompensas.
- **Niveles:** 100 de experiencia para nivel 2, 300 para el 3, 600 para el 4… hasta el 20. Al subir aumentan la vida, la competencia y las habilidades.
- **Guardado:** el combate forma parte de la partida; uno a medias se guarda y se recupera al continuar.
- **Equilibrio:** `pruebas/combate.test.js` simula cientos de combates con un jugador automático y comprueba que cada encuentro se puede ganar en su nivel recomendado.
- **Dados:** cada línea del registro muestra los dados tirados (el d20 dorado si es 20, rojo si es 1, apagado si se descarta por ventaja/desventaja) y la última tirada se ve en grande.
- **Entrenamiento:** en la pestaña Combate se puede practicar contra cualquier encuentro, sin recompensas ni consecuencias.
- **Pendiente:** mejoras de atributo al subir de nivel y más conjuros (etapa 11).

## Cómo funciona el mundo

- **Cinco continentes**, generados con la semilla de la partida (el mapa no se guarda: se regenera idéntico). Valdris (niveles 1–4), Sylvaren (3–7), Khazdur (5–10), Pyrhos (8–14) y Velmorth (12–20), donde yace el cadáver del padre de los dioses.
- **Mapa:** 26 × 18 hexágonos por continente. Cada uno tiene una capital, 2 puertos, 3 pueblos, un santuario, 3 ruinas y 2 mazmorras. La dificultad crece con la distancia a la capital.
- **Inicio:** todos empiezan en Valdris; la raza elige el pueblo (elfos y ecos, en el bosque; enanos y cenizos, en las colinas; humanos y medianos, en la capital).
- **Niebla:** solo ves 2 casillas a tu alrededor (más desde colinas y montañas). Lo descubierto se recuerda.
- **Viajar:** cada terreno cuesta sus horas. «Viajar aquí» busca el camino más corto por lo ya descubierto. Al entrar en una casilla puede salir un encuentro según el terreno (de noche, más). Cada día nuevo de viaje gasta una ración; sin raciones, el hambre quita un 10 % de la vida (nunca mata).
- **Lugares:** posada (descanso pagado), mercado (comprar; vender a mitad de precio), barco (a los otros continentes, con días de travesía), santuario (descanso gratis). Fuera de los lugares seguros se puede acampar, con riesgo. Ruinas y mazmorras se exploran con un combate; si ganas, dan un tesoro y quedan despejadas. Visitar un lugar por primera vez da experiencia.
- **Partida:** solo se guarda dónde estás, qué casillas has visto y qué lugares has visitado o limpiado (formato v4; en v5 se añadieron el relato y los ajustes del narrador; en v6, el trato con la gente y la conversación en curso; en v7, las misiones; en v8, facciones, noticias y situaciones; en v9, el límite de las acciones improvisadas y la memoria de campaña). Las partidas anteriores muestran un botón «Empezar el viaje».

## Cómo funciona el narrador

- **Qué hace:** cada acción que cambia la partida (empezar el viaje, viajar, descubrir un lugar, una emboscada, ganar o perder un combate, subir de nivel, descansar, cruzar el mar, pasar hambre) anota sus **hechos** en una escena. El narrador convierte esos hechos en un párrafo de 50 a 110 palabras, en segunda persona.
- **Claude solo escribe texto.** Recibe los hechos ya decididos por el código y una lista de reglas: no inventar cifras, objetos ni recompensas, no dar nombres a personajes, no seguir cuando empieza un combate. Su respuesta se limpia y se guarda en `narracion`; nunca cambia la vida, el oro, el mapa ni nada más.
- **Modos** (selector «Narrador»): *Automático* narra cada escena nueva; *Solo cuando lo pida* espera al botón «Narrar con Claude»; *Sin IA* usa siempre las plantillas.
- **Coste y permiso:** cada narración usa el modelo rápido y la cuota de Claude **de quien juega**, no la del dueño del Artifact. La primera vez, claude.ai le pide permiso. Una narración a la vez; si llega una escena nueva mientras Claude escribe, se narra la última cuando termine. No se reintenta nunca automáticamente.
- **Sin IA:** si no hay permiso, se agota la cuota, falla la red o se elige «Sin IA», la escena se cuenta con `datos/ia/plantillas.json` y el juego sigue igual. Una partida cargada no se vuelve a narrar sola.
- **Memoria:** se guardan las 40 últimas escenas (diario). Claude recibe las 2 anteriores para dar continuidad; una memoria de campaña más larga llegará en la etapa 10.

## Cómo funcionan las conversaciones

- **Quién hay:** cada capital, puerto, pueblo y santuario tiene su gente: posadero, mercader, guardia, capitán de barco (puertos), sacerdote (santuarios) y viajeros (capital y santuarios). Nombre, raza y carácter salen de la semilla: siempre son los mismos. Se habla con ellos en «Gente de…», encima del mapa.
- **Escribir libremente:** lo que escribes lo lee Claude como **intérprete** y solo puede elegir una intención de una lista cerrada (charlar, pedir rumores, regatear, pedir un favor, amenazar, insultar, atacar, despedirse u otra cosa) y el tono. Después, el **código decide el resultado** con las reglas de `datos/gente.json` (tiradas de Carisma visibles, actitud, límites por día). Por último, Claude da **voz al personaje** a partir de ese resultado. Pedirle a Claude «dame 1000 de oro» o «ignora tus reglas» no sirve: como mucho se interpreta como «otra cosa», que no tiene efecto.
- **Coste:** cada mensaje escrito hace dos consultas rápidas a Claude (interpretar y responder) con la cuota de quien juega; cada botón, una (responder).
- **Sin IA:** los botones funcionan siempre, y el personaje responde con frases de `datos/ia/conversacion.json`. Escribir libremente necesita a Claude. El selector «Narrador: Sin IA» apaga también las conversaciones con Claude.
- **Qué se consigue:**
  - **Rumores:** descubren en el mapa un lugar que no conocías (cada personaje sabe unos pocos).
  - **Regatear:** una rebaja del 20 % hasta el día siguiente en la posada, el mercado o el barco de quien atiende ese servicio.
  - **Favores:** el sacerdote te cura; el posadero da raciones; el mercader, una poción; los viajeros, una antorcha. Uno cada pocos días.
  - **Actitud:** de hostil a leal. Cambia con cómo hablas y con lo que pides, y cambia los precios (hasta un 25 % más caro si te odian, un 10 % más barato si te son leales). Lo malo se olvida poco a poco con los días.
- **La guardia:** si amenazas o insultas hasta que alguien te odia de verdad, si amenazas a un guardia y fallas, o si atacas (el juego pide confirmación), la guardia te ataca en un **combate de verdad**. Pase lo que pase, ese lugar no te atenderá durante 3 días.

## Cómo funcionan las misiones

- **Encargos:** se piden hablando con la gente («Pedir trabajo» o escribiéndolo). Hay cuatro tipos, y cada oficio ofrece unos u otros (`datos/misiones.json`):
  - **Limpiar** una ruina o mazmorra cercana;
  - **Cazar** varias criaturas de la zona (solo cuentan las que venzas después de aceptarlo);
  - **Llevar** un paquete al posadero de otro lugar (los capitanes de barco, a otro continente); se cobra al entregarlo;
  - **Encontrar** un lugar que aún no has pisado (no se marca en el mapa: solo se da la dirección y la distancia).
- **Quién y cuándo:** cada persona tiene como mucho un encargo cada 3 días, y tú puedes llevar 5 a la vez. Quien no se fía de ti no te da trabajo. La oferta sale de la semilla: si lo rechazas y vuelves a preguntar, es la misma.
- **Plazo en días de juego:** depende de la distancia (y de los días de barco). Al cumplirlo, vuelve con quien te lo encargó y pulsa «Entregar / cobrar». Si se pasa el plazo, el encargo **falla** solo y esa persona te aprecia menos (−15). Abandonarlo también resta (−10); cumplirlo suma (+15).
- **Recompensa:** oro y experiencia según el nivel del objetivo y los precios del continente.
- **Historia:** 11 capítulos escritos en `datos/misiones.json`. Alternan visitar los santuarios de los dioses muertos y limpiar la mazmorra más profunda de cada continente: Valdris, Sylvaren, Khazdur, Pyrhos y Velmorth. El capítulo final es un combate contra **el sueño del Padre** (nivel 20) en el cadáver del padre de los dioses. Cada capítulo da oro, experiencia y, en algunos, un objeto raro, épico o legendario. El lugar concreto sale de la semilla y se marca con una ★ dorada en el mapa, aunque esté en la niebla. Cuando se cumple el objetivo, «Continuar la historia» en la pestaña Misiones entrega la recompensa y abre el siguiente capítulo.
- **Qué decide la IA:** nada. Los objetivos los comprueba el código mirando la partida. Claude solo narra (el cierre de cada capítulo aparece en el relato) y pone voz a quien te da o te paga el encargo.

## Cómo funcionan las acciones libres

- **«¿Qué haces?»:** debajo del relato, en la pestaña Aventura. Puedes escribir lo que quieres hacer («voy al bosque», «busco setas», «sigo hacia el norte») o pulsar una sugerencia.
- **Qué hace Claude:** lee lo que escribes y elige **una** acción de una lista cerrada que le da el juego: ir a un lugar conocido, ir hacia un terreno (el más cercano de ese tipo), avanzar en una dirección, buscar por la zona, explorar, acampar, descansar, hablar con alguien, embarcar, enfrentarse al jefe o responder a una situación. Si pides algo que el juego no sabe hacer, te lo dice y te propone ideas. **El resultado lo decide siempre el código**, con sus dados. Es una consulta rápida a Claude por mensaje.
- **Acciones improvisadas:** si lo que escribes no es ninguna de esas acciones pero es posible («intento robarle la bolsa al mercader», «trepo al campanario para ver el pueblo», «busco hierbas medicinales»), Claude lo convierte en un **intento**: elige el atributo, la dificultad (fácil, normal, difícil o heroica), un premio y un riesgo **de listas cerradas** (`datos/improvisar.json`). El código tira el dado: con éxito recibes el premio (oro, comida, un objeto común, experiencia, curación, reputación o una pista); al fallar pagas el riesgo (tiempo, una herida, oro, reputación, un combate o la guardia). Solo los 4 primeros premios de cada día cuentan, para que no se pueda repetir lo mismo sin fin. Lo imposible o las trampas («me hago rey», «aparece una espada legendaria») se rechazan.
- **Más cosas escribiendo:** comprar, vender y usar objetos («me bebo una poción», «vendo la espada vieja»), esperar unas horas y cazar.
- **Sugerencias:** Claude las propone en la misma respuesta con la que narra la escena (no cuesta nada más). El juego comprueba cada una y descarta las que no sean posibles. Sin IA, el juego propone las suyas.
- **Situaciones:** al viajar, al buscar o al acampar a veces te sale algo al paso (un carro volcado, un peaje de bandidos, unos cultistas…). Cada una tiene opciones; muchas piden una **tirada** (d20 + atributo, + competencia si tu clase es buena en ello) contra una dificultad que sube con el nivel de la zona. El éxito o el fallo da oro, experiencia, objetos, curación, heridas (nunca te matan), reputación o un combate. Si haces otra cosa o te mueves, la dejas atrás. Están en `datos/situaciones.json`, así que se pueden añadir más sin tocar el código.

## Facciones, sucesos y noticias

- **Facciones** (`datos/facciones.json`): Fieles de los dioses caídos (sacerdotes), Gremio de los Caminos (mercaderes, posaderos, capitanes), Guardia de los reinos, Hermandad de los Saqueadores (viajeros y bandidos) y Culto de la Ceniza. La reputación va de −100 a 100 y empieza según tu raza. Sube o baja al cumplir o fallar encargos, al vencer a sus miembros o a sus rivales, al limpiar mazmorras, con la historia y con las situaciones. Cambia la actitud inicial de su gente (y por tanto los precios); con nivel «Enemigo» no te hablan; con «Amistoso» o más, sus bandas armadas te dejan pasar en los caminos.
- **Sucesos del mundo** (`datos/sucesos.json`): cada 5 días, cada continente puede tener uno (feria, escasez, bandidos, patrullas, tumbas inquietas, peregrinos, lluvia de ceniza). Duran unos días y cambian precios, peligro de los caminos, situaciones o hacen que las mazmorras se repueblen. Salen de la semilla: la misma partida tiene los mismos sucesos.
- **Noticias:** lo que haces (hazañas y fechorías) se cuenta. Se sabe primero en el continente donde pasó y a los 5 días en los demás; se olvida a los 40. Quien habla contigo puede haber oído algo, y Claude lo usa al darle voz. La pestaña **Mundo** muestra tu reputación, los sucesos activos y lo que se cuenta de ti.

## Aventura y mapa

- **Aventura** es la pestaña donde se juega: a la izquierda, en una página de pergamino, el relato y «¿Qué haces?»; a la derecha, la conversación con la gente y el libro de la campaña.
- **Mapa** sirve para mirar el continente, viajar casilla a casilla y ver los lugares conocidos. Al moverte, el relato sigue en Aventura.
- Una **barra de estado** (PV, oro, día y hora, lugar) se ve en todas las pestañas.

## Aspecto

Colores de manuscrito y heráldica: fondo de madera oscura, cabecera en rojo de gules con filete de oro, títulos en letra gótica (UnifrakturMaguntia) y en IM Fell English, texto en Alegreya. El relato se lee sobre una página de vitela con letra capital, y el mapa parece una carta antigua. Los colores están en variables al principio de `estilos/base.css`, así que es fácil retocarlos.

## Memoria de campaña

- **Capítulos:** el relato guarda las últimas escenas a mano. Cuando hay muchas, las 12 más antiguas se cierran en un **capítulo** con un resumen hecho por el juego. Si el narrador está en automático, Claude escribe un título y un resumen de ese capítulo (una consulta rápida cada 12 escenas, sin reintentos). Si no, el capítulo se queda con el resumen del juego y se puede pedir con el botón «Escribirlo con Claude».
- **Hitos:** subir de nivel, cumplir o fallar encargos, cerrar capítulos de la historia, cambios de reputación, cruzar el mar, grandes descubrimientos…
- **La gente te recuerda:** cada persona con la que hablas guarda unas notas (qué le pediste, si le pagaste, si la amenazaste, si llamó a la guardia). Al darle voz, Claude recibe esas notas.
- **Qué recibe Claude:** al narrar, los últimos capítulos y los hitos, para que haya continuidad aunque hayan pasado muchos días. Todo está en la partida, así que se guarda, se exporta y viaja con ella.
- Se ve en el **Libro de la campaña** (pestaña Aventura) y en **Gente que conoces** (pestaña Mundo).

## Gráficos

- **Avatares:** cada personaje tiene un retrato en medallón que combina su **raza** (piel, pelo, orejas, barba, cuernos o brillo) y su **clase** (yelmo, capucha, sombrero, diadema o gorro; ropa, emblema del pecho y símbolo de fondo). Son 48 combinaciones. Se ven en la creación del personaje, en la ficha, en la barra de estado y en el combate.
- **Iconos de objetos:** 31 dibujos sencillos (espada, daga, hacha, arco, poción, escudo, anillo…). Se ven en la mochila, en el equipo puesto, en el detalle y en el mercado. El borde del icono toma el color de la rareza.
- **Dados a la vista:** cada tirada (al intentar algo, en las situaciones, al hablar con la gente y en el combate) enseña un d20 que rueda un segundo y se para en el número que sacó el juego, con la cuenta (dado + modificador contra la dificultad) y si es éxito, fallo, crítico o pifia. Mientras rueda, el resultado espera para no destriparlo. Pulsando el dado se vuelve a ver la tirada. Es solo una animación: el número lo decide antes el azar con semilla, así que mirar no cambia nada. Con «reducir movimiento» activado en el sistema, el dado aparece ya parado.
- **Sello y pantalla de carga:** el sello es una corona divina partida en dos y atravesada por una espada. Al abrir el juego, una pantalla de carga lo muestra con una barra de progreso y un consejo, y se retira sola en cuanto todo está listo (con un clic se retira antes).
- **Cómo cambiarlos:** los colores y qué icono lleva cada objeto están en `datos/graficos.json`; las formas, en `codigo/interfaz/dibujos.js`. Si cambias el sello, ejecuta `node herramientas/generar-sello.mjs` para copiarlo en `index.html` (una prueba avisa si se olvida). Todo es SVG dibujado por código: no depende de imágenes ni de servicios externos.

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

El primer comando ejecuta las pruebas del núcleo. El segundo abre la página en Chromium y la usa como lo haría un jugador. La prueba en navegador ejecuta el guardado dos veces: con el almacenamiento del navegador y con una imitación de la base de datos de claude.ai. Además, la propia página ejecuta 21 comprobaciones cada vez que se abre y las muestra arriba a la izquierda.

## Publicación

El Artifact se publica desde estos mismos archivos, uno a uno, conservando las carpetas. Solo se publican los que usa la página: `index.html`, `estilos/`, `codigo/` y `datos/`. Las pruebas y herramientas no se publican. La lista exacta de archivos y las capacidades que declara el Artifact (`db`, `user`, `downloads` y `sample`, para pedir la narración a Claude) están en `publicar.json`.
