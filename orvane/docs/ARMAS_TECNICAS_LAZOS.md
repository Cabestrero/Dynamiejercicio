# ORVANE · Armas, Técnicas y Lazos

> **Fase 2, segunda pieza (borrador para revisar).** Amplía el sistema de poder con tres cosas:
> 1. **Manejo de armas** (espada, arco…) y **la Infusión**: cargar el arma con tu Tono.
> 2. **Técnicas propias**: diseñas tus propias técnicas a partir de tu magia.
> 3. **Lazos**: contratos con animales y criaturas que viven en tu sombra y acuden cuando las llamas.
>
> Todo lo que aquí tiene números lo calcula y valida **el motor**. La IA narra, pero no decide si una técnica funciona ni cuánto cuesta.

---

## 1 · Las armas

### Familias de armas

Cada arma pertenece a una familia. La familia decide con qué atributo atacas y qué **maniobras** sabes hacer al entrenarla.

| Familia | Ataque con | Alcance | Rasgo | Maniobras (se aprenden con el entrenamiento) |
|---|---|---|---|---|
| **Espada** | Fuerza o Agilidad (eliges) | Cuerpo a cuerpo | Versátil: ataca y **para** (+2 Defensa si no atacas con ella) | *Parada y respuesta*, *Corte doble*, *Desarme* |
| **Espadón** | Fuerza | Cuerpo a cuerpo | Golpes lentos y demoledores: +1 dado de daño, actúa último | *Barrido*, *Romper guardia* |
| **Lanza** | Fuerza | Cuerpo a cuerpo largo | Ataca primero al que se acerca; mantiene a raya | *Mantener distancia*, *Ensartar* |
| **Dagas gemelas** | Agilidad | Cuerpo a cuerpo corto | Dos ataques débiles por turno; letales por la espalda | *Tajo y huida*, *Golpe furtivo* |
| **Arco** | Agilidad | Distancia larga | Puede **apuntar** (gasta un turno y gana ventaja). Necesita flechas. | *Disparo apuntado*, *Doble flecha*, *Clavar* (inmoviliza) |
| **Guanteletes** | Fuerza | Cuerpo a cuerpo | Nunca te desarman; puedes agarrar | *Presa*, *Golpe al aire* (empuja) |
| **Bastón** | Agilidad o Ingenio | Cuerpo a cuerpo | Defensivo, y canaliza mejor el Trazado | *Molinete*, *Barrer piernas* |

**Entrenamiento**: el entrenamiento *Combate* sirve para todas las armas cuerpo a cuerpo. Las armas a distancia usan un entrenamiento nuevo, **Puntería** (Agilidad). Cada familia de arma tiene además su **Maestría**, de 0 a 3, que sube **usándola en situaciones reales**, no con experiencia genérica:
- **Maestría 1**: primera maniobra.
- **Maestría 2**: segunda maniobra y +1 al daño.
- **Maestría 3**: tercera maniobra, y puedes crear Técnicas propias con esa arma sin penalización.

### Flechas
El arco necesita flechas, que se cuentan. Hay flechas comunes, **de estelita** (aguantan la Infusión sin romperse), de punta ancha (más daño, menos alcance) y silbadoras (señales y distracción). Una flecha que falla puede recuperarse o no, y eso lo decide el motor con una tirada.

---

## 2 · La Infusión (cargar el arma con tu magia)

Gastas **Aliento** para cargar el arma o la flecha con tu Tono. El efecto depende de la combinación de **Tono y arma**.

### El acero importa (seriedad)
- **Un arma común** aguanta la Infusión **un solo golpe**. Tras cada uso, el motor tira: con 1–5 en un d20, el arma **se agrieta**, y a la segunda grieta se rompe.
- **Un arma de estelita** aguanta la Infusión de forma continua y nunca se agrieta. Por eso la estelita vale una fortuna.
- **Un arma vinculada** (Pilar III del mundo) potencia la Infusión según su Despertar.

### Coste
- **Infusión breve**: 1 golpe o 1 flecha, por **1 Aliento**.
- **Infusión sostenida**: todo el combate, por **3 Aliento**, más 1 por turno. Solo con arma de estelita.

### Efectos

