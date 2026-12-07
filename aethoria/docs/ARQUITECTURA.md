# AETHORIA — Arquitectura, modelo de datos y estado del proyecto

## 1. Principio rector

**La IA narra y propone; el motor decide.** Claude (el Dungeon Master) nunca modifica el estado de campaña.
Devuelve un JSON con narración, una petición de prueba opcional y *propuestas* de cambios. El motor de reglas
tira los dados con un generador verificable, valida cada propuesta contra el canon y las reglas, y aplica sólo las legales.
Las propuestas rechazadas quedan registradas y visibles en *Diario → Propuestas rechazadas*.

```
 Jugador ──texto libre──▶ store.playerTurn
                            │
                            ▼
                 narrative/providers (Claude · API · local)
                            │  DmResponse {narration, check?, proposals[], suggestions[]}
                            ▼
        state/game.reduce ──▶ engine/validate.sanitizeCheck ──▶ engine/checks.resolveCheck (Rng)
                            │                                            │ resultado inmutable
                            │◀──────── 2.ª llamada al DM con el resultado ┘
                            ▼
              engine/validate.validateProposal → applyProposal → estado nuevo → autoguardado verificado
```

## 2. Capas (carpetas)

| Capa | Carpeta | Responsabilidad | Depende de |
|---|---|---|---|
| Datos del mundo (canon) | `src/data` | Continentes, eras, razas, magia, dioses, potencias, organizaciones, bestiario, objetos, clases, Valdoria, misiones, compañeros, eventos | nada |
| Motor de reglas | `src/engine` | RNG verificable, dados, pruebas d20, personaje, combate, economía, viajes, compañeros, validador | `data`, tipos de `state` |
| Estado de campaña | `src/state` | Tipos del guardado, reductor (única vía de mutación), persistencia, almacén de la app | `engine`, `data` |
| Sistema narrativo | `src/narrative` | Protocolo JSON, prompt con separación de conocimiento, DM local, proveedores Claude | `state`, `data`, `engine` |
| Interfaz | `src/ui` | Componentes React; nunca muta el estado salvo con `dispatch(acción)` | todo lo anterior |

Reglas de diseño: los datos del universo no importan nada de la interfaz; el reductor clona el estado
(`structuredClone`) y es determinista dado el estado (la semilla y el contador del RNG viven dentro del estado).

## 3. Motor de reglas

- **RNG verificable** (`engine/rng.ts`): `valor_n = splitmix32(semilla, n)`. Cada tirada guarda índice, dados y total.
  *Diario → Tiradas verificables → Verificar* recalcula los dados de forma independiente.
- **Pruebas**: d20 + modificador de atributo + competencia. CD oficiales 5/10/13/16/20/25 (las CD propuestas por la IA se
  ajustan a la más cercana). 20 natural = éxito crítico, 1 natural = fracaso crítico. Ventaja/desventaja (se anulan),
  tiradas enfrentadas (`opponent`), salvaciones (`save`). Rasgo mediano: repite un 1 natural.
- **Personaje**: compra de 27 puntos, bonos raciales, 6 clases con habilidades/hechizos/especializaciones (nivel 3),
  PV/Resistencia/Maná, competencias, equipo, estados alterados, XP y niveles 1–12 (PV medios, sin tirada).
- **Combate** (`engine/combat.ts`): iniciativa, dos zonas (vanguardia/retaguardia) con reglas de alcance, cobertura,
  defensa, resistencias/vulnerabilidades/inmunidades, estados con duración, ataques en área, IA por comportamiento
  (táctico, cobarde, territorial, inteligente), moral (huida), jefes con fases, negociación y huida del jugador,
  compañeros controlados por IA, invocaciones, botín y salvación contra la muerte de compañeros caídos.
- **Economía**: cobre/plata/oro/platino (×100), precios por región, por acontecimientos del mundo y por actitud del comerciante,
  compraventa, fabricación con prueba de habilidad.
- **Viajes**: rutas con km y tipo de camino, consumo de raciones, paso del tiempo, encuentros según peligro y hora
  (luchar / evitar con Sigilo / parlamentar), niebla de guerra (sólo se ve lo descubierto; «(?)» = rumor).
