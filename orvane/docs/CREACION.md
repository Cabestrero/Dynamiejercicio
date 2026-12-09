# ORVANE · Creación del personaje

> **Fase 2, primera pieza (borrador para revisar).** Qué decide el jugador al crear su protagonista y cómo se traduce en reglas.
> Se mantiene la base de Aethoria: se tira **d20 + atributo + entrenamiento** contra una dificultad, y **el motor tira y decide**. La IA nunca decide resultados.

---

## Los pasos de la creación

1. **Origen**: elegirlo es lo primero, porque da contexto a todo lo demás.
2. **Nombre y aspecto**: nombre, edad (15–17) y retrato de estilo anime (pelo, ojos, piel, cicatrices, ropa).
3. **Atributos**: reparto de puntos.
4. **Tono**: tu afinidad de Aliento, la que se revelará en el Rito de la Vela.
5. **Arma**: tu arma inicial, siempre de acero común, **elegida entre las que tu origen permite** (ver §8). Ver [ARMAS_TECNICAS_LAZOS.md](ARMAS_TECNICAS_LAZOS.md).
6. **Entrenamientos**: en qué eres bueno.
7. **Ideal**: lo que crees. Será la semilla de tu primer Juramento.
8. **Resumen**: compruebas la ficha y empiezas el prólogo.

---

## 1 · Atributos

Hay seis atributos. **El Ingenio vale tanto como la Fuerza**: cada atributo tiene su propio camino para ganar.

| Atributo | Qué mide | Para qué sirve, sobre todo |
|---|---|---|
| **Fuerza** | Potencia física | Golpes cuerpo a cuerpo, cargar, romper, agarrar |
| **Agilidad** | Velocidad y precisión | Esquivar, armas a distancia, sigilo, iniciativa |
| **Aguante** | Resistencia del cuerpo | Vida, Aliento, resistir venenos, frío y heridas |
| **Ingenio** | Razonar, saber, inventar | Planes, Artificio, Trazado, deducción, análisis de Pactos |
| **Sentidos** | Percibir y leer a otros | Encontrar pistas, rastrear, notar mentiras, reaccionar |
| **Temple** | Voluntad y presencia | Juramentos, resistir Fracturas, convencer, liderar, no quebrarse |

**Escala clásica**: cada atributo es una puntuación de **3** (pésimo) a **18** (excepcional); la media humana es 10–11.
**Modificador**: lo que se suma a las tiradas es `(puntuación − 10) / 2`, redondeando hacia abajo:

| Puntuación | 3 | 4–5 | 6–7 | 8–9 | 10–11 | 12–13 | 14–15 | 16–17 | 18 |
|---|---|---|---|---|---|---|---|---|---|
| Modificador | −4 | −3 | −2 | −1 | 0 | +1 | +2 | +3 | +4 |

**Generación**: se tiran seis veces **4d6 y se quita el dado más bajo**. El narrador coloca las seis puntuaciones según el trasfondo (lo más alto en lo que mejor se te da) y tú puedes intercambiar las que quieras. Si la tirada es pobre (la suma de modificadores es 0 o menos, o ninguna puntuación pasa de 13), puedes volver a tirar antes de escribir tu historia.
*Ejemplo*: Fuerza 14, Agilidad 16, Aguante 14, Ingenio 18, Sentidos 16, Temple 12.

Las partidas guardadas con la escala antigua (1–4) se convierten solas: cada valor v pasa a 10 + 2v, que da exactamente el mismo modificador.

### Lo que hace el Ingenio en el motor
- **Preparativos.** Antes de un combate o desafío puedes dejar preparadas **1 + tu modificador de Ingenio** cosas (mínimo 1): trampas, rutas de huida, un frasco de algo útil o la posición elegida. Cada preparativo debe apoyarse en algo que tu personaje **sabe** (ver *Conocimientos*). Si se apoya, da ventaja o un efecto concreto.
- **Analizar.** Una acción de combate que, si sale bien, te revela un dato del enemigo: su Tono, su punto débil o una pista sobre su Restricción.
- **Deducir con tirada.** Es la alternativa a resolver un acertijo tú mismo. Da como mucho el resultado de «plan a medias».
- **Artificio y Trazado.** Las recetas y círculos exigen un Ingenio mínimo.

### Lo que hace el Temple en el motor
- **El Grado máximo de tu Pacto** depende de tu Temple. Un alma débil no sostiene un Juramento grande.
- **Resistir una Fractura.** Al romper un Juramento, una tirada de Temple decide cuánta Huella te arranca el Eco.
- **No quebrarse.** Ante el horror o una pérdida, haces una tirada de Temple. Si fallas, quedas *Conmocionado* (penalizaciones durante unas horas) o, en lo más grave, con una **Secuela** permanente.

---

## 2 · Recursos