| Tono | Con espada (y cuerpo a cuerpo) | Con arco (flecha) |
|---|---|---|
| **Ceniza** | **Hoja ardiente**: +1d6 de fuego; puede prender al enemigo | **Flecha de brasa**: estalla al impactar y daña a los que están junto al objetivo |
| **Céfiro** | **Filo de viento**: el corte alcanza a un enemigo a media distancia | **Flecha de céfiro**: el doble de alcance; puede curvarse y saltarse una cobertura |
| **Roca** | **Filo de peso**: ignora 2 de armadura; si aciertas, el enemigo pierde su postura | **Flecha de piedra**: perfora escudos y madera; clava al suelo a criaturas pequeñas |
| **Trueno** | **Hoja de rayo**: si aciertas, el enemigo queda *Aturdido* (pierde su reacción) | **Flecha relámpago**: tan rápida que no se puede esquivar (el enemigo no aplica su Agilidad a la Defensa) |
| **Marea** | **Hoja fluida**: tras atacar, recuperas la guardia (+2 Defensa hasta tu turno) | **Flecha de marea**: enreda al objetivo (*Ralentizado*), o cura 1d6 a un aliado en vez de dañar |
| **Vacío** | **Hoja hueca**: absorbe la Infusión enemiga o el efecto de un Don al chocar | **Flecha muda**: apaga luz, fuego y ruido allí donde cae |

---

## 3 · Las Técnicas propias (crear tu magia)

Los **Movimientos** son técnicas que se aprenden de una escuela. Las **Técnicas propias** son tuyas: las diseñas tú, les pones nombre y el motor calcula si son posibles y cuánto cuestan.

### Cómo se diseña una Técnica
Eliges cinco piezas. Cada una suma un coste:

1. **Base**: tu **Tono** (obligatorio) y, si quieres, un **arma** que conozcas con Maestría 1 o más. Tu arma inicial ya empieza con Maestría 1.
2. **Efectos** (uno o dos; el segundo paga su coste completo):

   | Efecto | Coste |
   |---|---|
   | **Golpe**: +1d6 de daño | 2 |
   | **Control**: aplica un estado (*Aturdido*, *Ralentizado*, *Derribado*, *Cegado*) | 3 |
   | **Movimiento**: desplazarte o reposicionar a alguien | 2 |
   | **Defensa**: +3 Defensa o anular un ataque | 3 |
   | **Apoyo**: curar 1d6 o dar ventaja a un aliado | 3 |
   | **Percepción**: sentir algo oculto (Aliento, Huecos, mentiras) | 2 |

3. **Potencia** (opcional): cada nivel extra del efecto suma +2.
4. **Forma**: *personal* (+0), *a distancia* (+1), *en área pequeña* (+2), *en área grande* (+4).
5. **Restricción** (opcional): una condición que tú te impones. Cuanto más dura, más **rebaja** el coste:

   | Restricción | Rebaja |
   |---|---|
   | Leve (*«solo si he recibido daño este combate»*) | −1 |
   | Seria (*«solo bajo la lluvia»*, *«solo si grito su nombre»*) | −2 |
   | Severa (*«solo una vez al día»*, *«solo protegiendo a otro»*) | −3 |

**Coste en Aliento** = suma de todo, con un mínimo de 1.
**Límite**: ninguna Técnica puede costar más que tu **Aliento máximo**.

### Cómo se aprende
Diseñarla no basta: hay que **entrenarla**.
- Necesitas una escena de entrenamiento (varios días de historia) y una tirada de **Ingenio** (para entender la técnica) o de **Temple** (para forzarla).
- **Dificultad** = 10 + coste de la Técnica.
- Si fallas, puedes reintentarlo otro día. **Con un 1 natural, la técnica te hiere**: recibes su efecto o pierdes Aliento durante días.
- Cuantas más Técnicas usas, más fuertes se hacen. Tras usarla en **5 combates reales**, una Técnica puede **evolucionar**: +1 nivel de Potencia o −1 de coste.

**Cuántas puedes tener**: tantas como tu **Ingenio + Temple**, dividido entre dos y redondeado hacia arriba. El ingenio te deja crearlas y el temple te deja sostenerlas.

