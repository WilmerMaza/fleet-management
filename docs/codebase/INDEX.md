# Codebase Index — KONTI

Punto de entrada para agentes. **Léelo primero**; luego abre solo el documento que necesites.

| Documento | Cuándo abrirlo |
|-----------|----------------|
| [PROJECT-OVERVIEW.md](./PROJECT-OVERVIEW.md) | Stack, entrypoints, configs |
| [ARCHITECTURE.md](./ARCHITECTURE.md) | Capas y límites |
| [MODULES.md](./MODULES.md) | Features y ubicación |
| [DEPENDENCIES.md](./DEPENDENCIES.md) | Acoplamiento y ciclos |
| [DATA-FLOW.md](./DATA-FLOW.md) | Rutas → páginas → repos |
| [CONVENTIONS.md](./CONVENTIONS.md) | Patrones canónicos |
| [QUALITY-REPORT.md](./QUALITY-REPORT.md) | Cobertura y límites |
| [USAGE.md](./USAGE.md) | Comandos y modos de la skill |
| [generated/](./generated/) | JSON consultable por máquina |

## Estado del índice

- Esquema: `1.0.0` · Generador: `1.0.0`
- Generado: `2026-11-02T22:25:07.026Z`
- Rama/commit: `main@5b76acf4b518`
- Archivos inventariados: **642** · Símbolos: **1289** · Rutas: **35**
- Validación: OK · Ciclos de import: **0**

## Protocolo rápido

1. Identifica el feature en [MODULES.md](./MODULES.md).
2. Mira rutas en [DATA-FLOW.md](./DATA-FLOW.md) o `generated/routes.json`.
3. Revisa dependencias del archivo en `generated/graph.json` / [DEPENDENCIES.md](./DEPENDENCIES.md).
4. Confirma en el código fuente (el índice no sustituye la lectura de archivos afectados).
5. Tras cambios estructurales: `npm run code-map:update` y `npm run code-map:validate`.

## Capas (conteo de archivos)

- `features`: 175
- `agents`: 127
- `design-system`: 55
- `shared`: 55
- `data-access`: 54
- `docs`: 36
- `public`: 34
- `repo`: 32
- `tools`: 31
- `core`: 21
- `styles`: 12
- `src`: 8
- `environments`: 2
