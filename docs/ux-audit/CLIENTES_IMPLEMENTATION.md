# Clientes — Registro de implementación UX (2026-12-05)

Correcciones autorizadas tras `CLIENTES_AUDIT.md` (PASS WITH ISSUES).

## Decisiones aplicadas

| #   | Decisión                                                               | Estado                                                |
| --- | ---------------------------------------------------------------------- | ----------------------------------------------------- |
| 1   | Form → `mat-form-field.fleet-field` (patrón Vehículos)                 | Hecho                                                 |
| 2   | Modales: primary / warning / danger                                    | Hecho (Clientes: inactivar=warning, descartar=danger) |
| 3   | H1 28 / 24 / 22 + section 18/600                                       | Hecho (tokens globales)                               |
| 4   | Tabla híbrida: desktop tabla · tablet scroll+affordance · mobile cards | Hecho (`fleet-table` + Clientes)                      |
| 5   | Catálogo documento Persona + NIT empresa                               | Hecho (`shared/forms/document-types.ts`)              |

## Lotes

### Lote A — Tipografía

- Tokens + mixins `fleet-page-title` / `fleet-section-title` en `_typography.scss`
- `fleet-page-header`, `.page-header h1`, títulos sección Clientes (form + detail)
- **Verificado:** H1 28px@1440 · 24px@768 · 22px@390; section 18/600

### Lote B — Modales

- `FleetConfirmTone` + `.is-warning` / `.is-danger`
- `customer-actions` → `tone: 'warning'`; discard → `tone: 'danger'`
- **Verificado:** Inactivar bg `rgb(138,83,0)`; Descartar bg `rgb(161,44,47)`

### Lote C+D — Documento + Material form

- Catálogo `PERSON_DOCUMENT_TYPES` / `COMPANY_DOCUMENT_TYPES`
- `customer-form` con `matInput` / `mat-select`
- **Verificado:** 7 `mat-form-field`; select con CC…PEP

### Lote E — Tabla híbrida

- `FleetTableColumn.card` + BreakpointObserver <640 → cards
- Affordance scroll + hint «Desliza para ver más columnas»
- Clientes: name sticky + card title/type/status + acciones
- **Verificado:** tablet scrollable+hint; mobile 3 cards «Juan Pérez Persona Activo»

## Pruebas

```text
ng test --watch=false (include diálogos, fleet-table, customer-form, pages)
→ 6 files, 76 tests passed

ng build → OK (warning presupuesto SCSS fleet-table 6.52 kB > 4 kB)
```

## Evidencias after

| Archivo                                     | Qué                     |
| ------------------------------------------- | ----------------------- |
| `after-01-listado-1440.png`                 | Listado desktop H1 28   |
| `after-02-modal-inactivar-warning-1440.png` | CTA warning             |
| `after-03-alta-material-1440.png`           | Form Material + select  |
| `after-04-modal-descartar-danger-1440.png`  | CTA danger              |
| `after-05-listado-768.png`                  | Tablet + hint scroll    |
| `after-06-listado-cards-390.png`            | Cards mobile            |
| `after-07-alta-doc-select-390.png`          | Select documento mobile |

## Regresiones posibles

| Área                            | Riesgo                                                      | Mitigación                                           |
| ------------------------------- | ----------------------------------------------------------- | ---------------------------------------------------- |
| H1 global (`fleet-page-header`) | Todos los módulos ven H1 más pequeño                        | Intencional; validar visual en siguientes auditorías |
| `fleet-confirm` tone API        | Callers con `danger: true` siguen OK (legado)               | `resolveConfirmTone`                                 |
| `fleet-table` cards             | Solo si columnas declaran `card`; otros listados sin cambio | Opt-in por columna                                   |
| Presupuesto SCSS `fleet-table`  | Warning de budget                                           | Aceptable; compactar en refinamiento                 |
| Vehículos/Flotas inactivar      | Siguen primary (no warning) hasta su auditoría              | Alcance Clientes                                     |

## Hallazgos auditoría → estado

| ID    | Estado                                                  |
| ----- | ------------------------------------------------------- |
| CL-R1 | Solucionado                                             |
| CL-C1 | Solucionado (Clientes)                                  |
| CL-F1 | Solucionado                                             |
| CL-M1 | Solucionado (warning, no danger)                        |
| CL-T1 | Solucionado                                             |
| CL-T2 | Solucionado (Clientes)                                  |
| CL-L1 | Pendiente / fuera de lote (compactar filtros)           |
| CL-D1 | Pendiente (densidad fila) — no autorizado en decisiones |
| CL-L2 | Pendiente (pulido contador)                             |
| CL-V1 | Solucionado (`.col-num` right-align en `fleet-table`)   |
| CL-T3 | Pendiente (Manrope H1) — no pedido                      |
| CL-S1 | N/A operativo                                           |
