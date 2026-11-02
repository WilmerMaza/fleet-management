# Clientes — Auditoría UX/UI del CRUD (re-auditoría)

> **Fecha de auditoría:** 2026-10-27. **Implementación de correcciones:** 2026-10-27 (esta pasada).
> Complementa `CUSTOMERS_SPEC.md`, `DECISIONS.md` (n.º 12–19, DC-*, n.º 38–41) y `APP_SHELL_SPEC.md`.
> Donde este documento y la auditoría del 2026-10-12 describan el estado de forma distinta, **prevalece este**.
> El lote 1–2 de correcciones del 2026-10-27 **ya está en el código** (salvo DX-6 / AU-F6, que sigue pendiente de backend).

Skills leídas y aplicadas (no se asume ejecución automática):

- `redesign-existing-projects`: escanear → diagnosticar; no reescribir. Checklist de estados, foco, callejones.
- `ui-ux-pro-max`: búsquedas `--domain ux` (resumen de errores, vacíos, tablas) y `--stack angular` (reactive forms). Paleta/tipografía del skill **no sustituyen** MASTER/KONTI.
- `emil-design-eng` + `review-animations` (leídas): motion 150–250 ms, `prefers-reduced-motion`, hover en táctil, `scale(0)`/ease-in. Tabla Before/After en §5.3.
- `design-taste-frontend` / `references/app-screens.md`: revisión de **pantalla de trabajo** (no landing). No se ejecutó `draw.mjs` ni un rediseño; `inspect.mjs --app` no se usó porque el gate visual se hizo con Chrome MCP y tokens KONTI.
- `a11y-debugging`: Lighthouse snapshot del listado + árbol de accesibilidad + issues de consola.
- `chrome-devtools` / MCP `plugin-devtools-for-agents-chrome-devtools`: flujos, capturas 08–16, medidas CSS, viewports 1440 y 390.
- `retool-ui-skills`: leída; paleta Retool **no aplica** (gana MASTER).
- `frontend-design`: copy, un CTA primario, estados que orientan.
- Limitación: `review-animations` pide invocación aislada; aquí se usó el catálogo de estándares, no un informe de motion de toda la app.

Leyenda de evidencia:

- **Confirmado**: código (archivo) **y** reproducción en Chrome, o prueba unitaria existente.
- **Hipótesis**: plausible por el código, sin reproducción directa en esta sesión.
- **Latente**: no se manifiesta con el mock; aparecerá con `HttpRepository`.

Prioridades: P0 bloqueo / pérdida habitual de datos; P1 impacto alto y frecuente; P2 medio o caso concreto; P3 pulido.

---

## 1. Resumen ejecutivo

El CRUD de Clientes es **funcionalmente completo, coherente con KONTI y fácil de usar en el camino feliz**. Alta y edición viven en **páginas** (`/app/customers/new`, `/app/customers/:id/edit`), no en modal. El detalle sigue `/app/customers/:id`. Tras crear, la app **navega al detalle** con toast «Cliente creado». Hay aviso al abandonar el formulario sucio, confirmación al inactivar, query params de listado, skeleton/vacío/error y tokens petrol/acento.

**No hay P0.** El P1 de usabilidad AU-L5 (buscar por razón social) **está corregido en el mock**. El único P1 que sigue abierto es **latente**: AU-F6 / DX-6 (vaciado PATCH con HTTP), documentado y **no implementado** a propósito.

**Facilidad de uso:** el usuario entiende qué hacer (un H1, un CTA «Nuevo cliente», búsqueda con placeholder explícito, menú de fila con verbos e iconos). El formulario está agrupado en Identificación / Contacto. La fricción restante de producto es **confiar en HTTP** (vaciado PATCH) y **404 vs red** (sin código de error).

**Gate:** `PASS WITH ISSUES` (no `PASS`: AU-F6 P1 latente sigue abierto). No se recomienda un rediseño.

---

## 2. Estado real del módulo

### 2.1 Stack y arquitectura

Angular + Material/CDK + SCSS KONTI. Capas: `features/customers` (UI) → `core` (guards, permisos) → `data-access` (`CUSTOMER_REPOSITORY` mock). La UI no usa `HttpClient`.

### 2.2 Rutas y permisos

