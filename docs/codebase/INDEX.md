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
- Generado: `2026-12-22T17:58:23.508Z`
- Rama/commit: `qa@3d42ce3c051e`
- Archivos inventariados: **1219** · Símbolos: **3002** · Rutas: **73**
- Validación: OK · Ciclos de import: **0**

## Protocolo rápido

1. Identifica el feature en [MODULES.md](./MODULES.md).
2. Mira rutas en [DATA-FLOW.md](./DATA-FLOW.md) o `generated/routes.json`.
3. Revisa dependencias del archivo en `generated/graph.json` / [DEPENDENCIES.md](./DEPENDENCIES.md).
4. Confirma en el código fuente (el índice no sustituye la lectura de archivos afectados).
5. Tras cambios estructurales: `npm run code-map:update` y `npm run code-map:validate`.

## Capas (conteo de archivos)

- `features`: 380
- `docs`: 169
- `repo`: 142
- `agents`: 132
- `design-system`: 105
- `shared`: 94
- `data-access`: 65
- `core`: 43
- `public`: 34
- `tools`: 31
- `styles`: 14
- `src`: 8
- `environments`: 2
