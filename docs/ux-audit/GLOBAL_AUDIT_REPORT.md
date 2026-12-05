# KONTI — Informe global de auditoría UX/UI (desktop)

> **Fase:** 1 — Solo diagnóstico (sin correcciones de producto).  
> **Fecha:** 2026-12-05 · **Viewport:** 1440×900  
> **Método:** Chrome MCP (SPA) + estilos calculados + revisión de callers Dialog DS / tipografía  
> **Inventario:** [GLOBAL_INVENTORY.md](./GLOBAL_INVENTORY.md)  
> **Plan de ejecución:** [MASTER_CORRECTION_PLAN.md](./MASTER_CORRECTION_PLAN.md)

---

## 1. Resumen ejecutivo

KONTI desktop presenta un shell y listados operativos **maduros** (H1 28/700, `fleet-table`/`fleet-filters`, Dialog DS vigente). Clientes y Vehículos ya alineados al estándar (baseline 2026-12-05).

Los gaps de producto se concentran en:

1. **Semántica de confirmación incompleta** fuera de Clientes/Vehículos (Flotas inactivar = primary).
2. **Tipografía de sección 16px** en formularios que aún no usan `fleet-section-title` (18/600).
3. **Formularios nativos** (select/input HTML) en Flotas, Órdenes, Ventas, Usuarios, Roles vs patrón Material `.fleet-field` de Clientes/Vehículos/Inventario producto.
4. **Códigos técnicos** `CAMBIO_ACEITE` en listado de Mantenimiento (taller).
5. **P0/P1 funcional-visual:** links Entrada/Salida/Ajuste desde ficha de producto pasan `?` dentro de `routerLink` y **no navegan** (URL percent-encoded).

**Gate FASE 1:** inventario + hallazgos listos. Correcciones **bloqueadas** hasta aprobación del plan maestro.

### Conteos

| Métrica                                    | Valor                                                                 |
| ------------------------------------------ | --------------------------------------------------------------------- |
| Módulos identificados                      | 16 (incl. Auth/Shell, Placeholders, Plataforma)                       |
| Pantallas inspeccionadas (vivo o baseline) | ~45                                                                   |
| Hallazgos P0                               | 1                                                                     |
| Hallazgos P1                               | 4                                                                     |
| Hallazgos P2                               | 8                                                                     |
| Hallazgos P3                               | 4                                                                     |
| Transversales (GX)                         | 4                                                                     |
| N/A / baseline OK                          | Dialog DS shell, Clientes, Vehículos (salvo VE-F1), Placeholders stub |

---

## 2. Hallazgos por prioridad

### P0 — Crítico

#### INV-L1 — Links stock ops desde detalle de producto rotos

| Campo     | Valor                                                                                                                                |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Módulo    | Inventario                                                                                                                           |
| Pantalla  | Detalle producto `/app/inventory/:id`                                                                                                |
| Elemento  | Botones Entrada / Salida / Ajuste                                                                                                    |
| Problema  | `[routerLink]` recibe string con `?productId=…`; el navegador muestra `/inventory/entry%3FproductId%3D…` y **permanece en la ficha** |
| Evidencia | Navegación Chrome 2026-12-05; `inventoryEntryPath()` en `routes.ts` + `product-detail.page.html`                                     |
| Impacto   | Impide el atajo operativo esencial desde la ficha                                                                                    |
| Causa     | Helper construye query en el path; `routerLink` no parsea query embebida                                                             |
| Alcance   | Local (patrón también en `vehicleNewPath` — verificar callers)                                                                       |
| Solución  | `routerLink` + `queryParams` (o `RouterLink` commands); no embedder `?` en el path                                                   |
| Archivos  | `routes.ts` helpers · `product-detail.page.html` · callers similares                                                                 |
| Criterio  | Clic Entrada abre `/app/inventory/entry?productId=prod-001` y precarga producto                                                      |

### P1 — Alto

#### GX-01 — API Dialog: `danger` legado vs `tone` (inactivar Warning)

