# Narrador libre — «El farol apagado» sin guion

Al empezar el prólogo se elige el modo:

- **Narrador libre** (necesita Claude): no hay escenas fijas. Escribes lo que haces, dices o intentas, y Claude hace de narrador.
- **Historia guiada**: las seis escenas escritas, con opciones y acciones libres. Funciona sin conexión.

## Quién decide qué

| Quién | Qué hace |
|---|---|
| Jugador | Escribe cualquier acción. Las sugerencias son atajos, no un menú. |
| Claude (narrador) | Narra, da voz a los personajes, pide pruebas y **propone** cambios en JSON. |
| Motor (`engine/libre.ts`) | Valida cada propuesta, tira los dados, mueve el calendario y aplica. Lo que rechaza queda registrado con su motivo. |

Una acción arriesgada se resuelve en dos pasos, como en Aethoria: el narrador pide la prueba, el motor tira el d20 y el narrador cuenta el desenlace con ese resultado, sin poder cambiarlo.

## El mundo se mueve solo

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