### Ejemplo
> **Aya** (Trueno, espada) diseña **«Relámpago bajo el aguacero»**:
> espada (+0) · Golpe +1d6 (2) · Control: *Aturdido* (3) · a distancia (+1) · restricción seria: *solo bajo la lluvia* (−2).
> **Coste: 4 Aliento.** Dificultad para aprenderla: 14.
> En Kirasame llueve trescientos días al año, así que Aya ha elegido bien su restricción.

---

## 4 · Los Lazos (contratos con criaturas)

Un **Lazo** es un contrato entre tú y una criatura viva: un animal, una bestia de la Niebla o una criatura mágica. Es **distinto del Pacto**: el Pacto es uno solo, con un Eco, y te da un Don. Los Lazos pueden ser **varios**, y cada uno es una criatura real con su carácter.

### Antes de nada: el Rito de Llamada
Para tener Lazos primero hay que **aprender el Rito de Llamada**: dibujar el **círculo de llamada**, un patrón de Trazado sencillo. Al principio se traza en papel o en tierra, y con práctica, sobre la propia palma. Sin ese saber, ninguna criatura puede vincularse a ti. Es un **desbloqueo de la historia**: alguien te lo enseña o lo encuentras escrito.

### Cómo se forja un Lazo: el Rito de Doma
La criatura no se compra ni se regala: tiene que **aceptarte**. Hay tres caminos, y la criatura elige cuáles admite según su naturaleza:

- **Vencerla**: la derrotas en combate tú solo, sin ayuda. Es lo que exigen las bestias orgullosas y peligrosas.
- **Ganártela**: la salvas, la alimentas o la proteges durante días. Funciona con animales y criaturas heridas o solitarias.
- **Entenderla**: descubres qué quiere de verdad y se lo ofreces. Es la vía del Ingenio, con una deducción a partir de pistas.

Al aceptar el Lazo, el círculo se graba como **una marca en la palma de tu mano**, y la criatura, cuando no la llamas, **descansa en tu sombra**.

### Resonancia: crecer juntos
Las criaturas crecen **cazando, luchando y viviendo contigo**. Cada vez que una criatura de tus Lazos sube de nivel, **tu Aliento máximo sube 1**: su fuerza resuena en la tuya. Si la pierdes, pierdes también esa resonancia.

### El Bestiario
Cada criatura tiene una **entrada en el Bestiario** que se completa **estudiándola**: observándola, leyendo o con una tirada de Naturaleza o Deducción. Saber qué come, qué teme y qué respeta abre la vía *Entenderla* del Rito de Doma, y también te enseña cómo vencerla.

### Llamar a una criatura
- Para **invocarla** gastas Aliento según su tamaño: pequeña 1, mediana 2, grande 4, colosal 6.
- La criatura aparece **desde tu sombra** y actúa en tu turno, con sus propios Vida, ataques y habilidades.
- **Vínculo sensorial**: con la criatura invocada y quieta, puedes **ver y oír a través de ella**. Es útil para explorar, espiar y encontrar pistas.
- Puedes **devolverla a tu sombra** como acción gratuita. Dentro de tu sombra se cura lentamente.

### Cuántos Lazos puedes tener
Tantos como tu **Temple**. Cada criatura es una voluntad que sostienes.

### La regla que lo cambia todo (seriedad)
> **Si una criatura de tu Lazo muere, la pierdes para siempre.**

No se puede volver a invocar, y en tu piel la marca se queda gris. Pero su fuerza no desaparece del todo: **puedes heredar una de sus habilidades en otra criatura de tus Lazos**. Así, el que cae sigue luchando dentro del que queda.

### Evolución y fusión
- **Crecer.** Las criaturas suben de nivel contigo. Al llegar a ciertos niveles, despiertan una **forma mayor**.
- **Fusionar.** Con Temple 16 o más, puedes **fusionar dos criaturas de tus Lazos** durante un combate en una forma nueva, que combina sus cuerpos y habilidades. Cuesta mucho Aliento y, mientras dura, no puedes llamar a ninguna otra.

### Las Bestias sin Dueño (la última carta)
Existen criaturas que **nadie ha domado jamás**. Puedes intentar llamar a una **sin haber forjado el Lazo**: el ritual las arrastra al combate… y atacan **a todos, incluido tú**. Si alguien sobrevive y la vence en ese mismo combate, la bestia acepta el Lazo con quien la llamó. Si no, la historia termina.

