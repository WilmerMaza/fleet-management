# Vehículos — Registro de implementación UX (2026-12-05)

Correcciones autorizadas tras `VEHICULOS_AUDIT.md` (PASS WITH ISSUES). Viewport **1440×900** únicamente. Sin rediseño; alineación Dialog DS + tipografía + copy.

## Lotes aplicados

| Lote | Ítems                                    | Estado |
| ---- | ---------------------------------------- | ------ |
| A    | VE-M1 inactivar `tone: 'warning'`        | Hecho  |
| B    | VE-T1 `fleet-section-title` 18/600       | Hecho  |
| C    | VE-C1 etiquetas humanas de mantenimiento | Hecho  |
| D    | VE-A1 API `tone` + VE-L1 sufijo `km`     | Hecho  |

**Fuera de alcance (explícito):** VE-F1 sticky form actions · responsive · Flotas · backend/contratos.

## Decisiones / archivos

### VE-M1 — Inactivar Warning

- `vehicle-actions.service.ts`: `tone: 'warning'` (sin `danger: false`).
- **Verificado Chrome:** `data-tone=warning`, icono `warning`, CTA bg `rgb(138, 83, 0)` — paridad Clientes.

### VE-T1 — Títulos de sección

- `vehicle-form.scss`: `@include fleet-section-title` (sin mixin nuevo).
- **Verificado:** Asignación / Descripción / Lectura → `18px` / `600`.

### VE-C1 — Etiquetas de mantenimiento

- UI: `serviceTypeDisplayName` + catálogo `SERVICE_CATALOG_REPOSITORY` en hoja de vida (KPI, próximo, lista).
- Mock historial: título de mantenimiento usa `serviceTypes.name` (sin cambiar contratos).
- **Verificado:** sin `CAMBIO_ACEITE` en DOM; copy «Cambio de aceite».

### VE-A1 — API diálogos

- `VEHICLE_DISCARD_CONFIRM.tone: 'danger'`.
- `VEHICLE_SAVE_RESULT.*.tone: 'success'`.
- Spec confirm: assert sobre `.fleet-confirm[data-tone]` (host no lleva el attr).

### VE-L1 — Kilometraje listado

- `vehicles-list.constants.ts`: `… km` con `col-num` / tabular existente.
- **Verificado:** `85.430 km` alineado a la derecha.

## Evidencias

| Antes (diagnóstico)                   | Después                                     |
| ------------------------------------- | ------------------------------------------- |
| `01-listado-1440.png`                 | `after-01-listado-km-1440.png`              |
| `02-modal-inactivar-primary-1440.png` | `after-02-modal-inactivar-warning-1440.png` |
| `03-alta-form-1440.png`               | `after-03-alta-section-titles-1440.png`     |
| `04-modal-descartar-1440.png`         | `after-04-modal-descartar-danger-1440.png`  |
| —                                     | `after-05-modal-save-success-1440.png`      |
| `05-hoja-vida-1440.png`               | `after-06-hoja-vida-labels-1440.png`        |

Ruta: `docs/ux-audit/evidence/vehiculos/`.

## Pruebas

```text
ng test --watch=false
  --include='src/app/features/vehicles/**/*.spec.ts'
  --include='src/app/shared/dialogs/**/*.spec.ts'
→ 6 archivos OK (life, actions, list, dialogs confirm/result, utils)
→ vehicle-form.page.spec: 4 fallos PREEXISTENTES (busca <select #vehicle-customer>;
   el form usa fleet-search-select; placa DIR-TY por fleetPlate) — no introducidos por este lote

ng build → OK
  warnings presupuesto (preexistentes / no del lote):
  - initial bundle 520 kB > 500 kB
  - admin-shell / login / fleet-table / vehicle-life.scss > 4 kB
```

Añadidos: test `changeStatus` → `tone: 'warning'`; assert etiquetas catálogo en hoja de vida.

## Hallazgos auditoría → estado

| ID    | Estado                       |
| ----- | ---------------------------- |
| VE-M1 | Solucionado                  |
| VE-T1 | Solucionado                  |
| VE-C1 | Solucionado                  |
| VE-A1 | Solucionado                  |
| VE-L1 | Solucionado                  |
| VE-F1 | Pendiente / fuera de alcance |

## Regresiones / warnings

| Área                                    | Nota                                                                            |
| --------------------------------------- | ------------------------------------------------------------------------------- |
| Diálogos compartidos                    | Sin regresión visual; CTA warning/danger/success OK                             |
| `vehicle-form.page.spec`                | Deuda: actualizar harness a Material / search-select                            |
| Tipo vehículo `SEDAN` en identificación | Código de catálogo de vehículo (no VE-C1); pendiente si se audita copy de ficha |

## Gate

**PASS** en lotes A–D desktop 1440. Esperar aprobación formal antes de Flotas u otro módulo.