| Campo     | Valor                                                                                                                         |
| --------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Módulo    | Transversal                                                                                                                   |
| Problema  | Flotas: `danger: false` → `data-tone=primary`, CTA petrol, sin icono warning. Clientes/Vehículos ya `tone: 'warning'`         |
| Evidencia | `evidence/global/fleets/02b-inactivar-primary-1440.png` · medida bg `rgb(15, 91, 91)`                                         |
| Causa     | Callers no migrados a `tone`                                                                                                  |
| Alcance   | Transversal (Flotas; revisar Users/Roles/Inventory/Service-catalog `danger: true` → migrar a `tone: 'danger'` explícito)      |
| Solución  | Inactivar entidades: `tone: 'warning'`. Descarte/cancelar destructivo: `tone: 'danger'`. Deprecar `danger` en callers feature |
| Criterio  | Misma semántica visual que Clientes                                                                                           |

#### GX-02 — Section titles 16px fuera del mixin

| Campo     | Valor                                                                                                                            |
| --------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Problema  | Form section titles a `16px/600` donde no se usa `@include fleet-section-title`                                                  |
| Evidencia | Flotas alta: Identificación 16px · Inventario producto: 4 secciones 16px · código SCSS platform/inventory/fleets/service-catalog |
| Alcance   | Transversal                                                                                                                      |
| Solución  | Sustituir por `fleet-section-title` (18/600); sin mixins nuevos                                                                  |
| Criterio  | Paridad Clientes/Vehículos                                                                                                       |

#### GX-03 — Formularios nativos vs Material `.fleet-field`

| Campo     | Valor                                                                                                                                    |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Problema  | Flotas, Órdenes (wizard + detalle), Ventas, Usuarios, Roles usan `<select>`/`<input>` nativos; Clientes/Vehículos/Producto usan Material |
| Evidencia | `fleets/03-alta` (0 mat-form-field) · `orders/02-wizard` · `sales/02-nueva` · `admin/02-user-form`                                       |
| Impacto   | Inconsistencia de altura, focus, densidad y a11y                                                                                         |
| Alcance   | Transversal (migración módulo a módulo; no big-bang)                                                                                     |
| Solución  | Adoptar patrón `formularios-fleet.mdc` por lote; search-select donde haya catálogos largos                                               |
| Criterio  | Controles Material + labels `.fleet-field-label` en formularios CRUD del lote                                                            |

#### MA-C1 — Códigos `CAMBIO_*` en listado Mantenimiento

| Campo     | Valor                                                                                |
| --------- | ------------------------------------------------------------------------------------ |
| Pantalla  | `/app/maintenance`                                                                   |
| Problema  | Columna Servicio muestra `CAMBIO_ACEITE` (taller)                                    |
| Evidencia | `evidence/global/maintenance/01-listado-1440.png`                                    |
| Solución  | Mapear a `ServiceType.name` (mismo enfoque VE-C1); códigos OK solo en admin catálogo |
| Criterio  | Sin snake_case técnico en listado operativo                                          |

### P2 — Medio

| ID     | Módulo      | Descripción                                                                                | Evidencia / causa                           |
| ------ | ----------- | ------------------------------------------------------------------------------------------ | ------------------------------------------- |
| FL-M1  | Flotas      | Inactivar primary (instancia de GX-01)                                                     | `02b-inactivar-primary`                     |
| FL-T1  | Flotas      | Section title 16px (GX-02)                                                                 | `03-alta`                                   |
| FL-F1  | Flotas      | Form nativo (GX-03)                                                                        | `03-alta`                                   |
| INV-T1 | Inventario  | Product form sections 16px (GX-02)                                                         | medida 16px                                 |
| OR-F1  | Órdenes     | Wizard/detalle selects nativos (GX-03)                                                     | `02-wizard` · `03-detalle`                  |
| SA-F1  | Ventas      | Form + filtros fecha/cliente nativos (GX-03)                                               | `01-listado` · `02-nueva`                   |
| AD-F1  | Admin       | User/role forms nativos (GX-03)                                                            | `02-user-form` · `04-role-form`             |
| GX-04  | Transversal | Callers con `danger: true` sin `tone` explícito (API hygiene; visual danger OK vía legado) | código users/roles/inventory/orders/catalog |

### P3 — Bajo

| ID      | Descripción                                              | Nota                                       |
| ------- | -------------------------------------------------------- | ------------------------------------------ |
| VE-F1   | Acciones form vehículos no sticky                        | Deuda explícita; `REQUIRES_DECISION`       |
| VE-TYPE | Hoja de vida muestra `SEDAN` crudo                       | Copy ficha; bajo impacto                   |
| DA-P1   | Plan: copy interno con `CAMBIO_ACEITE` en criterio éxito | Doc UI; no taller operativo                |
| PL-NA   | Placeholders MVP2/3                                      | Cumplen stub; N/A correcciones salvo shell |