| Recurso | Cómo se calcula | Qué hace |
|---|---|---|
| **Vida** | 4 + puntuación de Aguante | Llegar a 0 te deja **Caído**. Las heridas graves dejan cicatrices con efecto. |
| **Aliento** | 6 + mod. de Aguante + mod. de Temple (mínimo 4) | Se gasta en Movimientos y técnicas. Se recupera respirando (en descansos). |
| **Preparativos** | 1 + mod. de Ingenio (mínimo 1) | Por escena importante (ver arriba). |
| **Defensa** | 10 + mod. de Agilidad + armadura | La dificultad para que te acierten. |
| **Técnicas propias** | 1 + media de los mod. de Ingenio y Temple | Cuántas puedes sostener. |
| **Lazos** | 1 + mod. de Temple (mínimo 1) | Cuántas criaturas puedes sostener. |

**Seriedad**: la Vida no lo cura todo. Una herida grave (un crítico recibido o caer a 0) deja una **Herida** con nombre (*costilla rota*, *mano inutilizada*…). Esas Heridas se curan con días, con medicina o con Artificio, no durmiendo una noche.

---

## 3 · El Tono

Eliges uno de los **cinco Tonos comunes**. En la historia se revelará en el Rito de la Vela.

| Tono | Entrenamiento que aporta | Primer Movimiento |
|---|---|---|
| **Ceniza** | Combate | *Primer Movimiento: Chispa* — un golpe que añade daño de fuego |
| **Céfiro** | Acrobacias | *Primer Movimiento: Paso de viento* — te desplazas y atacas en la misma acción |
| **Roca** | Atletismo | *Primer Movimiento: Raíz* — no te pueden derribar y ganas +2 de Defensa durante un turno |
| **Trueno** | Reflejos (iniciativa) | *Primer Movimiento: Destello* — un ataque que siempre actúa primero |
| **Marea** | Medicina | *Primer Movimiento: Corriente* — desvías un ataque o curas una herida leve |

**Ciclo**: Ceniza → Céfiro → Roca → Trueno → Marea → Ceniza. Atacar con el Tono que domina al de tu rival da **ventaja**; contra el que te domina, **desventaja**.

**Tonos ocultos**:
- **Vacío** solo está disponible en el origen *Hijo de la Ceniza*, y ahí es obligatorio. Es lo que lo hace peligroso.
- **Alba** no se elige: se descubre en la historia, si llega a pasar.

---

## 4 · Entrenamientos

Un entrenamiento suma **+2** (Iniciado). Más adelante puede subir a **+4** (Experto) y **+6** (Maestro). Al crear el personaje eliges **3 libres**, más **2 que da el origen** y **1 que da el Tono**.

| Cuerpo | Mente | Sentidos | Temple |
|---|---|---|---|
| Combate | Artificio | Percepción | Persuasión |
| Atletismo | Trazado | Rastreo | Engaño |
| Acrobacias | Historia | Intuición | Intimidación |
| Sigilo | Medicina | Supervivencia | Liderazgo |
| Reflejos | Naturaleza | | Interpretar |
| Puntería | | | |
| | Deducción | | |

---

## 5 · El Ideal

Eliges una frase que define lo que crees, de esta lista o escrita por ti. No da números: es la semilla de tu **primer Juramento** cuando pactes en el Acto II. La IA la tiene en cuenta para poner a prueba tus convicciones.

- *«Nadie se queda atrás.»*
- *«La verdad, aunque duela.»*
- *«Mi familia primero, siempre.»*
- *«No mataré si hay otra salida.»*
- *«El fuerte debe proteger al débil.»*
- *«Cumpliré lo que prometa, cueste lo que cueste.»*
- *«Nadie volverá a ser dueño de mí.»*
- *«Entender es el primer paso para salvar.»*

---

## 6 · Lo que aporta cada origen

Cada origen da **2 entrenamientos**, **un objeto**, **Conocimientos iniciales**, **Vínculos** con PNJ y una **Herida del pasado**.

- **Conocimientos**: son **hechos que tu personaje sabe y el motor registra**. Sirven para que tus planes y preparativos sean válidos. Si un dato no está en tus Conocimientos, el motor no lo da por sabido.
- **Vínculos**: tu relación con cada PNJ importante, de −100 a +100. Cambia con lo que haces, no con lo que dices.
- **Herida del pasado**: algo que, cuando aparece, te pide una tirada de Temple. Puede curarse con la historia… o empeorar.

