# Acto I

El Acto I empieza justo donde acaba el prólogo de cada origen y termina a las puertas del Acto II. Se juega igual que el prólogo: escribes lo que haces, Claude narra y el motor valida, tira los dados y aplica.

## Cómo se pasa del prólogo al Acto I

Al cerrar el prólogo aparece el botón **Empezar el Acto I**. El motor:

- guarda el prólogo entero (crónica, marcas, desenlace) en `past`, y el Diario lo sigue mostrando;
- conserva al personaje: ficha, vínculos, desbloqueos, lo que sabe y lo que lleva;
- recupera la Vida y el Aliento (entre capítulos pasan semanas);
- concede el Rito de la Vela si el narrador no llegó a proponerlo;
- arrastra a los personajes que repiten: quien murió sigue muerto, y quien vive recuerda;
- da al narrador un resumen de cómo acabó el prólogo.

Cada biblia del Acto I lee las marcas del prólogo para empezar de una forma u otra (por ejemplo, si Mio vive, si Bryn escapó o si Kestrel se llevó a Elin).

## Los seis actos

| Origen | Acto I | De qué va | Termina en |
|---|---|---|---|
| Kirasame | «El camino de Amagiri» | Cuatro días de camino hasta el puesto de los Vigías, con la carta sin abrir de Genzō. Huecos en el paso, una buhonera contrabandista, un aspirante rival y un archivo sellado con el nombre de Kenji. | La lista del Examen de Vigía. |
| Hjaldmark | «El río hacia Aurelia» | La Compañía escolta en barcaza a una patrocinadora de los Juegos y a la tributo de Hjaldmark. Saqueadores del río, una espía en la Compañía y la confesión de Hrafn. | La presentación de los tributos en Aurelia. |
| Ceniza | «La lista» | Tu nombre verdadero aparece entre los tributos. Cinco días para saber quién lo puso y salir de la lista: cambiar el registro, esconderte, la protección de Sabine o aceptar. | La leva y el amanecer siguiente. |
| Mil Velas | «La Torre del Desafío» | La otra mitad del mapa es el premio del piso cincuenta. Inscripción, combates de piso, el embargo de la Garza y un dueño que amaña las apuestas. | Los pisos que hayas subido. |
| Vael | «El Torneo de las Casas» | Primera ronda: duelo, círculo de Trazado y una misión en unas ruinas con un centinela. Ysolde en tu equipo, Fenwick queriendo que pierdas y la página que falta del diario de Rell. | El ranking y el baile. |
| Mirr | «Brasaforja» | La Gran Tormenta, la ciudad del Gremio de Artífices, una artífice que quiere vender tu fórmula, un agente imperial que te busca y la caravana de un coleccionista de estatuas. | Dos caminos: Vael o Aurelia. |

Cada acto tiene, como los prólogos, su calendario de sucesos que ocurren aunque no estés, su verdad oculta, marcas que se ganan con pruebas, un combate que empieza solo si estás en el sitio, hitos de desbloqueo (Infusión, Técnicas o Lazos) y un desenlace que calcula el motor.

## Consumo de Claude

Como en Aethoria, el narrador usa el **modelo rápido** (`modelTier: 'quick'`) en todas las llamadas: narrar, el desenlace de las pruebas, los sucesos del mundo, el resumen y las maniobras de combate. Para que cada turno gaste poco:

- las reglas y el formato de respuesta van comprimidos;
- solo los personajes que están contigo van con su ficha completa; los demás, en una línea;
- solo se listan las marcas que todavía se pueden poner y los hitos que faltan;
- la crónica que se envía son los últimos 10 momentos (los 3 últimos más largos), con el resumen para lo anterior;
- como mucho dos turnos seguidos del mundo después de cada acción.

Un turno típico pasa de unos 16 000 caracteres (y hasta 25 000 a media partida) a unos 10 000.

## Pruebas

`src/engine/libres.test.ts` comprueba, para los seis orígenes, que todo lo que nombra cada Acto I existe, que se pasa del prólogo cerrado al Acto I conservando las muertes y la ficha, que el Acto I llega a su final con todos sus sucesos y que el contexto del narrador queda por debajo de 14 000 caracteres.
