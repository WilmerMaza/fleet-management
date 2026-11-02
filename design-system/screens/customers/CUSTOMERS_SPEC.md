# Clientes (CRUD) — KONTI Screen Specification

> Invocación 2 de 2 del Design Analyst (Fase 1 de `.cursor/workflows/UI-IMPLEMENTATION.md`).
> Lo global (sidenav, topbar, contenedor, breakpoints, ancho máximo, tabla responsive) se especifica en
> `design-system/screens/app-shell/APP_SHELL_SPEC.md` y las decisiones D1–D13 en `design-system/screens/DECISIONS.md`.
> Esta spec **no** duplica esos documentos: los referencia.
> Actualizada el 2026-10-12 con la "Auditoría complementaria — listado de Clientes" (hallazgos CL-1…CL-13, plan ordenado y Gate de Clientes).
> Actualizada el 2026-10-12 (fase integral): DC-1…DC-20 y la ruta de detalle quedan resueltas por `DECISIONS.md` → "Resoluciones 2026-10-12 (fase integral)" (n.º 12–19 y 34). Lo que sigue sin respaldo de contrato o repositorio está en "Unknowns / Decisions Required" → "Dependencias pendientes (fase integral 2026-10-12)".
> Actualizada el 2026-10-12 (estabilización): sección "Estado implementado — estabilización 2026-10-12" con el comportamiento real, las pruebas que lo cubren y los pendientes. Donde el resto de la spec describa un estado anterior, prevalece esa sección.
> Actualizada el 2026-10-12 (auditoría UX/UI del CRUD completo): ver `CUSTOMERS_CRUD_AUDIT.md` (listado, alta, edición, consulta, inactivación; hallazgos AU-*, decisiones DX-1…DX-11, plan por lotes y Gate). Para el estado actual del CRUD **prevalece esa auditoría**; esta spec se conserva como historial y fuente de los criterios AC-L/F/I/D que no la contradigan.

Leyenda de evidencia: `KNOWN` · `ESTIMATED` · `INFERRED` · `UNKNOWN` · `REQUIRES_DECISION` · `NOT_DEFINED` · `BLOCKED`
(`BLOCKED` = requiere cambiar contrato API, repositorio, mock, rutas, permisos o tokens: fuera de esta fase).

Abreviaturas de archivos usadas en las referencias:

| Abrev.              | Ruta                                                                                                                                                                 |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PAGE.ts/html/scss` | `src/app/features/customers/customers.page.{ts,html,scss}`                                                                                                           |
| `MODEL`             | `src/app/data-access/models/customer.model.ts`                                                                                                                       |
| `COMMON`            | `src/app/data-access/models/common.model.ts`                                                                                                                         |
| `REPO`              | `src/app/data-access/repositories/customer.repository.ts`                                                                                                            |
| `MOCK`              | `src/app/data-access/mocks/customer-mock.repository.ts`                                                                                                              |
| `MOCKDB`            | `src/app/data-access/mocks/mock-db.ts`                                                                                                                               |
| `API-02`            | `docs/api-contracts/02-customers.md`                                                                                                                                 |
| `API-00`            | `docs/api-contracts/00-architecture.md`                                                                                                                              |
| `API-03`            | `docs/api-contracts/03-vehicles.md`                                                                                                                                  |
| `API-06`            | `docs/api-contracts/06-service-orders.md`                                                                                                                            |
| `TABLE.*`           | `src/app/shared/table/fleet-table.{ts,html,scss,models.ts}`                                                                                                          |
| `FILTERS.*`         | `src/app/shared/filters/fleet-filters.{ts,html,scss}`                                                                                                                |
| `DIALOG.*`          | `src/app/shared/dialogs/fleet-confirm-dialog.{ts,html}` · `fleet-dialog.service.ts`                                                                                  |
| `STYLES`            | `src/styles.scss`                                                                                                                                                    |
| `COLORS`            | `src/styles/_colors.scss`                                                                                                                                            |
| `MANUAL`            | `design-system/KONTI_MANUAL_DE_MARCA_Y_DESIGN_SYSTEM.md`                                                                                                             |
| `MASTER`            | `design-system/MASTER.md`                                                                                                                                            |
| `PLAYBOOK`          | `docs/DESIGN_PLAYBOOK.md`                                                                                                                                            |
| `ROLES`             | `src/app/core/permissions/role-permissions.map.ts`                                                                                                                   |
| `ROUTES`            | `src/app/app.routes.ts`                                                                                                                                              |
| `SHELL.scss`        | `src/app/core/layout/admin-shell.scss`                                                                                                                               |
| `CONST`             | `src/app/features/customers/constants/customers-list.constants.ts`                                                                                                   |
| `PH.ts`             | `src/app/shared/page-header/fleet-page-header.ts`                                                                                                                    |
| `EMPTY.*`           | `src/app/shared/empty-state/fleet-empty-state.{html,scss}`                                                                                                           |
| `ERROR.*`           | `src/app/shared/error-state/fleet-error-state.{html,scss}`                                                                                                           |
| `SKEL.scss`         | `src/app/shared/skeleton/fleet-skeleton.scss`                                                                                                                        |
| `INTL`              | `src/app/shared/table/fleet-paginator-intl.ts`                                                                                                                       |
| `EVID`              | `/tmp/cursor/screenshots/audit5/EVIDENCE.md` (mediciones de la auditoría 2026-10-12; ruta temporal no versionada: las cifras usadas quedan transcritas en esta spec) |
| `REF`               | `design-system/assets/KONTI Fleet Client Dashboard.png` (referencia de composición, subordinada a MASTER, manual y D1–D13)                                           |

---

## Estado implementado — estabilización 2026-10-12

Comportamiento real del listado tras la fase de estabilización. Evidencia: pruebas unitarias (Vitest, 133/133) y auditoría visual en navegador (1920, 1440, 1280×600, 1024, 820, 768 y 390 px; capturas en `/tmp/cursor/screenshots/audit-shell7/`, ruta temporal no versionada).

| Área              | Comportamiento                                                                                                                                                                                                                                                                                                    | Estado                                                                  | Cobertura                                                                     |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Cabecera          | Breadcrumbs "Inicio › Clientes", H1, descripción y CTA "Nuevo cliente" (`mat-flat-button` con icono `add`, solo con `CustomersWrite`)                                                                                                                                                                             | Implementado                                                            | `customers.page.spec.ts`, auditoría                                           |
| Filtros           | Tarjeta blanca (n.º 40) con Buscar (`matInput`, icono `search`, debounce 300 ms), Tipo y Estado (`mat-select` con "Todos"), etiquetas visibles enlazadas, resumen "N clientes". "Limpiar filtros" (`mat-stroked-button`) solo con filtros activos; restablece todo, consulta al instante y deja el foco en Buscar | Implementado                                                            | `fleet-filters.spec.ts` (8 casos), `customers.page.spec.ts` (AC-L8…L10)       |
| Tabla             | `fleet-table` con anchos mínimos (D9), nombre enlazado al detalle (n.º 22 A), chips de tipo y badges de estado con color y etiqueta (Activo `tone-ok`, Inactivo neutro, D11), hover neutro                                                                                                                        | Implementado                                                            | `fleet-table.spec.ts`, `customers.page.spec.ts` (D11, n.º 22 A)               |
| Acciones por fila | Columna de 6rem con cabecera "Acciones" alineada a la derecha. 1 acción: botón de texto; 2+: `mat-icon-button` `more_vert` (40 px, `aria-label` "Acciones de {nombre}") con `MatMenu` Editar / Inactivar o Activar; Escape cierra; el clic no activa la fila                                                      | Implementado                                                            | `fleet-table.spec.ts` ("acciones por fila"), `customers.page.spec.ts` (DC-10) |
| Paginación        | `mat-paginator` en español solo con más de 20 clientes; cambiar filtros vuelve a la página 1; si la página queda vacía tras inactivar, carga la anterior                                                                                                                                                          | Implementado; **sin verificar en navegador** (el mock tiene 2 clientes) | `customers.page.spec.ts` (AC-L11, AC-L13)                                     |
| Estados           | Skeleton en la primera carga; recarga con `aria-busy` sin desmontar; vacío sin filtros con CTA; "Sin resultados" sin CTA; error con "Reintentar"                                                                                                                                                                  | Implementado                                                            | `customers.page.spec.ts` (AC-L14, AC-L15)                                     |
| Responsive        | Sin scroll horizontal del documento en ninguna resolución auditada; la tabla hace scroll en su marco; filtros apilados a ancho completo < 640 px                                                                                                                                                                  | Implementado                                                            | Auditoría (`scrollWidth` = `clientWidth`)                                     |

Pendientes:

- **Decidido (n.º 41) · tabla ≤ 1024 px:** con el sidebar visible, Estado y Acciones quedan fuera de la vista inicial. Se conserva el scroll horizontal dentro del contenedor de la tabla (D9) y Acciones **no** se fija a la derecha por ahora; las acciones siguen accesibles desplazando la tabla y por teclado.
- **Resuelto (n.º 42) · menú de fila desplazado 15 px:** con la barra real del documento el panel queda alineado con su trigger (1002 = 1002 sin scroll, 712 = 712 con scroll). Ver `APP_SHELL_SPEC.md` → "Estado implementado".
- **Fuera de alcance, observado:** el chip de Tipo (Persona / Empresa) usa el mismo tono neutro que "Inactivo"; la celda de acciones expone "more_vert" como texto en el árbol de accesibilidad (el botón sí tiene nombre correcto); en el detalle, la columna Vehículo se trunca.
- Siguen vigentes B1, B2, B3, B5, B6 y B8 (sin contrato).

---

## Meta

- Objetivo: completar el CRUD de Clientes (listado, alta, edición, detalle, activación/inactivación) con los patrones shared KONTI, sin cambiar contratos. Fuente: D8 (`DECISIONS.md`), `src/app/features/plan/plan.data.ts` L106–119 (`frontend: ['CRUD persona/empresa', 'Búsqueda', 'Detalle']`).
- Usuario: ADMIN y OPERATOR (únicos roles con `NavCustomers`; ambos tienen `CustomersWrite` vía `OPS_WRITE`). `ROLES` L27–34, L37–55. `KNOWN`.
- Job-to-be-done: encontrar rápido un cliente (persona o empresa), registrarlo o corregir sus datos, y retirarlo de la operación sin borrarlo.
- Ruta: `/app/customers` (`APP_ROUTES.customers`), guard `permissionGuard` con `NavCustomers`. `ROUTES` L47–53. `KNOWN`.
- Alcance: listado (búsqueda, filtros, paginación, acciones por fila, estados, tabla con scroll horizontal en móvil), formulario de alta/edición, detalle, activación/inactivación, accesibilidad, criterios de aceptación.
- Fuera de alcance: borrado físico (no existe endpoint: `REPO` L4–11, `API-02` L5–8), ordenación server-side (sin contrato), auditoría en el mock, HttpRepository, cambios de rutas/permisos/tokens/contratos, layout global (→ `APP_SHELL_SPEC.md`).

## References

- Diseño aprobado / Figma / mockup: **no existen para Clientes**. `KNOWN`. Base visual = MASTER + manual + Playbook + decisiones D1–D13 aprobadas por el usuario.
- Referencia de composición (desde 2026-10-12): `REF`. Guía composición y jerarquía; **no** fija tokens ni funcionalidad. Ante conflicto ganan MASTER, manual y D1–D13. Cada diferencia está clasificada en "Auditoría complementaria → Diferencias con la referencia".
- MASTER: `MASTER` §2 (L36–48), §9 (L142–151), §10 (L160–172), §11 (L176–180), §12 (L184–188).
- Manual: `MANUAL` §6 (L131–163), §8 (L180–208), §9 (L211–224), §12 (L270–280), §14 (L296–317), §15 (L320–329), §25 (L521–531), §26 (L534–545), §28 (L570–580), §30 (L609–637), §31 (L641–660).
- Playbook: `PLAYBOOK` §1 (L9–19), §3 (L31–35), §4 (L37–41), §5 (L43–48), §6 (L50–60), §8 (L66–70).
- Skills: `docs/README-skills-diseno.md` L13–27 → mejorar pantalla existente + tablas densas: `redesign-existing-projects` + `ui-ux-pro-max` + **una** `*-ui-skills` = `retool-ui-skills`. De Retool solo se toma: grilla de 4 px, Inter, `tabular-nums`, contraste ≥ 4,5:1. Su paleta (`#E3E6D7`, `#80AEF2`) y escala tipográfica (54 px) **no aplican**: gana MASTER/manual (regla `design-system-fleet.mdc`).
- Implementación actual (evidencia, no requisito visual): `PAGE.ts`, `PAGE.html`, `PAGE.scss`.
- Data-access: `MODEL`, `COMMON`, `REPO`, `MOCK`, `MOCKDB` L67–97, `src/app/data-access/repositories/vehicle.repository.ts` L5, `src/app/data-access/mocks/vehicle-mock.repository.ts` L24–26, `src/app/data-access/repositories/service-order.repository.ts` L10.
- Contratos: `API-02`, `API-00`, `API-03` L5, `API-06` L5.
- Precedentes de detalle por ruta: `src/app/features/vehicles/vehicle-life.page.{ts,html}` y `src/app/features/service-orders/order-detail.page.html` (`ROUTES` L61–67, L97–103).
- Global: `design-system/screens/app-shell/APP_SHELL_SPEC.md`, `design-system/screens/DECISIONS.md` (los escribe otra invocación; aquí solo se referencian).
- Assets: ninguno de imagen. Iconos Material Icons (fuente cargada en `src/index.html` L24).

---

## Layout

El shell (sidenav 260 px, topbar, padding del contenido, ancho máximo, breakpoints D5 640/1024/1440) pertenece a `APP_SHELL_SPEC.md`. Valores actuales solo como contexto de cálculo: `SHELL.scss` L27 (`260px 1fr`), L166 (padding `1.5rem 1.75rem`), L174 (colapso a drawer en 900 px). `KNOWN` (código actual, puede cambiar según D5/D10).

### Desktop (≥ 1024 px)

```text
┌──────────────────────────────────────────────────────────────┐
│ fleet-page-header                                            │
│  H1 "Clientes"                               [Nuevo cliente] │
│  Persona natural y empresa, aislados por negocio.            │
├──────────────────────────────────────────────────────────────┤
│ fleet-filters  [Buscar………………]  [Tipo ▾]  [Estado ▾] [Limpiar] │
├──────────────────────────────────────────────────────────────┤
│ fleet-table (.fleet-table-scroll, overflow:auto)             │
│ Nombre | Tipo | Documento | Contacto | Estado | Acciones     │
│ …filas 48 px…                                         [⋮]    │
│ mat-paginator                                                │
└──────────────────────────────────────────────────────────────┘
```

- Orden vertical de zonas: page-header → filtros → tabla | skeleton | vacío | error. `KNOWN` (`PLAYBOOK` §1 L9–19).
- **Se elimina el formulario inline** `.card.create-card` entre filtros y tabla (`PAGE.html` L21–54; desplaza la tabla 426 px, CL-11). El formulario pasa al contenedor que se decida en DC-1. `INFERRED` (D8 exige edición; el inline actual solo hace alta y desplaza la tabla).
- CTA primaria a la derecha del header. `KNOWN` (`PLAYBOOK` L18).
- La tabla ocupa el 100 % del ancho del contenido; si su ancho mínimo (ver Dimensiones) supera el contenedor, hace scroll horizontal **dentro** de `.fleet-table-scroll` y el paginador queda fuera del scroll. `KNOWN` (D9, `PLAYBOOK` L69, `TABLE.scss` L10–20). Implementado.
- A 1024 px el área de la tabla mide 683 px y la tabla 784 px (sin columna Acciones; 848 px con ella), así que **hay scroll horizontal dentro de la tabla a 1024 px** y es el comportamiento esperado. `KNOWN` (`EVID` §1.9, CL-13).
- A 1440 px el área mide 1099 px: **sin** scroll horizontal. `KNOWN` (`EVID` §1.9).

### Tablet (640–1023 px)

- Mismo orden de zonas. El shell pasa a drawer según `APP_SHELL_SPEC.md` (hoy en 900 px: `SHELL.scss` L174).
- `fleet-page-header` apila título y acciones en columna (hoy en ≤ 900 px: `src/app/shared/page-header/fleet-page-header.ts` L53–57). `KNOWN` (código). El breakpoint final lo fija D5 en `APP_SHELL_SPEC.md`.
- Filtros: `flex-wrap` (`FILTERS.scss` L8–17). El campo de búsqueda crece (`flex: 1 1 16rem`, `min-width: 14rem`) y los selects son de 11rem. `KNOWN`.
- Tabla: scroll horizontal dentro de su contenedor. `KNOWN` (D9).

### Mobile (< 640 px)

- Mismo orden de zonas; **no** se transforma la tabla en tarjetas. `KNOWN` (D9; `MASTER` §2 L41 "Tablas densas > grids de cards").
- Header apilado: H1 + descripción y, debajo, el botón "Nuevo cliente". El ancho completo del botón en móvil queda `NOT_DEFINED`; recomendación `INFERRED`: ancho automático, alineado a la izquierda. Hoy el header legacy no apila: a 390 px el CTA se parte en 2 líneas (90×64) y la descripción ocupa 3 líneas en una columna de 205 px (CL-1, CL-2).
- Filtros: el campo de búsqueda ocupa el ancho completo (por `min-width: 14rem` + wrap). Tipo y Estado se apilan, pero mantienen 176 px fijos (`FILTERS.scss` L22) en vez de ocupar el ancho disponible (277 px): ver CL-4. Lo aceptable: ningún control desborda el viewport y, por debajo de 640 px, los selects ocupan el ancho de la tarjeta.
- Tabla: columnas con ancho mínimo (ver Dimensiones). Scroll horizontal **solo** en `.fleet-table-scroll`; la página no tiene scroll horizontal. Implementado y conforme: a 390 px la tabla mide 784 px dentro de un área de 309 px, sin desborde del documento (CL-13).
- Formulario: 1 columna (`MANUAL` §15 L329, `PLAYBOOK` L47). `KNOWN`.

---

## Visual Hierarchy

1. H1 "Clientes" (ancla de página).
2. CTA "Nuevo cliente" (acción primaria; único elemento de marca relleno en la vista: `MANUAL` §7 L169–175, 5–10 % de color de marca).
3. Búsqueda (primer control del flujo de trabajo).
4. Columna Nombre (peso 600, `PAGE.scss` L51–54).
5. Estado (badge con texto).
6. Resto de columnas, acciones de fila, paginador.

Una sola decisión por zona (`MASTER` §2 L42). El formulario no compite con el listado (sale del flujo de página: DC-1).

---

## Anatomy

