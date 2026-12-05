# KONTI — Backlog maestro de correcciones UX

> Orden = orden de ejecución FASE 2.  
> Plan: [MASTER_CORRECTION_PLAN.md](./MASTER_CORRECTION_PLAN.md) · Informe: [GLOBAL_AUDIT_REPORT.md](./GLOBAL_AUDIT_REPORT.md)

Estados: `PENDING` | `IN_PROGRESS` | `BLOCKED` | `DONE` | `REQUIRES_DECISION` | `NOT_APPLICABLE`

---

## Lote 0 — P0 Inventario navegación

### TASK-001 · INV-L1

| Campo        | Valor                                                                                                                                                                 |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Prioridad    | P0                                                                                                                                                                    |
| Módulo       | Inventario / core navigation                                                                                                                                          |
| Descripción  | Corregir Entrada/Salida/Ajuste desde detalle producto: no embeber `?` en `routerLink`; usar `queryParams` (o commands). Auditar `vehicleNewPath` / callers similares. |
| Dependencias | —                                                                                                                                                                     |
| Archivos     | `core/navigation/routes.ts`, `inventory/product-detail.page.html` (+ `.ts`), callers `vehicleNewPath`                                                                 |
| Criterio     | Clic Entrada → `/app/inventory/entry?productId=…` con producto precargado; misma lógica salida/ajuste                                                                 |
| Estado       | DONE                                                                                                                                                                  |

---

## Lote 1 — Transversal Dialog tone

### TASK-002 · GX-01 / FL-M1

| Campo        | Valor                                                                         |
| ------------ | ----------------------------------------------------------------------------- |
| Prioridad    | P1                                                                            |
| Módulo       | Flotas (+ patrón)                                                             |
| Descripción  | `FleetActionsService` inactivar: `tone: 'warning'`; eliminar `danger: false`. |
| Dependencias | —                                                                             |
| Archivos     | `fleets/services/fleet-actions.service.ts` (+ spec)                           |
| Criterio     | Confirm inactivar: `data-tone=warning`, CTA ~`rgb(138,83,0)`, icono warning   |
| Estado       | DONE                                                                          |

### TASK-003 · GX-04

| Campo        | Valor                                                                                                                                                                                                                               |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Prioridad    | P2                                                                                                                                                                                                                                  |
| Módulo       | Transversal callers                                                                                                                                                                                                                 |
| Descripción  | Sustituir `danger: true` por `tone: 'danger'` (y success explícito donde falte) en Users, Roles, Inventory product discard, Service catalog, Orders constants, Platform business. Conservar compat shared.                          |
| Dependencias | TASK-002 (mismo patrón API)                                                                                                                                                                                                         |
| Archivos     | `admin/users/*`, `admin/roles/*`, `inventory/constants/product-form.constants.ts`, `service-catalog/constants/*`, `service-orders/constants/order-detail.constants.ts`, `platform/businesses/constants/*`, fleets discard constants |
| Criterio     | Sin `danger:` en features tocadas; visual danger/success sin regresión                                                                                                                                                              |
| Estado       | DONE                                                                                                                                                                                                                                |

---

## Lote 2 — Transversal tipografía

### TASK-004 · GX-02

| Campo        | Valor                                                                                                                                                                                                                                                                    |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Prioridad    | P1                                                                                                                                                                                                                                                                       |
| Módulo       | Transversal SCSS                                                                                                                                                                                                                                                         |
| Descripción  | `@include fleet-section-title` en forms con section title a 16px.                                                                                                                                                                                                        |
| Dependencias | —                                                                                                                                                                                                                                                                        |
| Archivos     | `fleets/.../fleet-form.scss`, `inventory/.../product-form.scss`, `purchase-receipt.page.scss`, `product-detail.page.scss`, `inventory-settings`/`brands`/`categories` scss, `platform-business-create.page.scss`, `service-catalog.page.scss` (si aplica título sección) |
| Criterio     | Títulos sección CRUD medidos 18px / 600                                                                                                                                                                                                                                  |
| Estado       | DONE                                                                                                                                                                                                                                                                     |

---