| Ruta                      | Componente           | Guard                                                           | Breadcrumbs                                                           |
| ------------------------- | -------------------- | --------------------------------------------------------------- | --------------------------------------------------------------------- |
| `/app/customers`          | `CustomersPage`      | `permissionGuard` (`NavCustomers`) + `customerListContextGuard` | Inicio › Clientes (alineado con Vehículos y el resto de primer nivel) |
| `/app/customers/new`      | `CustomerFormPage`   | `CustomersWrite` + `unsavedChangesGuard`                        | Inicio › Clientes › Nuevo cliente                                     |
| `/app/customers/:id`      | `CustomerDetailPage` | `NavCustomers`                                                  | Inicio › Clientes › {nombre}                                          |
| `/app/customers/:id/edit` | `CustomerFormPage`   | `CustomersWrite` + `unsavedChangesGuard`                        | Inicio › Clientes › Editar cliente                                    |

Escritura: `CustomersWrite` (ADMIN y OPERATOR). Enlaces a vehículos: `NavVehicles`. Ningún rol mock tiene `NavCustomers` sin `CustomersWrite`.

### 2.3 Archivos responsables (actuales)

| Pieza          | Archivos                                                                                                                                                                                     |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Listado        | `customers.page.{ts,html,scss}`, `constants/customers-list.constants.ts`, `utils/customer-list-query.ts`, `services/customer-list-state.service.ts`, `guards/customer-list-context.guard.ts` |
| Alta / edición | `customer-form.page.{ts,html}`, `components/customer-form/*`, `constants/customer-form.constants.ts`, `utils/customer-form-payload.ts`                                                       |
| Acciones       | `services/customer-actions.service.ts`                                                                                                                                                       |
| Consulta       | `customer-detail.page.{ts,html,scss}`, `components/customer-load-error/`, `utils/customer-format.ts`                                                                                         |
| Shared         | `fleet-page-header` (`[fleetHeaderMeta]`), `fleet-filters`, `fleet-table`, `fleet-badge`, `fleet-skeleton`, `fleet-empty-state`, `fleet-error-state`, `fleet-confirm-dialog`, toasts         |
| Contrato       | `docs/api-contracts/02-customers.md` — GET lista/id, POST, PATCH; **sin DELETE**; unicidad PERSON(tipo, número) / COMPANY(nit)                                                               |

### 2.4 Decisiones de producto ya aplicadas (no reabrir)

- Detalle en ruta `/app/customers/:id` (n.º 12).
- Alta/edición en **páginas** (revierte n.º 13 / DX-1 B): cumple el brief actual.
- Tras crear → detalle (DX-2 A).
- Sin borradores; `canDeactivate` + `beforeunload` (DX-4 A).
- Contexto de listado en `?q=&type=&status=&page=` + memoria de sesión (DX-5 A).
- Inactivar, no borrar físico (n.º 18).
- Campos nativos + `.fleet-field-label` (DX-9 B), no `mat-form-field` en el formulario.
- Sin columna Acciones en vehículos del detalle (DX-10 A).
- Listado de primer nivel **con** breadcrumbs Inicio › Clientes (misma pauta que Vehículos; DC-20 A queda sustituida por consistencia de módulo).

### 2.5 Hallazgos de 2026-10-12 — estado