| Origen | Entrenamientos | Objeto | Conocimientos iniciales | Vínculos | Herida del pasado |
|---|---|---|---|---|---|
| **Kirasame** | Supervivencia, Combate | Farol de estelita de tu casa | La Forma de Genzō (1er Movimiento extra) · Cómo se comportan los Huecos menores · Las sendas de la montaña | Sayo +60, Genzō +50, Mio +70 | *El plato vacío*: la ausencia de Kenji |
| **Hjaldmark** | Combate, Intimidación | Hacha de tu padre | Tácticas de asedio · Costumbres de los Jarls · Leer y escribir (te enseñó Hrafn) | Hrafn −80 (odio) / +30 (respeto), Thora +60, Eskil +20 | *El duelo*: viste morir a tu padre |
| **Ceniza** | Engaño, Sigilo | Papeles falsos y una pluma de Teodor | Cómo funciona la burocracia imperial · Los túneles de los Bajos · Química de tintas | Teodor +80, Lía +90, Sabine −10 | *El humo*: el fuego te paraliza |
| **Mil Velas** | Acrobacias, Naturaleza | Medio mapa cifrado de Mara | Leer mareas y estrellas · Nudos y aparejos · El Código de la Vela | Bo +80, Iskra +20, Anselm +60 | *La espera*: la capitana que no volvió |
| **Vael** | Trazado, Historia | Un cuaderno de cálculos de tu madre | Teoría básica de Pactos · Plano parcial de la Academia · Matemáticas avanzadas | Pell +70, Corso +40, Ysolde −30 | *La deuda*: tu madre se rompió por ti |
| **Mirr** | Artificio, Medicina | Nada. Te despiertas desnudo. | Ciencia de hace un siglo (Corwin) · Química básica · Mapa de Valdren | Elin y Corwin (de piedra), Kestrel −20 | *El silencio*: cien años contando |

**Equilibrio**: Mirr empieza sin objeto, pero con el árbol de Artificio más avanzado. Vael tiene Ingenio y saber, pero ningún aliado fuerte. Hjaldmark tiene la mejor arma, pero vínculos envenenados.

---

## 7 · Ejemplo de ficha

> **Aya**, 15 años, **Superviviente de Kirasame**.
> Fuerza 14 · Agilidad 16 · Aguante 14 · **Ingenio 18** · Sentidos 16 · Temple 12.
> **Tono**: Trueno. **Ideal**: *«Entender es el primer paso para salvar.»*
> **Vida** 14 · **Aliento** 8 · **Preparativos** 4 · **Defensa** 13.
> **Entrenamientos**: Supervivencia, Combate, Reflejos, Deducción, Percepción, Medicina.
> **Movimientos**: *el Movimiento de Genzō*. *Destello* (Trueno) se desbloquea en el Rito de la Vela del prólogo.
> **Arma**: arco de caza (20 flechas). Su Infusión con Trueno, la **Flecha relámpago**, está sellada hasta que aprenda a infundir.
> **Objeto**: farol de estelita.
>
> Con Ingenio 4 y Deducción, Aya tiene buenas posibilidades de descubrir el patrón del Hueco a tiempo… y de salvar a su madre.

---

## Para revisar

1. ¿Te gustan los **seis atributos**, sobre todo que haya un Ingenio y un Temple separados?
2. ¿Está bien la **escala 1–5**, o prefieres algo más clásico tipo 3–18?
3. ¿Te convencen los **Conocimientos** (el motor sabe lo que tu personaje sabe)?
4. **Los seis orígenes se pueden elegir al crear el personaje** (ver ORIGENES.md, «Lo que da cada origen»). El primer prólogo jugable será Kirasame.


---

## 8 · Desbloqueo progresivo

**No se empieza con todo.** Al crear el personaje solo tienes lo que de verdad sabrías a tu edad y en tu vida. El resto se **desbloquea en la historia**: un maestro, un objeto, un descubrimiento o una criatura que te acepta. El motor registra cada desbloqueo y su motivo, y la IA no puede concederlos por su cuenta.

| Al empezar tienes | Sellado hasta que la historia lo abra |
|---|---|
| Atributos, entrenamientos e Ideal | **El primer Movimiento de tu Tono**: el Tono se elige al crear, pero se **revela en el Rito de la Vela** del prólogo, y solo entonces aprendes su Movimiento |
| Las Formas que te enseñó tu gente (en Kirasame, la Forma de Genzō) | **La Infusión**: alguien debe enseñarte a llevar el Aliento al acero, o lo descubres en un momento límite |
| **Un arma** de las que permite tu origen | **El resto de familias de armas**: hay que conseguir el arma **y** aprender a usarla (un maestro o un combate real) |
| | **Técnicas propias**: llegan cuando dominas tu primer Movimiento y alguien te muestra que las Formas se pueden inventar |
| | **Lazos**: hace falta aprender el **Rito de Llamada** y ganarse a la primera criatura |
| | **Fusión de Lazos**: Temple 16 y al menos dos Lazos vivos |

**Armas iniciales por origen**

| Origen | Puedes empezar con | Primera arma que la historia puede darte |
|---|---|---|
| Kirasame | Bastón de bambú o arco de caza | **La espada rota de Genzō** |
| Hjaldmark | Lanza o guanteletes | El hacha de tu padre (espadón) |
| Ceniza | Dagas gemelas | — |
| Mil Velas | Dagas gemelas o arco | — |
| Vael | Bastón | — |
| Mirr | Bastón improvisado | Lo que puedas fabricar con Artificio |