- **Mundo vivo**: `WORLD_EVENTS` ocurren por fecha aunque el jugador no actúe (aranceles, temblores, la Orden marcha…)
  y cambian precios o plazos (p.ej. la Semilla fracasa sola el día 18).
- **Fracaso con consecuencias**: caer a 0 PV no termina la partida: pierdes dinero y tiempo y despiertas con 1 PV.

### Validador (`engine/validate.ts`) — límites principales

| Propuesta | Regla |
|---|---|
| `xp` | ≤ 25×nivel por turno (50×nivel si se superó una prueba) |
| `coins` | ganancia ≤ 20 oro/turno; no se puede pagar más de lo que se tiene |
| `item` | sólo IDs del catálogo; ≤ 3 unidades; no objetos de valor desorbitado; claves únicas |
| `quest` | iniciar sólo en `inicio`; avanzar sólo a etapas listadas en `next` |
| `combat` | criaturas plausibles en la localización; ≤ 6; nunca durante otro combate |
| `damage`, estados perjudiciales | sólo tras una prueba fallada; daño ≤ 6×nivel+6 |
| `discover` | lugares secretos sólo si son adyacentes |
| `recruit` | compañero presente + prueba superada |

## 4. Modelo de datos (guardado)

`CampaignState` (`src/state/types.ts`), versión `SAVE_VERSION = 1`:
`rng {seed,counter}` · `character` · `inventory[]` · `coins` (cobres) · `locationId` · `discovered{id: rumor|visitado}` ·
`secretsFound[]` · `quests{id:{stage,status,history}}` · `npcs{id:{attitude,met,alive,memories[]}}` ·
`companions{id:{recruited,inParty,approval,alive,left,hp,…,memories[]}}` · `reputation{facción:n}` · `decisions[]` ·
`journal[]` (conocimiento del protagonista) · `narrative[]` · `world{day,hour,firedEvents,priceShifts}` ·
`pendingCheck` · `lastCheck` · `combat` (estado completo del combate) · `pendingEncounter` · `rollLog[]` · `defeated{}` · `rejected[]`.

El estado sólo guarda IDs y números; el canon vive en `src/data` y puede ampliarse sin romper partidas.
`importCampaign` valida la estructura y aplica `migrate()` para versiones futuras.

## 5. Separación de conocimiento

`narrative/prompt.ts` construye el contexto en bloques marcados:
- **[CONOCIDO POR EL PROTAGONISTA]**: diario, lugares conocidos, decisiones, lo dicho en escena.
- **[SÓLO DM]**: secretos de lugares y NPC, notas de misión, motivaciones ocultas.

La interfaz sólo muestra al jugador lo que está en su diario, sus secretos descubiertos y el códice público
(el códice omite los campos `secret` del canon).

## 6. Persistencia

Almacenes en orden de preferencia (`detectStore`):
1. **Claude** (capacidad `db` del artefacto, colección privada `data/users/<id>`), con escritura de prueba al iniciar.
2. **localStorage** del navegador.
3. **Memoria** (avisado como *no persistente*).

Cada guardado se **lee de vuelta y se compara**; si no coincide, la interfaz muestra «✗ Sin guardar» y el motivo.
Autoguardado tras cada acción (1,2 s de espera), guardado manual por ranuras, carga, exportación/importación JSON
(archivo, copiar al portapapeles o pegar texto).

## 7. Proveedores del Dungeon Master

| Proveedor | Cuándo | Notas |
|---|---|---|
| Claude (claude.ai) | Al abrir el juego como artefacto en claude.ai | Capacidad `sample`; la primera vez se pide permiso |
| Claude (API) | Ejecución local con clave propia | Llamada directa desde el navegador; la clave sólo se recuerda si el usuario lo marca |
| DM local | Siempre | Intenciones por palabras clave; limitado, pero respeta el mismo protocolo |

Si Claude falla o devuelve algo que no es JSON, se reintenta una vez y después responde el DM local avisándolo.

## 8. Estado por fases (honesto)