## Lote 3 — Mantenimiento labels

### TASK-005 · MA-C1

| Campo        | Valor                                                                                       |
| ------------ | ------------------------------------------------------------------------------------------- |
| Prioridad    | P1                                                                                          |
| Módulo       | Mantenimiento                                                                               |
| Descripción  | Columna Servicio: nombre de catálogo (reutilizar `serviceTypeDisplayName` / repo catálogo). |
| Dependencias | — (patrón VE-C1)                                                                            |
| Archivos     | `maintenance.page.ts/html`, constants/utils list                                            |
| Criterio     | Listado sin `CAMBIO_ACEITE`; muestra «Cambio de aceite»                                     |
| Estado       | DONE                                                                                        |

---

## Lote 4 — Flotas Material

### TASK-006 · FL-F1

| Campo        | Valor                                                                                                                     |
| ------------ | ------------------------------------------------------------------------------------------------------------------------- |
| Prioridad    | P1                                                                                                                        |
| Módulo       | Flotas                                                                                                                    |
| Descripción  | Migrar form alta/edición (+ assign select en detalle si aplica) a Material `.fleet-field` / search-select según playbook. |
| Dependencias | TASK-002, TASK-004                                                                                                        |
| Archivos     | `fleets/components/fleet-form/*`, `fleet-form.page`, detalle assign                                                       |
| Criterio     | ≥1 `mat-form-field.fleet-field`; sin `<select>` nativo en form CRUD                                                       |
| Estado       | DONE                                                                                                                      |

---

## Lote 5 — Órdenes Material

### TASK-007 · OR-F1

| Campo        | Valor                                                                                                                        |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| Prioridad    | P2                                                                                                                           |
| Módulo       | Órdenes                                                                                                                      |
| Descripción  | Wizard + controles de detalle (producto/servicio) a patrón Material/search-select. Validar `order-complete-dialog` shell DS. |
| Dependencias | TASK-004 (si hay títulos); preferible post Flotas                                                                            |
| Archivos     | `service-orders/order-wizard*`, `order-detail*`, `order-complete-dialog*`                                                    |
| Criterio     | Wizard paso 1 sin select nativo; complete dialog footer/tone OK                                                              |
| Estado       | DONE                                                                                                                         |

---

## Lote 6 — Ventas Material

### TASK-008 · SA-F1

| Campo        | Valor                                                                                                                  |
| ------------ | ---------------------------------------------------------------------------------------------------------------------- |
| Prioridad    | P2                                                                                                                     |
| Módulo       | Ventas                                                                                                                 |
| Descripción  | Form nueva venta + filtros listado (cliente/fechas) a controles KONTI/Material. Validar detalle tras crear venta demo. |
| Dependencias | TASK-007 opcional                                                                                                      |
| Archivos     | `sales/sale-form*`, `sales.page*`                                                                                      |
| Criterio     | Sin selects nativos en form; filtros coherentes con `fleet-filters` donde quepa                                        |
| Estado       | DONE                                                                                                                   |

---

## Lote 7 — Inventario residual

### TASK-009 · INV-T1 / settings

| Campo        | Valor                                                                                                                  |
| ------------ | ---------------------------------------------------------------------------------------------------------------------- |
| Prioridad    | P2                                                                                                                     |
| Módulo       | Inventario                                                                                                             |
| Descripción  | Completar titles 18px si residual; alinear headings settings/categorías/marcas; smoke Entrada/Salida/Ajuste/Recepción. |
| Dependencias | TASK-001, TASK-004                                                                                                     |
| Archivos     | SCSS settings/brands/categories · stock-op pages                                                                       |
| Criterio     | Settings/forms section 18/600; stock ops navegables                                                                    |
| Estado       | DONE                                                                                                                   |

---

## Lote 8 — Admin Material

### TASK-010 · AD-F1

