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

## La Llamada del Pastor, misiones y compañeros

**La amenaza.** Bajo el Cráter de Estelita despierta el Pastor, el Eco del dios muerto de las bestias. El Imperio lo alimenta con los ganadores de los Juegos.
- Sube 2 puntos al día. Cada pista la frena 6 y los Juegos la calman 12, porque alguien paga por ello.
- Tiene cinco etapas:

  | Nivel | Etapa | Qué ocurre |
  |---|---|---|
  | 10 | Bestias inquietas | Abre la misión «La Llamada del Pastor» |
  | 30 | Fiebre gris | Se cruza con tu misión personal |
  | 50 | Manadas | Más peligro en los caminos |
  | 75 | La Niebla se mueve | |
  | 100 | Despertar | Empieza un plazo de 30 días; si nadie la detiene, gana la Niebla |

- Hay seis pistas (`data/threat.ts`). Cada una se descubre solo en ciertos lugares, y el narrador las propone con `pista{id}`.

**Cinco formas de acabar con ella.** Cada una va ligada a una senda:

| Vía | Senda |
|---|---|
| domar | Bestias |
| sellar | Trazado o Aliento |
| destruir | Armas; además hay que vencer al Heraldo |
| curar | Medicina |
| exponer | Sombra |

Cada vía pide:
- 3 pistas, incluida la suya
- rango Adepto en su senda (o Iniciado si tienes 5 pistas)
- estar en el lugar correcto

El narrador la propone con `desenlace{via}`. Después de la Llamada se puede seguir jugando en el mundo.

**El cruce.** Cuando llega la fiebre gris, se añade un paso a tu misión personal según tu senda principal. Por ejemplo, si quieres dominar a las bestias, estas dejan de oír cualquier otra llamada que no sea la del Pastor.

**Misiones.**
- **Personal:** sale del trasfondo, con sus `etapas`.
- **La Llamada:** sus pasos los marca solo el motor.
- **Encargos:** como mucho 5 a la vez.

Propuestas que las mueven: `mision`, `paso` y `mision_fin`. Cada paso da 3 de experiencia a tu senda principal, y cumplir la misión da 6 más.

**Compañeros.**
- Como mucho 3 a la vez. Se suman con `companero` y se van con `despedir`.
- Un personaje del mundo solo se une si está en el mismo lugar y su aprecio es de 25 o más. Si se une, te sigue al viajar.
- Todos luchan a tu lado desde la primera ronda.
- El trasfondo puede traer un compañero inicial, como una mascota.

**Interfaz.**
- Hay tres menús nuevos: Inventario, Misiones y Compañeros. Desde ellos puedes usar, examinar u ofrecer objetos, hablar o despedirte, y todo pasa por el narrador.
- La barra superior muestra cuánto ha avanzado la Llamada.
- El panel derecho sigue tus misiones.
- El fondo se tiñe a medida que crece la amenaza.

## Rarezas, bestias y mazmorras

**Rarezas** (`data/rarity.ts`): Común, Poco común, Rara, Épica y Legendaria. Las tiene el equipo (arma, foco de Aliento y botiquín) y también las bestias invocables.

Lo que suma cada pieza, de común a legendaria:

| Pieza | Bonificación (común → legendaria) |
|---|---|
| **Arma** | Ataque +0/1/1/2/3; daño +0/0/1/2/3 |
| **Foco** | Pruebas de Aliento y Trazado +0/1/1/2/3; Aliento máximo +0/0/1/2/3; daño de los Movimientos +0/0/1/1/2 |
| **Botiquín** | Pruebas de Medicina +0/1/1/2/3; primeros auxilios curan +0/1/2/3/4 |

- Se empieza con un arma común.
- Una pieza mejor sustituye a la que llevas; una peor no.
- Cuando el botín no dice de qué hueco es, el motor elige según tu senda principal. Por ejemplo, con Bestias suelen salir sellos de invocación.

