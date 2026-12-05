# Auditoría UX/UI — KONTI

Auditorías visuales y de usabilidad (**desktop 1440×900** salvo que se indique lo contrario). Diagnóstico primero; correcciones solo con autorización.

Portal cliente / hoja de vida (técnico + UX, no rediseño): [`../audits/customer-portal/VEHICLE_LIFE_AUDIT.md`](../audits/customer-portal/VEHICLE_LIFE_AUDIT.md).

## Auditoría global (FASE 1 — 2026-12-05)

| Documento                                                      | Rol                               | Estado                 |
| -------------------------------------------------------------- | --------------------------------- | ---------------------- |
| [GLOBAL_INVENTORY.md](./GLOBAL_INVENTORY.md)                   | Inventario de pantallas / límites | Completo               |
| [GLOBAL_AUDIT_REPORT.md](./GLOBAL_AUDIT_REPORT.md)             | Hallazgos P0–P3 + transversales   | Completo               |
| [MASTER_CORRECTION_PLAN.md](./MASTER_CORRECTION_PLAN.md)       | Contrato FASE 2 (orden / deps)    | **EXECUTED**           |
| [MASTER_CORRECTION_BACKLOG.md](./MASTER_CORRECTION_BACKLOG.md) | Tareas TASK-001…016               | Hecho (VE-F1 decisión) |
| [FINAL_GLOBAL_VALIDATION.md](./FINAL_GLOBAL_VALIDATION.md)     | Cierre FASE 2                     | Completo               |

Evidencias globales: [`evidence/global/`](./evidence/global/).

## Por módulo (histórico)

| Módulo      | Documento                                                                                                                                                                                                                               | Estado                                                |
| ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| Clientes    | [CLIENTES_AUDIT.md](./CLIENTES_AUDIT.md) · [CLIENTES_IMPLEMENTATION.md](./CLIENTES_IMPLEMENTATION.md) · [CLIENTES_DESKTOP_FOLLOWUP.md](./CLIENTES_DESKTOP_FOLLOWUP.md) · [DIALOGOS_CLIENTES_DESKTOP.md](./DIALOGOS_CLIENTES_DESKTOP.md) | **Cerrado** (desktop PASS)                            |
| Vehículos   | [VEHICULOS_AUDIT.md](./VEHICULOS_AUDIT.md) · [VEHICULOS_IMPLEMENTATION.md](./VEHICULOS_IMPLEMENTATION.md)                                                                                                                               | **Lotes A–D hechos** — pendiente aprobación de cierre |
| Diálogos DS | [DIALOGOS_DIAGNOSTICO.md](./DIALOGOS_DIAGNOSTICO.md) · `design-system/components/DIALOGS.md`                                                                                                                                            | **Vigente** (criterio canónico)                       |

Evidencias por módulo: `docs/ux-audit/evidence/<modulo>/`.

Referencias: `design-system/MASTER.md`, `design-system/components/DIALOGS.md`, `docs/DESIGN_PLAYBOOK.md`.