---

## 3. Hallazgos por módulo (síntesis)

| Módulo           | Estado visual | Hallazgos clave                                            |
| ---------------- | ------------- | ---------------------------------------------------------- |
| Auth / Shell     | OK            | Login branded; sidenav consistente                         |
| Dashboard / Plan | OK / P3       | Plan denso pero coherente                                  |
| Cuenta           | OK            | Perfil Material parcial; operable                          |
| Clientes         | BASELINE PASS | No reabrir                                                 |
| Vehículos        | BASELINE PASS | VE-F1 decisión                                             |
| Flotas           | Gaps P1/P2    | Warning + titles + Material                                |
| Órdenes          | Gaps P2       | Forms nativos; cancel danger OK (legado)                   |
| Ventas           | Gaps P2       | Empty state OK; forms nativos                              |
| Servicios        | OK admin      | Códigos en columna Código = esperado                       |
| Mantenimiento    | P1            | Labels humanas                                             |
| Inventario       | P0 + P2       | Links rotos; titles 16; producto Material OK               |
| Usuarios / Roles | P2            | Forms nativos; danger legado                               |
| Placeholders     | N/A           | Stub correcto                                              |
| Plataforma       | LIMITED       | Código: titles 16 + danger legado (sin Chrome SUPER_ADMIN) |

---

## 4. Problemas transversales (prioridad de causa raíz)

```text
GX-01 Dialog tone API  ──► Flotas inactivar; hygiene callers danger
GX-02 fleet-section-title ──► Flotas, Inventario producto, Platform, settings SCSS
GX-03 Material forms      ──► Flotas, Órdenes, Ventas, Usuarios, Roles
GX-04 (subset) danger→tone ──► misma oleada que GX-01
+ labels mantenimiento     ──► MA-C1 (reutilizar helper VE-C1)
+ INV-L1 routerLink query  ──► fix puntual inventario (+ audit vehicleNewPath)
```

**Cumplen estándar (no tocar sin regresión):** Dialog shell/footer, `fleet-page-header` H1, listados con `fleet-table` en módulos ya alineados, Clientes completo, Vehículos lotes A–D.

---

## 5. Componentes compartidos

| Componente                       | Veredicto                                 |
| -------------------------------- | ----------------------------------------- |
| `fleet-confirm` / `fleet-result` | OK; callers incompletos                   |
| `fleet-table` / `fleet-filters`  | OK en listados operativos                 |
| `fleet-page-header`              | OK                                        |
| `fleet-search-select`            | OK donde se usa; ausente en forms nativos |
| `module-placeholder`             | OK                                        |
| Tokens tipografía                | Mixin section listo; adopción incompleta  |

---

## 6. Evidencias

Raíz: `docs/ux-audit/evidence/global/` — carpetas `shell`, `dashboard`, `fleets`, `orders`, `sales`, `service-catalog`, `maintenance`, `inventory`, `admin`, `cuenta`, `placeholders`.

Baseline previo: `evidence/clientes/`, `evidence/vehiculos/`, `evidence/dialogs/`.

---

## 7. Riesgos y dependencias

- Migrar forms a Material es el lote más grande (GX-03); hacer **por módulo** tras GX-01/02.
- Fix INV-L1 es independiente y debería ir primero (P0).
- Plataforma SUPER_ADMIN no validada en vivo → tareas `LIMITED` / validar en FASE 2 con sesión adecuada.
- No confundir columna Código del catálogo de servicios con copy de taller.

---

## 8. No modificar (explícito)

- Backend, contratos API, reglas de negocio, seeds demo happy path.
- Rediseño de hoja de vida / timeline / KPIs vehículos.
- Responsive / mobile / tablet.
- Dialog DS tokens ya vigentes (salvo callers).
- Clientes (salvo regresión demostrada).
- Sustituir shared sin justificación.
- VE-F1 sticky hasta decisión explícita.

---

_Fin del informe FASE 1. Esperar aprobación del MASTER_CORRECTION_PLAN antes de código._