**Bestias salvajes** (`data/beasts.ts`): diez bestias, de comunes a legendaria, repartidas por regiones.
- Salen en los caminos. Las épicas solo salen en sitios de peligro 4 o más.
- Algunas son **alfa**: más duras, van solas y dejan botín de su rareza o una por encima.
- Están en el bestiario con su rareza.

**Invocables:**
- Los sellos se ganan como botín. Los Lazos vivos también cuentan, y su rareza depende de su tamaño.
- En combate, «Invocar» cuesta Aliento según la rareza (1–2) y solo se puede hacer una vez por combate.
- La bestia lucha a tu lado de 2 a 4 rondas, con un daño de 1d4 a 2d8.

**Mazmorras** (`data/dungeons.ts`): ocho, cada una en un lugar del mapa.
- Tienen de 2 a 4 pisos de combate y un guardián al fondo. Los pisos profundos son más duros.
- Las lleva el motor: botones «Entrar», «Bajar» y «Salir» en el panel del lugar. No pasan por el narrador.
- Cada piso es un combate. Al vencer al guardián, la mazmorra da botín de su rango de rareza y a veces el sello de su bestia; después queda vaciada.
- Si pierdes un combate, sales de la mazmorra.
- La galería sellada del Cráter tiene como guardián al Heraldo: vencerlo cuenta para la vía de matar al dios.

**Recompensas:**

| Cómo se gana | Rareza |
|---|---|
| Encargo cumplido | Común–Rara (Poco común como mínimo si tiene 3 pasos o más) |
| Misión personal cumplida | Rara–Épica |
| Detener la Llamada | Legendaria |
| Propuesta `botin{tipo?}` del narrador | Común–Rara (Épica si la dificultad es 18 o más) |

La propuesta `botin` solo vale tras una prueba superada de dificultad 15 o más, y una vez por franja. La rareza la tira siempre el motor.

## Dinero y tiendas

**Moneda.** Hay una sola: la corona. Se empieza con 20.

**Cómo se gana:**
- **Combates:** los bandidos, los piratas, los soldados y los guardianes de mazmorra llevan monedas. Cada piso de mazmorra da algo más.
- **Trofeos:** las bestias dejan uno la mitad de las veces, y los alfa siempre. Un trofeo vale más cuanto más rara era la bestia.
- **Encargos:** pagan 10 coronas por paso.
- **Narrador:** puede proponer `dinero{delta,motivo}` para recompensas, sobornos o robos. Cobra como mucho 30 por franja y solo puede cobrar una vez en cada una. Nunca hace pagar lo que no tienes.

**Tiendas** (`data/shops.ts`, `engine/shop.ts`). Salen de los servicios de cada lugar:

| Tienda | Qué ofrece |
|---|---|
| Mercado | Ungüentos, flechas, cuerda, capas y equipo de hasta Poco común; además compra lo que lleves |
| Herrería | Armas de hasta Rara, flechas y reparar grietas |
| Sanador | Curación completa y botiquines de hasta Rara |
| Posada | Dormir: pasas la noche y recuperas toda la Vida y el Aliento |
| Librería | Focos y mapas |

Además hay seis tiendas propias de algunos lugares:

| Lugar | Tienda | Qué la distingue |
|---|---|---|
| Deriva | Mercado Negro | Hasta Épica, de todo, incluidos sellos, ganzúas, veneno y faroles; caro |
| Brasaforja | Forja del Gremio | Armas hasta Épica |
| Academia | Tienda de la Academia | Focos hasta Épica |
| Kuroyama y campamento de los Tormenteros | Criadores | Sellos de bestias |
| Valle de los Doce | Botica del Cuenco | Barata |

**Precios y existencias:**
- Aurelia es un 25 % más cara y los Bajos, un 20 % más baratos.
- Las existencias de equipo y sellos cambian cada semana, y cada pieza se vende una sola vez por semana.

**Cómo se usa:**
- Comprar y vender se hace con botones, en la pestaña Comercio o con «Entrar» en el panel del lugar.
- Lo resuelve el motor sin llamar al narrador, así que no gasta nada.
- Los ungüentos comprados se usan en combate.