Es un recurso desesperado y trágico, pensado para momentos en que no queda nada más.

### Ejemplos de criaturas

| Criatura | Tamaño | Dónde | Cómo se doma | Habilidad |
|---|---|---|---|---|
| **Zorro de lluvia** | Pequeña | Bosques de Kirasame | Ganártelo | Rastrea cualquier olor bajo la lluvia; vínculo sensorial excelente |
| **Lobo ceniciento** | Mediana | Montañas | Vencerlo (al alfa) | Muerde y derriba; si muere, su manada deja de seguirte |
| **Cuervo de dos voces** | Pequeña | Hjaldmark | Entenderlo | Imita voces y lleva mensajes entre Lazos |
| **Sapo de marea** | Mediana | Pantanos | Ganártelo | Atrapa con la lengua y traga a enemigos pequeños para protegerlos (o encerrarlos) |
| **Ciervo de estelita** | Grande | Claros donde cayó el Anillo | Entenderlo | Su cornamenta brilla: revela Huecos y Ecos ocultos |
| **Serpiente de niebla** | Grande | Bordes de la Niebla | Vencerla | Se hace invisible en la niebla; constriñe |
| **Halcón trueno** | Mediana | Llanuras de Vaskar | Vencerlo en vuelo | Ataca desde el cielo; se carga con las tormentas |
| **Bestia sin Dueño: el Guardián del Último Eclipse** | Colosal | — | No se doma: se sobrevive | — |

### Lazos y Huecos (el gancho para el misterio)
**Un Hueco no puede ser vinculado**… o eso dicen los Vigías. Pero en Kirasame hay un viejo que jura haber visto a un niño caminar junto a un Hueco que le obedecía.

---

## 5 · Desbloqueo progresivo

Nada de esto está disponible desde el principio (ver [CREACION.md §8](CREACION.md)):
- **Armas**: empiezas con una de las que permite tu origen. Cada familia nueva exige **tener el arma y aprender a usarla**.
- **Infusión**: sellada hasta que alguien te enseñe a llevar el Aliento al acero.
- **Técnicas propias**: selladas hasta que domines tu primer Movimiento y alguien te muestre que las Formas se inventan.
- **Lazos**: sellados hasta que aprendas el Rito de Llamada.
- **Fusión**: sellada hasta Temple 16 y dos Lazos vivos.

## 6 · Cómo encaja con lo que ya existe

| Ya existía | Qué cambia |
|---|---|
| **Atributos** | La **Agilidad** dispara arcos y la **Puntería** se añade como entrenamiento. El **Temple** limita los Lazos y las Técnicas. El **Ingenio** diseña Técnicas y abre la vía *Entenderla* de los Lazos. |
| **Aliento** | Ahora se gasta en Movimientos, Infusiones, Técnicas propias e invocaciones. Hay que elegir. |
| **Creación del personaje** | Se añade un paso nuevo: **arma inicial**, limitada por el origen. No se empieza con Infusión, Lazos ni Técnicas propias: se ganan en la historia. |
| **Pacto con un Eco** | Sigue siendo único y llega en el Acto II. Un Don puede potenciar Lazos o Infusiones, según su naturaleza. |
| **Kirasame** | El prólogo puede incluir tu **primer Lazo** (el zorro de lluvia, ganándotelo) y tu **primera Infusión**: el farol de estelita de tu casa contiene suficiente estelita para una punta de flecha o un filo. |

---

## Para revisar

1. ¿Te gusta que los Lazos sean **varios**, que **mueran para siempre** y que se pueda **heredar** su habilidad?
2. Las Técnicas propias: ¿te gusta diseñarlas con piezas y restricciones? ¿Prefieres más libertad (describirla con tus palabras y que el motor la ajuste) o más guiado?
3. ¿Añadirías alguna **familia de arma** (guadaña, cadenas, abanicos de guerra, hacha…)?
4. ~~¿De qué libro se trata *La leyenda del hechicero*?~~ **Decidido**: Taran Matharu. Añadidos el círculo de llamada, la marca en la palma, la resonancia y el Bestiario.
