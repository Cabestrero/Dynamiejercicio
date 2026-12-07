# Prólogo de Kirasame: «El farol apagado»

El primer prólogo jugable. El código está en `src/story/kirasame.ts`: solo describe la historia. Los dados, los efectos y los desbloqueos los aplica `src/engine/story.ts`, siempre con el RNG verificable de la partida.

## Las cinco escenas

1. **La vida de antes.** Una tarde de cosecha bajo la lluvia y la cena con el plato vacío de Kenji.
   - Pasas la tarde con uno de los tres. Esa elección decide qué sabes hacer más adelante.
     - **Genzō:** entrenas con él. Si superas la prueba, al final se abre la Espada.
     - **Sayo:** recibes su ungüento, que cura 1d6 en el combate.
     - **Mio:** vas al río y encuentras un zorro de lluvia herido.
   - En la cena preguntas por Kenji, le sirves arroz o callas. Cambia lo que te cuentan y tus vínculos.
2. **El Rito de la Vela.** Abres la mano, la llama revela tu Tono y se rompe el primer sello: **el Rito**.
3. **La grieta.** Aparecen marcas de garras en los faroles. Tienes **4 momentos** antes de la noche, y cada acción gasta uno:
   - Examinar los faroles (Sentidos + Percepción, con ventaja si fuiste con Mio).
   - Leer el libro del templo.
   - Preguntar a Tobei (Temple + Persuasión).
   - Velar de noche (Agilidad + Sigilo).
   - Preguntar a Genzō.
   - Ayudar a Mio.
   - Mirar tu propio farol, solo si ya viste los cristales.
   - Alimentar al zorro, si lo salvaste.

   Las pistas se anotan en el panel **Lo que sabes**.
4. **La deducción.** Dices qué busca el Hueco. Puedes razonarlo tú o tirar Ingenio. La tirada siempre da menos que acertar razonando.

   | Respuesta | Qué consigues |
   | --- | --- |
   | Las casas de los que no volvieron del Examen (la buena) | Todos los preparativos, +1 si sabes la hora exacta |
   | Los cristales rotos | Un preparativo menos |
   | Genzō | La respuesta equivocada: 1 preparativo |
   | Tirar Ingenio | CD 18 − 2 por pista (mínimo 8) |

   Los preparativos posibles son:
   - Llevar a Sayo al templo.
   - Reunir allí a las familias.
   - Cambiar los cristales: un Hueco menos.
   - Avisar a Genzō: lucha desde la primera ronda.
   - Mio en la campana: ventaja en la primera ronda.
   - Una trampa: el primer Hueco empieza herido.
5. **La noche y la decisión.**
   - Combate por rondas contra 2 o 3 Huecos. El orden es: tú, Genzō y los Huecos.
   - Después, el Hueco habla con la voz de Kenji y se abre **la Infusión**.
   - Decides una de tres cosas:
     - **Atacar:** tirada de arma, CD 13.
     - **Llamarlo por su nombre:** Temple, CD 12. Si sale bien, desvela la capa del Códice «Los Huecos recuerdan».
     - **Huir con los supervivientes:** Sayo se salva siempre.

## Acciones libres

Bajo las opciones hay un cuadro «O escribe lo que haces». El jugador escribe lo que hace con sus palabras, y **eso también hace avanzar la historia**: las opciones son solo sugerencias.

1. **Claude interpreta** (capacidad `sample` del artefacto, en `src/narrative/director.ts`). Recibe la escena, el personaje, lo que ya sabe y las salidas de la escena con sus consecuencias. Responde con uno de estos tipos:
   - **acción:** lo que el jugador hace, contado tal cual. Claude propone una prueba (atributo, habilidad, dificultad) y escribe el texto de éxito y el de fallo. Cada rama puede:
     - **quedarse en la escena**, con efectos pequeños (una pista, un vínculo, algo que sabes…);
     - **avanzar (`sigue`)** por la salida cuyas consecuencias encajan con lo que hizo el jugador, con resultado de éxito o de fallo. El motor aplica los efectos reales de esa salida (pistas, preparativos, desbloqueos, quién se salva) y pasa a la escena siguiente, pero con el texto de la acción del jugador.
   - **opción:** lo escrito es exactamente una opción; se aplica con una frase del matiz del jugador.
   - **maniobra** (solo en combate): una jugada con el entorno. Ocupa el turno y, si sale, da ventaja, aturde, hace 1d6 de daño o da +4 de Defensa.
   - **imposible:** solo si rompe el mundo o no encaja de ninguna manera.