| Zona         | Contenido                         | Componente                                                               | Notas                                             | Evidencia                                                                                         |
| ------------ | --------------------------------- | ------------------------------------------------------------------------ | ------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Header       | H1 "Clientes" + descripción + CTA | `fleet-page-header` (sustituye `.page-header` legacy, `PAGE.html` L2–10) | Retirar overrides `PAGE.scss` L15–34              | `KNOWN` componente; sustitución `INFERRED` (`PLAYBOOK` §10 L78 "misma estructura de page-header") |
| CTA          | "Nuevo cliente"                   | Botón primary (petrol)                                                   | Solo si `canWrite()` (`PAGE.ts` L98)              | `KNOWN` (D2, `MANUAL` §14 L298–302)                                                               |
| Filtros      | Buscar · Tipo · Estado · Limpiar  | `fleet-filters`                                                          | Controles ya definidos en `CONST` L25–50          | `KNOWN`                                                                                           |
| Tabla        | 5 columnas + Acciones             | `fleet-table`                                                            | `CONST` L52–89                                    | `KNOWN`                                                                                           |
| Paginación   | Rango + anterior/siguiente        | `mat-paginator` dentro de `fleet-table` (`TABLE.html` L83–92)            | Debe ser funcional (ver Interactions)             | `KNOWN`                                                                                           |
| Loading      | Skeleton de tabla                 | `fleet-skeleton variant="table"`                                         | Solo en la **primera** carga (ver States)         | `KNOWN` componente                                                                                |
| Vacío        | Sin datos / sin resultados        | `fleet-empty-state`                                                      | Copy actual `PAGE.html` L66–76                    | `KNOWN`                                                                                           |
| Error        | No se pudo cargar + Reintentar    | `fleet-error-state`                                                      | `PAGE.html` L62–63                                | `KNOWN`                                                                                           |
| Formulario   | Alta / edición                    | Contenedor según DC-1 + `fleet-form-layout` (o grid equivalente)         | `fleet-form-layout` existe sin uso                | `REQUIRES_DECISION` (DC-1)                                                                        |
| Confirmación | Inactivar                         | `FleetDialogService.confirm` → `fleet-confirm-dialog`                    | Sin uso actual                                    | `KNOWN` componente                                                                                |
| Feedback     | Éxito / error de mutación         | `FleetToastService` (host `aria-live="polite"`)                          | `src/app/shared/toast/fleet-toast-host.ts` L10–12 | `KNOWN`                                                                                           |
| Detalle      | Datos + vehículos                 | Según DC-2                                                               | No existe hoy                                     | `REQUIRES_DECISION` (DC-2)                                                                        |

---

## Components

| Componente                                    | Existente/Nuevo                                                                                                 | Prioridad | Notas                                                                                                                                                                                                                                                                                                                |
| --------------------------------------------- | --------------------------------------------------------------------------------------------------------------- | --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `fleet-page-header`                           | Existente                                                                                                       | CRITICAL  | H1 Inter 32 px requiere ajustar el componente shared (D4): cambio global, lo especifica `APP_SHELL_SPEC.md`.                                                                                                                                                                                                         |
| `fleet-filters`                               | Existente                                                                                                       | HIGH      | Sin cambios de API. El debounce se hace **en la página**, no en el componente (que emite en cada `ngModelChange`: `FILTERS.ts` L24–26, `FILTERS.html` L11/L17).                                                                                                                                                      |
| `fleet-table`                                 | Existente                                                                                                       | CRITICAL  | Usar `(pageChange)`, `[pageIndex]`, `[pageSize]`, `[total]`, `[actions]`, `(actionClick)`. `minWidth` por columna y `hidePageSize` ya existen (`TABLE.models.ts` L16–22, `TABLE.ts` L54–75). Pendiente de normalización global: contraste de cabecera (CL-5), hover (CL-7), paginador de 40 px (CL-8) y foco (CL-9). |
| Badge en celda (`.fleet-chip`)                | Existente                                                                                                       | HIGH      | Tonos en `TABLE.scss` L95–131. Inactivo → `tone-muted` (neutral, D11).                                                                                                                                                                                                                                               |
| `fleet-skeleton`                              | Existente                                                                                                       | MEDIUM    | Variante `table` (3 líneas por fila, `src/app/shared/skeleton/fleet-skeleton.html` L9–13) y `detail` para el detalle.                                                                                                                                                                                                |
| `fleet-empty-state` / `fleet-error-state`     | Existentes                                                                                                      | HIGH      | Sin cambios de API. Requieren normalización global de presentación: botón (CL-3), título de error AA, botón "Reintentar" visible, marca decorativa del vacío y H2 (CL-12).                                                                                                                                           |
| `fleet-confirm-dialog` + `FleetDialogService` | Existentes, sin uso                                                                                             | HIGH      | `DIALOG.service` L16–23: `width: '28rem'`, `autoFocus: 'dialog'`. Inactivar **no** es destructivo (estado reversible), así que `danger: false` y el botón de confirmar queda primary: evita `color="warn"` (`DIALOG.html` L12), que probablemente no tiene efecto en M3 sin color-variants (`INFERRED`).             |
| `fleet-form-layout`                           | Existente, sin uso                                                                                              | MEDIUM    | `columns` 1\|2, slot `[fleetActions]`. Su colapso a 1 columna está en 900 px (`src/app/shared/forms/fleet-form-layout.scss` L42–46): alinear con D5 vía `APP_SHELL_SPEC.md`.                                                                                                                                         |
| Contenedor de formulario                      | Nuevo **solo si** DC-1 = diálogo (componente de feature `customer-form-dialog` dentro de `features/customers/`) | CRITICAL  | No crear carpeta shared nueva. Material `MatDialog` aporta focus trap, Escape y retorno de foco.                                                                                                                                                                                                                     |
| Página de detalle                             | Nueva **solo si** DC-2 = ruta                                                                                   | HIGH      | `BLOCKED` en esta fase (requiere cambiar `ROUTES`).                                                                                                                                                                                                                                                                  |
| `FleetToastService`                           | Existente                                                                                                       | MEDIUM    | Copys en Interactions.                                                                                                                                                                                                                                                                                               |

No crear un componente de tabla, filtros, badge o diálogo paralelo.

---

## Typography

Familias: Inter (`$font-family-sans`) para todo el producto. Manrope solo en marca (`MANUAL` §8 L182–208). El H1 en Inter 32 px es la decisión D4.

| Elemento                        | Font                   |                     Size | Weight |                 Line Height | Status                                                                                                                                          |
| ------------------------------- | ---------------------- | -----------------------: | -----: | --------------------------: | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| H1 "Clientes"                   | Inter                  | 32 px (`$font-size-3xl`) |    700 | 1.25 (`$line-height-tight`) | Tamaño/peso `KNOWN` (D4, `MANUAL` §9 L216); lh `ESTIMATED`. Hoy Manrope 24 (CL-1)                                                               |
| Descripción del header          | Inter                  |                    16 px |    400 |                        1.45 | `KNOWN` (hereda body, `STYLES` L92–93), color secundario                                                                                        |
| Etiqueta de filtro              | Inter                  |  12 px (`$font-size-xs`) |    500 |                           — | `KNOWN` (`FILTERS.scss` L33–37)                                                                                                                 |
| Input de filtro                 | Inter                  |                    16 px |    400 |                           — | `KNOWN` (`FILTERS.scss` L47)                                                                                                                    |
| Cabecera de tabla               | Inter                  |                    12 px |    500 |                           — | `KNOWN` (`TABLE.scss` L64–71). Sin mayúsculas y `letter-spacing: normal`: **implementado** (D12). Color: ver Colors (CL-5)                      |
| Celda                           | Inter                  |  16 px (`$font-size-md`) |    400 |                           — | `KNOWN` (`TABLE.scss` L73–76)                                                                                                                   |
| Celda Nombre                    | Inter                  |                    16 px |    600 |                           — | `KNOWN` (`PAGE.scss` L51–54)                                                                                                                    |
| Celda Documento                 | Inter + `tabular-nums` |  14 px (`$font-size-sm`) |    400 |                           — | `KNOWN` (`PAGE.scss` L56–61, ya con `$font-size-sm`)                                                                                            |
| Badge                           | Inter                  |                    12 px |    500 |                        1.35 | `KNOWN` (`TABLE.scss` L95–107)                                                                                                                  |
| Acción de fila (texto)          | Inter                  |                    14 px |    500 |                           — | `KNOWN` (`TABLE.scss` L137–147)                                                                                                                 |
| Título de diálogo de formulario | Inter                  |  20 px (`$font-size-xl`) |    600 |                        1.25 | `INFERRED` (`MANUAL` §9 H3 20/600). Hoy `h2` global es Manrope (`STYLES` L108–112): depende del pendiente n.º 8 de `DECISIONS.md` (D4 en h2/h3) |
| H2 de estados vacío / error     | Inter                  |  18 px (`$font-size-lg`) |    600 |                        1.25 | `INFERRED` (`MANUAL` §9 H4). Hoy Manrope 18,4 / 700 y 17,6 / 700 (CL-12); familia sujeta al pendiente n.º 8                                     |
| Label de campo                  | Inter                  |                    14 px |    400 |                           — | `KNOWN` (`STYLES` L203–208), color secundario                                                                                                   |
| Input de formulario             | Inter                  |                    16 px |    400 |                           — | `KNOWN` (hereda `font: inherit`)                                                                                                                |
| Error de campo                  | Inter                  |                    14 px |    400 |                        1.45 | `INFERRED` (`MASTER` §12 L188 "junto al campo")                                                                                                 |
| Detalle: término (`dt`)         | Inter                  |                    14 px |    500 |                           — | `ESTIMATED`                                                                                                                                     |
| Detalle: valor (`dd`)           | Inter                  |                    16 px |    400 |                        1.45 | `ESTIMATED`                                                                                                                                     |

Capitalización normal en español en todo el copy (D12): "Nuevo cliente", "Tipo de documento", "Razón social".

---

## Colors

Valores de `COLORS`. Los tokens de D3 están **aprobados pero no creados** en `_colors.scss` (comprobado el 2026-10-12): se indican como "D3 →" y se aplican al crearlos (paso F0 del plan de `DECISIONS.md`). Sin hex fuera de D3.

| Elemento                                              | Token                                                                                            | Valor                 | Contraste                                                                                                                | Status                                                                                                    |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------ | --------------------- | ------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------- |
| Fondo de página                                       | `$color-canvas`                                                                                  | `#F7F9FA`             | —                                                                                                                        | `KNOWN` (L7)                                                                                              |
| Superficie tabla/filtros/diálogo                      | `$color-surface`                                                                                 | `#FFFFFF`             | —                                                                                                                        | `KNOWN`                                                                                                   |
| H1, celdas, valores                                   | `$color-text-primary`                                                                            | `#0F172A`             | 17,85 sobre blanco                                                                                                       | `KNOWN`                                                                                                   |
| Descripción, labels                                   | `$color-text-secondary`                                                                          | `#64748B`             | 4,76 sobre blanco · 4,51 sobre canvas                                                                                    | `KNOWN` (AA justo)                                                                                        |
| Placeholder de filtros                                | `$color-text-secondary` **sin** `opacity`                                                        | `#64748B`             | 4,76. Hoy `opacity: .8` → **3,25** (`FILTERS.scss` L64–67)                                                               | `KNOWN` defecto (CL-4)                                                                                    |
| Cabecera de tabla (texto)                             | D3 → `$color-neutral-text` sobre `$color-surface-muted`                                          | `#475569` / `#F1F5F9` | 6,92. Hoy `$color-text-secondary` → **4,34** (`TABLE.scss` L32, L65)                                                     | `KNOWN` defecto (CL-5). Interino antes de D3: `$color-text-primary` (16,3)                                |
| CTA "Nuevo cliente", "Guardar", confirmar "Inactivar" | fondo `$color-primary` / texto `$color-text-on-primary`                                          | `#0F5B5B` / `#FFFFFF` | 7,87                                                                                                                     | `KNOWN` (D2, `MANUAL` §14 L298–302)                                                                       |
| CTA actual (a retirar)                                | `$color-accent` + blanco                                                                         | `#19C3B1` / `#FFFFFF` | **2,21 (falla AA)**                                                                                                      | `KNOWN` (`PAGE.html` L8, `STYLES` L232–235; CL-2)                                                         |
| Botón secundario (Cancelar, Volver, Reintentar)       | `.btn.ghost`: fondo `$color-surface`, texto `$color-primary`, borde D3 → `$color-control-border` | `#7A8699`             | texto 7,87; borde 3,69 sobre blanco                                                                                      | `KNOWN` (`STYLES` L237–241, `MANUAL` §14 L309–312); borde D3                                              |
| Badge Tipo (Persona/Empresa)                          | `tone-muted`: `$color-surface-muted` + `$color-text-primary` + borde `$color-border`             | `#F1F5F9` / `#0F172A` | 16,3                                                                                                                     | `KNOWN` (`TABLE.scss` L115–119)                                                                           |
| Badge Estado "Inactivo"                               | `tone-muted` (neutral)                                                                           | igual                 | 16,3                                                                                                                     | `KNOWN`, **implementado** (D11, `CONST` L86). Con D3 puede pasar a `$color-neutral-text` (6,92); opcional |
| Badge Estado "Activo"                                 | D3 → `$color-success-text` sobre `$color-success-soft`                                           | `#166534` / `#DCFCE7` | 6,49. Hoy `$color-success` → **3,00**                                                                                    | Desbloqueado por decisión (D3 aprobado); pendiente de crear el token (B7)                                 |
| Hover de fila                                         | `$color-canvas` (IT-7)                                                                           | `#F7F9FA`             | Con D3, "Activo" 6,75 sobre la fila. Hoy `$color-primary-soft` `#D1FAE5` → "Activo" **2,91** y su chip desaparece (1,03) | `KNOWN` defecto (CL-7, `TABLE.scss` L40–42); IT-7 `VALIDATED` en `DECISIONS.md`                           |
| Foco de botones                                       | anillo 2 px D3 → `$color-focus-ring` (= `$color-primary`), offset 2 px, `:focus-visible`         | `#0F5B5B`             | 7,45 sobre canvas · 7,87 sobre blanco                                                                                    | Hoy `outline: auto` del navegador (CL-9)                                                                  |
| Foco de inputs                                        | borde D3 → `$color-control-border-focus` + anillo 1 px `$color-focus-ring`                       | `#0F5B5B`             | 7,87. Hoy halo `$color-primary-soft` → 1,13 (`STYLES` L195–201, `FILTERS.scss` L73–77)                                   | `INFERRED` (CL-9)                                                                                         |
| Borde de input (reposo / hover)                       | D3 → `$color-control-border` / `$color-control-border-hover`                                     | `#7A8699` / `#64748B` | 3,69 / 4,76 sobre blanco. Hoy `$color-border` (form) 1,23 y `$color-border-strong` (filtros) 1,48                        | Desbloqueado por decisión; pendiente de crear (CL-4)                                                      |
| Texto de error de campo                               | D3 → `$color-field-error-text`                                                                   | `#A12C2F`             | 7,20 sobre blanco. Hoy `$color-danger` 4,37                                                                              | Desbloqueado por decisión; pendiente de crear (B7)                                                        |
| Borde de campo inválido                               | D3 → `$color-control-border-invalid` (= `$color-danger`)                                         | `#DC3E42`             | 4,37 (≥ 3:1 cumple 1.4.11)                                                                                               | `KNOWN` (D3)                                                                                              |
| Error de carga: título                                | D3 → `$color-danger-text` sobre `$color-danger-soft`                                             | `#A12C2F` / `#FEE2E2` | 5,89. Hoy `$color-danger` → **3,57** (`ERROR.scss` L10)                                                                  | `KNOWN` defecto (CL-12)                                                                                   |
| Error de carga: cuerpo                                | `$color-text-primary` sobre `$color-danger-soft`                                                 | —                     | ≥ 4,5                                                                                                                    | `KNOWN` (`ERROR.scss` L18–21)                                                                             |
| Toast éxito / error                                   | `tone-success` / `tone-danger` del host                                                          | —                     | texto heredado (primario)                                                                                                | `KNOWN` (`fleet-toast-host.ts` L56–64)                                                                    |

Marca ≠ éxito: "Activo" **no** usa petrol ni accent (`MANUAL` §6 L157–163).

---

## Spacing

Escala `$spacing-*` (múltiplos de 4, `src/styles/_spacing.scss`).

| Lugar                                    | Valor                                                     | Status                                                                                                                                                                         |
| ---------------------------------------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Header → filtros                         | `$spacing-lg` (20 px)                                     | `KNOWN` (`PH.ts` L31). Hoy 16 px por el override `PAGE.scss` L15–18: Clientes queda 4 px más arriba que Vehículos y Usuarios (DS-3, `EVID` §1.13); se corrige al migrar (CL-1) |
| Filtros: padding / gap / margen inferior | `$spacing-md` / `$spacing-sm $spacing-md` / `$spacing-lg` | `KNOWN` (`FILTERS.scss` L11–13)                                                                                                                                                |
| Celda de tabla                           | `0.55rem 1rem` (≈ 9/16 px)                                | `KNOWN` (`TABLE.scss` L55). No está en la escala de 4: no tocar en esta pantalla (es shared)                                                                                   |
| Grid de formulario                       | gap `$spacing-sm` (12 px)                                 | `KNOWN` (`fleet-form-layout.scss` L28). El `.form-grid` global usa `0.85rem` (13,6 px, fuera de escala, `STYLES` L309–313): no usarlo                                          |
| Formulario → acciones                    | `$spacing-md` (16 px)                                     | `KNOWN` (`fleet-form-layout.scss` L38)                                                                                                                                         |
| Entre botones de acción                  | `$spacing-sm` (12 px)                                     | `KNOWN` (`fleet-form-layout.scss` L37)                                                                                                                                         |
| Padding interno de diálogo               | 24 px (default `mat-dialog`)                              | `ESTIMATED`                                                                                                                                                                    |
| Secciones del detalle                    | `$spacing-md` (16 px) gap de `.grid`                      | `KNOWN` (`STYLES` L142–145)                                                                                                                                                    |

---

## Dimensions

| Ítem                                      | Valor                                                                                                                                     | Status                                                                                                                                                                                                                |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Fila de tabla / cabecera                  | 48 px / 40 px                                                                                                                             | `KNOWN` (`TABLE.scss` L36, L31; medido en `EVID` §1.9)                                                                                                                                                                |
| Alto de control (objetivo único)          | 40 px (`$spacing-3xl`) para CTA, botones, inputs, selects, "Limpiar" y botones del paginador                                              | `KNOWN` requisito (`PLAYBOOK` L70). Hoy: CTA 40,78 (override), Guardar/Cancelar 45,97, inputs del formulario 43,08, filtros y "Limpiar" **37,59**, paginador **36** (CL-2, CL-4, CL-8)                                |
| CTA a 390 px                              | 1 línea (`white-space: nowrap`)                                                                                                           | Hoy 90×64 en 2 líneas (CL-2)                                                                                                                                                                                          |
| Trigger `more_vert` de fila               | 40 × 40 px (`mat-icon-button`, `--mat-icon-button-state-layer-size` en `TABLE.scss`)                                                      | `KNOWN`, **implementado** (estabilización 2026-10-12)                                                                                                                                                                 |
| Acción de fila en texto                   | 28 px de alto (medido en Vehículos: 96×28, `EVID` DS-2)                                                                                   | `KNOWN` (`TABLE.scss` L137–147). < 40 px                                                                                                                                                                              |
| Ancho mínimo por columna (D9)             | Nombre 13rem (208) · Tipo 7rem (112) · Documento 10rem (160) · Contacto 12rem (192) · Estado 7rem (112) · Acciones **6rem (96)**          | `KNOWN`, **implementado**. Acciones subió de 4rem a 6rem en la estabilización 2026-10-12: con 64 px la cabecera se truncaba a "Acci…" y aparecía un "…" junto al trigger (`TABLE.ts` `FLEET_TABLE_ACTIONS_MIN_WIDTH`) |
| Ancho mínimo de tabla                     | 784 px sin Acciones · **880 px** con Acciones                                                                                             | `KNOWN` (`TABLE.ts` `tableMinWidth`)                                                                                                                                                                                  |
| Diálogo de formulario (si DC-1 = diálogo) | ≥ 640 px de viewport: `width: 40rem` (640 px), `max-width: calc(100vw - 2rem)`. < 640 px: pantalla completa (`100vw × 100dvh`, sin radio) | `ESTIMATED`                                                                                                                                                                                                           |
| Columnas del formulario                   | 2 a ≥ 1024 px (D5) · 1 por debajo                                                                                                         | `KNOWN` regla (`MANUAL` §15 L329); breakpoint según D5                                                                                                                                                                |
| Diálogo de confirmación                   | 28rem (448 px)                                                                                                                            | `KNOWN` (`DIALOG.service` L19)                                                                                                                                                                                        |
| Radios                                    | Tabla `$radius-md` (8) · controles (filtros, inputs, botones) `$radius-md` · badges `$radius-sm` · tarjetas de detalle `$radius-lg` (12)  | `KNOWN` (`TABLE.scss` L14, `MANUAL` §12). Hoy filtros, "Limpiar" y CTA usan `$radius-sm` (4) (`FILTERS.scss` L44, L83; `PAGE.scss` L31) y los botones Material del vacío y del error son píldora (CL-3, CL-4)         |

