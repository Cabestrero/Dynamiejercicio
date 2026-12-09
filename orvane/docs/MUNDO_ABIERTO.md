# El mundo abierto

Las partidas nuevas ya no empiezan con un prólogo fijo. Empiezan en las Tierras Amuralladas, en el lugar que corresponde a tu historia, con poco: tu arma de siempre, tu Tono revelado y una senda en la que eres Aprendiz. Todo lo demás lo ganas jugando.

## 1. Crear el personaje escribiendo

1. Escribes tu nombre, tu edad (15 a 19), dónde naciste (o lo dejas al narrador) y quién eres, con tus palabras. Antes ves tus seis tiradas de atributos (4d6 quitando el más bajo, de 3 a 18); si son pobres, puedes volver a tirar.
2. El narrador (modelo rápido) lo convierte en un trasfondo y una ficha: atributos, Tono, arma, entrenamientos, ideal, tu gente, lo que llevas, tu herida, lo que te mueve y en qué sendas destacas. Después te hace **una pregunta**.
3. Respondes o corriges («prefiero el arco», «mi tío murió»). Él rehace la ficha cambiando solo lo necesario. Puedes repetirlo tantas veces como quieras.
4. «Empezar la partida».

El motor (`engine/backstory.ts`) sanea todo lo que propone el narrador:

- los atributos son exactamente las seis puntuaciones tiradas: el narrador solo decide dónde va cada una, y tú puedes intercambiarlas tocando dos;
- el Tono, el arma y el origen tienen que ser legales;
- el lugar tiene que existir en el mapa;
- la senda principal empieza con 8 de experiencia (Aprendiz) y la secundaria con 4.

Sin Claude, una lectura por palabras clave (lugares nombrados, oficios) da una ficha razonable que se puede corregir igual.

## 2. El mapa

`data/map.ts` tiene 31 lugares en 8 regiones, cada uno con tipo, peligro (1–5), servicios, sendas que se enseñan allí y facciones presentes. Las rutas son caminos o barcos y tienen días.

- **Viajar**: desde el panel derecho (Caminos) o desde el mapa (Mundo → Mapa → elige un lugar → Viajar). El narrador también puede proponer `viaje{id}`.
- El motor busca el camino más corto. Cada día son 4 franjas y los sucesos del calendario ocurren durante el viaje.
- **Encuentros**: al llegar se tira 1d20. Si sale `≤ peligro×2 + días (máx. 3) − 2`, te sale al paso algo de la región: bandidos, Huecos, lobos, centinelas, serpientes de niebla, piratas o soldados.
- **Lo que ves**: el mapa muestra los lugares públicos, los de las regiones que has pisado y los que están a un paso. El resto es de oídas.

## 3. Las sendas: en qué te especializas

| Senda | Qué es | Habilidades que la suben |
|---|---|---|
| Armas | acero y cuerpo | combate, atletismo, puntería, reflejos, intimidación |
| Aliento | la magia de los Tonos | (meditar, estudiar, usar Movimientos) |
| Bestias | Lazos y criaturas | naturaleza, rastreo, supervivencia |
| Medicina | curar y sostener | medicina |
| Trazado | círculos, ciencia, saber | trazado, artificio, historia, deducción |
| Sombra | sigilo y engaño | sigilo, engaño, acrobacias, percepción |

**Rangos**: Profano, Aprendiz (8), Iniciado (20), Adepto (40), Maestro (70) y Leyenda (110).

**Experiencia**:

- Prueba superada: 3, o 4 si la dificultad es 15 o más. Un crítico da +2.
- Prueba fallada: 1.
- Combate: Armas +4 si ganas, +1 si pierdes.
- Practicar: +2, o +4 con alguien que enseñe esa senda en ese lugar. Solo una vez por franja.

**Especializarse es elegir.** Solo dos sendas pueden pasar de Iniciado y solo una de Adepto. La que se queda atrás se para en su tope.

Cada rango trae una ventaja que el motor aplica una sola vez, entre ellas:

- más Vida, Aliento, Defensa o Preparativos;
- desbloquear la Infusión, las Técnicas, los Lazos o la Fusión;
- en Medicina, **Primeros auxilios** en combate: 1 Aliento para curar 1d4 + el rango.

Cada senda da además **+1 a sus habilidades desde Iniciado, y +2 desde Maestro**.

## 4. Las facciones

Son nueve, en `data/factions.ts`:

- La Corona Áurea (el Imperio)
- La Orden de los Vigías
- La Academia de Vael
- El Gremio de Artífices
- La Hermandad de la Ceniza
- La Compañía del Cuervo
- Las Mil Velas
- Los del Cuenco
- Los Silentes

Cada una tiene tres rangos. Para entrar o subir de rango hacen falta tres cosas:

- **reputación** con ellos: 15, 40 y 70;
- una **senda** a la altura: Aprendiz, Iniciado y Adepto, según el rango, en alguna de las sendas que esa facción valora;
- **estar donde están**: alguien de la facción tiene que poder aceptarte.

El narrador propone `reputacion{faccion,delta}` (±10 como mucho por propuesta), `unirse`, `ascender` o `abandonar`. El motor comprueba los requisitos y aplica lo que da cada rango: objetos, desbloqueos y entradas del Códice.

Unirte a una facción te resta 15 de reputación con sus rivales, y no puedes servir a dos enemigas a la vez.

## 5. El narrador

La biblia `story/mundo.ts` no tiene trama obligatoria ni final. Tiene:

- 13 personajes notables repartidos por el mapa;
- un calendario de noticias: rumores de los Juegos, la Gran Tormenta, el Examen de Vigía, la leva y los Juegos;
- los hitos de armas;
- los enemigos y los Lazos de cada región.

Para gastar poco, el contexto de cada turno solo incluye:

- tus sendas con su experiencia y su tope;
- las facciones que conoces, con lo que te falta para el siguiente rango;
- el lugar actual: servicios, maestros, facciones y peligros;
- las rutas desde aquí;
- los Lazos posibles en la región;
- tu trasfondo y tu hilo;
- de los personajes, solo los de aquí, los de tu región y los que ya conoces.

No incluye la lista entera de lugares. Un turno ronda los 8 000–9 000 caracteres.