| ID original                  | Estado 2026-10-27               | Evidencia                                                                                                 |
| ---------------------------- | ------------------------------- | --------------------------------------------------------------------------------------------------------- |
| AU-L1 enlace plano           | **Cerrado**                     | `a.cell-link` medido `rgb(15, 91, 91)` / peso 600                                                         |
| AU-L2 iconos del menú        | **Cerrado**                     | `fleet-table` pinta `act.icon` con `aria-hidden`; etiqueta visible                                        |
| AU-L3 tipografía numérica    | **Cerrado**                     | `tabular-nums` en Documento y Contacto                                                                    |
| AU-L4 tras crear no se ve    | **Cerrado**                     | POST → `/app/customers/cust-cyxh7xf4`, H1 «Laura Gómez», toast «Cliente creado»                           |
| AU-F1 asterisco              | **Cerrado**                     | Etiquetas Nombres/Apellidos `top` 397, alto 17 px                                                         |
| AU-F2 nota de *              | **Cerrado**                     | `aria-hidden` en la nota; `aria-required` en obligatorios                                                 |
| AU-F3 dos sistemas de botón  | **Cerrado**                     | `fleet-confirm-dialog`: `mat-stroked-button` + `mat-flat-button` (n.º 38). Afecta a todos los `confirm()` |
| AU-F4 pérdida al navegar     | **Cerrado**                     | Breadcrumb con formulario sucio → «¿Descartar cambios?»                                                   |
| AU-F5 update sin cambios     | **Cerrado** (código + spec)     | `changed: false` no llama `update`                                                                        |
| AU-F6 PATCH vacío            | **Abierto** P1 latente          | Sin cambio de código; documentado en `02-customers.md`                                                    |
| AU-F7 alerta fuera de vista  | **Mitigado**                    | Alerta arriba + `scrollIntoView`; no se forzó error de red                                                |
| AU-F8 edición sin contexto   | **Cerrado**                     | Descripción «nombre · documento» en edición                                                               |
| AU-D1 estado en acciones     | **Cerrado**                     | Badge en `.fleet-page-header-meta`                                                                        |
| AU-D2/D3 duplicado y grupos  | **Cerrado**                     | Identificación / Contacto; cuerpo sin «Tipo de cliente»                                                   |
| AU-D4 nombres largos         | **Cerrado** (código)            | H1 `overflow-wrap: anywhere`; no se inyectó nombre de 60 chars sin espacios                               |
| AU-D5 «—»                    | **Cerrado**                     | Árbol a11y: «Sin registrar» en teléfono/dirección vacíos                                                  |
| AU-D6 tarjeta Registro       | **Cerrado**                     | Pie compacto con `<time>`                                                                                 |
| AU-D7 `<time>`               | **Cerrado**                     | `datetime` ISO + texto `dd/MM/yyyy HH:mm`                                                                 |
| AU-V1 placa truncada         | **Cerrado**                     | 390 px: «XYZ456» completo; scroll interno 560 > 356                                                       |
| AU-V2 Hoja de vida duplicada | **Cerrado**                     | Columnas: Placa, Vehículo, Kilometraje, Estado                                                            |
| AU-V3 km y conteo            | **Cerrado**                     | «85.430 km» / «1 vehículo»                                                                                |
| AU-V4 paginación vehículos   | **Cerrado** (código)            | `switchMap` + `aria-busy`; no hay >20 vehículos en mock                                                   |
| AU-N1 404                    | **Cerrado** (con limitación B3) | Breadcrumb «No encontrado»; copy de reintento aclara fallo de conexión. Sigue sin distinguir 404 vs red   |
| AU-N2 filtros                | **Cerrado** con matiz           | URL `?q=`; guard de sesión; recarga completa del documento pierde memoria (esperado)                      |
| AU-N3 `document.title`       | **Cerrado**                     | `Route.title` + `KontiTitleStrategy`; detalle `{nombre} · KONTI`; 404 «Cliente no encontrado · KONTI»     |
| Doble clic Activar           | **Cerrado**                     | `disabled` nativo en Inactivar/Guardar (AU-A1)                                                            |

---

## 3. Hallazgos priorizados

Estado tras la implementación del 2026-10-27. Lo **abierto** queda al final.

### AU-L5 · Buscar por razón social no encuentra la empresa · UX · P1 · **Cerrado** (mock)

- **Pantalla / archivo:** listado · `customer-mock.repository.ts` L20–29 (y el contrato GET `search` cuando exista HTTP). Placeholder: «Nombre, documento, NIT o correo».
- **Evidencia:** Chrome, `?q=Transportes` → «0 clientes» / «Sin resultados». El detalle de `cust-002` muestra razón social **Transportes ABC S.A.S.** y el listado pinta **ABC Flotas** (`customerDisplayName` = `tradeName || legalName`). La búsqueda solo usa `customerDisplayName`, documento, NIT y correo; **no** `legalName` ni `firstName`/`lastName` por separado, ni teléfono.
- **Impacto:** en Colombia la razón social es el identificador verbal habitual. Quien busca «Transportes» cree que el cliente no existe y puede duplicarlo.
- **Hecho:** `customerMatchesSearch` indexa razón social, nombre comercial, nombres, contacto, documento, NIT, correo y teléfono. Placeholder actualizado. Contrato en `02-customers.md` (mock vs backend). Pruebas en `customer-mock.repository.spec.ts`.
- **Pendiente de backend:** el HTTP debe indexar los mismos campos.

### AU-F6 · Vaciar un opcional no se persistirá con HTTP · Funcional · P1 latente · **Abierto** (sin cambio de código)

