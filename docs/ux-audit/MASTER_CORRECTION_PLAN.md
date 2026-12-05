# KONTI — Plan maestro de correcciones UX (FASE 2)

> **Estado del plan:** EXECUTED (FASE 2 cerrada 2026-12-05). Validación: [FINAL_GLOBAL_VALIDATION.md](./FINAL_GLOBAL_VALIDATION.md).  
> **Fuente de hallazgos:** [GLOBAL_AUDIT_REPORT.md](./GLOBAL_AUDIT_REPORT.md)  
> **Backlog ejecutable:** [MASTER_CORRECTION_BACKLOG.md](./MASTER_CORRECTION_BACKLOG.md)  
> **Viewport FASE 2:** 1440×900 únicamente.

---

## 1. Objetivo

Elevar consistencia visual y semántica de KONTI desktop alineando callers y features al Design System ya vigente (Dialog DS, tipografía, formularios Material), corrigiendo el P0 de navegación de inventario, **sin rediseño** ni cambios de backend/API.

## 2. Alcance

**Incluye:** hallazgos P0–P2 del informe global + hygiene Dialog `tone` + labels mantenimiento + adopción `fleet-section-title` + migración Material por módulos listados.

**Excluye:** responsive; backend; contratos; Clientes (PASS); Vehículos salvo VE-F1 decisión; placeholders stub; rediseño Dashboard/Plan/hoja de vida.

## 3. Inventario de módulos (orden FASE 2)

Ver [GLOBAL_INVENTORY.md](./GLOBAL_INVENTORY.md).

## 4. Hallazgos aprobables (IDs)

| ID                                    | Prioridad | Estado plan                                   |
| ------------------------------------- | --------- | --------------------------------------------- |
| INV-L1                                | P0        | DONE                                          |
| GX-01 / FL-M1                         | P1        | DONE                                          |
| GX-02 / FL-T1 / INV-T1                | P1        | DONE                                          |
| GX-03 / FL-F1 / OR-F1 / SA-F1 / AD-F1 | P1        | DONE                                          |
| MA-C1                                 | P1        | DONE                                          |
| GX-04                                 | P2        | DONE                                          |
| VE-F1                                 | P3        | REQUIRES_DECISION                             |
| VE-TYPE / DA-P1 / PL-*                | P3        | NOT_APPLICABLE                                |
| Plataforma titles/dialogs             | P2        | DONE (Chrome SUPER_ADMIN pendiente re-sample) |

## 5. Correcciones transversales (primera)

1. **TX-INV-L1** — Fix `routerLink` + queryParams inventario (y auditar `vehicleNewPath` callers).
2. **TX-GX-01** — Migrar inactivar Flotas a `tone: 'warning'`; passer `danger`→`tone` en callers feature (GX-04).
3. **TX-GX-02** — Adoptar `fleet-section-title` en SCSS de forms afectados (sin mixin nuevo).
4. **TX-MA-C1** — Labels humanas mantenimiento (reutilizar `serviceTypeDisplayName` / catálogo).

GX-03 (Material) **no** es un único PR global: se ejecuta **por módulo** después de TX tipografía/diálogos.

## 6. Orden de ejecución

```text
0. Transversal P0 INV-L1
1. Transversal Dialog tone (GX-01 + GX-04 callers)
2. Transversal tipografía section (GX-02)
3. Mantenimiento MA-C1
4. Flotas (FL-M1 residual + FL-T1 + FL-F1 Material)
5. Órdenes (OR-F1 Material + sample complete dialog)
6. Ventas (SA-F1)
7. Inventario residual (INV-T1 si queda; settings titles; sample categories)
8. Usuarios / Roles (AD-F1)
9. Dashboard / Plan / Cuenta / Shell (solo si P2 nuevo)
10. Plataforma SUPER_ADMIN (validar + titles/dialogs)
11. Placeholders — solo si P0/P1
12. Validación integral → FINAL_GLOBAL_VALIDATION.md
```

Clientes: omitido. Vehículos: solo VE-F1 si se aprueba decisión.

## 7. Dependencias

```mermaid
flowchart TD
  invL1[INV-L1 routerLink]
  gx01[GX-01 Dialog tone]
  gx02[GX-02 section title]
  maC1[MA-C1 labels]
  flotas[Flotas Material FL-F1]
  ordenes[Ordenes Material]
  ventas[Ventas Material]
  invRest[Inventario residual]
  admin[Users Roles Material]
  final[Validacion integral]
  invL1 --> final
  gx01 --> flotas
  gx02 --> flotas
  gx02 --> invRest
  maC1 --> final
  flotas --> ordenes
  ordenes --> ventas
  ventas --> invRest
  invRest --> admin
  admin --> final
```

## 8. Correcciones por módulo (resumen)

| Módulo      | Tareas                             | Estado            |
| ----------- | ---------------------------------- | ----------------- |
| Transversal | INV-L1, GX-01, GX-02, GX-04, MA-C1 | DONE              |
| Flotas      | FL-F1 (+ verify M1/T1)             | DONE              |
| Órdenes     | OR-F1                              | DONE              |
| Ventas      | SA-F1                              | DONE              |
| Inventario  | INV-T1 / settings titles           | DONE              |
| Admin       | AD-F1                              | DONE              |
| Plataforma  | PF-T1 / PF-D1                      | DONE              |
| Vehículos   | VE-F1                              | REQUIRES_DECISION |

Detalle y criterios: backlog.

## 9. Criterios de aceptación globales

- Toda tarea `DONE` tiene evidencia after en `evidence/global/` o subcarpeta del módulo.
- Diálogos inactivar = warning; descarte/cancel destructivo = danger; save result = success explícito donde aplique.
- Section titles CRUD = 18/600 vía mixin.
- Forms del lote usan Material `.fleet-field` (salvo checkboxes/radios justificados).
- Mantenimiento sin códigos snake_case en columna Servicio.
- INV-L1: atajos stock funcionan.
- `ng test` relevante + `ng build` OK; documentar warnings presupuesto.
- Sin cambios backend/API.

## 10. Estrategia de validación

Por módulo: tests unitarios del dominio tocado → build → Chrome 1440 → before/after → actualizar estados en backlog y plan → siguiente.

Al final: recorrido completo + `FINAL_GLOBAL_VALIDATION.md`.

## 11. Riesgos

- GX-03 amplio: riesgo de scope creep → lotes estrictos por módulo.
- Specs legacy (p. ej. vehicle-form native select) pueden fallar al migrar — actualizar harness en el mismo lote.
- SUPER_ADMIN requiere sesión aparte.

## 12. Pendientes y exclusiones

| Ítem           | Tratamiento                                                                  |
| -------------- | ---------------------------------------------------------------------------- |
| VE-F1 sticky   | REQUIRES_DECISION                                                            |
| Responsive     | Excluido                                                                     |
| Backend        | Excluido                                                                     |
| Placeholders   | NOT_APPLICABLE salvo rotura shell                                            |
| Ventas detalle | LIMITADO en FASE 1 (listado vacío mock) — validar en FASE 2 tras crear venta |

## 13. Estados de tarea (contrato)

`PENDING` · `IN_PROGRESS` · `BLOCKED` · `DONE` · `REQUIRES_DECISION` · `NOT_APPLICABLE`

---

**FASE 2 ejecutada tras aprobación explícita (2026-12-05).**