2. **El motor manda** (`src/engine/free.ts`).
   - Valida cada campo, acota la dificultad entre 8 y 20 y tira los dados con el RNG verificable. Claude nunca decide si sale bien.
   - Los efectos propios son pequeños: una pista de la lista de la escena, un vínculo de −8 a +8, algo que sabes, un objeto corriente y la vida de −4 a +2.
   - Los desbloqueos, las muertes y los cambios de escena solo llegan a través de una salida de la escena. Así la historia nunca queda en un estado incoherente.
3. **Cada escena fija sus límites** (`libre` en `src/story/kirasame.ts`):

   | Escena | Qué permite |
   | --- | --- |
   | La investigación | Quedarse gasta un momento y puede dar una pista por tu propio camino. Ponerse a razonar avanza a la deducción. |
   | Los preparativos | Quedarse gasta un preparativo y puede conseguir uno de la lista, incluido «un plan propio», que da ventaja en la primera ronda. Salir a la noche avanza. |
   | La deducción, el Rito, la voz de Kenji, la decisión final y el alba | Toda acción avanza. Por ejemplo, en la decisión final puedes abrazar a Kenji: tu prueba decide si recuerda quién era. |
   | El resto | Hasta 1 o 2 acciones sin avanzar; después, cualquier acción avanza. |

4. Las acciones libres se guardan en la partida para que el narrador las recuerde.
5. Sin Claude (por ejemplo, en desarrollo local), un intérprete local reconoce frases parecidas a las opciones.

## Desenlace (escala mixta)

| Nivel | Cuándo |
| --- | --- |
| Completo | Sayo y los Oda viven. |
| Mitigado | Vive solo una de las dos partes. |
| El peor | Mueren las dos. Sayo cae y te queda la herida «El farol apagado». |

Genzō muere siempre. Es el precio fijo del prólogo. Te deja su espada rota, su cuaderno (con el Rito de Llamada) y la carta de la Orden de los Vigías.

## Lo que abre el prólogo

- **El Rito de la Vela:** siempre.
- **La Infusión:** siempre.
- **La Espada:** si entrenaste con Genzō y superaste la prueba.
- **Los Lazos y tu primer Lazo, el zorro de lluvia:** si alimentaste dos veces al zorro herido. Le pones nombre (Kiri o Ame). Cada Lazo da +1 Aliento máximo (Resonancia).

## Equilibrio

Huecos: 6 de vida, Defensa 11, ataque +3, daño 1d6. Si pierdes el combate, la historia sigue con 1 de vida. Medido con simulaciones:

| Preparación | Derrotas |
| --- | --- |
| Con preparativos | 0 % |
| Sin preparativos | 1–15 %, según el personaje |

## Pruebas

`src/engine/story.test.ts` comprueba:
- el camino que salva a todos;
- el peor camino;
- que huir salva a Sayo;
- el Lazo del zorro;
- el determinismo con la misma semilla;
- el rechazo de elecciones no válidas;
- la nota de los orígenes cuyo prólogo aún está pendiente.

`src/engine/free.test.ts` comprueba:
- que una idea propia gasta un momento y da como mucho una pista;
- que una prueba fallida no da la pista;
- el determinismo de los dados;
- el rechazo de lo inválido;
- que una acción propia avanza por la salida que encaja, con el texto del jugador;
- que en la decisión final la prueba propia decide qué consecuencia se aplica;
- que en la investigación una acción puede quedarse o avanzar;
- el intérprete local;
- las maniobras en combate;
- el contenido del encargo al narrador.