- **Archivo:** `utils/customer-form-payload.ts` L76–85 (`undefined`). Mock hace spread y sí borra.
- **Impacto:** el usuario borra un correo, ve «Cliente actualizado» y el valor vuelve. Solo con `HttpRepository`.
- **Solución:** DX-6: `null` explícito en PATCH de edición. **No implementado.** Documentado en `docs/api-contracts/02-customers.md`.
- **Aceptación:** con HTTP, vaciar correo y `getById` → `email` vacío.
- **Dependencia:** backend. Bloquea declarar `PASS`.

### AU-F3 · Confirmaciones con otro sistema de botón · Visual/UX · P2 · **Cerrado**

- **Archivo:** `fleet-confirm-dialog.html` (`.btn ghost` / `.btn`). Medido: 16 px / 600 / alto 40. Páginas usan `mat-flat-button` / `mat-stroked-button`.
- **Impacto:** inactivar y descartar se sienten de otro producto (n.º 38 pendiente).
- **Hecho:** `fleet-confirm-dialog` usa `mat-stroked-button` (cancelar) y `mat-flat-button` (confirmar; `.is-danger` si destructivo). Consumidores: Clientes, Vehículos, Flotas, Inventario, Catálogo de servicios. Login sigue con `.btn`.

### AU-N3 · Título del documento fijo · A11y · P2 · **Cerrado**

- **Evidencia:** `document.title` idéntico en listado, detalle, alta y 404. Ninguna ruta define `title`. WCAG 2.4.2.
- **Hecho:** `Route.title` en rutas de Clientes + `KontiTitleStrategy` (respaldo de marca). Detalle: `{Nombre} · KONTI`. 404: `Cliente no encontrado · KONTI`. Preferencia del brief (`Nuevo cliente · KONTI`, `Editar cliente · KONTI`) aplicada.

### AU-N1b · 404 sigue ofreciendo Reintentar · UX · P2 · **Cerrado** (limitación B3 documentada)

- **Pantalla:** `/app/customers/no-existe`. H1 «Cliente no disponible», CTA «Volver a clientes», alerta «Cliente no encontrado», **Reintentar**, breadcrumb «Cliente».
- **Impacto:** Reintentar no crea el ID. El rastro no dice «No encontrado».
- **Hecho:** breadcrumb «No encontrado»; CTA primario «Volver a clientes»; reintento con copy «Volver a intentar si fue un fallo de conexión». Sin detección 404 vs red (el mock solo lanza `Error(message)`).

### AU-N2b · El ítem de menú «Clientes» limpia filtros estando en el listado · UX · P2 · **Cerrado** (router)

- **Archivo:** `customer-list-context.guard.ts` L10–12: `runGuardsAndResolvers` por defecto no reejecuta al pulsar el mismo path sin query.
- **Impacto:** quien filtró y pulsa Clientes en el sidenav pierde el contexto. Recargar `?q=` sí lo conserva.
- **Hecho:** `runGuardsAndResolvers: 'paramsOrQueryParamsChange'` en la ruta del listado. El guard existente restaura la query guardada; no se duplicó lógica. El enlace del sidenav no se especializó.

### AU-A1 · `aria-disabled` sin `disabled` nativo en Guardar / Inactivar · A11y · P2 · **Cerrado**

- **Archivos:** `customer-form.html` L80–94; `customer-detail.page.html` L10–16. La lógica ignora el segundo clic (`saving` / `statusPending`).
- **Impacto:** el lector puede anunciar el botón como disponible; Enter puede re-disparar `submit` (no-op). MASTER pide disabled nativo + contraste.
- **Hecho:** `[disabled]` + `aria-busy` en Guardar / Cancelar (formulario) e Inactivar (detalle). El texto «Guardando…» se mantiene. `disabled` nativo saca el control del orden de tabulación (comportamiento HTML).

### AU-L2 · Iconos del menú de fila no se pintan · Visual · P3 · **Cerrado**

- **Hecho:** `fleet-table` renderiza `mat-icon` decorativo si `action.icon` existe; la etiqueta sigue visible. Shared: cualquier tabla con `icon` en acciones.

### AU-M1 · Hover de fila y de tipo de cliente sin `(hover: hover)` · Motion · P3 · **Cerrado**

- **Hecho:** `@media (hover: hover) and (pointer: fine)` en fila, acción de fila y `.type-option`. `prefers-reduced-motion` anula la transición. Focus/selección intactos.

