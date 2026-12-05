# KONTI — Inventario global de pantallas (auditoría UX desktop)

> **Fase:** 1 — Auditoría (sin correcciones de producto).  
> **Fecha:** 2026-12-05 · **Viewport:** 1440×900  
> **Demo tenant:** `admin@fleet.local` / `demo123`  
> **Fuente de rutas:** `src/app/app.routes.ts` · `APP_ROUTES` · `NAVIGATION_CONFIG`

Estados de inspección: `INSPECTED` · `BASELINE` (auditoría previa vigente) · `LIGHT` (placeholder) · `LIMITED` · `PENDING`.

---

## 1. Resumen de módulos

| #   | Módulo        | Nav          | Pantallas                                   | Estado    |
| --- | ------------- | ------------ | ------------------------------------------- | --------- |
| 0   | Auth / Shell  | —            | Login, AdminShell                           | INSPECTED |
| 1   | Dashboard     | Inicio       | Dashboard                                   | INSPECTED |
| 2   | Plan          | (fuera menú) | Plan producto                               | INSPECTED |
| 3   | Cuenta        | menú usuario | Perfil, Seguridad, Notificaciones           | INSPECTED |
| 4   | Clientes      | Operación    | Listado, detalle, alta, edición             | BASELINE  |
| 5   | Vehículos     | Operación    | Listado, hoja vida, alta, edición           | BASELINE  |
| 6   | Flotas        | Operación    | Listado, detalle, alta, edición             | INSPECTED |
| 7   | Órdenes       | Operación    | Listado, wizard, detalle                    | INSPECTED |
| 8   | Ventas        | Operación    | Listado, nueva, detalle                     | INSPECTED |
| 9   | Servicios     | Operación    | Catálogo, sugerencias                       | INSPECTED |
| 10  | Mantenimiento | Operación    | Listado/plan                                | INSPECTED |
| 11  | Inventario    | Inventario   | Listado, CRUD producto, stock ops, settings | INSPECTED |
| 12  | Usuarios      | Admin        | Listado, alta, edición                      | INSPECTED |
| 13  | Roles         | Admin        | Listado, alta, edición                      | INSPECTED |
| 14  | Placeholders  | Upcoming     | Docs, Notif route, Reportes, Portales       | LIGHT     |
| 15  | Plataforma    | SUPER_ADMIN  | Empresas, Estrategia                        | LIMITED   |

---

## 2. Inventario detallado

### 0 — Auth / Shell

| Pantalla               | Ruta             | Estado    | Evidencia                                 |
| ---------------------- | ---------------- | --------- | ----------------------------------------- |
| Login                  | `/auth/login`    | INSPECTED | `evidence/global/shell/01-login-1440.png` |
| Shell sidenav + topbar | (todas `/app/*`) | INSPECTED | capturas de módulos                       |

### 1 — Dashboard

| Pantalla | Ruta             | Estado    | Evidencia                                         |
| -------- | ---------------- | --------- | ------------------------------------------------- |
| Inicio   | `/app/dashboard` | INSPECTED | `evidence/global/dashboard/01-dashboard-1440.png` |

### 2 — Plan

| Pantalla          | Ruta        | Estado    | Evidencia                                    |
| ----------------- | ----------- | --------- | -------------------------------------------- |
| Plan del producto | `/app/plan` | INSPECTED | `evidence/global/dashboard/02-plan-1440.png` |

### 3 — Cuenta

| Pantalla              | Ruta                         | Estado    | Evidencia                                   |
| --------------------- | ---------------------------- | --------- | ------------------------------------------- |
| Mi perfil             | `/app/cuenta/perfil`         | INSPECTED | `evidence/global/cuenta/01-perfil-1440.png` |
| Seguridad             | `/app/cuenta/seguridad`      | INSPECTED | —                                           |
| Notificaciones cuenta | `/app/cuenta/notificaciones` | INSPECTED | —                                           |

### 4 — Clientes (baseline)

