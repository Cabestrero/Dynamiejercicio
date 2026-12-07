# Narrador libre — los seis prólogos sin guion

El prólogo empieza directamente con el narrador libre: no hay escenas fijas. Escribes lo que haces, dices o intentas, y Claude hace de narrador.

Solo si la página no puede hablar con Claude, Kirasame ofrece su versión con escenas escritas, que funciona sin conexión. Los demás orígenes no tienen versión guiada.

Al cerrar el prólogo se puede seguir con el [Acto I](ACTO1.md).

## Quién decide qué

| Quién | Qué hace |
|---|---|
| Jugador | Escribe cualquier acción. Las sugerencias son atajos, no un menú. |
| Claude (narrador) | Narra, da voz a los personajes, pide pruebas y **propone** cambios en JSON. |
| Motor (`engine/libre.ts`) | Valida cada propuesta, tira los dados, mueve el calendario y aplica. Lo que rechaza queda registrado con su motivo. |

Una acción arriesgada se resuelve en dos pasos, como en Aethoria: el narrador pide la prueba, el motor tira el d20 y el narrador cuenta el desenlace con ese resultado, sin poder cambiarlo.

## Kirasame: el mundo se mueve solo

La biblia del mundo (`story/kirasame-libre.ts`) guarda lugares, personajes con secretos que solo ve el narrador, marcas que el motor entiende, el calendario y los hitos.

| Cuándo | Suceso |
|---|---|
| Día 1, anochecer | Cena en casa |
| Día 2, mañana | Rito de la Vela (el Tono solo se revela entonces) |
| Día 2, tarde | Garras en el bambú |
| Día 3, mañana | Marcas en los faroles |
| Día 4, anochecer | Segunda campana |
| Día 4, noche | Ataque de los Huecos a la casa de Kenji... y a la tuya |
| Día 5, mañana | Alba: se cuentan los vivos y los muertos |

El ataque llega estés o no preparado. Si te marchas por el camino, ocurre sin ti.

## Lo que cambia el final

Las marcas que propone el narrador solo valen dentro de su ventana de tiempo, y algunas exigen una prueba superada:

- **Sayo** se salva si la pones a salvo, o si estás en casa y ganas el combate.
- **Los Oda** se salvan solo si los pones a salvo.
- **Genzō** se salva si lo alejas o si lo atiendes tras el combate.
- **Arreglar los faroles** quita un Hueco. **Una trampa** deja herido al primero. **Avisar** o la confianza del zorro dan ventaja.

El combate usa las mismas acciones que el modo guiado, y también admite maniobras escritas. El prólogo se puede cerrar tras el alba.

## Límites del narrador

- No puede matar a personajes principales ni empezar combates fuera de los permitidos.
- Solo quita vida después de una prueba fallida, y poca.
- Los vínculos suben o bajan como mucho 15 por turno.
- No puede inventar lugares ni atributos.
- Si alarga una misma franja más de 6 turnos, el tiempo avanza solo.
- Cada 8 narraciones resume la memoria para no perder el hilo.

## Pruebas

`engine/libre.test.ts` cubre: el inicio, las respuestas mal formadas, el paso del tiempo con sus sucesos, las pruebas pendientes, el Rito solo en su día, el ataque sin preparativos, un plan completo que salva a todos, marcharse de la aldea y el rechazo de propuestas ilegales.

## Los otros cinco prólogos

Cada origen tiene su biblia en `src/story/<origen>-libre.ts`, con la misma estructura: lugares, personajes con secretos que solo ve el narrador, marcas que el motor entiende, calendario, hitos y desenlace.

| Origen | Calendario | Qué cambia el final |
|---|---|---|
| **Hjaldmark**, «La deuda de sangre» | Encargo (día 1), Rito en el santuario (2), consejo y asalto al fuerte (3), recuento y la noche del cuchillo (4), partida a Aurelia (5) | Un plan por la poterna del pozo (turnos de guardia, Gunnhild, Orm) en vez del fuego de Sigrun salva a los siervos del granero. Proteger o entrenar a Eskil. Hrafn solo puede morir la noche del cuchillo, y solo si tú lo decides. |
| **Ceniza**, «El nombre prestado» | Lía habla (día 2), visita de Sabine (3), Rito (4 mañana), arresto (4 noche), invierno (6) | Engañar a la llama con reglas fijas: brasa en un dedal, vela de doble núcleo, el calor de hierro y sal de las tintas o cambiar la fecha del Rito. Sin plan, la llama se apaga delante de Sabine. Entregarte, huir con Lía o aceptar a Corvo decide qué le pasa a Teodor. |
| **Mil Velas**, «El mapa a medias» | Rito en el templo flotante (día 2), llega Graydon (2), se sabe la venta (3), motín (4), amanecer (5) | El mapa se descifra con tres claves (mareas, lunas, días de corriente). Con la estelita del pecio se paga la deuda y no hay motín. Si lo hay, Bo y Anselm pagan el precio. |
| **Vael**, «La beca» | Entrevista y Rito público (día 1), la deuda (2), la voz de la biblioteca (2), la pista de Corso (3), la sección prohibida (4), tribunal (5), torneo (6) | El círculo de siete puntos tiene una solución sin rastro. Con los registros de préstamos y el diario de Tobías Rell demuestras que Corso os guió; si no, confiesas tú o Pell carga con la culpa. |
| **Mirr**, «Cien años» | Primera noche de frío (día 1), Rito a solas (2), llega Kestrel (3), Kestrel viene a por Elin (4), la dosis (5), después (6) | La química de la piedra tiene reglas fijas: lejía de ceniza, estelita molida y resonancia. El vinagre daña. Solo hay una dosis. A Kestrel se le puede vencer, ganar o esquivar escondiendo a Elin. |

El motor es el mismo para todos. Lo propio de cada origen vive en la biblia: quién lucha a tu lado, qué pasa al acabar un combate (`afterFight`), quién puede morir y qué marcas exigen otras antes (`requires`).

## El marco del juego

Como en Aethoria, todo ocurre dentro de un marco con secciones arriba (Aventura, Personaje, Mundo, Diario, Ajustes):

- **Panel izquierdo**: retrato, Vida, Aliento, atributos, movimientos y lo que llevas.
- **Panel derecho**: dónde estás y a qué hora, quién está contigo (botón «Hablar»), adónde puedes ir (botón «Ir»), tu gente e hilos abiertos. «Hablar» e «Ir» solo escriben la acción por ti: el narrador la resuelve igual que si la hubieras escrito.
- **Diario**: toda la crónica por días, los hechos, los hilos, lo que sabes y los sellos rotos con su motivo.

`engine/libres.test.ts` comprueba, para los seis orígenes, que todo lo que nombra la biblia existe, que el mundo llega solo hasta el final aunque no hagas nada, y que los planes clave cambian el desenlace.
