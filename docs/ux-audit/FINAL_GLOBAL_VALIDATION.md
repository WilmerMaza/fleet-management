# KONTI — Validación integral FASE 2 (desktop)

> **Fecha:** 2026-12-05 · **Viewport:** 1440×900  
> **Plan:** [MASTER_CORRECTION_PLAN.md](./MASTER_CORRECTION_PLAN.md) · **Backlog:** [MASTER_CORRECTION_BACKLOG.md](./MASTER_CORRECTION_BACKLOG.md)

## Resultado

FASE 2 ejecutada según el plan aprobado. Hallazgos P0–P2 del informe global corregidos en código. Validación Chrome de humo en inventario (INV-L1), Flotas (tone warning) y Mantenimiento (labels). Build development OK. Tests enfocados de flotas / mantenimiento / wizard: 19/19 PASS.

## Checklist por tarea

| ID                    | Resultado         | Evidencia / notas                                                                                                |
| --------------------- | ----------------- | ---------------------------------------------------------------------------------------------------------------- |
| TASK-001 INV-L1       | DONE              | Entrada desde ficha → `/app/inventory/entry?productId=prod-001` con producto precargado                          |
| TASK-002 FL-M1        | DONE              | `data-tone=warning`, CTA `rgb(138, 83, 0)`, icono · `evidence/global/fleets/03-inactivar-warning-after-1440.png` |
| TASK-003 GX-04        | DONE              | Discard/cancel/delete callers → `tone: 'danger'`; users inactivar → `warning`                                    |
| TASK-004 GX-02        | DONE              | `@include fleet-section-title` en forms/settings afectados                                                       |
| TASK-005 MA-C1        | DONE              | Listado muestra «Cambio de aceite»; sin `CAMBIO_ACEITE` · `evidence/global/maintenance/02-labels-after-1440.png` |
| TASK-006 FL-F1        | DONE              | Form + assign: Material / `fleet-search-select`                                                                  |
| TASK-007 OR-F1        | DONE              | Wizard + product-lines Material                                                                                  |
| TASK-008 SA-F1        | DONE              | Nueva venta + filtros extra Material                                                                             |
| TASK-009 INV residual | DONE              | Titles settings/receipt/categories/brands                                                                        |
| TASK-010 AD-F1        | DONE              | Users/Roles campos Material (matriz checkboxes OK)                                                               |
| TASK-011 Shell        | NOT_APPLICABLE    | Sin P1/P2 nuevo                                                                                                  |
| TASK-012 Plataforma   | DONE (código)     | Titles + discard `tone`; Chrome SUPER_ADMIN no re-muestreado en este pase                                        |
| TASK-013 VE-F1        | REQUIRES_DECISION | Sticky actions vehículos vs clientes                                                                             |
| TASK-014/015          | NOT_APPLICABLE    | Placeholders / copy menor                                                                                        |
| TASK-016              | DONE              | Este documento                                                                                                   |

## Build / tests

- `ng build --configuration=development` — OK
- `ng test` (fleet-form, fleet-detail, maintenance, order-wizard) — 19 passed
- Warnings sandbox `EACCES` al terminar workers Vitest — no afectan resultado

## No tocado (por contrato)

- Responsive
- Backend / API
- Clientes (PASS)
- Vehículos salvo helper compartido `serviceTypeDisplayName`
- Placeholders MVP2/3

## Pendiente explícito

- **VE-F1** sticky form — decisión de producto
- Re-sample Chrome SUPER_ADMIN (empresas) cuando haya sesión en el entorno