---

## Assets

| Asset                    | Fuente                                                                                   | Uso                                                   | Status                                                                                                               |
| ------------------------ | ---------------------------------------------------------------------------------------- | ----------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Icono `more_vert`        | Material Icons (`src/index.html` L24)                                                    | Menú de acciones de fila                              | `KNOWN` (`TABLE.html` L50)                                                                                           |
| Ilustración de vacío     | Marca CSS `.fleet-empty-mark` (cuadrado de 48 px sin icono, `opacity: .5`)               | Estado vacío                                          | `KNOWN` (`EMPTY.html` L2, `EMPTY.scss` L13–21). Retirar o sustituir por un icono del set del pendiente n.º 4 (CL-12) |
| Icono de módulo Clientes | Styleguide (`design-system/assets/KONTI Brand Identity Styleguide.png`, fila "Clientes") | No se usa en esta pantalla (el header no lleva icono) | `NOT_DEFINED` para esta pantalla                                                                                     |

`MISSING_ASSET`: ninguno.

---

## States

### Listado

| Estado                                          | Especificación                                                                                                                                                                                                                         | Evidencia                                                                                                                                             |
| ----------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Primera carga                                   | `fleet-skeleton variant="table"`; no se muestran tabla ni paginador. Filas del skeleton = tamaño de página vigente (20) para acercar su alto al de la tabla.                                                                           | Hoy 6 filas (`PAGE.html` L65): 175,56 px frente a 1055 px de la tabla (CL-12). Nº de filas `INFERRED`                                                 |
| Recarga (cambio de filtro/página/tras mutación) | Tabla y paginador montados con los datos previos, `aria-busy="true"` en `.customers-results` y `mat-progress-bar` indeterminada de 4 px (primary) con `aria-label="Actualizando clientes"` sobre el borde superior.                    | `KNOWN`, **implementado** (`PAGE.html` L57–60, `PAGE.scss` L37–49; `EVID` §1.12)                                                                      |
| Con datos                                       | Tabla + paginador si `total > pageSize`.                                                                                                                                                                                               | `KNOWN`, **implementado** (rango "1 – 20 de 25", `EVID` §1.9)                                                                                         |
| Vacío sin filtros                               | Título "Sin clientes". Descripción "Aún no hay clientes. Crea el primero para empezar la hoja de vida vehicular." CTA "Nuevo cliente" solo con `CustomersWrite`, **con el mismo estilo que el CTA del header**.                        | `KNOWN` (`PAGE.html` L66–76; cumple `MANUAL` §31 L645). Hoy el CTA es una píldora `mat-flat-button` de 36 px (CL-3)                                   |
| Vacío por filtros                               | Título "Sin resultados". Descripción "Ningún cliente coincide con los filtros. Ajusta la búsqueda o limpia los filtros." Sin CTA. "Limpiar" visible en la barra.                                                                       | `KNOWN` (`PAGE.html` L66–76, `FILTERS.html` L28–30)                                                                                                   |
| Error de carga                                  | `fleet-error-state` (`role="alert"`). Título "No se pudo cargar" con contraste ≥ 4,5. Mensaje = `err.message` o "No se pudieron cargar los clientes.". Botón secundario "Reintentar" (≥ 40 px, borde ≥ 3:1) relanza la misma consulta. | Copy y lógica `KNOWN` (`CONST`, `fleet-error-state.ts` L14–17). Hoy título 3,57 y borde del botón 1,01 (CL-12)                                        |
| Sin permiso de escritura                        | Sin CTA en header ni en vacío. Acciones de fila solo de lectura ("Ver detalle" si existe DC-2); sin "Editar", "Inactivar" ni "Activar". Si no queda ninguna acción, no se renderiza la columna Acciones (`TABLE.ts` L81–87).           | `KNOWN` lógica (`PAGE.ts` L98). **No alcanzable con los roles mock actuales** (ADMIN/OPERATOR tienen escritura, `ROLES` L37–55): se verifica por test |
| Hover de fila                                   | Neutro: `$color-canvas` (IT-7), `$motion-fast`                                                                                                                                                                                         | Hoy `$color-primary-soft` en filas no clicables (`TABLE.scss` L40–42): CL-7                                                                           |
| Búsqueda con solo espacios                      | Se trata como vacía (trim) y no cuenta como filtro activo.                                                                                                                                                                             | `KNOWN` (`fleet-filters.models.ts` L22–24). Nota: `FILTERS.ts` L37–39 (`hasActive`) **no** hace trim y muestra "Limpiar". Inconsistencia LOW          |

### Formulario (alta / edición)

| Estado            | Especificación                                                                                                                                                                                                                                                                                                                                   | Evidencia                                                     |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------- |
| Abierto (alta)    | Título "Nuevo cliente". Tipo = Persona por defecto. Tipo de documento = "CC" por defecto.                                                                                                                                                                                                                                                        | `KNOWN` (`PAGE.ts` L109, L112)                                |
| Abierto (edición) | Título "Editar cliente". Campos precargados desde la fila o desde `getById`.                                                                                                                                                                                                                                                                     | `INFERRED`                                                    |
| Inválido          | Errores bajo cada campo, `aria-invalid="true"` y foco al primer campo inválido. **Sin** mensaje global único (hoy `PAGE.html` L49–51).                                                                                                                                                                                                           | `KNOWN` regla (`MASTER` §12 L188, `PLAYBOOK` L46)             |
| Guardando         | Botón primario con spinner + texto "Guardando…" y `aria-disabled="true"`; los envíos adicionales se ignoran. **Se mantiene el fondo petrol** (no se aplica `.btn:disabled` con `opacity: 0.55` de `STYLES` L226–230, que deja ≈ 2,4:1, contra `MASTER` §10 L170). El diálogo no se cierra con Escape ni con clic en el backdrop mientras guarda. | `INFERRED` (`PLAYBOOK` L57)                                   |
| Éxito             | Se cierra el contenedor, toast y recarga (ver Interactions).                                                                                                                                                                                                                                                                                     | `KNOWN` (alta: `PAGE.ts` L183–237)                            |
| Error de servidor | Alerta dentro del formulario, encima de las acciones (`role="alert"`): texto = `err.message` o "No se pudo guardar el cliente. Revisa los datos e intenta de nuevo.". Se conservan los valores y el botón vuelve a "Guardar".                                                                                                                    | `INFERRED`; fallback de copy `INFERRED`                       |
| Error de unicidad | Mismo canal que el error de servidor (sin mapeo por campo).                                                                                                                                                                                                                                                                                      | `BLOCKED` para mensaje específico/por campo (ver Unknowns B3) |

### Detalle

| Estado        | Especificación                                                                                                              | Evidencia                                          |
| ------------- | --------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| Cargando      | `fleet-skeleton variant="detail"`                                                                                           | `KNOWN` precedente (`vehicle-life.page.html` L1–2) |
| No encontrado | `fleet-error-state` con título "No se pudo cargar el cliente" y mensaje `err.message` ("Cliente no encontrado", `MOCK` L45) | `KNOWN` mensaje mock                               |
| Con datos     | Ver Interactions → Detalle                                                                                                  | `REQUIRES_DECISION` (DC-2)                         |

### Inactivación / activación

| Estado        | Especificación                                                                            | Evidencia          |
| ------------- | ----------------------------------------------------------------------------------------- | ------------------ |
| Confirmando   | `fleet-confirm-dialog` abierto                                                            | `KNOWN` componente |
| Procesando    | Sin estado visual específico (mock 200 ms). La fila conserva su valor hasta la respuesta. | `INFERRED`         |
| Éxito / error | Toast + recarga / toast de error sin cambios                                              | `INFERRED`         |

Disabled genérico: `NOT_DEFINED` en esta pantalla (no hay controles deshabilitados permanentes).

---

## Interactions

### 1. Listado

**Columnas** (basadas en `MODEL` L5–24; definidas en `CONST`). Columnas adicionales de la referencia (fecha de registro, email bajo el nombre, avatar): DC-16, DC-17 y DC-18.

| Columna   | Valor                                                                                                                           | Evidencia                                                                                                                                                                                                                                          |
| --------- | ------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Nombre    | `customerDisplayName(c)` (`MODEL` L26–31)                                                                                       | `KNOWN`                                                                                                                                                                                                                                            |
| Tipo      | Badge "Persona" / "Empresa", `tone-muted`                                                                                       | `KNOWN` (`CONST` L61–67)                                                                                                                                                                                                                           |
| Documento | PERSON: `documentType` + espacio + `documentNumber` ("CC 1234567890"). COMPANY: `"NIT " + nit` ("NIT 800999888-1"). Vacío: "—". | Hoy solo el número (`CONST` L71). Prefijo `INFERRED`: la clave de unicidad es (`documentType`, `documentNumber`) (`API-02` L33), y sin el tipo dos documentos iguales de distinto tipo no se distinguen. Alternativa aceptable: mantener el actual |
| Contacto  | `phone` o, si no hay, `email`; si no hay ninguno, "—"                                                                           | `KNOWN` (`CONST` L78)                                                                                                                                                                                                                              |
| Estado    | Badge "Activo" (`tone-ok` hasta crear D3, luego `$color-success-text`) / "Inactivo" (`tone-muted`, D11)                         | `KNOWN`; Inactivo **implementado** (`CONST` L86)                                                                                                                                                                                                   |
| Acciones  | Según permisos (abajo)                                                                                                          | `KNOWN` patrón (`TABLE.html` L28–67)                                                                                                                                                                                                               |

Las cabeceras usan capitalización normal: "Nombre", "Tipo", "Documento", "Contacto", "Estado", "Acciones" (D12).

**Búsqueda y filtros** (`CONST` L25–50, `KNOWN`):

- Buscar: placeholder "Nombre, documento, NIT…" (copy alternativo: DC-15). El mock busca por nombre visible, `documentNumber`, `nit` y `email` (`MOCK` L20–31); **no** por teléfono ni persona de contacto, así que el placeholder no debe prometer "contacto".
- Tipo: Todos / Persona / Empresa. Estado: Todos / Activo / Inactivo. Default: Todos (`CONST` L25–50).
- **Debounce de búsqueda: 300 ms**, solo en el campo de texto. Tipo, Estado y "Limpiar" disparan la consulta de inmediato. **Implementado** (`CONST` `CUSTOMER_SEARCH_DEBOUNCE_MS`, `PAGE.ts` L130–157).
- Trim del texto antes de consultar; vacío → `search: undefined`. Sin longitud mínima (`NOT_DEFINED`; recomendación `INFERRED`: ninguna).
- No se repite la consulta si la query resultante es idéntica a la anterior (`distinctUntilChanged` sobre la query serializada). `INFERRED`.
- **Cancelación de resultados obsoletos**: una sola tubería `query$ → switchMap(repo.list)`, de modo que una respuesta antigua nunca sobrescribe a una más reciente. **Implementado** (`PAGE.ts` L130–157), sin cambios de contrato.
- Cualquier cambio de filtro devuelve a la página 1.

**Ordenación**:

- `ListQuery` no tiene `sort` (`COMMON` L17–21) y `API-02` L5 no expone parámetro de orden → server-side `BLOCKED`.
- `fleet-table` no implementa `MatSort` (`TABLE.ts` L30–43). Ordenar en cliente solo afecta a la página actual (≤ pageSize filas de `total`) y daría un orden engañoso.
- → **DC-4** (recomendación: omitir la ordenación en MVP1; las cabeceras no son interactivas).

**Paginación** (funcional):

- El repo es base 1 (`MOCK` L33–35) y `MatPaginator` base 0: `page = pageIndex + 1`; `[pageIndex] = response.page - 1`. `KNOWN`.
- `[total] = response.total` y `(pageChange)` conectado. **Implementado** (`PAGE.html` L78–87, `PAGE.ts` L239–245).
- Tamaño de página: `API-02` L5 no incluye `pageSize`; `API-00` L21–34 define la paginación estándar `?page=1&pageSize=20`. El mock usa 20 por defecto (`MOCK` L34) y `fleet-table` 10 por defecto con opciones `[5, 10, 25, 50]` (`TABLE.ts` L49, `TABLE.html` L88). → **DC-5** (recomendación: enviar solo `page`, tomar `pageSize` de la respuesta (= 20) y ocultar el selector de tamaño). **Implementado** con la opción A (`[hidePageSize]="true"`).
- Mostrar el paginador solo si `total > pageSize`. **Implementado**. Paginación numerada como en `REF`: DC-19.
- Tras una mutación que deja vacía la página actual (p. ej., inactivar el último registro de la página 2 con filtro Estado = Activo), volver a la página anterior. `INFERRED`.
- Idioma: etiquetas en español y rango "1 – 20 de 25". **Implementado** con `FleetPaginatorIntl` en los `providers` de `fleet-table` (`INTL`, `TABLE.ts` L40), no como provider global: cubre todas las tablas porque `fleet-table` es el único consumidor de `mat-paginator` (IT-1a; riesgo R15). Botones del paginador de 36 px: CL-8.

**Acciones por fila** (`TABLE.html` L32–64: 1 acción = botón de texto; 2+ = menú `more_vert`):

| Permiso              | Fila ACTIVE                       | Fila INACTIVE                   |
| -------------------- | --------------------------------- | ------------------------------- |
| Con `CustomersWrite` | Ver detalle* · Editar · Inactivar | Ver detalle* · Editar · Activar |
| Sin `CustomersWrite` | Ver detalle*                      | Ver detalle*                    |

\* Solo si se implementa el detalle (DC-2). Sin detalle y sin escritura, no hay columna Acciones.

- `aria-label` del trigger: hoy fijo "Más acciones de la fila" (`TABLE.html` L46). Recomendación `INFERRED` (MEDIUM): "Acciones de {nombre}". Requiere un input opcional en `fleet-table`.
- **No** usar `clickableRows` en Clientes: la fila con `role="button"` (`TABLE.html` L71–79) contiene otro botón (menú), y un control interactivo anidado viola WCAG 4.1.2. Navegar al detalle desde la acción "Ver detalle". `INFERRED` (riesgo también presente en Vehículos, fuera de alcance).
- "Inactivar" no se marca `danger` (estado reversible; `MANUAL` §14 L314–317 reserva danger para eliminar/crítico). `INFERRED`.

### 2. Alta y edición

**Contenedor** → **DC-1**. Evaluación:

| Opción                                       | A favor                                                                                                                                                               | En contra                                                                                      | Rutas                                                 |
| -------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| A. Diálogo (`MatDialog`) — **recomendada**   | Focus trap, Escape y retorno de foco nativos; no saca al usuario del listado ni de su página/filtros; reutilizable en el detalle; "Modal" figura en `MANUAL` §30 L620 | El formulario de empresa (8 campos) necesita 640 px; en móvil, pantalla completa               | Sin cambio                                            |
| B. Panel lateral (drawer)                    | Mantiene la tabla visible; "Drawer" figura en `MANUAL` §30 L621                                                                                                       | No existe componente shared de drawer (habría que crearlo); el foco hay que gestionarlo a mano | Sin cambio                                            |
| C. Página `/app/customers/new` y `/:id/edit` | Enlace directo; precedente `orders/new` (`ROUTES` L90–96)                                                                                                             | Pierde el contexto del listado; el precedente es un wizard multipaso, no un formulario corto   | **Requiere cambio de rutas → `BLOCKED` en esta fase** |
| D. Inline (actual)                           | Ya existe                                                                                                                                                             | Desplaza la tabla, sin edición, sin gestión de foco (`PAGE.html` L21–54; CL-11)                | —                                                     | Descartada `INFERRED` |

**Campos** (solo `MODEL` L10–23 y `API-02` L12–29):

| Campo            | Tipo                                                                                                             | Label (copy)        | Obligatorio                | Evidencia                                                                                      |
| ---------------- | ---------------------------------------------------------------------------------------------------------------- | ------------------- | -------------------------- | ---------------------------------------------------------------------------------------------- |
| `type`           | Selector de 2 opciones: Persona / Empresa (recomendado: radio group con `fieldset` + `legend` "Tipo de cliente") | Tipo de cliente     | Sí                         | `KNOWN` (`PAGE.ts` L109). Control `INFERRED` (hoy `select`)                                    |
| `firstName`      | texto, `autocomplete="given-name"`                                                                               | Nombres             | Sí                         | `KNOWN` (`API-02` L34 "nombres")                                                               |
| `lastName`       | texto, `autocomplete="family-name"`                                                                              | Apellidos           | **DC-6** (recomendado: no) | `REQUIRES_DECISION`                                                                            |
| `documentType`   | texto, default "CC"                                                                                              | Tipo de documento   | Recomendado: sí            | **DC-7** (lista de valores sin fuente; obligatoriedad `INFERRED` por clave única `API-02` L33) |
| `documentNumber` | texto, `inputmode="text"`                                                                                        | Número de documento | Sí                         | `KNOWN` (`API-02` L34)                                                                         |
| `legalName`      | texto, `autocomplete="organization"`                                                                             | Razón social        | Sí                         | `KNOWN` (`API-02` L34)                                                                         |
| `tradeName`      | texto                                                                                                            | Nombre comercial    | No                         | `KNOWN` (sin regla)                                                                            |
| `nit`            | texto                                                                                                            | NIT                 | Sí                         | `KNOWN` (`API-02` L34)                                                                         |
| `contactName`    | texto, `autocomplete="name"`                                                                                     | Persona de contacto | No                         | `KNOWN` (sin regla). Hoy "Contacto" (`PAGE.html` L40)                                          |
| `phone`          | `type="tel"`, `autocomplete="tel"`                                                                               | Teléfono            | No                         | `KNOWN`. Formato: **DC-8**                                                                     |
| `email`          | `type="email"`, `autocomplete="email"`                                                                           | Correo electrónico  | No                         | `KNOWN`. Formato: **DC-8** (hoy se acepta "correo-invalido")                                   |
| `address`        | texto, `autocomplete="street-address"`                                                                           | Dirección           | No                         | `KNOWN`                                                                                        |
| `status`         | — (no se muestra)                                                                                                | —                   | Alta = `ACTIVE`            | `KNOWN` default (`PAGE.ts` L219). No mostrar: **DC-12**                                        |

