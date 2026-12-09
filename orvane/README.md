# Orvane · La Era del Anillo Roto

Un RPG narrativo nuevo, con un mundo original. Es un proyecto separado de `aethoria/`, aunque reutilizará su motor: dados verificables, validador del DM, memoria y guardado.

**Estado:** las partidas nuevas empiezan en el [mundo abierto](docs/MUNDO_ABIERTO.md): creas el personaje escribiendo su trasfondo con el narrador y viajas por un mapa de 31 lugares, creciendo por sendas y uniéndote a facciones. Las partidas guardadas de los prólogos y del Acto I siguen cargando. Ver [docs/MUNDO.md](docs/MUNDO.md).

1. Fase 1: documento del mundo ([MUNDO.md](docs/MUNDO.md)) y orígenes del personaje ([ORIGENES.md](docs/ORIGENES.md)), en revisión.
2. Fase 2: reglas jugables: [creación del personaje](docs/CREACION.md) y [armas, técnicas y lazos](docs/ARMAS_TECNICAS_LAZOS.md), en revisión.
3. Fase 3: implementación, por piezas:
   - ✅ Creación del personaje (7 pasos), ficha y guardado verificado (Claude, localStorage o memoria), con exportar e importar JSON.
   - ✅ Armas e Infusión en la creación; cuaderno de técnicas propias (diseño validado por el motor); huecos de Lazos en la ficha.
   - ✅ Desbloqueo progresivo: Rito, Infusión, Técnicas, Lazos, Fusión y cada familia de armas empiezan sellados y se abren en la historia (con registro del motivo).
   - ✅ El mundo dentro del juego: mapa con niebla de guerra, Códice por capas (lo que se cuenta / la verdad) y Bestiario por niveles de estudio.
   - ✅ Los seis orígenes jugables en la creación, cada uno con su paisaje animado, su gente, su Movimiento propio y su parte del mundo.
   - ✅ Rediseño visual: tinta y papel, paisajes de origen con clima, transiciones con dirección y entrada de portada.
   - ✅ Prólogo jugable de Kirasame: [«El farol apagado»](docs/PROLOGO_KIRASAME.md): cinco escenas, investigación con pistas y deducción, combate por rondas, bandeja de dados y desenlace por niveles.
   - ✅ [Narrador libre](docs/PROLOGO_LIBRE.md): escribes lo que quieras y Claude narra; el mundo sigue su calendario y el final depende de lo que hagas. El motor valida, tira los dados y aplica.
   - ✅ Acciones libres: escribes lo que haces, Claude lo interpreta y el motor valida, tira los dados y aplica solo lo permitido.
   - ✅ Los seis prólogos con [narrador libre](docs/PROLOGO_LIBRE.md): Kirasame, Hjaldmark, Ceniza, Mil Velas, Vael y Mirr, cada uno con su calendario, sus secretos y sus desenlaces.
   - ✅ Marco de juego al estilo Aethoria: secciones Aventura, Personaje, Mundo, Diario y Ajustes; panel del personaje a la izquierda y del contexto a la derecha (dónde estás, con quién hablar, adónde ir).
   - ✅ [Acto I](docs/ACTO1.md) de los seis orígenes: continúa donde acaba el prólogo, con lo que pasó en él (quién vive, qué sabes, qué marcas dejaste).
   - ✅ Narrador de bajo consumo: modelo rápido y contexto recortado (unos 10 000 caracteres por turno en vez de 16 000–25 000).
   - ✅ [Mundo abierto](docs/MUNDO_ABIERTO.md): creación por trasfondo escrito a dos manos, mapa de 31 lugares en 8 regiones con rutas y viajes, seis sendas de especialización (Armas, Aliento, Bestias, Medicina, Trazado, Sombra) y nueve facciones con rangos.
   - ⏭️ Acto II: el Examen, la Academia, la Torre y los Juegos.

## Desarrollo

```bash
npm install
npm run dev          # servidor local
npm test             # tests del motor
npm run build:single # un solo index.html en dist-single/
```