| Fase | Estado | Qué hay |
|---|---|---|
| 1. Arquitectura, diseño, datos, universo, motor | **Hecha** | Todo lo descrito arriba + canon completo |
| 2. Creación, dados, acciones, chat narrativo | **Hecha** | Asistente de 6 pasos, retrato procedural, chat libre con DM, pruebas |
| 3. Exploración, localizaciones, NPC, misiones | **Base funcional** | 9 lugares de Valdoria (3 secretos), 12 rutas, 14 NPC con memoria, 8 misiones con varias salidas, eventos del mundo |
| 4. Combate, habilidades, enemigos, compañeros | **Base funcional** | Combate completo; 15 criaturas; 4 compañeros con aprobación, abandono, muerte y misión personal |
| 5. Inventario, economía, progresión | **Base funcional** | 40 objetos, 4 recetas, precios regionales, niveles 1–12 |
| 6. Persistencia | **Hecha** | Autoguardado verificado, ranuras, JSON |
| 7. Pruebas, optimización, ampliación | **En curso** | 23 pruebas unitarias del motor + pruebas de extremo a extremo con navegador |

### Limitaciones conocidas y siguiente paso propuesto
- Sólo Valdoria es jugable; los otros continentes existen como canon (códice y mapa mundial) pero sin localizaciones. → Fase 3+: añadir regiones como nuevos ficheros de datos.
- La posición en combate es abstracta (2 zonas), no una cuadrícula. → Ampliable a cuadrícula hexagonal sin cambiar el protocolo.
- El DM local reconoce intenciones por palabras clave; la narración libre de verdad requiere Claude.
- Las relaciones entre compañeros son descriptivas (no hay aún escenas automáticas entre ellos).
- Los hechizos de nivel alto (Esfera de Llamas, Alzar Esqueleto) se desbloquean al subir de nivel; los rituales y consecuencias mayores aún son narrativos.
- La coherencia narrativa fina (p.ej. que Claude no conceda una recompensa tras un fallo) depende del prompt; el motor sólo impide lo que viola reglas numéricas.

## Memoria del DM (continuidad en campañas largas)

Claude solo ve una ventana de la crónica. Para que no pierda el hilo:

1. **Crónica resumida** (`src/narrative/memory.ts`): cada `SUMMARY_EVERY` (6) respuestas del DM se lanza en segundo plano una llamada de «archivero». Esa llamada reescribe un resumen de 350 palabras como máximo, que termina con «Situación actual:», e indica qué hilos se cerraron. El reductor `memory-update` sólo acepta resúmenes más nuevos que el último. Con el DM local no hay resumen: sólo se usa la memoria estructurada.
2. **Memoria estructurada** (`state.memory`): Claude puede proponer `fact`, `character` y `thread`. Pasan por el validador como cualquier otra propuesta, y el motor deduplica y limita su tamaño (80 hechos, 40 personajes, 25 hilos abiertos). No tocan estado numérico.
3. **Prompt** (`buildContext`): incluye la sección «MEMORIA DE LA CAMPAÑA». Contiene el resumen, los hechos, el reparto, los hilos abiertos con su #id, los PNJ ausentes ya conocidos y lo que recuerdan, y los recuerdos de los compañeros. Después van las entradas posteriores al resumen (hasta 18; las 6 últimas, casi completas). Las reglas 10–11 del sistema obligan a respetar esa memoria y a registrar hechos nuevos.
4. **Interfaz**: Diario → «Memoria del DM» muestra todo lo anterior y permite forzar un resumen.

## Bandeja de dados

`src/ui/DiceTray.tsx` observa `rollLog` y anima cada d20 del protagonista (`actor: 'pc'`). Primero el dado rueda (950 ms, con caras decorativas aleatorias) y luego se detiene en el valor que **ya calculó el motor**. Debajo muestra la suma, la CD o defensa y un sello Éxito/Fallo/Crítico/Pifia. Fuera de combate es modal y se cierra con un clic o Esc. En combate es compacta, va en una esquina y no bloquea los botones. El turno en dos fases espera a que el dado se detenga antes de mostrar la narración. Respeta `prefers-reduced-motion`.