- Orden PERSON: Tipo · Nombres · Apellidos · Tipo de documento · Número de documento · Teléfono · Correo electrónico · Dirección (ancho completo). `KNOWN` orden actual (`PAGE.html` L24–44).
- Orden COMPANY: Tipo · Razón social · Nombre comercial · NIT · Persona de contacto · Teléfono · Correo electrónico · Dirección (ancho completo). `KNOWN`.
- Labels sin abreviaturas ("Tipo doc." → "Tipo de documento"): `MANUAL` §28 L577 "Labels claros". `INFERRED`.
- Marca de obligatorio: asterisco visual con `aria-hidden="true"` + `required`/`aria-required="true"`, y una nota al inicio del formulario: "Los campos con * son obligatorios.". `INFERRED`.
- Cambiar de tipo en el alta oculta los campos del otro tipo, y **el payload solo incluye los campos del tipo seleccionado + compartidos**. Hoy `save()` envía todos los campos no vacíos (`PAGE.ts` L183–237): si se escribe en Nombres y luego se pasa a Empresa, `firstName` viaja con COMPANY. `KNOWN` defecto.
- Edición: tipo de solo lectura → **DC-9** (recomendado).

**Validación**:

- Momento: al enviar y al perder el foco un campo tocado (`touched`). `INFERRED`.
- Trim: un campo con solo espacios cuenta como vacío. `KNOWN` (`PAGE.ts` L187, L192).
- Copys de error (propuesta `INFERRED`; si se aprueba pasa a exacto):
  - Nombres: "Ingresa los nombres."
  - Apellidos (si DC-6 = obligatorio): "Ingresa los apellidos."
  - Tipo de documento: "Ingresa el tipo de documento."
  - Número de documento: "Ingresa el número de documento."
  - Razón social: "Ingresa la razón social."
  - NIT: "Ingresa el NIT."
  - Correo (si DC-8 aprueba formato): "Ingresa un correo válido, por ejemplo nombre@empresa.com."
- Al enviar con errores: ninguna petición y foco al primer campo inválido en orden visual. `INFERRED`.

**Foco y accesibilidad del formulario**:

- Foco inicial: alta → control Tipo de cliente; edición → primer campo editable (Nombres / Razón social). `INFERRED` (`MatDialog` `autoFocus: 'first-tabbable'` o `cdkFocusInitial`).
- Cada control con `<label for>` (o label envolvente, patrón actual `PAGE.html` L24–30) y error con `id` único, referenciado en `aria-describedby` solo cuando existe el error; `aria-invalid="true"` solo si es inválido y está tocado/enviado.
- Errores de campo: aparecen en el DOM junto al campo. El anuncio se produce al recibir el foco (vía `aria-describedby`); **no** usar `role="alert"` por campo (evita ráfagas de anuncios). `INFERRED`.
- Error de servidor: `role="alert"`, y el foco **no** se mueve (el anuncio basta). `INFERRED`.
- Diálogo: `aria-labelledby` → título; Escape = Cancelar (salvo mientras guarda); al cerrar, el foco vuelve al disparador ("Nuevo cliente" o el trigger de la fila). `KNOWN` comportamiento por defecto de `MatDialog` (`restoreFocus`). Si el disparador fue un ítem de `mat-menu` (destruido al cerrarse), pasar explícitamente el trigger `more_vert` como destino de retorno. `INFERRED`.
- Cerrar con cambios sin guardar: `NOT_DEFINED` → **DC-13**.

**Doble envío**: un signal `saving`. Mientras está activo, `submit` no hace nada (aunque se pulse Enter) y se aplica el estado "Guardando" de States. `KNOWN` problema (hoy no hay protección, `PAGE.ts` L183–237); solución `INFERRED`.

**Éxito**:

- Alta: cerrar, toast "Cliente creado" (`KNOWN`, `PAGE.ts` L231) y recargar la **página 1** con los filtros vigentes (el mock inserta al inicio, `MOCK` L60). `INFERRED`.
- Edición: cerrar, toast "Cliente actualizado" (`INFERRED`) y recargar la página actual.

**Error de unicidad**: `API-02` L33 define la regla, pero no hay contrato de error por campo. `API-00` L36–46 define `{ code, message, details }` con códigos sugeridos (`VALIDATION_ERROR`, `CONFLICT`), y `REPO` no expone `code` (los errores llegan como `Error`, `MOCK` L45/L76). El mock no valida unicidad (`MOCK` L48–71). → Mostrar `err.message` en la alerta del formulario. No inventar códigos ni marcar un campo concreto. `BLOCKED` (B3).

**PATCH y campos vaciados**: si en edición se borra un campo opcional (p. ej., el correo), enviarlo como `undefined` no lo borra en un PATCH JSON (la clave se omite al serializar). El mock sí lo sobrescribe (`MOCK` L78–83). Semántica `UNKNOWN` en el contrato → riesgo R6.

### 3. Detalle

→ **DC-2** (contenedor) y **DC-3** (vehículos).

| Opción                                         | A favor                                                                                                                                   | En contra                                                                                                                  |
| ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| A. Ruta `/app/customers/:id` — **recomendada** | Coherente con `vehicles/:id` y `orders/:id` (`ROUTES` L61–67, L97–103); enlace directo; botón atrás del navegador; espacio para vehículos | Requiere añadir la ruta con `data.permissions: [NavCustomers]` → **`BLOCKED` en esta fase** (cambiar rutas está prohibido) |
| B. Diálogo o panel sin ruta                    | Sin cambio de rutas                                                                                                                       | Sin enlace directo; el diálogo queda saturado si además muestra vehículos; incoherente con los otros detalles              |

Contenido (opción A, patrón `vehicle-life.page.html` L6–11 y `order-detail.page.html` L6–13):

- `fleet-page-header`: título = `customerDisplayName`; descripción = "Persona" | "Empresa" + " · " + documento (formato de la columna Documento). Acciones: badge de estado, "Editar" y "Inactivar"/"Activar" (solo con `CustomersWrite`), y "Volver" (`.btn.ghost`, enlace a `/app/customers`). `INFERRED` sobre precedentes `KNOWN`.
- Sección "Datos del cliente" (`.card` + `<dl>` en 2 columnas ≥ 1024 px, 1 columna por debajo):
  - PERSON: Tipo de documento, Número de documento, Nombres, Apellidos.
  - COMPANY: NIT, Razón social, Nombre comercial, Persona de contacto.
  - Compartidos: Teléfono, Correo electrónico, Dirección. Vacío → "—".
- Sección "Registro": Creado (`createdAt`) y Actualizado (`updatedAt`), con formato numérico `dd/MM/yyyy HH:mm`. No hay `LOCALE_ID` español, así que `DatePipe` con formatos de texto saldría en inglés. Precedente de formato numérico: `vehicle-life.page.html` L19. `createdBy`/`updatedBy` no se muestran (son IDs de usuario sin resolución en UI). `INFERRED`.
- Sección "Vehículos" (DC-3): `VehicleRepository.list(businessId, { customerId })` (contrato existente: `API-03` L5; repo L5; mock L24–26). Tabla `fleet-table` con Placa, Vehículo, Km y Estado; acción "Hoja de vida" → `/app/vehicles/:id`. Vacío: "Este cliente no tiene vehículos registrados." (`INFERRED`).
- Órdenes del cliente: `ServiceOrderRepository.list` no filtra por `customerId` (`service-order.repository.ts` L10; `API-06` L5) → `BLOCKED` (B5). No incluir.

### 4. Activación / inactivación

- Mecanismo: `update(businessId, id, { status: 'INACTIVE' | 'ACTIVE' })` (`REPO` L10). Sin delete. `KNOWN`.
- Inactivar → confirmación con `FleetDialogService.confirm`:
  - Título: "¿Inactivar cliente?"
  - Mensaje: "{customerDisplayName} quedará inactivo. Podrás activarlo de nuevo cuando quieras." (ej.: "Juan Pérez quedará inactivo. …")
  - Confirmar: "Inactivar" (primary, `danger: false`). Cancelar: "Cancelar".
  - Copy `INFERRED` (propuesta); la identificación por `customerDisplayName` es requisito del handoff.
  - A11y: `role="dialog"` con título (`mat-dialog-title`, `DIALOG.html` L1); Escape = cancelar sin petición; foco inicial en el contenedor (`autoFocus: 'dialog'`, `DIALOG.service` L20); al cerrar, retorno al trigger de la fila (ver nota de `mat-menu` en Alta y edición). `KNOWN` comportamiento de `MatDialog`; retorno explícito `INFERRED`.
- Activar: sin confirmación (no restringe nada; reversible) → **DC-11** (recomendado). Toast "Cliente activado".
- Tras el éxito: toast "Cliente inactivado" / "Cliente activado" y **recarga de la consulta vigente** (una petición). Con Estado = Todos la fila permanece con el badge actualizado; con Estado = Activo la fila desaparece. Foco: al trigger de la fila si sigue existiendo; si no, al contenedor de la tabla (`tabindex="-1"`). `INFERRED`.
- Error: `toast.error("No se pudo actualizar el estado del cliente. Intenta de nuevo.")`, sin cambios en la fila. `INFERRED`.
- Restricciones de negocio: `API-02` L35 solo prohíbe el **borrado físico** con vehículos/órdenes; sobre inactivar no dice nada → **DC-10**. Si se decide prohibirlo con órdenes abiertas → `BLOCKED` (no hay consulta de órdenes por cliente, B5/B6).
- Auditoría: `API-02` L38–40 y `API-00` L50–51 exigen `CUSTOMER_UPDATED`, y `MOCK.update` no la registra (`MOCK` L73–86; `create` sí, L61–69) → dependencia de data-access fuera de alcance: `BLOCKED` para la auditoría (B2), **no** para la UI.

---

## Compatibilidad con D1–D13 (Clientes)

| Decisión                                 | Aplicación en Clientes                                                                                                                                                                                                                                                                                                                 | Estado                                                                                                                                        |
| ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| D1 Paleta = MASTER + tokens              | Solo `$color-*` existentes y los de D3 al crearse; sin hex sueltos                                                                                                                                                                                                                                                                     | VALIDATED                                                                                                                                     |
| **D2** Botón principal petrol            | "Nuevo cliente", "Guardar" y "Inactivar" (confirmar) en `$color-primary` (7,87:1). Retirar `.btn.accent` (`PAGE.html` L8) y su override (`PAGE.scss` L30–34). El CTA del estado vacío debe ser el mismo botón (CL-3)                                                                                                                   | **VALIDATED** · **no implementado** (CL-2, CL-3). Gobierna `.btn` global + botón de `fleet-empty-state`                                       |
| D3 Tokens semánticos accesibles          | Al crearse desbloquea B7: "Activo" 3,00 → 6,49 (`$color-success-text`), error de campo 4,37 → 7,20 (`$color-field-error-text`), bordes de control 1,23/1,48 → 3,69 (`$color-control-border`). También sirve a CL-5 (cabecera, `$color-neutral-text`), CL-9 (foco, `$color-focus-ring`) y CL-12 (título de error, `$color-danger-text`) | **Aprobado, no creado** (`_colors.scss` sin esos tokens al 2026-10-12). Ya no requiere decisión; espera el paso F0 del plan de `DECISIONS.md` |
| **D4** Títulos Inter 32 px               | H1 "Clientes" Inter 32/700. Requiere cambiar el shared `fleet-page-header` (hoy Manrope 24, `PH.ts` L34–39) y la regla global `h1` (`STYLES` L108–112), y migrar Clientes del `.page-header` legacy                                                                                                                                    | **VALIDATED** · **no implementado** (CL-1). Cambio global (pasos F2 y F3 de `DECISIONS.md`, IT-10), no exclusivo de Clientes                  |
| D5 Breakpoints 640/1024/1440             | Formulario 2→1 columnas en 1024; header y filtros según el shell                                                                                                                                                                                                                                                                       | VALIDATED (valores en `APP_SHELL_SPEC.md`; hoy 900 px en código)                                                                              |
| D6 Navegación según manual               | No afecta a la pantalla                                                                                                                                                                                                                                                                                                                | N/A (shell)                                                                                                                                   |
| D7 Topbar sobria                         | No afecta a la pantalla                                                                                                                                                                                                                                                                                                                | N/A (shell)                                                                                                                                   |
| **D8** CRUD completo                     | Listado + alta + edición + inactivación implementables con el contrato actual. Detalle con ruta requiere cambio de rutas. Borrado físico no existe                                                                                                                                                                                     | **REQUIRES_DECISION** parcial (DC-1, DC-2) + **BLOCKED** parcial (ruta de detalle, ordenación, auditoría mock)                                |
| **D9** Tabla móvil con scroll horizontal | Anchos mínimos por columna (784 px sin Acciones), scroll en `.fleet-table-scroll`, paginador fuera del scroll, sin scroll de página                                                                                                                                                                                                    | **VALIDATED** · **implementado** (CL-13 conforme)                                                                                             |
| D10 Ancho máximo de contenido            | Lo hereda del shell                                                                                                                                                                                                                                                                                                                    | N/A (shell)                                                                                                                                   |
| **D11** Inactivo neutral                 | `tone-muted` (16,3:1)                                                                                                                                                                                                                                                                                                                  | **VALIDATED** · **implementado** (`CONST` L86). Observación CL-6: idéntico al chip de Tipo; sin acción                                        |
| **D12** Capitalización normal            | Cabeceras "Nombre", "Tipo"… sin `uppercase`; copy con mayúscula inicial                                                                                                                                                                                                                                                                | **VALIDATED** · **implementado** (`TABLE.scss` L63–71). El color de la cabecera no cumple AA: CL-5 / IT-8                                     |
| D13 Normalizar documentación             | Esta spec usa la convención `design-system/screens/<slug>/<SLUG>_SPEC.md`                                                                                                                                                                                                                                                              | VALIDATED                                                                                                                                     |

---

## Auditoría complementaria 2026-10-12 — listado de Clientes

**Alcance:** el listado de `/app/customers` tal como está tras el lote con PASS del Visual Auditor. Ese lote incluye:

- paginación funcional;
- debounce de 300 ms con `switchMap`;
- `minWidth` por columna y scroll en `.fleet-table-scroll`;
- "Inactivo" en `tone-muted`;
- recarga con `aria-busy` y `mat-progress-bar`;
- `MatPaginatorIntl` en español;
- cabeceras sin mayúsculas.

No cubre alta, edición, detalle ni inactivación, que no existen todavía. Es design-only: propone, no cambia decisiones.

**Fuentes:**

- `EVID` §1.7–1.13, §2.3–2.4 y §3.2: Chromium, DPR 1, viewports 1440×900, 1024×768, 768×1024 y 390×844, estados forzados en runtime.
- `REF`: referencia de composición.
- Código: cada línea citada se verificó el 2026-10-12.

**Convenciones:**

- Causa raíz **CONFIRMADA**: la línea citada produce el valor medido.
- **HIPÓTESIS**: plausible, sin verificación directa.
- Prioridad: la escala de Fidelity.
- Estado: `ABIERTO` · `CONFORME` (observación sin acción).

### Resumen

| ID    | Hallazgo                                                                                            | Clase                                                 | Prioridad     | Estado              | Ámbito           |
| ----- | --------------------------------------------------------------------------------------------------- | ----------------------------------------------------- | ------------- | ------------------- | ---------------- |
| CL-1  | Encabezado legacy; H1 Manrope 24                                                                    | Defecto confirmado (D4)                               | CRITICAL      | ABIERTO             | Feature + global |
| CL-2  | CTA accent 2,21, radio 4; 2 líneas a 390                                                            | Defecto confirmado (D2, AA)                           | CRITICAL      | ABIERTO             | Feature + global |
| CL-3  | Dos estilos de botón para "Nuevo cliente"                                                           | Defecto confirmado (consistencia)                     | HIGH          | ABIERTO             | Shared           |
| CL-4  | Controles con dos especificaciones; filtros 37,59 px; bordes < 3:1; placeholder 3,25; selects fijos | Defecto confirmado (D3, IT-4)                         | HIGH          | ABIERTO             | Shared + global  |
| CL-5  | Texto de cabecera de tabla 4,34                                                                     | Defecto confirmado (AA)                               | HIGH          | ABIERTO             | Shared           |
| CL-6  | "Inactivo" idéntico a "Persona"/"Empresa"                                                           | Observación                                           | LOW           | CONFORME (D11)      | Feature          |
| CL-7  | Hover menta en filas no clicables; "Activo" 2,91                                                    | Defecto confirmado                                    | MEDIUM        | ABIERTO             | Shared           |
| CL-8  | Botones del paginador 36×36                                                                         | Defecto confirmado (IT-4)                             | HIGH          | ABIERTO             | Shared           |
| CL-9  | Foco sin anillo tokenizado en `.btn`, "Limpiar" y paginador                                         | Defecto confirmado (a11y)                             | CRITICAL      | ABIERTO             | Global + shared  |
| CL-10 | Orden de foco                                                                                       | Observación                                           | —             | CONFORME            | —                |
| CL-11 | Formulario inline: desplaza la tabla, sin obligatorios ni foco                                      | Defecto conocido (se retira con DC-1)                 | HIGH          | ABIERTO (fase CRUD) | Feature          |
| CL-12 | Estados: título de error 3,57, "Reintentar" invisible, marca vacía, skeleton corto                  | Defecto confirmado (error, vacío) + mejora (skeleton) | HIGH / MEDIUM | ABIERTO             | Shared + feature |
| CL-13 | Responsive: scroll interno, sin desborde                                                            | Observación (D9)                                      | —             | CONFORME            | —                |

**Clasificación**

- **Defectos confirmados** (medidos y con causa raíz en código): CL-1, CL-2, CL-3, CL-4, CL-5, CL-7, CL-8, CL-9, CL-12 (error y vacío) y CL-11 (desplazamiento y falta de obligatorios).
- **Hipótesis:**
  - CL-11: el foco no se mueve tras un clic real. Se abrió con `.click()` JS, pero el código no llama a `focus()`, así que se espera lo mismo.
  - CL-9: el foco del paginador queda oculto porque el tema no incluye `mat.strong-focus-indicators()` (comportamiento por defecto de Material, `INFERRED`).
  - CL-8: el tamaño de 36 px procede de la densidad −1 del tema.
  - CL-12: el salto de 175 → 1055 px del skeleton empeora la carga percibida (CLS no medido).
  - CL-10: el orden de foco sale del DOM, no de tabular con la tecla Tab (`EVID` §4.2).
- **Observaciones conformes:** CL-6, CL-10, CL-13.
- **Preferencias estéticas** (sin acción salvo decisión): avatar, iconos en selects y teléfono, punto en el chip "Activo", densidad de 8 filas de 2 líneas, flecha de orden. Ver "Diferencias con la referencia".

### Hallazgos

