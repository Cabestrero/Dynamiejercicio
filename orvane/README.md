# Orvane · La Era del Anillo Roto

Un RPG narrativo nuevo, con un mundo original. Es un proyecto separado de `aethoria/`, aunque reutilizará su motor: dados verificables, validador del DM, memoria y guardado.

**Estado:** mundo y orígenes diseñados; la creación del personaje ya es jugable. Ver [docs/MUNDO.md](docs/MUNDO.md).

1. Fase 1: documento del mundo ([MUNDO.md](docs/MUNDO.md)) y orígenes del personaje ([ORIGENES.md](docs/ORIGENES.md)), en revisión.
2. Fase 2: reglas jugables. Primera pieza: [creación del personaje](docs/CREACION.md), en revisión.
3. Fase 3: implementación, por piezas:
   - ✅ Creación del personaje (7 pasos), ficha y guardado verificado (Claude, localStorage o memoria), con exportar e importar JSON.
   - ⏭️ Prólogo jugable de Kirasame: «El farol apagado».

## Desarrollo

```bash
npm install
npm run dev          # servidor local
npm test             # tests del motor
npm run build:single # un solo index.html en dist-single/
```