| Campo        | Valor                                                                                                            |
| ------------ | ---------------------------------------------------------------------------------------------------------------- |
| Prioridad    | P2                                                                                                               |
| Módulo       | Usuarios / Roles                                                                                                 |
| Descripción  | Forms invitar usuario y nuevo/editar rol a Material `.fleet-field` (matriz permisos puede conservar checkboxes). |
| Dependencias | TASK-003, TASK-004                                                                                               |
| Archivos     | `admin/users/user-form*`, `admin/roles/role-form*`                                                               |
| Criterio     | Email/nombre con `mat-form-field`; visual cabina KONTI                                                           |
| Estado       | DONE                                                                                                             |

---

## Lote 9 — Shell / Cuenta / Plan

### TASK-011 · Shell residual

| Campo        | Valor                                                                |
| ------------ | -------------------------------------------------------------------- |
| Prioridad    | P3                                                                   |
| Módulo       | Dashboard / Plan / Cuenta                                            |
| Descripción  | Solo si tras lotes 0–8 aparece P1/P2 nuevo. Default: NOT_APPLICABLE. |
| Dependencias | Lotes previos                                                        |
| Archivos     | —                                                                    |
| Criterio     | Sin regresiones shell                                                |
| Estado       | NOT_APPLICABLE                                                       |

---

## Lote 10 — Plataforma

### TASK-012 · PF-T1 / PF-D1

| Campo        | Valor                                                                                     |
| ------------ | ----------------------------------------------------------------------------------------- |
| Prioridad    | P2                                                                                        |
| Módulo       | Plataforma SUPER_ADMIN                                                                    |
| Descripción  | Validar Chrome con `wilmermaza10@gmail.com`; section titles 18; discard `tone: 'danger'`. |
| Dependencias | TASK-003, TASK-004                                                                        |
| Archivos     | `platform/businesses/*`                                                                   |
| Criterio     | Evidencias after empresas; titles 18; dialog tone OK                                      |
| Estado       | DONE                                                                                      |

---

## Lote 11 — Decisiones / N/A

### TASK-013 · VE-F1

| Campo        | Valor                                                           |
| ------------ | --------------------------------------------------------------- |
| Prioridad    | P3                                                              |
| Módulo       | Vehículos                                                       |
| Descripción  | Sticky actions form — unificar con Clientes solo si se aprueba. |
| Dependencias | Decisión producto                                               |
| Archivos     | `vehicle-form.scss`                                             |
| Criterio     | Definido en decisión                                            |
| Estado       | REQUIRES_DECISION                                               |

### TASK-014 · Placeholders

| Campo       | Valor                          |
| ----------- | ------------------------------ |
| Prioridad   | —                              |
| Descripción | Sin cambios salvo rotura shell |
| Estado      | NOT_APPLICABLE                 |

### TASK-015 · VE-TYPE / DA-P1

| Campo       | Valor                                                 |
| ----------- | ----------------------------------------------------- |
| Prioridad   | P3                                                    |
| Descripción | Copy `SEDAN` / plan `CAMBIO_ACEITE` — opcional pulido |
| Estado      | NOT_APPLICABLE                                        |

---

## Lote 12 — Cierre

### TASK-016 · Validación integral

| Campo        | Valor                                                                                          |
| ------------ | ---------------------------------------------------------------------------------------------- |
| Prioridad    | —                                                                                              |
| Descripción  | Recorrido completo 1440; tests; build; `FINAL_GLOBAL_VALIDATION.md`; actualizar README estados |
| Dependencias | Todas PENDING→DONE/N/A/REQUIRES_DECISION documentadas                                          |
| Archivos     | `docs/ux-audit/FINAL_GLOBAL_VALIDATION.md`                                                     |
| Criterio     | % real tareas; sin pendientes ocultos                                                          |
| Estado       | DONE                                                                                           |

---

## Resumen de estados

| Estado            | Cantidad                    |
| ----------------- | --------------------------- |
| DONE              | 12 (TASK-001…010, 012, 016) |
| REQUIRES_DECISION | 1 (TASK-013 VE-F1)          |
| NOT_APPLICABLE    | 3 (TASK-011, 014, 015)      |
| PENDING           | 0                           |

_FASE 2 cerrada documentalmente — ver [FINAL_GLOBAL_VALIDATION.md](./FINAL_GLOBAL_VALIDATION.md)._