#### CL-1 — Encabezado legacy con H1 Manrope 24 · CRITICAL · ABIERTO

- **Hallazgo:** `div.page-header` legacy con H1 Manrope 24 / 700 y tracking −0,6. D4 fija Inter 32 / 700.
- **Evidencia:** `EVID` §1.7, igual en los 4 viewports. §1.13: Vehículos y Usuarios, idénticos.
- **Causa raíz CONFIRMADA:**
  - `PAGE.html` L2–10: `div.page-header`.
  - `STYLES` L108–112: `h1, h2, .brand-title` en Manrope.
  - `STYLES` L122–127: `.page-header h1` con `$font-size-2xl` (24) en Manrope.
  - `PAGE.scss` L15–28: overrides (`margin-bottom: $spacing-md`, tracking −0,025em, `max-width: 36rem`).
  - Migrar a `fleet-page-header` **no basta**: su H1 también usa `$font-size-2xl` + `$font-family-brand` (`PH.ts` L34–39).
- **Afectados:**
  - Feature: `PAGE.html`, `PAGE.scss`.
  - Shared y global: `PH.ts` (estilo del H1), `STYLES` L108–112 y L114–131. Transversal: 13 plantillas con `.page-header` y overrides locales en 7 features (DS-1).
- **Impacto:** jerarquía por debajo del manual (§9, H1 de 32 px); conviven dos encabezados en la app.
- **Solución con componentes existentes:**
  - Usar `<fleet-page-header title="Clientes" [description]>` con el CTA en su slot de contenido.
  - H1 de `PH.ts` con `$font-family-sans`, `$font-size-3xl`, `$font-weight-bold` y `$line-height-tight`.
  - Quitar `h1` de la regla Manrope global; `h2` según el pendiente n.º 8.
  - Eliminar `PAGE.scss` L15–28.
- **AC:** AC-L1, AC-L19.
- **Riesgos de regresión:**
  - Crecen 8 px los H1 de dashboard, detalle de orden y hoja de vida (los 3 usos actuales de `fleet-page-header`).
  - La separación header → filtros de Clientes pasa de 16 a 20 px (DS-3).
  - El Login no se afecta: fija Manrope en `login-hero.scss` L19.
- **`DECISIONS.md`:** D4 (VALIDATED), IT-10 (fases F2 y F3); pendiente n.º 8.

#### CL-2 — CTA accent (2,21), radio 4 y 2 líneas a 390 · CRITICAL · ABIERTO

- **Hallazgo:** "Nuevo cliente" en accent con texto blanco y radio 4, sin icono. A 390 px se parte en 2 líneas.
- **Evidencia:** `EVID` §1.7.
  - Colores #19C3B1 / #FFFFFF: 2,21.
  - Tamaño: 137,9×40,78 a 1440; 90,1×63,97 a 390.
- **Causa raíz CONFIRMADA:**
  - `PAGE.html` L8: `class="btn accent"`.
  - `STYLES` L232–235: `.btn.accent` con texto blanco.
  - `PAGE.scss` L30–34: `$radius-sm` y padding `.55rem 1rem`.
  - `STYLES` L114–120: `.page-header` en flex sin apilado, así que a 390 el CTA se comprime.
- **Afectados:**
  - Feature: `PAGE.html` L8, `PAGE.scss` L30–34.
  - Global: `.btn` (`STYLES` L210–235). Transversal: 11 usos de `btn accent` y 6 overrides `:host .btn.accent` (DS-1).
- **Impacto:** falla AA (1.4.3) en la acción principal; contradice D2; el CTA de 2 líneas resulta frágil en móvil.
- **Solución:**
  - `class="btn"` (petrol, 7,87) dentro de `fleet-page-header`, que apila en ≤ 900 px (`PH.ts` L53–57).
  - `white-space: nowrap` en `.btn`.
  - Radio `$radius-md` y alto de 40 px desde `.btn` global (IT-11, IT-4).
  - Icono "+" solo si se aprueba la iconografía (pendiente n.º 4).
- **AC:** AC-L2.
- **Riesgos de regresión:**
  - `nowrap` global puede desbordar textos largos a 390, por ejemplo "Nueva orden · cambio de aceite" del dashboard.
  - Las otras 10 apariciones de `btn accent` no se cambian desde Clientes: dependen del pendiente n.º 7.
- **`DECISIONS.md`:** D2 (VALIDATED en la app autenticada), IT-11 (fases F1 y F3); pendiente n.º 7. Precisión nueva: `white-space: nowrap` en `.btn`.

#### CL-3 — Dos estilos de botón para "Nuevo cliente" · HIGH · ABIERTO

- **Hallazgo:** la misma acción tiene dos formas.
  - Header: `.btn.accent`, radio 4, 40,78 px, 16 / 600.
  - Estado vacío: `mat-flat-button` petrol, píldora (radio 9999), 36 px, 14 / 500.
- **Evidencia:** `EVID` §1.7 y §1.12.
- **Causa raíz CONFIRMADA:**
  - `EMPTY.html` L6 usa `mat-flat-button color="primary"` con la forma y la densidad del tema M3 (`STYLES` L16–24, `density: -1`).
  - Conviven dos sistemas de botón: `.btn` en las features y `MatButton` en 3 componentes shared (`EMPTY.html` L6, `ERROR.html` L5 y `fleet-confirm-dialog.html` L6–10).
- **Afectados:**
  - Shared: `EMPTY.html` (8 pantallas), `ERROR.html` (11), `fleet-confirm-dialog.html` (todos los confirm).
  - Feature: ninguno.
- **Impacto:** incoherencia visual y un target de 36 px (< 40).
- **Solución:** un único sistema. Los 3 componentes shared usan `.btn` (primario) y `.btn.ghost` (secundario) sin cambiar inputs ni outputs (IT-12, opción A).
- **AC:** AC-L20.
- **Riesgos de regresión:**
  - Se pierde el ripple de Material.
  - El diálogo de confirmación cambia de aspecto en toda la app.
  - `mat-dialog-close` y `cdkFocusInitial` funcionan sobre `<button>` nativo (`INFERRED`).
- **`DECISIONS.md`:** D2; IT-9 (pide el mismo estilo de CTA, sin fijar el sistema); IT-12 (nuevo, `REQUIRES_DECISION`).

#### CL-4 — Controles con dos especificaciones · HIGH · ABIERTO

- **Hallazgo:**
  - Filtros: 37,59 px, radio 4, borde #CBD5E1 (1,48), placeholder #64748B × 0,8 (3,25). Los selects miden 176 px fijos incluso a 390 px, con 277 px disponibles.
  - "Limpiar": 80,2×37,59.
  - Formulario inline: 43,08 px, radio 8, borde #E2E8F0 (1,23).
- **Evidencia:** `EVID` §1.8 y §1.11.
- **Causa raíz CONFIRMADA:**
  - `FILTERS.scss`: L22 (`width: 11rem`), L42 (`height: 2.35rem`), L43 (`$color-border-strong`), L44 (`$radius-sm`), L64–67 (placeholder con `opacity: .8`), L80–83 ("Limpiar").
  - `STYLES` L183–193: inputs globales con `$color-border`, `$radius-md` y padding `.65rem` (43 px).
- **Afectados:**
  - Shared: `FILTERS.scss` (8 pantallas).
  - Global: inputs de `STYLES` (todos los formularios).
  - Feature: ninguno; el formulario inline se retira con DC-1.
- **Impacto:** incumple WCAG 1.4.11 (bordes) y 1.4.3 (placeholder); queda por debajo de los 40 px (IT-4); radios incoherentes (4 frente a 8).
- **Solución con D3:** un único control de 40 px.
  - Alto: `$spacing-3xl`.
  - Radio: `$radius-md`.
  - Borde `$color-control-border` (3,69 / 3,49 / 3,36), hover `$color-control-border-hover` y foco según CL-9.
  - Placeholder en `$color-text-secondary` sin opacidad (4,76).
  - Por debajo de 640 px, `.filter-control` a ancho completo; desde 640 se mantienen los 11rem.
- **AC:** AC-L21, AC-L22.
- **Riesgos de regresión:**
  - Las barras de filtros de 8 pantallas crecen 2,4 px.
  - Los formularios con inputs globales bajan de 43 a 40 px.
  - El borde más oscuro pesa más en pantallas densas; por eso D3 eligió #7A8699 frente a #64748B.
- **`DECISIONS.md`:** D3 (6c-A); IT-4 (fases F1 y F2). Precisión nueva: placeholder con `opacity: .8` (3,25).

#### CL-5 — Texto de cabecera de tabla 4,34 · HIGH · ABIERTO

- **Hallazgo:** `th` 12 / 500 en #64748B sobre #F1F5F9: 4,34 (< 4,5).
- **Evidencia:** `EVID` §1.9.
- **Causa raíz CONFIRMADA:**
  - `TABLE.scss` L32 (fondo `$color-surface-muted`) + L65 (`$color-text-secondary`).
  - Origen documental: IT-2 propuso `$color-text-secondary` calculando 4,76 "sobre blanco", pero la fila de cabecera no es blanca.
- **Afectados:** shared `TABLE.scss` (8 pantallas).
- **Impacto:** falla AA en texto de 12 px.
- **Solución:** texto `$color-neutral-text` (D3: 6,92 sobre `#F1F5F9`) con el fondo sin cambios. Si se implementa antes de crear D3, usar de forma interina `$color-text-primary` (16,3).
- **AC:** AC-L23.
- **Riesgos de regresión:** cabeceras algo más oscuras en 8 tablas; sin cambio de layout.
- **`DECISIONS.md`:** IT-8 (corrige el color propuesto en IT-2; fase F2).

#### CL-6 — "Inactivo" idéntico a "Persona" / "Empresa" · LOW · CONFORME

- **Hallazgo:** los tres chips usan #F1F5F9 / #0F172A / #E2E8F0 (16,30).
- **Evidencia:** `EVID` §1.9.
- **Causa CONFIRMADA:** `CONST` L65 (Tipo `tone-muted`) y L86 (Estado `tone-ok` / `tone-muted`); `TABLE.scss` L115–119.
- **Afectados:** feature `CONST`; shared `TABLE.scss`.
- **Impacto:** ninguno funcional. La columna y el texto distinguen tipo y estado, y D11 se cumple con color y etiqueta.
- **Solución:** sin acción. Con D3, `tone-muted` puede pasar a `$color-neutral-text` (opcional).
- **AC:** AC-L4 (vigente).
- **Riesgos de regresión:** —.
- **`DECISIONS.md`:** D11 (se cumple).

#### CL-7 — Hover menta en filas no clicables · MEDIUM · ABIERTO

- **Hallazgo:** el hover pinta #D1FAE5 en filas sin acción. El chip "Activo" (#DCFCE7) se funde con la fila (1,03) y su texto baja a 2,91. Además, el tono se confunde con el verde de éxito.
- **Evidencia:** `EVID` §1.9.
- **Causa raíz CONFIRMADA:**
  - `TABLE.scss` L40–42 aplica `$color-primary-soft` a todas las filas, clicables o no.
  - `COLORS` L24 y L42: #D1FAE5 frente a #DCFCE7.
- **Afectados:** shared `TABLE.scss` (8 pantallas).
- **Impacto:** degrada el contraste del estado y mezcla marca con éxito (`MANUAL` §6 L157–163).
- **Solución:** hover neutro en `$color-canvas`. "Activo" queda en 3,12 hoy y en 6,75 con `$color-success-text`.
- **AC:** AC-L24.
- **Riesgos de regresión:** hover más sutil (1,06 frente a blanco) en 8 tablas. Las 4 pantallas con filas clicables mantienen `cursor: pointer` y foco.
- **`DECISIONS.md`:** IT-7 (`VALIDATED`, fase F2).

#### CL-8 — Botones del paginador de 36×36 · HIGH · ABIERTO

- **Hallazgo:** 4 botones de icono de 36×36. El rango "1 – 20 de 25" es correcto.
- **Evidencia:** `EVID` §1.9.
- **Causa raíz:**
  - CONFIRMADA: densidad −1 del tema (`STYLES` L24) y paginador con `showFirstLastButtons` (`TABLE.html` L83–92).
  - HIPÓTESIS: los 36 px vienen de aplicar esa densidad al icon-button del paginador (40 px con densidad 0).
- **Afectados:** shared `TABLE.html` / `TABLE.scss`.
- **Impacto:** < 40 px (`PLAYBOOK` L70; Accessibility de esta spec). Cumple WCAG 2.5.8 (24 px).
- **Solución:** densidad 0 solo para el paginador de `fleet-table`, con `mat.paginator-density(0)` o con los tokens de tamaño del icon-button en `TABLE.scss`. La densidad global no cambia.
- **AC:** AC-L25.
- **Riesgos de regresión:** el paginador gana unos 4 px de alto en 8 pantallas.
- **`DECISIONS.md`:** IT-4 (ya incluye paginador y acción de fila; fase F2).

#### CL-9 — Foco sin anillo tokenizado · CRITICAL · ABIERTO

- **Hallazgo:**
  - `.btn` (CTA, Guardar) y "Limpiar" muestran el `outline: auto` naranja del navegador: 1,08 sobre accent y 2,40 sobre blanco.
  - El paginador solo muestra una capa gris al 12 % (1,16).
  - Inputs: borde petrol (7,87) + halo #D1FAE5 (1,13).
  - Solo "Salir" usa el anillo petrol de 2 px.
- **Evidencia:** `EVID` §1.10.
- **Causa raíz CONFIRMADA:**
  - `STYLES` L210–246: `.btn` sin `:focus-visible`.
  - `FILTERS.scss` L79–95: `.filter-clear` sin `:focus-visible`.
  - `STYLES` L195–201 y `FILTERS.scss` L73–77: halo `$color-primary-soft`.
  - El mixin `focus-ring` y `$focus-ring-width` / `$focus-ring-offset` / `$control-min-height` existen solo en `SHELL.scss` (L21–23, L31–34): no se pueden reutilizar fuera del shell.
  - HIPÓTESIS para el paginador: `STYLES` no incluye `mat.strong-focus-indicators()` (búsqueda sin resultados).
- **Afectados:**
  - Global: `.btn` en toda la app; `SHELL.scss` (origen del mixin).
  - Shared: `FILTERS.scss`, `fleet-table` (paginador, `more_vert`, `.row-action`) y diálogos.
- **Impacto:** el foco visible (WCAG 2.4.7) depende del navegador; el indicador naranja es ajeno a la marca; el paginador no tiene foco perceptible.
- **Solución:**
  - Llevar el mixin y sus medidas a `src/styles/`, con `$color-focus-ring` (D3).
  - Aplicarlo con `:focus-visible` a `.btn` (todas las variantes), `.filter-clear`, `.row-action` y los botones Material. Para estos últimos, `mat.strong-focus-indicators` coloreado o una regla equivalente.
  - Inputs: borde `$color-control-border-focus` + `box-shadow: 0 0 0 1px $color-focus-ring` en lugar del halo `primary-soft`.
  - El shell consume el mismo mixin sin cambio visual.
- **AC:** AC-L26.
- **Riesgos de regresión:**
  - Dentro de `.fleet-table-wrap` (`overflow: hidden`, `TABLE.scss` L10–11) un offset de +2 px se recorta. Usar −2 px ahí, como ya hace `TABLE.scss` L48–51.
  - El Lote A del shell debe verse igual.
- **`DECISIONS.md`:** IT-5 (fase F1). Precisión nueva: offset −2 px dentro de contenedores con `overflow: hidden`, e incluir `.row-action` y los botones del diálogo.

#### CL-10 — Orden de foco · CONFORME

- **Hallazgo:** enlace de salto → nav → Salir → CTA → Buscar → Tipo → Estado → (Limpiar) → paginador. `main` tiene `tabindex=-1` y la tabla no contiene enfocables.
- **Evidencia:** `EVID` §1.10, obtenida del DOM (HIPÓTESIS menor: no se tabuló con la tecla Tab).
- **Causa:** orden del DOM; coincide con AC-L18. No hay triggers de fila porque no hay columna Acciones.
- **Solución:** sin acción. **AC:** AC-L18 (vigente). **Riesgos de regresión:** —.
- **`DECISIONS.md`:** IT-3 (Clientes no usa `clickableRows`).

#### CL-11 — Formulario inline · HIGH · ABIERTO (fase CRUD)

- **Hallazgo:**
  - Desplaza la tabla 426,22 px.
  - No tiene `required` ni `aria-required`.
  - El foco no se mueve al abrirlo.
- **Evidencia:** `EVID` §1.11.
- **Causa raíz CONFIRMADA:**
  - `PAGE.html` L21–54: `@if (showForm())` entre filtros y resultados.
  - `PAGE.ts` L178–181: `openForm()` sin `focus()`.
  - `PAGE.ts` L183–237: validación manual con un mensaje global.
  - HIPÓTESIS: el comportamiento del foco tras un clic real.
- **Afectados:** feature `PAGE.*`.
- **Impacto:** pérdida de contexto; WCAG 3.3.2 y gestión del foco.
- **Solución:** la ya especificada (DC-1 diálogo; Interactions §2). No parchear el inline.
- **AC:** AC-F1, AC-F2. **Riesgos de regresión:** —.
- **`DECISIONS.md`:** pendientes n.º 13–17.

#### CL-12 — Estados error, vacío y skeleton · HIGH / MEDIUM · ABIERTO

- **Hallazgo:**
  - **Error:** H2 #DC3E42 sobre #FEE2E2, 17,6 / 700 (3,57). "Reintentar" es un `mat-stroked-button color="warn"`: texto petrol porque `warn` no tiene efecto, borde #E2E8F0 (1,01) y píldora de 36 px.
  - **Vacío:** marca de 48×48 sin icono y con `opacity .5`; H2 Manrope 18,4 / 700; CTA en píldora (CL-3).
  - **Skeleton:** 175,56 px (6 filas) frente a 1055 px de la tabla.
- **Evidencia:** `EVID` §1.12.
- **Causa raíz CONFIRMADA:**
  - `ERROR.html` L5.
  - `ERROR.scss` L5–11: `color: $color-danger`, heredado por el H2. L15: `1.1rem`.
  - `EMPTY.html` L2 + `EMPTY.scss` L13–21: la marca.
  - `EMPTY.scss` L23–27: H2 de `1.15rem` sin `font-family`, que hereda Manrope de `STYLES` L108–112.
  - `PAGE.html` L65: `[rows]="6"`.
  - `SKEL.scss` L14–18: filas de 3 barras de 0,85rem.
- **Afectados:**
  - Shared: `ERROR.*` (11 pantallas), `EMPTY.*` (8), `SKEL.scss`.
  - Feature: `PAGE.html` L65.
- **Impacto:** el título de error falla AA; el botón de reintento no tiene límite visible; la marca no aporta significado; salto de altura al cargar.
- **Solución:**
  - **Error:** título en `$color-danger-text` (5,89) y "Reintentar" como `.btn.ghost` (IT-12) con borde `$color-control-border` (3,02 sobre `$color-danger-soft`).
  - **Vacío:** retirar la marca o sustituirla por un icono del pendiente n.º 4 con `aria-hidden`; H2 según el pendiente n.º 8, con `$font-size-lg` / 600.
  - **Skeleton:** `[rows]` igual al tamaño de página vigente (20). Es una mejora de feature (HIPÓTESIS de beneficio).
