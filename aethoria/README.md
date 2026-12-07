# AETHORIA: Las Crónicas de los Cinco Continentes

RPG narrativo de fantasía medieval con un Dungeon Master de IA (Claude) y un motor de reglas propio inspirado en D&D.
La IA narra e interpreta; **el motor tira los dados de forma verificable y valida cada cambio de estado**.

## Jugar

- **En claude.ai**: abre el artefacto publicado. Claude actúa como DM (pide permiso la primera vez) y las partidas se guardan de forma privada en tu cuenta.
- **En local**:
  ```bash
  npm install
  npm run dev          # http://localhost:5173
  ```
  En *Configuración* elige «Claude (API con tu clave)» y pega tu clave de Anthropic, o juega con el DM local sin IA.

## Scripts

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm test` | Pruebas del motor (dados, reglas, validador, combate, economía, persistencia, integridad del canon) |
| `npm run build` | Compilación de producción en `dist/` |
| `npm run build:single` | Un único `index.html` autocontenido en `dist-single/` (el que se publica como artefacto) |

## Estructura

```
src/data       Canon del mundo (independiente de la interfaz)
src/engine     Motor de reglas: RNG verificable, d20, personaje, combate, economía, viajes, validador
src/state      Estado de campaña, reductor, persistencia y almacén de la app
src/narrative  Protocolo del DM, prompt con separación de conocimiento, DM local, proveedores de Claude
src/ui         Interfaz React
docs/          Arquitectura, modelo de datos y estado por fases
```

Más detalle en [docs/ARQUITECTURA.md](docs/ARQUITECTURA.md) y el canon resumido en [docs/CANON.md](docs/CANON.md).