| Pantalla       | Ruta                 | Estado   | Nota                     |
| -------------- | -------------------- | -------- | ------------------------ |
| Listado        | `/app/customers`     | BASELINE | `CLIENTES_*` PASS        |
| Detalle        | `/app/customers/:id` | BASELINE |                          |
| Alta / Edición | `/new` · `/:id/edit` | BASELINE | Dialog DS warning/danger |

### 5 — Vehículos (baseline)

| Pantalla       | Ruta                 | Estado   | Nota                           |
| -------------- | -------------------- | -------- | ------------------------------ |
| Listado        | `/app/vehicles`      | BASELINE | Lotes A–D 2026-12-05           |
| Hoja de vida   | `/app/vehicles/:id`  | BASELINE |                                |
| Alta / Edición | `/new` · `/:id/edit` | BASELINE | VE-F1 sticky = deuda explícita |

### 6 — Flotas

| Pantalla | Ruta                   | Estado    | Evidencia                                    |
| -------- | ---------------------- | --------- | -------------------------------------------- |
| Listado  | `/app/fleets`          | INSPECTED | `evidence/global/fleets/01-listado-1440.png` |
| Detalle  | `/app/fleets/:id`      | INSPECTED | `evidence/global/fleets/02-detalle-1440.png` |
| Alta     | `/app/fleets/new`      | INSPECTED | `evidence/global/fleets/03-alta-1440.png`    |
| Edición  | `/app/fleets/:id/edit` | INSPECTED | (mismo form)                                 |

### 7 — Órdenes

| Pantalla     | Ruta              | Estado    | Evidencia                                    |
| ------------ | ----------------- | --------- | -------------------------------------------- |
| Listado      | `/app/orders`     | INSPECTED | `evidence/global/orders/01-listado-1440.png` |
| Wizard nueva | `/app/orders/new` | INSPECTED | `evidence/global/orders/02-wizard-1440.png`  |
| Detalle      | `/app/orders/:id` | INSPECTED | `evidence/global/orders/03-detalle-1440.png` |

### 8 — Ventas

| Pantalla | Ruta             | Estado    | Evidencia                                   |
| -------- | ---------------- | --------- | ------------------------------------------- |
| Listado  | `/app/sales`     | INSPECTED | `evidence/global/sales/01-listado-1440.png` |
| Nueva    | `/app/sales/new` | INSPECTED | `evidence/global/sales/02-nueva-1440.png`   |
| Detalle  | `/app/sales/:id` | INSPECTED | `evidence/global/sales/03-detalle-1440.png` |

### 9 — Servicios

| Pantalla            | Ruta                       | Estado    | Evidencia                                                 |
| ------------------- | -------------------------- | --------- | --------------------------------------------------------- |
| Catálogo            | `/app/service-catalog`     | INSPECTED | `evidence/global/service-catalog/01-listado-1440.png`     |
| Productos sugeridos | `/app/service-catalog/:id` | INSPECTED | `evidence/global/service-catalog/02-sugerencias-1440.png` |

### 10 — Mantenimiento

| Pantalla       | Ruta               | Estado    | Evidencia                                         |
| -------------- | ------------------ | --------- | ------------------------------------------------- |
| Plan / listado | `/app/maintenance` | INSPECTED | `evidence/global/maintenance/01-listado-1440.png` |

### 11 — Inventario

| Pantalla                    | Ruta                             | Estado    | Evidencia                                        |
| --------------------------- | -------------------------------- | --------- | ------------------------------------------------ |
| Productos                   | `/app/inventory`                 | INSPECTED | `evidence/global/inventory/01-listado-1440.png`  |
| Nuevo producto              | `/app/inventory/new`             | INSPECTED | `evidence/global/inventory/02-alta-1440.png`     |
| Detalle                     | `/app/inventory/:id`             | INSPECTED | `evidence/global/inventory/03-detalle-1440.png`  |
| Entrada stock               | `/app/inventory/entry`           | INSPECTED | `evidence/global/inventory/04-entrada-1440.png`  |
| Settings hub                | `/app/inventory/settings`        | INSPECTED | `evidence/global/inventory/05-settings-1440.png` |
| Categorías / Marcas         | `…/categories` · `…/brands`      | INSPECTED | sample categorías                                |
| Salida / Ajuste / Recepción | exit · adjust · purchase-receipt | INSPECTED | sample salida (mismo patrón stock-op)            |