- **AC:** AC-L27, AC-L28, AC-L29.
- **Riesgos de regresión:** cambian el estado de error de 11 pantallas y el vacío de 8. El skeleton solo cambia en Clientes.
- **`DECISIONS.md`:** IT-9 (fase F2); D3 (`$color-danger-text`); pendientes n.º 4 y n.º 8; IT-12 (nuevo) para el botón.

#### CL-13 — Responsive · CONFORME

- **Hallazgo:** la tabla hace scroll interno: 784 px frente a 683 (1024), 687 (768) y 309 (390). El documento nunca desborda.
- **Evidencia:** `EVID` §1.7 y §1.9.
- **Causa CONFIRMADA:** `CONST` L58, L66, L73, L79 y L87 (`minWidth`); `TABLE.scss` L10–20; `TABLE.ts` L59–70.
- **Solución:** sin acción. El encabezado a 390 px (CTA en 2 líneas, descripción en 3) se resuelve con CL-1 y CL-2.
- **AC:** AC-L5, AC-L6. **Riesgos de regresión:** —.
- **`DECISIONS.md`:** D9 (se cumple).

### Gobierno shared de D2, D3, D4, D11, D12 e IT-1…IT-4

Todas se incorporan en componentes o estilos existentes. Ninguna necesita un componente paralelo ni cambios de contrato, repositorio, ruta, guard o permiso.

| Decisión | Quién la gobierna                                                                                                                                                    | Estado en Clientes                                                                                                                    | Hallazgos                     |
| -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- |
| D2       | `.btn` global (`STYLES` L210–235) + botón de acción de `fleet-empty-state` (`EMPTY.html` L6)                                                                         | Pendiente                                                                                                                             | CL-2, CL-3                    |
| D3       | `_colors.scss`. Consumidores: inputs, `.btn.accent` y `.error` de `STYLES`; `FILTERS.scss`; chips de `TABLE.scss` (L109–131); `ERROR.scss`; `fleet-badge.ts`; toasts | Aprobado, no creado                                                                                                                   | CL-4, CL-5, CL-7, CL-9, CL-12 |
| D4       | `fleet-page-header` (`PH.ts` L34–39) + regla global de `h1` (`STYLES` L108–112). `.page-header` legacy se retira                                                     | Pendiente                                                                                                                             | CL-1                          |
| D11      | `.fleet-chip.tone-muted` (`TABLE.scss` L115–119) vía `cellClass` (`CONST` L86)                                                                                       | Implementado                                                                                                                          | CL-6                          |
| D12      | `TABLE.scss` L63–71                                                                                                                                                  | Implementado                                                                                                                          | —                             |
| IT-1     | (a) `FleetPaginatorIntl` en los `providers` de `fleet-table` (`INTL`, `TABLE.ts` L40) · (b) `LOCALE_ID`                                                              | (a) Implementado con alcance de componente · (b) pendiente n.º 21                                                                     | CL-8; DC-16                   |
| IT-2     | Cabecera en `TABLE.scss`                                                                                                                                             | Mayúsculas resueltas; el contraste falla (IT-8)                                                                                       | CL-5                          |
| IT-3     | `clickableRows` de `fleet-table` (`TABLE.html` L71–79)                                                                                                               | Clientes no lo usa (conforme). Si el pendiente n.º 22 elige el enlace en la celda principal, "Nombre" puede enlazar al detalle (DC-2) | CL-10                         |
| IT-4     | `FILTERS.scss` L42 y L80; paginador, `more_vert` y `.row-action` (`TABLE.scss` L137–147)                                                                             | Pendiente                                                                                                                             | CL-4, CL-8                    |

La única pieza nueva de estilos es el mixin global de foco y control de IT-5, que reubica lo que ya existe en `SHELL.scss`.

### Diferencias con la referencia de composición

Categorías: requisito cubierto · defecto · conflicto ref vs DS (gana el DS) · funcionalidad inexistente · decisión requerida · preferencia estética.

| Elemento                                                                      | `REF`                                                               | Implementación                                     | Clasificación                                            | Resolución                                                      |
| ----------------------------------------------------------------------------- | ------------------------------------------------------------------- | -------------------------------------------------- | -------------------------------------------------------- | --------------------------------------------------------------- |
| Migas "Inicio > Clientes"                                                     | Sí                                                                  | No                                                 | Funcionalidad inexistente                                | DC-20 (recomendado: no en pantallas de primer nivel)            |
| Descripción                                                                   | "Gestiona las personas naturales y empresas asociadas a tu taller." | "Persona natural y empresa, aislados por negocio." | Decisión requerida                                       | DC-14                                                           |
| H1                                                                            | Sans grande                                                         | Manrope 24                                         | Defecto                                                  | CL-1 (D4)                                                       |
| Color del CTA                                                                 | Petrol                                                              | Accent (2,21)                                      | Defecto                                                  | CL-2 (D2)                                                       |
| Icono "+" en el CTA                                                           | Sí                                                                  | No                                                 | Funcionalidad inexistente (set de iconos)                | Pendiente n.º 4                                                 |
| Búsqueda sin label, con ayuda "Nombre, documento, NIT o contacto"             | Sí                                                                  | Label "Buscar" + placeholder                       | Conflicto ref vs DS (label visible) + decisión de copy   | Se mantiene el label; placeholder en DC-15                      |
| Labels "Tipo de cliente" y "Estado"                                           | Sí                                                                  | "Tipo" y "Estado"                                  | Decisión requerida                                       | DC-15                                                           |
| Iconos en selects                                                             | Sí                                                                  | No                                                 | Preferencia estética / funcionalidad inexistente         | Sin acción                                                      |
| "Limpiar filtros" siempre visible, con icono                                  | Sí                                                                  | "Limpiar" condicional                              | Conflicto ref vs spec (AC-L14, AC-L18)                   | Se mantiene condicional (`fleet-filters` se usa en 8 pantallas) |
| Avatar, iniciales o icono de empresa                                          | Sí                                                                  | No                                                 | Funcionalidad inexistente (sin componente) + preferencia | DC-18                                                           |
| Email bajo el nombre                                                          | Sí                                                                  | Contacto = teléfono o email                        | Decisión requerida                                       | DC-17                                                           |
| Teléfono con icono                                                            | Sí                                                                  | No                                                 | Funcionalidad inexistente (iconos)                       | Sin acción                                                      |
| "Fecha de registro" ("12 oct 2026")                                           | Sí                                                                  | No                                                 | Decisión requerida (+ IT-1b)                             | DC-16                                                           |
| "Activo" verde con punto                                                      | Sí                                                                  | Verde 3,00 sin punto                               | Defecto (contraste) + preferencia (punto)                | D3 `$color-success-text`; el punto no se añade (basta el texto) |
| "Inactivo" en rojo                                                            | Sí                                                                  | Neutro                                             | Conflicto ref vs DS                                      | Gana D11                                                        |
| Columna Acciones con `more_vert`                                              | Sí                                                                  | Sin columna                                        | Requisito cubierto en la spec, sin implementar           | F5 · CRUD (DC-1, DC-9, DC-10)                                   |
| Flecha de orden en "Nombre"                                                   | Sí                                                                  | No                                                 | Conflicto ref vs DS + funcionalidad inexistente          | DC-4 (omitir), B1                                               |
| Paginación numerada "Mostrando 1 - 8 de 48 clientes"                          | Sí                                                                  | `mat-paginator` "1 – 20 de 25"                     | Funcionalidad inexistente + decisión de copy             | DC-19                                                           |
| Densidad: ≈ 8 filas de 2 líneas                                               | Sí                                                                  | 20 filas de 48 px                                  | Preferencia estética (MASTER: densidad de cabina)        | Se mantiene                                                     |
| Hover de fila                                                                 | No se aprecia                                                       | Menta                                              | Defecto propio                                           | CL-7                                                            |
| Tabla y filtros en tarjetas con borde y radio; labels visibles en los selects | Sí                                                                  | Sí                                                 | Requisito cubierto                                       | —                                                               |

### Alineación con los impactos transversales de `DECISIONS.md`

La invocación del shell ya consolidó en `DECISIONS.md` los transversales de esta auditoría (IT-4…IT-11) y el "Plan de fase" F0–F5. Esta spec **no** los repite: remite a ellos.

| Hallazgo                         | ID en `DECISIONS.md`         | Estado allí                              | Precisión que aporta esta auditoría                                                                                                                        |
| -------------------------------- | ---------------------------- | ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CL-1 (encabezado, DS-3)          | IT-10 + D4                   | `VALIDATED` · F2 + F3                    | —                                                                                                                                                          |
| CL-2 (CTA accent)                | IT-11 + D2                   | `VALIDATED` (sin Login) · F1 + F3        | `white-space: nowrap` en `.btn` para que el CTA no se parta a 390 px                                                                                       |
| CL-3 (dos sistemas de botón)     | IT-9 (solo el CTA del vacío) | `VALIDATED` · F2                         | IT-9 no fija el sistema ni cubre `fleet-confirm-dialog` → **IT-12 (nuevo)**                                                                                |
| CL-4 (controles)                 | IT-4 + D3 6c                 | `VALIDATED` · F1/F2                      | Placeholder con `opacity: .8` → 3,25 (`FILTERS.scss` L64–67): sin opacidad, 4,76                                                                           |
| CL-5 (cabecera)                  | IT-8                         | `VALIDATED` · F2                         | —                                                                                                                                                          |
| CL-7 (hover)                     | IT-7                         | `VALIDATED` · F2                         | — (esta spec adopta `$color-canvas`)                                                                                                                       |
| CL-8 (paginador)                 | IT-4                         | `VALIDATED` · F2                         | Causa probable: densidad −1 del tema (`STYLES` L24); corregir solo en `fleet-table`                                                                        |
| CL-9 (foco)                      | IT-5                         | `VALIDATED` · F1                         | Offset −2 px dentro de `.fleet-table-wrap` (`overflow: hidden`); incluir `.row-action` y los botones del diálogo; mixin hoy en `SHELL.scss` L21–23, L31–34 |
| CL-12 (estados)                  | IT-9                         | `VALIDATED` · F2 (icono n.º 4, H2 n.º 8) | Botón de "Reintentar" según IT-12                                                                                                                          |
| SH-4 (salto de 15 px al paginar) | IT-6                         | `REQUIRES_DECISION` (n.º 32)             | Solo referencia: pertenece al shell                                                                                                                        |

**Transversal nuevo, para integrar en `DECISIONS.md`:**

| ID    | Impacto                                                                                             | Evidencia                                                                                                                                                                                                                                                         | Pantallas                                                   | Propuesta                                                                                                                                                                                                                                                                                                                                    | Estado                                                                                                                    |
| ----- | --------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| IT-12 | Dos sistemas de botón: la clase global `.btn` en las features y `MatButton` en 3 componentes shared | Vacío: píldora de 36 px, 14 / 500; error: `mat-stroked-button color="warn"` sin efecto; header: `.btn` de 40,78 px, 16 / 600 (CL-3, CL-12). Código: `EMPTY.html` L6, `ERROR.html` L5, `fleet-confirm-dialog.html` L6–10; tema con `density: -1` (`STYLES` L16–24) | 8 (vacío) + 11 (error) + todos los diálogos de confirmación | A) `.btn` / `.btn.ghost` / `.btn.danger` en los 3 componentes shared, sin cambiar sus inputs ni outputs (**recomendado**: un solo sistema, con el mismo foco de IT-5, y sin tematizar Material) · B) tematizar `MatButton` (radio 8, 40 px, peso 600) para que iguale a `.btn`. En ambos casos `.btn` tiene `min-height` de 40 px y `nowrap` | `REQUIRES_DECISION` · fase F2. Riesgo: cambia el aspecto de todos los diálogos de confirmación; con A se pierde el ripple |

### Plan ordenado para Clientes

Sigue el "Plan de fase" de `DECISIONS.md` (F0–F5) y añade solo los pasos propios de Clientes. Cada paso global se verifica en todas sus pantallas, no solo aquí.

1. **F0 · Tokens D3.** Desbloquea B7, CL-5 y el título de error (CL-12).
2. **F1 · Primitivas globales:**
   - foco (IT-5, CL-9);
   - control único de 40 px (IT-4, CL-4);
   - `.btn` con 40 px, `nowrap` y `$radius-md`, y CTA principal en `.btn` (IT-11, CL-2).
3. **F2 · Componentes shared:**
   - `fleet-table`: cabecera AA (IT-8), hover neutro (IT-7) y paginador de 40 px (IT-4);
   - `fleet-filters` (IT-4);
   - `fleet-empty-state` y `fleet-error-state` (IT-9, con el botón según IT-12);
   - `fleet-page-header` en Inter 32 (D4, IT-10).
4. **F3 · Página de Clientes:**
   - **L1:** sustituir `div.page-header` por `fleet-page-header` con el CTA `.btn` y eliminar `PAGE.scss` L15–34 (CL-1, CL-2).
   - **L2:** copys de DC-14 y DC-15, si se aprueban.
   - **L3:** skeleton con `[rows]` igual al tamaño de página (CL-12).
   - **L4:** verificar AC-L1…AC-L30 en los 4 viewports. DC-16…DC-20 solo si se aprueba una opción distinta de la recomendada.
5. **F5 · CRUD** (sujeto a DC-1…DC-13):
   - **CR1:** diálogo de alta; se retira el formulario inline (CL-11).
   - **CR2:** edición.
   - **CR3:** columna Acciones, inactivación y activación.
   - **CR4:** detalle; requiere B4 o DC-2 B.

---

## Fidelity Requirements

No hay mockup aprobado, así que la "fidelidad" se mide contra esta spec y D1–D13. `REF` solo orienta la composición (ver "Diferencias con la referencia").

### CRITICAL

- Orden de zonas: header → filtros → tabla/estados; sin formulario inline.
- Paginación funcional (page, total y pageSize desde la respuesta). Implementado.
- Tabla legible en móvil: anchos mínimos + scroll en el contenedor, sin scroll de página (D9). Implementado.
- CTA petrol (D2) y H1 Inter 32 px (D4) (CL-1, CL-2).
- Foco visible tokenizado en todos los controles (CL-9).
- Inactivo neutral (D11); estados siempre con texto.
- Formulario con errores por campo, foco gestionado y protección de doble envío.

### HIGH

- Debounce de búsqueda + cancelación de respuestas obsoletas. Implementado.
- Cabeceras sin mayúsculas (D12). Implementado. Contraste de cabecera ≥ 4,5 (CL-5).
- Controles de 40 px con borde ≥ 3:1 y un solo estilo de botón (CL-3, CL-4, CL-8).
- Estado de error con título AA y botón visible (CL-12).
- Acciones de fila según permisos; menú `more_vert` con 2+ acciones.
- Confirmación accesible de inactivación con el nombre del cliente.
- Paginador en español. Implementado.
- Payload del formulario limitado a los campos del tipo seleccionado.
- Columna Documento con prefijo de tipo (recomendado).

### MEDIUM

- `aria-label` del trigger con el nombre del cliente.
- Indicador de recarga sin desmontar la tabla. Implementado.
- Skeleton con tantas filas como el tamaño de página (CL-12); su estructura de 3 barras por fila se conserva.
- Hover de fila neutro (CL-7, IT-7).
- Marca del estado vacío (CL-12).

### LOW

- Inconsistencia de trim entre `FILTERS.ts` L37–39 y `hasActiveFilters`.
- Copy de la descripción del header ("aislados por negocio" es jerga técnica): DC-14.

---

## Accessibility

- Focus: anillo `:focus-visible` de 2 px `$color-focus-ring` (offset 2; −2 dentro de la tabla) en botones, "Limpiar", paginador y acciones de fila; inputs con borde de foco + anillo de 1 px. Hoy solo existe en filas clicables (`TABLE.scss` L48–51, no usadas aquí) y en el shell: CL-9. Retorno de foco tras diálogos. El foco no se pierde al paginar (implementado).
- Labels: label visible en todos los campos y filtros (`FILTERS.html` L3–4). Botón de menú con `aria-label`. Sin abreviaturas.
- Contrast: ver Colors. Fallan hoy:
  - CTA accent 2,21 (CL-2);
  - cabecera de tabla 4,34 (CL-5);
  - placeholder 3,25 (CL-4);
  - título de error 3,57 (CL-12);
  - "Activo" 3,00, error de campo 4,37 y bordes de input 1,23 / 1,48, que se resuelven al crear D3.

  Inactivo ya está corregido (16,3).

- Target sizes: ≥ 40 × 40 px en el CTA, los botones (incluidos los de vacío y error), inputs y selects de filtro, "Limpiar", el trigger `more_vert`, las acciones de fila en texto y los botones del paginador (`PLAYBOOK` L70). Hoy: filtros 37,59, paginador 36, botones Material 36 (CL-3, CL-4, CL-8).
- Keyboard: orden de Tab = Nuevo cliente → Buscar → Tipo → Estado → Limpiar (si visible) → triggers de fila (orden de filas) → paginador. Menú: flechas, Enter y Escape (Material). Diálogos: Tab atrapado y Escape.
- Anuncios: toasts en `aria-live="polite"` (`fleet-toast-host.ts` L10). Error de carga `role="alert"`. Vacío `role="status"` (`fleet-empty-state.html` L1). Recarga con `aria-busy`.
- Motion: 120–250 ms (tokens `$motion-*`); toasts respetan `prefers-reduced-motion` (`fleet-toast-host.ts` L92–96).

---

## Unknowns / Decisions Required

### Decisiones (REQUIRES_DECISION)