### AU-T1 · La consulta no tiene pruebas de página · Calidad · P2 · **Cerrado**

- **Hecho:** `customer-detail.page.spec.ts` y `customer-form.page.spec.ts` (carga, 404, reintento, vacío de vehículos, inactivar, post-alta, PATCH omitido, `canLeave`, conservar valores). `beforeunload` no se automatizó (API del navegador).

### Observaciones conformes (sin acción)

- Un CTA primario por pantalla; copy en español; inactivar con nombre del cliente; empty de vehículos sin inventar «Registrar vehículo» (la feature Vehículos no preselecciona cliente).
- Paginación del listado no visible: mock con 2 filas (Laura de la sesión no persistió tras recarga completa del documento). Cubierta por tests AC-L11.
- Contraste de `$color-danger` 12–14 px (R3 / DECISIONS): transversal, no específico de esta pasada.
- Unicidad (B3) y órdenes por cliente (B5) siguen BLOCKED.

---

## 4. Evaluación de facilidad de uso

| Tarea                    | Resultado   | Notas                                                                                                          |
| ------------------------ | ----------- | -------------------------------------------------------------------------------------------------------------- |
| Entender la pantalla     | Alta        | H1, descripción DC-14, CTA a la derecha                                                                        |
| Encontrar un cliente     | Alta (mock) | Razón social, comercial, nombres, contacto, documento, NIT, correo y teléfono. Backend debe igualar el alcance |
| Crear                    | Alta        | Tipo Persona/Empresa explícito; secciones; validación con foco al primer inválido                              |
| Editar / no perder datos | Alta        | Páginas + «¿Descartar cambios?» + Seguir editando conserva valores                                             |
| Consultar ficha          | Alta        | Grupos claros; tel/mailto; pie de auditoría; vehículos con placa enlazada                                      |
| Inactivar                | Alta        | Confirmación con nombre; no es peligro irreversible                                                            |
| Móvil                    | Media-alta  | CTA visible; tabla con scroll interno; Acciones fuera del primer viewport (n.º 41)                             |

Una acción primaria por vista: listado «Nuevo cliente», alta «Crear cliente», detalle «Editar», 404 «Volver a clientes».

---

## 5. Evaluación visual y responsive

### 5.1 Visual (Chrome 1440×900)

Jerarquía correcta: Inter 32/700 en H1, descripción secundaria, superficie blanca, bordes y radios de token, poco verde de marca (CTA, nav activa, enlaces petrol). Densidad de cabina: tabla, no cards. Filtros alineados. Enlaces de nombre petrol y peso 600 (ya no parecen texto plano).

El formulario a página es más claro que el modal histórico (captura 02): dos columnas de tipo, grupos, acciones sticky. La captura 10 recorta el pie en el viewport; las acciones están **en vista** (`top` 764 / `vh` 900, medido).

Inconsistencia visible: diálogo de confirmación con botones `.btn` más grandes que Material (captura 11 y 14).

No hay estética «AI slop» (gradientes, cards idénticas, navy/ámbar). Identidad KONTI respetada.

**No se declara gate visual premium de `inspect.mjs`:** no se ejecutó. La observación visual **sí** se hizo sobre pantallas reales (capturas 08–16).

### 5.2 Responsive

| Viewport | Qué se vio                                                                                                                                                                                                                                                        |
| -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1440×900 | Listado completo; Estado y Acciones visibles; sin scroll horizontal de documento                                                                                                                                                                                  |
| 390×844  | Shell: menú hamburguesa. Listado: tabla `scrollWidth` 880 > 356; Acciones fuera del primer corte (n.º 41). Detalle empresa: placa XYZ456 completa; scroll de tabla 560 > 356; documento sin overflow. Botones 40×40 (playbook KONTI; por debajo de 48 px web.dev) |

### 5.3 Motion (Emil) — solo lo abierto

| Before                                                                                      | After                                                | Why                                                                           |
| ------------------------------------------------------------------------------------------- | ---------------------------------------------------- | ----------------------------------------------------------------------------- |
| `.mat-mdc-row:hover` y `.type-option:hover` sin `@media (hover: hover) and (pointer: fine)` | Encerrar el cambio de fondo/borde en esa media query | En táctil el hover se queda pegado; las filas se usan decenas de veces al día |
| Confirmación con `.btn` 16 px junto a Material 14 px                                        | Un solo sistema Material + tokens                    | Cohesión: el diálogo es frecuente (inactivar, descartar)                      |
| `aria-disabled` en Guardar mientras el aspecto sigue «activo»                               | `disabled` nativo o no operable + «Guardando…»       | El estado debe coincidir con lo que se anuncia                                |