### 12–13 — Usuarios / Roles

| Pantalla      | Ruta             | Estado    | Evidencia                                     |
| ------------- | ---------------- | --------- | --------------------------------------------- |
| Usuarios      | `/app/users`     | INSPECTED | `evidence/global/admin/01-users-1440.png`     |
| Nuevo usuario | `/app/users/new` | INSPECTED | `evidence/global/admin/02-user-form-1440.png` |
| Roles         | `/app/roles`     | INSPECTED | `evidence/global/admin/03-roles-1440.png`     |
| Nuevo rol     | `/app/roles/new` | INSPECTED | `evidence/global/admin/04-role-form-1440.png` |

### 14 — Placeholders (upcoming)

| Pantalla             | Ruta                   | Estado | Evidencia                                            |
| -------------------- | ---------------------- | ------ | ---------------------------------------------------- |
| Documentos           | `/app/documents`       | LIGHT  | `evidence/global/placeholders/01-documents-1440.png` |
| Notificaciones (nav) | `/app/notifications`   | LIGHT  | stub MVP2                                            |
| Reportes             | `/app/reports`         | LIGHT  | stub MVP3                                            |
| Portal particular    | `/app/portal-customer` | LIGHT  | stub                                                 |
| Portal empresa       | `/app/portal-fleet`    | LIGHT  | stub                                                 |

### 15 — Plataforma SUPER_ADMIN

| Pantalla                   | Ruta                               | Estado  | Nota                                                                       |
| -------------------------- | ---------------------------------- | ------- | -------------------------------------------------------------------------- |
| Empresas / Nueva / Detalle | `/app/admin/businesses*`           | LIMITED | Requiere sesión `wilmermaza10@gmail.com`; no auditada en vivo en este pase |
| Estrategia                 | `/app/admin/strategy`              | LIMITED | Idem                                                                       |
| Registration requests      | `/app/admin/registration-requests` | LIMITED | Idem                                                                       |

Código revisado offline: form empresas usa `font-size-md` en section titles; discard `danger: true` legado.

---

## 3. Componentes compartidos relevantes

| Componente                                       | Rol              | Notas auditoría                      |
| ------------------------------------------------ | ---------------- | ------------------------------------ |
| `fleet-page-header`                              | H1 página        | Token page-title                     |
| `fleet-table` + `fleet-filters`                  | Listados         | col-num / densidad                   |
| `fleet-confirm` / `fleet-result`                 | Dialog DS        | VIGENTE; callers con `danger` legado |
| `fleet-search-select`                            | Selects búsqueda | Forms Material                       |
| `fleet-empty` / `fleet-error` / `fleet-skeleton` | Estados          |                                      |
| `module-placeholder`                             | Upcoming         | Ligero                               |
| `.fleet-field` + Material                        | Forms            | Estándar formularios-fleet           |

---

## 4. Observaciones generales

- Cabina densa consistente en listados operativos (patrón Clientes/Vehículos).
- Gap principal recurrente: **API de diálogos** (`danger: true/false` vs `tone`) y **títulos de sección a 16px** donde no se adoptó `fleet-section-title`.
- Placeholders no bloquean shell; no priorizar salvo P0/P1 de contenedor.
- Plataforma: deuda tipográfica/dialogos detectada en código; validación visual diferida.

---

## 5. Limitaciones

1. Viewport único 1440×900 (sin responsive).
2. Plataforma SUPER_ADMIN no abierta en Chrome en este pase.
3. No se forzaron todos los estados vacíos/error por pantalla.
4. Clientes/Vehículos no re-auditados pixel a pixel; se confía en baseline 2026-12-05.
5. Notificaciones del **banner** (`/app/notifications` stub) ≠ página cuenta notificaciones.

---

_Inventario vivo de FASE 1. Actualizar si aparecen rutas nuevas antes de FASE 2._