| ID    | Pregunta                                                             | Opciones                                                                                                                                                                                                                                                               | Recomendación                                                                                                                                                                                                            | ¿Bloquea?                          |
| ----- | -------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------- |
| DC-1  | Contenedor de alta/edición                                           | A diálogo · B panel lateral · C página con ruta (`BLOCKED` en esta fase)                                                                                                                                                                                               | **A diálogo** (Material a11y, sin rutas, sin componente nuevo shared)                                                                                                                                                    | Sí: alta/edición                   |
| DC-2  | Detalle                                                              | A ruta `/app/customers/:id` (`BLOCKED` en esta fase) · B diálogo/panel sin ruta                                                                                                                                                                                        | **A ruta**, coherente con `vehicles/:id` y `orders/:id`; habilitarla en una fase con permiso para tocar rutas                                                                                                            | Sí: detalle                        |
| DC-3  | ¿Mostrar vehículos en el detalle?                                    | Sí (`VehicleRepository.list({customerId})`) · No                                                                                                                                                                                                                       | **Sí** (contrato existente)                                                                                                                                                                                              | No (depende de DC-2)               |
| DC-4  | Ordenación                                                           | Omitir · Ordenar solo la página actual · Server-side (`BLOCKED`)                                                                                                                                                                                                       | **Omitir** en MVP1 (ordenar una página de 20 entre N es engañoso)                                                                                                                                                        | No                                 |
| DC-5  | Tamaño de página                                                     | A enviar solo `page`, `pageSize` desde la respuesta, sin selector · B enviar `pageSize` con selector `[10, 20, 50]` (estándar `API-00`, no listado en `API-02`)                                                                                                        | **A** (respeta `API-02` literal). Requiere input opcional `hidePageSize` en `fleet-table` (UI, retrocompatible)                                                                                                          | No (default A)                     |
| DC-6  | "PERSON requiere nombres": ¿apellidos obligatorios?                  | Solo nombres · Nombres + apellidos                                                                                                                                                                                                                                     | **Solo nombres** (comportamiento actual `PAGE.ts` L187; `customerDisplayName` tolera la ausencia)                                                                                                                        | Sí: validación del alta            |
| DC-7  | Tipo de documento                                                    | Texto libre con default "CC" y obligatorio · Lista cerrada (requiere lista aprobada por producto)                                                                                                                                                                      | **Texto libre obligatorio** hasta tener la lista oficial (no inventar CC/CE/TI/PAS…)                                                                                                                                     | Sí: validación del alta            |
| DC-8  | Formato de correo y teléfono                                         | Correo: validar formato si no está vacío / no validar · Teléfono: sin formato / patrón                                                                                                                                                                                 | **Correo con validador de formato estándar si no está vacío; teléfono sin validación de formato**                                                                                                                        | Sí: validación del alta            |
| DC-9  | ¿Cambiar el tipo en edición?                                         | Permitido · Solo lectura                                                                                                                                                                                                                                               | **Solo lectura** (claves de unicidad distintas por tipo; vehículos/órdenes referencian al cliente)                                                                                                                       | Sí: edición                        |
| DC-10 | ¿Inactivar con vehículos u órdenes abiertas?                         | Permitir · Bloquear (`BLOCKED`: sin consulta de órdenes por cliente) · Advertir                                                                                                                                                                                        | **Permitir** (el contrato solo restringe el borrado físico, `API-02` L35)                                                                                                                                                | No para la UI (default "permitir") |
| DC-11 | ¿Confirmar al activar?                                               | Sí · No                                                                                                                                                                                                                                                                | **No** (no restrictivo, reversible)                                                                                                                                                                                      | No                                 |
| DC-12 | ¿Estado en el formulario?                                            | Mostrar · No mostrar (cambios solo vía acción)                                                                                                                                                                                                                         | **No mostrar**; alta = `ACTIVE`                                                                                                                                                                                          | No                                 |
| DC-13 | Cerrar el formulario con cambios sin guardar                         | Cerrar sin preguntar · Confirmar "¿Descartar cambios?"                                                                                                                                                                                                                 | **Confirmar solo si el formulario está modificado**                                                                                                                                                                      | No                                 |
| DC-14 | Descripción del header (`REF`)                                       | A) Mantener "Persona natural y empresa, aislados por negocio." · B) "Gestiona las personas naturales y empresas asociadas a tu negocio." (copy de `REF`, cambiando "taller" por "negocio", el término del dominio, `businessId`; "taller" no consta en ninguna fuente) | **B** (lenguaje del usuario, sin jerga)                                                                                                                                                                                  | No                                 |
| DC-15 | Labels y ayuda de filtros (`REF`)                                    | A) Mantener "Buscar" / "Tipo" / "Estado" y el placeholder actual · B) "Buscar" / "Tipo de cliente" / "Estado" y el placeholder "Nombre, documento, NIT o correo"                                                                                                       | **B**. El label "Buscar" se mantiene visible (`REF` lo omite: conflicto con Accessibility). El placeholder dice "correo" y no "contacto" porque el mock no busca por teléfono ni por persona de contacto (`MOCK` L20–31) | No                                 |
| DC-16 | Columna "Fecha de registro" (`createdAt`, `REF`)                     | A) No añadir en MVP1 (el dato está en el detalle, sección Registro) · B) Añadir con formato numérico `dd/MM/yyyy` (no depende de `LOCALE_ID`; +8rem de ancho mínimo) · C) Añadir con "12 oct 2026" (requiere `LOCALE_ID` es-CO, pendiente n.º 21)                      | **A** (no ayuda a encontrar un cliente y añade scroll a 1024)                                                                                                                                                            | No                                 |
| DC-17 | Email bajo el nombre (`REF`)                                         | A) Mantener Contacto = teléfono o, si falta, email; celdas de 1 línea · B) Nombre + email en 2 líneas y Contacto = teléfono (filas de unos 64 px; requiere renderizar el tipo `custom` en `fleet-table`, hoy sin plantilla: `TABLE.html` L18–22)                       | **A** (densidad de cabina, MASTER §2; sin cambio shared)                                                                                                                                                                 | No                                 |
| DC-18 | Avatar con iniciales o icono de empresa en "Nombre" (`REF`)          | A) No · B) Sí, cuando exista un avatar shared (lo plantea D7 / pendiente n.º 10 para la topbar)                                                                                                                                                                        | **A** (decorativo; el chip de Tipo ya distingue persona y empresa)                                                                                                                                                       | No                                 |
| DC-19 | Paginación numerada y copy "Mostrando 1 – 20 de 25 clientes" (`REF`) | A) Mantener `mat-paginator` con "1 – 20 de 25" (AC-L11) · B) Paginador numerado (componente nuevo: duplica `mat-paginator`) · C) `mat-paginator` con rango "Mostrando … clientes" (requiere un sustantivo por tabla en `FleetPaginatorIntl`)                           | **A**                                                                                                                                                                                                                    | No                                 |
| DC-20 | Migas de pan "Inicio > Clientes" (`REF`)                             | A) No en pantallas de primer nivel del menú; valorarlas en detalles con ruta (DC-2) · B) Componente global de migas (nuevo, transversal, necesita datos de ruta)                                                                                                       | **A**: el ítem activo del sidenav ya indica la ubicación. Si se elige B, pasa a ser un impacto transversal                                                                                                               | No                                 |

### Bloqueos (BLOCKED)

| ID  | Qué                                                                   | Por qué                                                                                 | Dependencia                                                        |
| --- | --------------------------------------------------------------------- | --------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| B1  | Ordenación server-side                                                | `ListQuery` sin `sort` (`COMMON` L17–21); `API-02` L5                                   | Contrato API + repo                                                |
| B2  | Auditoría `CUSTOMER_UPDATED`                                          | `MOCK` L73–86 no la registra                                                            | Data-access (mock)                                                 |
| B3  | Mensaje de unicidad específico / por campo                            | Sin contrato de error por campo; `REPO` no expone `code`; el mock no valida unicidad    | Contrato de errores + HttpRepository                               |
| B4  | Ruta `/app/customers/:id`                                             | Cambiar `ROUTES` está prohibido en esta fase                                            | Autorización de rutas (DC-2)                                       |
| B5  | Órdenes del cliente en el detalle                                     | `service-order.repository.ts` L10 y `API-06` L5 sin `customerId`                        | Contrato API + repo                                                |
| B6  | Restringir la inactivación por órdenes abiertas (si DC-10 = bloquear) | Igual que B5                                                                            | Contrato API + regla de negocio                                    |
| B7  | Colores AA finales de "Activo", error de campo y bordes de control    | **Ya no requiere decisión**: D3 está aprobado. Falta crear los tokens en `_colors.scss` | Paso F0 de `DECISIONS.md`. Al cerrarlo, B7 deja de estar bloqueado |
| B8  | Borrado físico                                                        | No hay endpoint ni método `delete` (`REPO` L4–11)                                       | Fuera de alcance (no ofrecer "Eliminar")                           |

### Desconocidos (UNKNOWN / NOT_DEFINED)

- Semántica PATCH para vaciar campos opcionales (`UNKNOWN`, ver R6).
- Indicador visual de recarga: resuelto (`mat-progress-bar` de 4 px, implementado).
- Ancho del CTA en móvil (`NOT_DEFINED`).
- Longitud máxima de campos (`NOT_DEFINED` en contrato; no imponer `maxlength`).

### Dependencias pendientes (fase integral 2026-10-12)

Con las resoluciones del 2026-10-12 (`DECISIONS.md` → "Resoluciones 2026-10-12 (fase integral)": n.º 12 = A, n.º 13–19 recomendadas, n.º 34 defaults), el CRUD se implementa **ahora** con lo que ya respaldan `API-02` y `REPO` (`list`, `getById`, `create`, `update`) y `VehicleRepository.list({ customerId })`: alta y edición en diálogo (DC-1), detalle en `/app/customers/:id` con `NavCustomers` (DC-2 A; B4 desbloqueado por autorización del usuario), vehículos del cliente en el detalle (DC-3) e inactivación/activación con `update({ status })` (DC-10, DC-11). Lo siguiente **no** tiene respaldo y queda fuera:

| ID  | Dependencia                                     | Qué se implementa ahora                                                                                                                                                                                                                                               | Qué falta                                                                                                                                                                                                                                                             | Estado    |
| --- | ----------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| B1  | Ordenación en servidor                          | Nada: sin ordenación (DC-4 = omitir). Cabeceras de tabla no ordenables (sin `matSort`, sin icono de orden ni `aria-sort`)                                                                                                                                             | Parámetros de orden en `ListQuery` (`COMMON` L17-22) y en `API-02` L5; soporte en el mock y en el futuro HttpRepository                                                                                                                                               | `BLOCKED` |
| B2  | Auditoría `CUSTOMER_UPDATED` en el mock         | La UI llama a `update()` tal cual. Ninguna pantalla muestra auditoría (el detalle solo enseña `createdAt` / `updatedAt`)                                                                                                                                              | Que `MOCK.update` (L73-86) registre `CUSTOMER_UPDATED` como ya hace `create` con `CUSTOMER_CREATED` (L61-69), según `API-02` L38-40 y `API-00` L48-52. No cambia la firma del repositorio, pero es un cambio de data-access que necesita autorización propia          | `BLOCKED` |
| B3  | Errores de unicidad por campo                   | El error del repositorio se muestra como mensaje del formulario (`role="alert"`, texto de `err.message`) + toast; los valores escritos se conservan. Sin validación de unicidad en cliente. El mock **no** valida unicidad, así que en DEV se pueden crear duplicados | Contrato de error con el campo afectado (`API-00` L36-46 define `code`, `message` y `details` genéricos; `CONFLICT` sugerido en L46), regla de unicidad en el mock (PERSON `documentType`+`documentNumber`, COMPANY `nit`; `API-02` L34) y mapeo en el HttpRepository | `BLOCKED` |
| B5  | Órdenes del cliente en el detalle               | El detalle lista los vehículos del cliente con enlace a su hoja de vida (`/app/vehicles/:id`), donde ya se ven sus órdenes. Sin sección "Órdenes" en el detalle de cliente                                                                                            | Filtro `customerId` en `ServiceOrderRepository.list` (`service-order.repository.ts` L10) y en `API-06` L5. Componerlo desde la UI con una llamada por vehículo (`vehicleId`) es `INFERRED` posible, pero no recomendado: N llamadas y una paginación incoherente      | `BLOCKED` |
| B6  | Restringir la inactivación por órdenes abiertas | Inactivación permitida siempre (DC-10 = permitir; el contrato solo restringe el borrado físico, `API-02` L36). Confirmación con `fleet-confirm-dialog`                                                                                                                | Lo mismo que B5 + regla de negocio aprobada (bloquear o advertir)                                                                                                                                                                                                     | `BLOCKED` |
| B8  | Borrado físico                                  | No se ofrece "Eliminar"; la retirada es "Inactivar" (n.º 18)                                                                                                                                                                                                          | Endpoint `DELETE`, método en `REPO` y regla "no borrar si tiene vehículos u órdenes" (`API-02` L36)                                                                                                                                                                   | `BLOCKED` |

Cambios respecto de "Bloqueos (BLOCKED)" de esta spec: B4 deja de estar bloqueado (n.º 12 = A); B7 depende solo de la creación de los tokens D3, en curso en `src/styles/_colors.scss` (observado el 2026-10-12, pendiente de validación visual). Los grupos B y C del "Gate 1" de esta spec se leen con esta tabla: lo que allí espera decisión (DC-1…DC-13, DC-2/B4) queda resuelto; lo listado aquí sigue en C.

---

## Gaps / Risks

- R1. ~~Paginador no funcional~~. Resuelto (PASS del Visual Auditor; `EVID` §1.9).
- R2. ~~Resultados obsoletos con filtros rápidos~~. Resuelto (`switchMap`, `PAGE.ts` L130–157).
- R3. Contraste. Siguen fallando:
  - CTA accent 2,21 (CL-2);
  - cabecera de tabla 4,34 (CL-5);
  - placeholder 3,25 (CL-4);
  - título de error 3,57 (CL-12);
  - "Activo" 3,00, error de campo 4,37 y bordes 1,23 / 1,48, que dependen de crear D3 (F0).

  Inactivo está resuelto.

- R4. Paginador en español resuelto. `DatePipe` sin locale español sigue pendiente (n.º 21); afecta a DC-16 C y al detalle.
- R5. `PAGE.scss` sobrescribe `.page-header`, `.btn.accent` y usa `::ng-deep` (L15–34, L51–61): retirar al migrar a `fleet-page-header`. Conservar `.col-name`/`.col-doc` (o equivalente) para el peso de Nombre y los `tabular-nums` de Documento.
- R6. PATCH con `undefined` no vacía campos en HTTP (sí en el mock): divergencia mock/API al implementar HttpRepository.
- R7. Estado "sin permiso de escritura" no reproducible con los roles mock: solo test unitario.
- R8. `documentType` en texto libre puede romper la unicidad ("cc" frente a "CC") si el backend no normaliza (DC-7).
- R9. Fila clicable con menú anidado (patrón de Vehículos): no replicar en Clientes.
- R10. Los clientes inactivos siguen apareciendo en el selector de clientes del alta de vehículo (`vehicles.page.ts` L131): fuera de alcance, impacto de negocio a confirmar.
- R11. `plan.data.ts` L110 marca Clientes como `status: 'done'` incluyendo "Detalle", que no existe. Conflicto documental (DESIGN CONFLICT abajo).
- R12. La normalización global (F0–F3 de `DECISIONS.md`) cambia el aspecto de 8 a 13 pantallas. Se mitiga verificando por lote todas las pantallas afectadas, con capturas antes y después a 1440 y 390.
- R13. Implementar el listado antes de F0–F2 duplicaría el trabajo y dejaría overrides locales en `PAGE.scss`, el patrón que DS-1 encontró en 7 features.
- R14. `white-space: nowrap` en `.btn` y los controles de 40 px pueden desbordar a 390 en otras pantallas (CTA largos del dashboard, barras de filtros con varios selects).
- R15. `FleetPaginatorIntl` vive en los `providers` de `fleet-table`: un `mat-paginator` usado fuera de ese componente saldría en inglés.
- R16. La evidencia de la auditoría está en `/tmp` (no versionada). Las cifras necesarias están transcritas en esta spec; las capturas pueden perderse.

**DESIGN CONFLICT — estado del plan**

Source A: `src/app/features/plan/plan.data.ts` L106–119 → Clientes `done` con `frontend: ['CRUD persona/empresa', 'Búsqueda', 'Detalle']`.
Source B: implementación (`PAGE.*`) → solo listado + alta; sin edición, detalle ni inactivación.
Conflict: el plan declara terminado lo que no existe.
Impact: riesgo de dar por cerrado el MVP1 de Clientes.
Status: `REQUIRES_DECISION` (normalización documental, D13; no se edita `plan.data.ts` en esta fase).

**DESIGN CONFLICT — H1 y tipografía de marca**

Source A: D4 (H1 de página Inter 32 px) y `MANUAL` §8 L194–208 (Inter para el producto).
Source B: `STYLES` L108–112 y `fleet-page-header.ts` L34–39 (H1/H2 en Manrope 24 px); `DESIGN.md` L44–47 (Manrope para "titulares de marca").
Conflict: el código aplica Manrope a todos los títulos de producto.
Impact: global; Clientes depende de él.
Status: resuelto por D4 (aprobada). Ejecución en `APP_SHELL_SPEC.md`.

---

## Implementation Constraints

- Design-only: no cambiar `CUSTOMER_REPOSITORY`, `VehicleRepository`, modelos, mocks, contratos, rutas, guards, permisos ni tokens (`src/styles/*`).
- La UI usa `inject(CUSTOMER_REPOSITORY)` / `inject(VEHICLE_REPOSITORY)`; nada de `HttpClient`.
- Mantener `canWrite()` con `FleetPermission.CustomersWrite` (`PAGE.ts` L98).
- Debounce, `switchMap` y estado de paginación viven en la feature (signals + RxJS interop); `fleet-filters` no se modifica.
- Cambios **permitidos** en shared, solo si son retrocompatibles y únicamente de presentación: inputs opcionales en `fleet-table` (`hidePageSize`, ancho mínimo por columna, `aria-label` del trigger). Los cambios globales se ejecutan en el "Plan de fase" de `DECISIONS.md` (F0–F3), **no** solo para Clientes:

- `fleet-page-header` (D4);
- tokens D3;
- foco (IT-5);
- controles de 40 px (IT-4);
- sistema de botones (IT-12);
- cabecera y hover de `fleet-table` (IT-8, IT-7);
- encabezado y CTA (IT-10, IT-11);
- estados shared (IT-9).

F0–F3 modifican `src/styles/*`, componentes shared y páginas: los ejecuta el dueño del cambio global cuando el Orchestrator autorice la fase. Esta spec no la autoriza.

- Formulario: Reactive Forms (`PLAYBOOK` L45). Componentes de feature dentro de `src/app/features/customers/`; no crear carpetas shared nuevas.
- JSDoc en español en archivos nuevos o modificados sustancialmente (regla `documentacion-codigo.mdc`).
- Copy en español con capitalización normal.

---

## Criterios de aceptación (verificables)

Viewports: 390×844, 768×1024, 1024×768, 1440×900. Rol ADMIN (mock). Las verificaciones "por test" usan un stub de `CUSTOMER_REPOSITORY`/`PermissionService`.

### Listado

