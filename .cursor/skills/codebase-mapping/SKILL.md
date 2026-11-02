---
name: codebase-mapping
description: >
  Indexa, actualiza y consulta el mapa arquitectónico del repositorio KONTI
  (Angular/TypeScript). Usar cuando un agente necesite ubicar módulos, medir
  impacto de un cambio, validar el índice, regenerar docs/codebase, o explorar
  dependencias sin leer todo el repo. Modos: bootstrap, update, validate,
  explore, impact, report.
---

# Codebase Mapping & Architecture Intelligence

Skill operativa para mantener y consultar `docs/codebase/` en este repositorio.

## Cuándo usar esta skill

- Tareas no triviales de implementación o refactor.
- Preguntas de arquitectura (“dónde está X”, “quién usa Y”).
- Análisis de impacto antes de tocar `shared/`, `core/` o `data-access/`.
- Tras cambios estructurales (rutas, providers, barrels, features nuevas).
- Cuando `docs/codebase/generated/manifest.json` falte, falle validación o esté obsoleto.

## No usar para

- Cambios solo cosméticos (copy, SCSS aislado) sin impacto estructural → comprobación ligera.
- Sustituir la lectura del código fuente afectado.
- Enviar el código a servicios externos.

## Artefactos

| Ruta                             | Rol                                             |
| -------------------------------- | ----------------------------------------------- |
| `docs/codebase/INDEX.md`         | Entrada corta para agentes                      |
| `docs/codebase/*.md`             | Mapas humanos por responsabilidad               |
| `docs/codebase/generated/*.json` | Índices máquina (schema versionado)             |
| `docs/codebase/.cache/`          | Caché incremental (no es fuente de verdad)      |
| `tools/code-map/`                | Motor estático (Node + TypeScript Compiler API) |

## Comandos

```bash
npm run code-map:bootstrap    # índice completo
npm run code-map:update       # incremental (o full si hace falta)
npm run code-map:validate
npm run code-map:report
npm run code-map:clean-cache  # solo .cache/
npm run test:code-map         # pruebas del motor
```

---

## Modo `bootstrap`

1. Confirmar que el cwd es la raíz del repo (`package.json` + `angular.json`).
2. Ejecutar `npm run code-map:bootstrap`.
3. Verificar exit code 0 y que existan `INDEX.md` + `generated/manifest.json`.
4. Leer el resumen de cobertura en la salida CLI o `QUALITY-REPORT.md`.

## Modo `update`

1. Ejecutar `npm run code-map:update`.
2. Si el modo efectivo es `full`, documentar la causa (config/schema/corrupción).
3. Si solo hubo cambios de texto/estilos sin TS estructural, el diff puede ser vacío o mínimo: no forzar bootstrap.

## Modo `validate`

1. Ejecutar `npm run code-map:validate`.
2. Si falla por corrupción → `clean-cache` + `bootstrap`.
3. Si `staleConfig` → `update` (forzará full).
4. Si schema distinto → `bootstrap`.

## Modo `explore`

Pregunta arquitectónica (ej. “¿cómo funciona el listado de clientes?”):

1. Abrir `docs/codebase/INDEX.md`.
2. Ir a `MODULES.md` → feature.
3. Consultar `DATA-FLOW.md` / `generated/routes.json`.
4. Buscar símbolos en `generated/symbols.json`.
5. Leer **solo** los archivos fuente necesarios y confirmar relaciones.
6. Responder con rutas de archivo + símbolos (líneas si están en el índice).

No cargar `graph.json` completo en contexto: filtrar por path.

## Modo `impact`

Antes de modificar un archivo compartido:

1. Localizar el path en `generated/files.json`.
2. En `generated/graph.json`, filtrar edges con `from` o `to` igual al path.
3. Revisar `tests`, `routes_to`, `imports` entrantes.
4. Listar consumidores potenciales y riesgos.
5. Confirmar en código real (el índice puede estar desfasado).

## Modo `report`

1. `npm run code-map:report`
2. Complementar con `QUALITY-REPORT.md`.
3. Informar cobertura, ciclos, limitaciones y tiempos.

---

## Protocolo para agentes (antes / después)

### Antes de implementar

1. `docs/codebase/INDEX.md`
2. Módulo en `MODULES.md`
3. Dependencias / impacto
4. Buscar implementación existente (`shared/`, feature hermano)
5. Leer fuentes relevantes
6. Confirmar relaciones críticas en código
7. Evaluar consumidores

### Después de implementar

1. ¿Cambió estructura (rutas, DI, barrels, features)? → `code-map:update`
2. `code-map:validate`
3. Mencionar relaciones nuevas/eliminadas si son relevantes
4. Si el cambio fue solo copy/SCSS aislado → no regenerar mapas

## Integración KONTI

- Respeta `.cursor/rules/arquitectura-fleet.mdc`, `data-access.mdc`, etc.
- No inventes capas: `features/shared → core → data-access`.
- Fuente de agentes: `AGENTS.md` (y legado `AssGENTS.mdss`).
- Diseño visual sigue MASTER / skills de UI; esta skill es arquitectura de código.

## Limitaciones (no ocultar)

- Estático: import ≠ uso runtime.
- `inject(TOKEN)` es evidencia textual del token.
- Plantillas HTML no se type-checkean aquí.
- Endpoints HTTP raros porque el dominio usa mocks.
- Sin bases de datos ni MCP adicionales: índice local suficiente a esta escala (~cientos de archivos).