Motion existente: `$motion-fast` 120 ms / `$easing-standard` en tipo; skeleton y toast respetan `prefers-reduced-motion`. Sin parallax ni `transition: all` en Clientes. Adecuado para cabina.

---

## 6. Evaluación de accesibilidad

| Criterio          | Resultado                                                                                                                                                      |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Skip link         | Presente «Saltar al contenido»                                                                                                                                 |
| Un H1             | Listado, alta, detalle, 404                                                                                                                                    |
| Labels            | `for` / name accesible en filtros y formulario; radios con leyenda                                                                                             |
| Errores de campo  | Texto bajo el input, `aria-invalid`, `aria-describedby`; foco al primero                                                                                       |
| Error de servidor | `role="alert"` previsto; no forzado en Chrome esta sesión                                                                                                      |
| Teclado           | Foco a Nombres al enviar vacío; menú de fila operable; Tab completo del listado **no** se recorrió extremo a extremo                                           |
| Contraste         | Enlaces petrol sobre blanco; «Sin registrar» secundario. Lighthouse **snapshot listado: Accessibility 100** (0 failed / 41 passed). Issues de consola: ninguno |
| Título de página  | Rutas de Clientes + nombre en detalle; 404 comprensible                                                                                                        |
| Reduced motion    | Shell, skeleton, toast                                                                                                                                         |
| Touch             | 40 px (KONTI); Acciones de fila en móvil requieren scroll horizontal de tabla                                                                                  |

Lighthouse SEO/Best Practices/Agentic 100 en snapshot; no sustituye un audit `navigation` de carga fría ni un contraste medido campo a campo del danger 12 px (R3 global).

---

## 7. Flujos funcionales (Chrome + código)

Sesión: `http://localhost:4200`, ADMIN `admin@fleet.local`, mock. El MCP hace navegación de documento: el mock se reinicia entre URLs completas (Laura creada no apareció al recargar el listado).

| #   | Flujo                     | Resultado                                                                                                                       |
| --- | ------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Listado                   | 2 clientes, resumen «2 clientes», CTA, filtros Todos                                                                            |
| 2   | Buscar nombre/IDs         | Cubierto por tests del mock (`Transportes` → cust-002; ABC; NIT; correo; vacío)                                                 |
| 3   | Filtros / página / volver | Query `?q=` se escribe. Paginación no visible (2 filas). Guard de contexto en código; recarga MCP no conserva memoria           |
| 4   | Crear válido              | Laura Gómez + documento + correo largo → detalle `cust-cyxh7xf4` + toast                                                        |
| 5   | Inválido                  | Enviar vacío → Nombres y Número `invalid`, mensajes «Ingresa los nombres.» / «Ingresa el número de documento.», foco en Nombres |
| 6   | Abandonar sucio           | Breadcrumb Clientes → «¿Descartar cambios?»; Seguir editando mantiene Laura/Gómez/correo                                        |
| 7   | Incompleto / vacío        | Detalle nuevo: «Sin registrar» teléfono y dirección; «0 vehículos» / «Sin vehículos»                                            |
| 8   | Red / servidor            | No emulado Offline. Código: `fleet-error-state` + Reintentar. 404 cubierto                                                      |
| 9   | Doble envío               | Código `saving()`; no se midió doble clic en Chrome                                                                             |
| 10  | Inactivar                 | Diálogo correcto; se canceló para no mutar. Activar sin confirmación (DC-11) no se recorrió                                     |
| 11  | Datos largos              | Correo largo en detalle como `mailto:` sin romper layout (wrap)                                                                 |
| 12  | Teclado / móvil           | Validación por teclado (foco). Móvil 390: tareas principales accesibles; Acciones de fila con scroll                            |

---

## 8. Capturas

Históricas (2026-10-12, modal; no describen el código actual): `01`–`07`.

Esta pasada (Chrome MCP, 2026-10-27):