| ID     | Criterio                                                                                                                                                                                                                                                                                                                                                            | Verificación                                                |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| AC-L1  | H1 "Clientes": `font-family` empieza por Inter, `font-size: 32px`, `font-weight: 700`                                                                                                                                                                                                                                                                               | Computed style, 1440 (tras D4 global)                       |
| AC-L2  | "Nuevo cliente": fondo `rgb(15, 91, 91)`, texto `rgb(255, 255, 255)`, alto entre 40 y 44 px, `border-radius: 8px`, sin la clase `accent`; a 390 px en 1 línea (alto ≤ 44 px); ausente si `can(CustomersWrite) = false`                                                                                                                                              | Computed style (1440 y 390) + test                          |
| AC-L3  | Cabeceras con texto exacto "Nombre", "Tipo", "Documento", "Contacto", "Estado" (+ "Acciones" cuando exista la columna) y `text-transform: none`                                                                                                                                                                                                                     | DOM + computed. Cumple hoy (sin columna Acciones)           |
| AC-L4  | Badge "Inactivo": fondo `rgb(241, 245, 249)`, texto `rgb(15, 23, 42)`, contraste ≥ 4,5:1                                                                                                                                                                                                                                                                            | Computed style (fila inactivada)                            |
| AC-L5  | A 390 px: `document.documentElement.scrollWidth === clientWidth`; `.fleet-table-scroll` `scrollWidth > clientWidth`; ancho renderizado de cada `th` ≥ su mínimo (Nombre ≥ 208 px, Tipo ≥ 112, Documento ≥ 160, Contacto ≥ 192, Estado ≥ 112, Acciones ≥ 64)                                                                                                         | `Runtime.evaluate`                                          |
| AC-L6  | A 768 y 1024 px: página sin scroll horizontal; scroll solo en `.fleet-table-scroll` cuando su ancho es menor que el mínimo de la tabla (784 px sin Acciones, 848 px con Acciones). A 1440 px (shell actual): `.fleet-table-scroll` `scrollWidth === clientWidth`                                                                                                    | `Runtime.evaluate`. Cumple hoy (CL-13)                      |
| AC-L7  | Carga inicial = **1** llamada a `list` con `{ page: 1 }`                                                                                                                                                                                                                                                                                                            | Spy (test)                                                  |
| AC-L8  | Escribir "juan" con 50 ms entre teclas → **1** llamada con `search: 'juan'` 300 ms después de la última tecla                                                                                                                                                                                                                                                       | `fakeAsync` + spy                                           |
| AC-L9  | Respuesta de "a" retrasada y respuesta de "ab" inmediata → la tabla muestra el resultado de "ab"; el de "a" se descarta                                                                                                                                                                                                                                             | Stub con `Subject`                                          |
| AC-L10 | Cambiar Tipo a "Empresa" → 1 llamada inmediata con `type: 'COMPANY', page: 1`                                                                                                                                                                                                                                                                                       | Spy                                                         |
| AC-L11 | Con 25 clientes (stub, `pageSize` 20): paginador visible; "Página siguiente" → llamada con `page: 2`; se muestran 5 filas; rango "21 – 25 de 25"                                                                                                                                                                                                                    | Test + DOM. Cumple hoy                                      |
| AC-L12 | Tras pulsar "Página siguiente", `document.activeElement` sigue siendo ese botón                                                                                                                                                                                                                                                                                     | `Runtime.evaluate`                                          |
| AC-L13 | Con ≤ 20 clientes no se renderiza `mat-paginator`                                                                                                                                                                                                                                                                                                                   | DOM (mock: 2 clientes)                                      |
| AC-L14 | Vacío sin filtros: "Sin clientes" + botón "Nuevo cliente" (solo con escritura). Con búsqueda "zzz": "Sin resultados", sin CTA y botón "Limpiar" visible                                                                                                                                                                                                             | DOM                                                         |
| AC-L15 | Error del stub → `[role=alert]` con "No se pudo cargar" y botón "Reintentar"; al pulsarlo, exactamente 1 llamada nueva con la misma query                                                                                                                                                                                                                           | Test                                                        |
| AC-L16 | Con escritura, fila ACTIVE: trigger `more_vert` ≥ 40×40 px; menú con "Editar" e "Inactivar" (+ "Ver detalle" si DC-2). Fila INACTIVE: "Activar" en lugar de "Inactivar". Sin escritura (y sin detalle): no existe la columna Acciones                                                                                                                               | DOM + test                                                  |
| AC-L17 | Las filas **no** tienen `role="button"` ni `tabindex`                                                                                                                                                                                                                                                                                                               | DOM                                                         |
| AC-L18 | Orden de Tab: Nuevo cliente → Buscar → Tipo → Estado → (Limpiar) → triggers de fila → paginador                                                                                                                                                                                                                                                                     | Teclado. Cumple hoy por DOM (CL-10); confirmar con Tab real |
| AC-L19 | `PAGE.html` no contiene `class="page-header"`; el H1 está dentro de `fleet-page-header`; `PAGE.scss` no contiene `:host .page-header` ni `:host .btn.accent`; a 1440 la tarjeta de filtros empieza 20 px bajo el header (igual que Vehículos y Usuarios)                                                                                                            | Código + `Runtime.evaluate` (CL-1, DS-3)                    |
| AC-L20 | Con el estado vacío forzado, el botón "Nuevo cliente" del vacío y el del header tienen el mismo `background-color`, `border-radius`, `font-size`, `font-weight` y alto (± 1 px), y ambos ≥ 40 px                                                                                                                                                                    | Computed style (CL-3)                                       |
| AC-L21 | Buscar, Tipo, Estado y "Limpiar": alto 40 px (± 0,5), `border-radius: 8px`, borde con contraste ≥ 3:1 frente a blanco (esperado `rgb(122, 134, 153)`, 3,69)                                                                                                                                                                                                         | Computed style, tras D3 (CL-4)                              |
| AC-L22 | Placeholder de Buscar con `opacity: 1` y contraste ≥ 4,5:1 (esperado `rgb(100, 116, 139)`, 4,76). A 390 px, Tipo y Estado ocupan el ancho interior de la tarjeta de filtros (± 1 px), no 176 px                                                                                                                                                                     | Computed style + `getBoundingClientRect` (CL-4)             |
| AC-L23 | Texto de `th` con contraste ≥ 4,5:1 frente al fondo de la fila de cabecera (esperado `rgb(71, 85, 105)` sobre `rgb(241, 245, 249)`, 6,92)                                                                                                                                                                                                                           | Computed style (CL-5)                                       |
| AC-L24 | Con `:hover` forzado en una fila: `background-color` = `rgb(247, 249, 250)` (IT-7), y el texto del chip "Activo" tiene contraste ≥ 4,5:1 frente al fondo del chip y frente al de la fila                                                                                                                                                                            | CDP `CSS.forcePseudoState`, tras D3 (CL-7)                  |
| AC-L25 | Cada botón del paginador mide ≥ 40×40 px a 1440 y a 390                                                                                                                                                                                                                                                                                                             | `getBoundingClientRect` (CL-8)                              |
| AC-L26 | Con `:focus-visible` forzado en "Nuevo cliente", "Limpiar", "Página siguiente", el botón del vacío y "Reintentar": `outline-style: solid`, `outline-width: 2px`, `outline-color: rgb(15, 91, 91)`; ninguno con `outline-style: auto`. Inputs y selects con foco: `border-color: rgb(15, 91, 91)` y anillo total ≥ 2 px de ese color (sin halo `rgb(209, 250, 229)`) | CDP `CSS.forcePseudoState` + computed (CL-9)                |
| AC-L27 | Estado de error forzado: título con contraste ≥ 4,5:1 frente al fondo del estado (esperado `rgb(161, 44, 47)` sobre `rgb(254, 226, 226)`, 5,89); "Reintentar" con borde ≥ 3:1 frente a ese fondo y alto ≥ 40 px                                                                                                                                                     | Computed style (CL-12)                                      |
| AC-L28 | Estado vacío forzado: H2 con `font-family` que empieza por Inter (si el pendiente n.º 8 = A); no existe un elemento decorativo vacío (`.fleet-empty-mark` ausente o con icono `aria-hidden="true"`)                                                                                                                                                                 | DOM + computed (CL-12)                                      |
| AC-L29 | Primera carga: `fleet-skeleton` renderiza tantas filas como el tamaño de página vigente (20)                                                                                                                                                                                                                                                                        | DOM con `list` diferido (CL-12)                             |
| AC-L30 | Chip "Activo": contraste del texto ≥ 4,5:1 sobre su fondo (esperado `rgb(22, 101, 52)` sobre `rgb(220, 252, 231)`, 6,49)                                                                                                                                                                                                                                            | Computed style, tras D3 (B7)                                |

### Alta y edición (sujeto a DC-1/6/7/8/9; asume las recomendaciones)

| ID     | Criterio                                                                                                                                                                                                                                | Verificación          |
| ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------- |
| AC-F1  | "Nuevo cliente" abre `[role=dialog]` con `aria-labelledby` apuntando al título "Nuevo cliente"; el foco queda en el control Tipo de cliente                                                                                             | DOM + `activeElement` |
| AC-F2  | Enviar vacío (Persona) → 0 llamadas a `create`; errores visibles "Ingresa los nombres." y "Ingresa el número de documento."; esos inputs con `aria-invalid="true"` y `aria-describedby` que contiene el `id` del error; foco en Nombres | Test + DOM            |
| AC-F3  | Empresa vacía → errores "Ingresa la razón social." e "Ingresa el NIT."                                                                                                                                                                  | Test                  |
| AC-F4  | Nombres = " " cuenta como vacío                                                                                                                                                                                                         | Test                  |
| AC-F5  | Correo "correo-invalido" → error "Ingresa un correo válido, por ejemplo nombre@empresa.com." y 0 llamadas (si DC-8)                                                                                                                     | Test                  |
| AC-F6  | Doble clic en "Guardar" (stub con 1 s de retardo) → exactamente **1** llamada a `create`; el botón muestra "Guardando…" con `aria-disabled="true"`, fondo `rgb(15, 91, 91)` y Escape no cierra                                          | Test + computed       |
| AC-F7  | Escribir Nombres, cambiar a Empresa, completar y guardar → el payload **no** contiene `firstName`                                                                                                                                       | Spy del payload       |
| AC-F8  | Éxito del alta → diálogo cerrado; toast con texto "Cliente creado" dentro de `[aria-live=polite]`; 1 llamada a `list` con `page: 1`; foco en "Nuevo cliente"                                                                            | Test + DOM            |
| AC-F9  | Error del stub `Error('Ya existe')` → `[role=alert]` en el formulario con "Ya existe"; valores conservados; diálogo abierto; botón "Guardar"                                                                                            | Test                  |
| AC-F10 | Editar → título "Editar cliente", campos precargados, tipo no editable; guardar → `update(businessId, id, …)`; toast "Cliente actualizado"; foco de vuelta al trigger de la fila                                                        | Test                  |
| AC-F11 | Escape (sin guardar en curso y sin cambios) cierra sin llamadas                                                                                                                                                                         | Teclado               |
| AC-F12 | 390 px: diálogo a ancho completo del viewport y formulario en 1 columna. 1440 px: diálogo de 640 px y formulario en 2 columnas                                                                                                          | Computed              |

### Inactivación / activación

| ID    | Criterio                                                                                                                                                | Verificación          |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------- |
| AC-I1 | "Inactivar" en Juan Pérez → diálogo con título "¿Inactivar cliente?" y mensaje que contiene "Juan Pérez"; botón "Inactivar" con fondo `rgb(15, 91, 91)` | DOM + computed        |
| AC-I2 | Escape o "Cancelar" → 0 llamadas a `update`; foco en el trigger `more_vert` de esa fila                                                                 | Spy + `activeElement` |
| AC-I3 | Confirmar → exactamente 1 `update` con `{ status: 'INACTIVE' }`; toast "Cliente inactivado"; con Estado = Todos, la fila muestra "Inactivo" neutral     | Spy + DOM             |
| AC-I4 | Con filtro Estado = Activo, tras inactivar la fila desaparece y el foco pasa al contenedor de la tabla                                                  | DOM + `activeElement` |
| AC-I5 | "Activar" → 1 `update` con `{ status: 'ACTIVE' }` sin diálogo (DC-11); toast "Cliente activado"                                                         | Spy                   |
| AC-I6 | Error del stub → toast "No se pudo actualizar el estado del cliente. Intenta de nuevo."; la fila no cambia                                              | Test                  |

### Detalle (solo cuando DC-2/B4 se desbloqueen; opción ruta)

| ID    | Criterio                                                                                                                          | Verificación     |
| ----- | --------------------------------------------------------------------------------------------------------------------------------- | ---------------- |
| AC-D1 | `/app/customers/cust-001` → skeleton `detail` y luego H1 "Juan Pérez", badge "Activo" y sección "Vehículos" con la placa "ABC123" | Navegador (mock) |
| AC-D2 | `/app/customers/inexistente` → `[role=alert]` con "Cliente no encontrado"                                                         | Navegador        |
| AC-D3 | Las fechas se muestran como `dd/MM/yyyy HH:mm`                                                                                    | DOM              |

---

## Handoff to Frontend Developer

```text
HANDOFF

Task:
1) F0–F2 del "Plan de fase" de DECISIONS.md (normalización global), por el dueño del cambio
   global, cuando el Orchestrator la autorice. 2) F3 en Clientes: pasos L1–L4 de esta spec.
   3) F5: CRUD (CR1–CR4) al resolver sus decisiones.

Specification:
design-system/screens/customers/CUSTOMERS_SPEC.md (sección "Auditoría complementaria 2026-10-12")
Global: design-system/screens/app-shell/APP_SHELL_SPEC.md · design-system/screens/DECISIONS.md

Files to inspect:
src/app/features/customers/{customers.page.*,constants/customers-list.constants.ts}
src/app/shared/{table,filters,page-header,dialogs,forms,empty-state,error-state,skeleton,toast}/**
src/styles.scss · src/styles/_colors.scss · src/app/core/layout/admin-shell.scss (mixin de foco)
src/app/data-access/{models/customer.model.ts,models/common.model.ts,repositories/customer.repository.ts}

Files expected to change:
F0–F2: src/styles/_colors.scss (tokens D3) · src/styles.scss (.btn, inputs, h1) · mixin global de foco en src/styles/ ·
    src/app/shared/{table,filters,page-header,empty-state,error-state,dialogs}/** (solo presentación) ·
    admin-shell.scss (solo para consumir el mixin global, sin cambio visual)
F3: src/app/features/customers/customers.page.{html,scss} (header, CTA, skeleton, copys DC-14/15)
F5: src/app/features/customers/customers.page.ts · src/app/features/customers/<form-dialog>.* (si DC-1 = diálogo)

Files that must not change:
src/app/app.routes.ts · src/app/core/permissions/** · guards · NAVIGATION_CONFIG · src/app/data-access/** ·
docs/api-contracts/** · design-system/MASTER.md / DESIGN.md / manual.
src/styles/* y shared: solo dentro de F0–F2.

Required tokens:
Existentes: $color-primary, $color-text-on-primary, $color-text-primary, $color-text-secondary,
$color-surface, $color-surface-muted, $color-border, $color-canvas, $color-danger-soft,
$font-size-3xl/lg/xl/md/sm/xs, $spacing-3xl (40) y $spacing-*, $radius-md/lg/sm, $motion-*.
D3 (crear en F0): $color-success-text, $color-neutral-text, $color-danger-text, $color-focus-ring,
$color-field-error-text, $color-control-border(-hover/-focus/-invalid), $color-text-on-accent = ink.

Required assets:
Ninguno de imagen. Material Icons (more_vert). Icono del estado vacío y "+" del CTA: solo si se
aprueba el pendiente n.º 4.

Measurements:
KNOWN (EVID): H1 Manrope 24; CTA 2,21 / radio 4 / 40,78; filtros 37,59 / 1,48; placeholder 3,25;
cabecera 4,34; hover #D1FAE5 → "Activo" 2,91; paginador 36; título de error 3,57; tabla 784 px mínima.
ESTIMATED: diálogo 640 px; ~4 px de crecimiento del paginador con densidad 0.

Critical:
- F0–F2 antes de F3 (evita overrides locales y doble trabajo)
- Foco visible tokenizado (CL-9) · CTA petrol (CL-2) · H1 Inter 32 (CL-1)
- Contrastes AA: cabecera, placeholder, título de error, "Activo"
- Sin formulario inline (fase C); sin clickableRows

Open decisions:
Bloquean parte de F2: IT-12 (sistema de botones), n.º 8 (H2 Inter), n.º 4 (icono del vacío).
No bloquean: DC-14…DC-19 (default recomendado).
Bloquean el CRUD: DC-1, DC-2 (+B4), DC-6, DC-7, DC-8, DC-9; DC-3/4/5/10–13 con default.

Ready for implementation:
PARCIAL. YES para F0, F1 y lo de F2 que no depende de IT-12 / n.º 4 / n.º 8 (con autorización de fase).
YES para L1 y L3 tras F2. NO para alta/edición, detalle e inactivación hasta resolver sus decisiones.
```

---

## Gate 1

### A. Implementado (PASS del Visual Auditor, verificado en la auditoría 2026-10-12)

- Búsqueda con debounce de 300 ms, filtros inmediatos, `distinctUntilChanged` y `switchMap`; reset a la página 1.
- Paginación con `page = pageIndex + 1`, total desde la respuesta, `(pageChange)`, sin selector (DC-5 A) y en español.
- Estados: skeleton inicial, recarga con `aria-busy` y `mat-progress-bar`, vacío sin datos, vacío por filtros, error con reintento.
- Tabla con anchos mínimos y scroll en `.fleet-table-scroll` (D9); "Inactivo" en `tone-muted` (D11); cabeceras sin mayúsculas (D12); sin filas clicables.

### A'. Implementable sin decisiones pendientes (requiere autorizar la fase de normalización)

- F0: tokens D3 (desbloquea B7).
- F1: foco (IT-5), control de 40 px (IT-4) y `.btn` con 40 px, `nowrap` y `$radius-md` (IT-11).
- F2: cabecera AA (IT-8), hover neutro (IT-7), paginador de 40 px (IT-4), título de error AA (IT-9) y H1 de `fleet-page-header` en Inter 32 (D4, IT-10).
- F3 en Clientes: L1 (migrar a `fleet-page-header` + `.btn`, retirar `PAGE.scss` L15–34) y L3 (skeleton).

### B. Implementable al confirmar decisiones (con default recomendado)

- Botones de vacío, error y confirmación → IT-12. H2 de estados → n.º 8. Marca del vacío → n.º 4.
- Copys del listado → DC-14, DC-15. Columnas, paginación o migas de `REF` → DC-16…DC-20 (default: no cambiar).
- Alta y edición → DC-1 (diálogo), DC-6 (solo nombres), DC-7 (texto libre obligatorio), DC-8 (correo con formato), DC-9 (tipo de solo lectura), DC-12, DC-13.
- Activación/inactivación → DC-10 (permitir), DC-11 (activar sin confirmar). La UI completa es viable con `update({status})`; solo la auditoría queda `BLOCKED` (B2).
- Ordenación → DC-4 (omitir; si se acepta, no hay nada que implementar).

### C. Bloqueado en esta fase

- Detalle por ruta `/app/customers/:id` (B4; DC-2 recomendado = ruta). Si se elige detalle sin ruta (DC-2 B), pasa al grupo B.
- Órdenes del cliente en el detalle (B5) y restricción de inactivación por órdenes (B6).
- Ordenación server-side (B1).
- Mensaje de unicidad específico/por campo (B3): la UI muestra `err.message`.
- Auditoría `CUSTOMER_UPDATED` en el mock (B2).
- Borrado físico (B8): no se ofrece.
- B7 ya no está aquí: depende solo de F0.

### Gate de Clientes (auditoría 2026-10-12): **REQUIRES_DECISION**

- **Cierre del listado: FAIL.** Quedan 9 defectos abiertos; 3 son CRITICAL (CL-1, CL-2, CL-9) y 4 incumplen AA (CL-2, CL-4, CL-5, CL-12). La funcionalidad del lote anterior pasa (A).
- **Siguiente paso: posible sin decisiones** en A' (F0, F1, casi todo F2, y L1 y L3). Coincide con el Gate de `DECISIONS.md`: "Fase de normalización: lista para empezar por F0". Requiere que el Orchestrator autorice tocar `src/styles/*` y shared: es un permiso de fase, no una decisión de diseño.
- **Decisiones necesarias para cerrar el listado:** IT-12 (sistema de botones) y los pendientes n.º 4 y n.º 8 (estado vacío). DC-14…DC-20 tienen un default recomendado y no bloquean.
- **CRUD:** depende de DC-1, DC-6…DC-9 y, para el detalle, de DC-2/B4.