| Archivo                             | Qué muestra                                  |
| ----------------------------------- | -------------------------------------------- |
| `08-listado-1440.png`               | Listado desktop, CTA, tabla, enlaces petrol  |
| `09-busqueda-razon-social-1440.png` | `q=Transportes` → Sin resultados (**AU-L5**) |
| `10-alta-1440.png`                  | Página Nuevo cliente (grupos, tipo, sticky)  |
| `11-inactivar-confirm-1440.png`     | Confirmación `.btn`                          |
| `12-detalle-persona-1440.png`       | Ficha Juan Pérez, grupos, pie, 1 vehículo    |
| `13-no-encontrado-1440.png`         | H1 + Volver + Reintentar                     |
| `14-descartar-cambios-1440.png`     | Guard de salida                              |
| `15-detalle-empresa-390.png`        | Empresa en móvil, placa completa             |
| `16-listado-390.png`                | Listado móvil, CTA visible, tabla con scroll |

---

## 9. Plan de corrección (impacto / esfuerzo)

Sin rediseño. Sin nuevas librerías. Sin cambiar PATCH hasta DX-6.

### Lote 1 — **hecho** (2026-10-27)

1. **AU-L5** — mock + contrato `search`.
2. **AU-T1** — specs de detalle y página de formulario.
3. **AU-N1b** — breadcrumb y copy de reintento.
4. **AU-N3** — títulos de documento.

### Lote 2 — **hecho** (2026-10-27)

5. **AU-F3** — n.º 38 en `fleet-confirm-dialog` (shared).
6. **AU-L2** — iconos en `fleet-table`.
7. **AU-A1** — `disabled` nativo.
8. **AU-M1** — hover gated.
9. **AU-N2b** — `runGuardsAndResolvers` en la ruta.

### Lote 3 — contrato (**pendiente**)

10. **AU-F6 / DX-6** — `null` vs `""` vs omitir. Documentado; no hay cambio de payload.
11. 404 vs red — código de error (B3).
12. B2 auditoría `CUSTOMER_UPDATED` en mock, B5 órdenes, B6 inactivar con vehículos.

---

## 10. Criterios de aceptación y decisiones

Siguen vigentes AC-L\* / AC-F\* de `CUSTOMERS_SPEC.md` y los AC-AU-\* del 2026-10-12 **que no estén marcados Cerrado**. Nuevos:

| ID        | Criterio                                                                               |
| --------- | -------------------------------------------------------------------------------------- |
| AC-AU-L5  | Buscar «Transportes» lista la empresa `cust-002`                                       |
| AC-AU-N3  | `document.title` empieza por «Clientes» o el nombre del registro                       |
| AC-AU-N1b | 404: breadcrumb ≠ «Cliente» genérico vacío de sentido; Volver sigue siendo la primaria |
| AC-AU-A1  | Con Guardando… el submit no es operable                                                |
| AC-AU-T1  | Specs de detalle: carga, 404, inactivar en sitio, vehículos vacío                      |

### Decisiones pendientes

| ID     | Pregunta                                           | Recomendación                                                         | ¿Bloquea UI?               |
| ------ | -------------------------------------------------- | --------------------------------------------------------------------- | -------------------------- |
| DX-6   | Vaciado PATCH                                      | `null` con backend. **Pendiente**; ver `02-customers.md`              | Sí para HTTP; no para mock |
| DX-9   | Ya aplicado **B** (nativos + `.fleet-field-label`) | No reabrir salvo unificar filtros y form en un solo control           | No                         |
| n.º 38 | Diálogo a Material                                 | **Aplicada** en `fleet-confirm-dialog` (AU-F3). Login conserva `.btn` | No                         |

DX-1…DX-5, DX-8, DX-10: **aplicadas**. No revertir a modal.

---

## Gate

**`PASS WITH ISSUES`** (no `PASS`: queda P1 latente AU-F6)

Razones:

1. El CRUD cubre las reglas KONTI del brief (páginas, detalle `/:id`, post-alta a ficha, unsaved, URL, inactivar).
2. 0 P0. AU-L5 (P1 de usabilidad) está cerrado en el mock; backend debe indexar los mismos campos.
3. El P1 latente AU-F6 no se ve en mock; sigue siendo riesgo de producción HTTP. No se cambió el payload.
4. Lotes 1 y 2 implementados. Shared: diálogo de confirmación y menú de `fleet-table`.
5. No hace falta rediseño ni otra librería visual.

Siguiente paso: DX-6 con backend; código de error 404 vs red (B3).
