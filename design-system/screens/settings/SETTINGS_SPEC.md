# Configuración (estructura extensible) — KONTI Screen Specification

> Spec **estructural**: fija cómo debe crecer la futura sección Configuración cuando exista su primera funcionalidad real. **Hoy no existe ninguna funcionalidad de Configuración** y esta spec **no autoriza** a crear ruta, permiso, entrada de menú, página vacía ni control decorativo. Creada por el Design Analyst el 2026-10-12 (fase integral), en cumplimiento de `DECISIONS.md` n.º 3 = A ("Configuración no se muestra; estructura documentada en `SETTINGS_SPEC.md`").
>
> Sin diseño aprobado, Figma ni mockup para Configuración (`KNOWN`). La base es MASTER, manual, Playbook, decisiones D1–D13 y sus resoluciones del 2026-10-12, y los componentes shared existentes.
>
> Leyenda de evidencia: `KNOWN` (fuente autoritativa o código verificado) · `ESTIMATED` (valor aproximado) · `INFERRED` (derivado razonablemente; no oficial) · `UNKNOWN` · `NOT_DEFINED` · `REQUIRES_DECISION` (elección humana, se decide cuando llegue la funcionalidad salvo que se indique lo contrario) · `BLOCKED` (falta contrato, repositorio, modelo o permiso; no implementable sin inventar).

Abreviaturas:

| Abrev.                         | Ruta                                                                           |
| ------------------------------ | ------------------------------------------------------------------------------ |
| `NAV`                          | `src/app/core/navigation/navigation.config.ts`                                 |
| `NAVT`                         | `src/app/core/navigation/navigation.types.ts`                                  |
| `PATHS`                        | `src/app/core/navigation/routes.ts`                                            |
| `ROUTES`                       | `src/app/app.routes.ts`                                                        |
| `PERM`                         | `src/app/core/permissions/permissions.ts`                                      |
| `ROLES`                        | `src/app/core/permissions/role-permissions.map.ts`                             |
| `GUARD`                        | `src/app/core/permissions/permission.guard.ts` (+ `permission.guard.spec.ts`)  |
| `AUTHM`                        | `src/app/data-access/models/auth.model.ts`                                     |
| `NOTIFM`                       | `src/app/data-access/models/notification.model.ts`                             |
| `TOKENS`                       | `src/app/data-access/tokens/repositories.tokens.ts`                            |
| `AUTHREPO`                     | `src/app/data-access/repositories/auth.repository.ts`                          |
| `PROVIDE`                      | `src/app/data-access/mocks/provide-data-access.ts`                             |
| `API-00` / `API-01` / `API-12` | `docs/api-contracts/00-architecture.md` / `01-auth.md` / `12-notifications.md` |
| `PROD`                         | `docs/plataforma_gestion_trazabilidad_vehicular.md`                            |
| `DOMAIN`                       | `docs/domain-model.md`                                                         |
| `PLAN`                         | `docs/PLAN_EJECUCION_COMPLETO.md`                                              |
| `FORM.*`                       | `src/app/shared/forms/fleet-form-layout.{ts,html,scss}`                        |
| `PH.ts`                        | `src/app/shared/page-header/fleet-page-header.ts`                              |
| `MAT`                          | `src/app/shared/material/fleet-material.ts`                                    |

---

## Meta

- Objective: definir la estructura, los patrones y el checklist que deberá seguir la sección Configuración para crecer subsección a subsección sin rediseñarse, reutilizando componentes y tokens existentes.
- User: administrador del negocio. `INFERRED`: `PROD` §6 "Administrador: acceso completo al negocio" (L276-278) y `API-01` "Lista usuarios del negocio. Roles: ADMIN" (L32-34). La asignación final de permisos por rol es `REQUIRES_DECISION` por subsección.
- Job-to-be-done: ajustar cómo funciona su negocio en KONTI (quién accede, con qué rol, en qué sedes y con qué parámetros) con la seguridad de saber qué se guardó y qué no.
- Route: **ninguna hoy** (`KNOWN`: `PATHS` L6-24 y `ROUTES` L13-181 no tienen ruta de configuración). Ruta futura candidata `/app/settings` (`INFERRED` por la convención `app/<módulo>` en inglés de `PATHS`); se crea **solo** con la primera funcionalidad real.
- Scope: encabezado, navegación secundaria, área de contenido, patrones de formularios y preferencias, estados, permisos de lectura y escritura, candidatos de subsección y sus dependencias, entrada futura en `NAV`, checklist por funcionalidad.
- Out of scope: implementar cualquier parte; crear ruta, permiso, guard o entrada de menú; placeholder "Próximamente" para Configuración; preferencias de usuario personales (idioma, tema), no mencionadas en `PROD` §5.1 ni §37 (`NOT_DEFINED`); configuración del portal empresa (`PLAN` L783 "… · Usuarios · Configuración" pertenece a la navegación del portal, no al panel administrativo).

## Regla de activación (gate de existencia)

| Regla                                     | Detalle                                                                                                                                                                                                                                                                                                                                                  | Evidencia                                                                                         |
| ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| A1 · Sin funcionalidad no hay sección     | No se crea ruta, permiso, entrada en `NAV`, página, enlace navegable ni control (deshabilitado, con tooltip "Próximamente" o similar) hasta que exista la primera subsección real                                                                                                                                                                        | `KNOWN` (instrucción del usuario; `DECISIONS.md` n.º 3 = A)                                       |
| A2 · Definición de "funcionalidad real"   | Hay (1) contrato en `docs/api-contracts/`, (2) modelo en `data-access/models` con `businessId` cuando aplique, (3) repositorio abstracto + token + mock con datos (o HttpRepository), (4) permiso de lectura y, si edita, de escritura, y (5) al menos una tarea que el usuario completa de principio a fin (consultar datos útiles o guardar un cambio) | `INFERRED` de la regla `arquitectura-fleet.mdc` "Al añadir un módulo" y de `MASTER` §6 (L101-112) |
| A3 · Sin placeholder                      | Configuración **no** usa `ModulePlaceholderComponent` ni el grupo "Próximamente". Los placeholders existentes (Documentos, Notificaciones, Reportes) son anteriores a esta regla y siguen en ese grupo por la desviación 2d                                                                                                                              | `KNOWN` (n.º 2, desviación 2d; n.º 3 = A)                                                         |
| A4 · Subsección sin datos = no se muestra | Una subsección cuyo repositorio no existe no aparece en la navegación secundaria, ni siquiera deshabilitada                                                                                                                                                                                                                                              | `KNOWN` (regla "no mostrar controles inoperantes")                                                |
| A5 · Navegación secundaria solo con ≥ 2   | Con una sola subsección real no hay navegación secundaria: la entrada "Configuración" abre directamente esa subsección                                                                                                                                                                                                                                   | `KNOWN` (instrucción del usuario)                                                                 |

## References

- Approved design / Figma / mockup: **no existen** para Configuración. `KNOWN`.
- Referencias de composición: `design-system/assets/KONTI_manual_marca_visual.png` (dashboard: ítem "Configuración" al final del sidebar) y `design-system/assets/KONTI Fleet Client Dashboard.png` (sección "Configuración" con "Usuarios" y un ítem "Ajustes" sin ruta). Solo prueban que el ítem existe en la visión de producto; no definen la página. Subordinadas a MASTER, manual y D1–D13 (`DECISIONS.md` → "Referencia `KONTI Fleet Client Dashboard.png`").
- MASTER: §6 Data Access (L101-112), §7 Permisos (L115-120), §8 Navegación (L124-128), §10 Estados (L160-172), §11 Formularios (L176-180), §12 Errores (L184-188).
- Manual: §9 escala tipográfica (L211-224), §15 Formularios (L320-331), §17 Navegación (L360-376: "Configuración" último ítem; "Evitar más niveles de navegación de los necesarios", L376), §25 Responsive (L521-531), §28 Accesibilidad (L570-580), §30 Componentes base (L609-637), §31 Estados (L641-660).
- Playbook: §4 Acciones (L37-41), §5 Formularios (L43-48), §6 Estados (L50-60), §8 Responsive (L66-70).
- Producto: `PROD` §5.1 "Administración y configuración" (L243-261) y §37 "Estructura de navegación sugerida" → "Administración: Usuarios, Roles, Sedes, Configuración" (L1834-1876); §37 también ubica "Configuración" dentro de "Notificaciones".
- Contratos: `API-00` (tenancy L9-14, claims L19, errores L36-46, auditoría L48-57), `API-01` (usuarios L32-42, roles L44-46, reglas L48-52), `API-12` (`notification-settings`, L9-11).
- Decisiones: `design-system/screens/DECISIONS.md` → "Resoluciones 2026-10-12 (fase integral)" (n.º 2, 3, 4, 5, 8, 10, 33).
- Shell: `design-system/screens/app-shell/APP_SHELL_SPEC.md` → "Capacidades futuras y puntos de integración".
- Skills (`docs/README-skills-diseno.md` L19-21, "Pantalla nueva (lista, form, wizard)"): `frontend-design` + `ui-ux-pro-max` + una `*-ui-skills` (`retool-ui-skills`, solo densidad y estructura; sus colores, tipografía y radios no aplican). Aplicadas como criterios de patrón; no hay pantalla que diseñar todavía.
- Implementación existente consultada: `NAV`, `NAVT`, `PATHS`, `ROUTES`, `PERM`, `ROLES`, `GUARD`, `AUTHM`, `NOTIFM`, `TOKENS`, `AUTHREPO`, `PROVIDE`, `src/app/features/admin/users/users.page.ts`, componentes de `src/app/shared/`, `src/styles/_colors.scss`, `_typography.scss`, `_spacing.scss`, `_radius.scss`.

---

## Layout

Configuración vive **dentro** del shell autenticado (sidebar + topbar + contenedor de contenido de 1440 px centrado, n.º 5 = A). No tiene shell propio.

### Estructura con una sola subsección (A5)

```text
main #main-content › contenedor (máx. 1440, centrado)
  fleet-page-header   H1 "Configuración" + descripción de la subsección
  contenido de la subsección (formulario, preferencias o listado)
```

### Estructura con ≥ 2 subsecciones (≥ 1024 px)

```text
main #main-content › contenedor (máx. 1440, centrado)
  fleet-page-header   H1 "Configuración" + descripción general
  ┌────────────────────┬──────────────────────────────────────────┐
  │ nav secundaria     │ H2 nombre de la subsección               │
  │ (lista vertical,   │ contenido (formularios: máx. 720 px;     │
  │  sticky)           │ listados: ancho completo de la columna)  │
  └────────────────────┴──────────────────────────────────────────┘
```

### Desktop (≥ 1024 px)

- Dos columnas: navegación secundaria de **240 px** (`ESTIMATED`; múltiplo de 4, < 260 px del sidebar para no competir con él) + columna de contenido `minmax(0, 1fr)`. Separación entre columnas `$spacing-2xl` (32 px, `ESTIMATED`). `INFERRED`.
- Navegación secundaria `position: sticky`, `top` = alto del topbar (64 px) + `$spacing-xl` (24 px) (`ESTIMATED`), para que no quede bajo el topbar sticky.
- Columna de contenido: formularios y preferencias con `max-width: 720px` (`ESTIMATED`: ≈ 70–80 caracteres por línea a 14–16 px; legibilidad, manual §15 prioridad 1), alineados a la izquierda de su columna. Listados (`fleet-table`) ocupan todo el ancho de la columna (D9: scroll horizontal en su contenedor).

### Tablet (640–1023 px)

- Una sola columna. La navegación secundaria pasa a **fila horizontal** de enlaces sobre el contenido, a ancho completo, con `overflow-x: auto` en su propio contenedor (mismo principio que D9). `INFERRED`: entre 900 y 1023 px el sidebar del shell sigue persistente (n.º 1 abierto, umbral de 900 px) y dos columnas dejarían ≈ 450 px al formulario.
- El enlace activo se desplaza a la vista al cargar la ruta. `INFERRED`.
- Formularios: una columna, `max-width: 720px`.

### Mobile (< 640 px)

- Igual que tablet: fila horizontal desplazable. Cada enlace ≥ 40 px de alto (Playbook §8, L70). La última pestaña visible queda cortada para indicar que hay más (affordance de scroll). `INFERRED`.
- Formularios a una columna; acciones del formulario apiladas a ancho completo, con la principal primero en el DOM y visualmente arriba. `INFERRED` (`NOT_DEFINED` en manual y Playbook).
- `fleet-page-header` apila título y acciones (IT-10; < 640).

### Breakpoints

Los de D5 (640 / 1024 / 1440; `KNOWN`, aprobados). **No** reutilizar el 900 px del shell (n.º 1, abierto) para el cambio de la navegación secundaria. Si se crea el parcial de breakpoints propuesto en D5, usarlo. `INFERRED`.

## Visual Hierarchy

1. H1 "Configuración" (orientación: coincide con el ítem activo del sidebar).
2. Ítem activo de la navegación secundaria (si existe).
3. H2 de la subsección y su descripción.
4. Grupos del formulario (títulos de grupo) y sus campos.
5. Acciones del formulario (Guardar como acción primaria; Descartar secundaria).

Orden de lectura y de tabulación: H1 → navegación secundaria → contenido de la subsección → acciones del formulario. `INFERRED`.

## Anatomy

| Zone                              | Content                                                              | Component                                                                                              | Notes                                                                                                                                                      | Evidence                              |
| --------------------------------- | -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------- |
| Encabezado de sección             | H1 "Configuración" + descripción de 1 línea                          | `fleet-page-header` (`PH.ts`, inputs `title`, `description`; slot de acciones)                         | H1 Inter 32/700 (D4, n.º 8 = A). Sin CTA en el encabezado: las acciones pertenecen a cada formulario o listado. Sin migas (DC-20 A: primer nivel del menú) | `KNOWN` componente · `INFERRED` uso   |
| Navegación secundaria             | Enlaces a subsecciones permitidas                                    | Markup en la feature (no shared mientras solo la use Configuración)                                    | Solo con ≥ 2 subsecciones (A5). Filtrada por permisos de lectura de cada subsección                                                                        | `INFERRED`                            |
| Título de subsección              | H2 + descripción                                                     | Markup en la feature                                                                                   | Solo con navegación secundaria; con una subsección, la descripción va en el `fleet-page-header`                                                            | `INFERRED`                            |
| Grupo de formulario               | Título de grupo + campos                                             | `fleet-form-layout` (`FORM.ts`: `title`, `description`, `columns` 1/2, slot `[fleetActions]`)          | Ver "Niveles de encabezado"                                                                                                                                | `KNOWN` componente                    |
| Controles agrupados               | Opciones de un mismo ajuste                                          | `<fieldset>` + `<legend>`                                                                              | Obligatorio para grupos de checkbox o radio (WCAG 1.3.1)                                                                                                   | `INFERRED`                            |
| Acciones del formulario           | Guardar cambios · Descartar                                          | `.btn` (primaria, petrol) · `.btn.ghost`                                                               | Petrol para CTA (D2); accent no se usa como primaria                                                                                                       | `KNOWN` (D2, IT-11)                   |
| Acción destructiva                | p. ej. inactivar un usuario                                          | `.btn.danger` + `fleet-confirm-dialog` (`danger: true`)                                                | Playbook §4 (L40)                                                                                                                                          | `KNOWN`                               |
| Listados (Usuarios, Roles, Sedes) | Tabla de registros                                                   | `fleet-filters` + `fleet-table` + `fleet-skeleton` + `fleet-empty-state` + `fleet-error-state`         | Anatomía de listado del Playbook §1 (L9-19)                                                                                                                | `KNOWN`                               |
| Feedback                          | Guardado, error                                                      | `fleet-toast-host` (`aria-live="polite"`) vía `FleetToastService` + error persistente en el formulario | El toast de error desaparece a los 5 s (`fleet-toast.service.ts` L29-31): no basta como único aviso                                                        | `KNOWN` componente · `INFERRED` regla |
| Aviso de solo lectura             | "Solo lectura: no tienes permiso para modificar esta configuración." | Texto con `role="note"`                                                                                | Copy `INFERRED`                                                                                                                                            | `INFERRED`                            |

### Niveles de encabezado

- Una subsección: H1 (página) → H2 (grupos de `fleet-form-layout`, que hoy renderiza `<h2>`, `FORM.html` L4). Coherente. `KNOWN`.
- ≥ 2 subsecciones: H1 → H2 (subsección) → los grupos deberían ser H3, pero `fleet-form-layout` fija `<h2>`. `REQUIRES_DECISION` cuando llegue la segunda subsección: A) añadir a `fleet-form-layout` un input opcional de nivel de encabezado (cambio shared retrocompatible; recomendado); B) no mostrar H2 de subsección y dejar que el ítem activo de la navegación secundaria y el `aria-current` indiquen la ubicación.

## Navegación secundaria

| Aspecto         | Especificación                                                                                                                                                                                                                                                                                                                       | Evidencia                                                                                                                                |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Cuándo aparece  | Solo con ≥ 2 subsecciones **reales** y **visibles para el usuario** (tras filtrar por permisos). Si un rol solo puede leer una, no ve navegación secundaria aunque existan varias                                                                                                                                                    | `KNOWN` (instrucción) + `INFERRED` (por usuario)                                                                                         |
| Fuente de datos | Constante de configuración en la feature (p. ej. `SETTINGS_SECTIONS`: `id`, `label`, `route`, `permissions`), filtrada con `PermissionService.hasAny`, igual que `NAV`. Nunca un array escrito en la plantilla                                                                                                                       | `INFERRED` (regla `navegacion-permisos.mdc`)                                                                                             |
| Semántica       | `<nav aria-label="Secciones de configuración">` con lista de enlaces `routerLink`; activo con `routerLinkActive` + `ariaCurrentWhenActive="page"`                                                                                                                                                                                    | `INFERRED` (patrón del sidebar, `admin-shell.html`)                                                                                      |
| Rutas           | Una ruta hija por subsección (`/app/settings/<subsección>`) con su `data.permissions` y `permissionGuard`. `/app/settings` redirige a la primera subsección permitida                                                                                                                                                                | `INFERRED`                                                                                                                               |
| Estilo          | Ítem ≥ 40 px, Inter 14 px, radio `$radius-md`. Default: texto `$color-text-secondary`; hover: fondo `$color-surface-muted`; activo: fondo `$color-primary-soft` + texto `$color-primary` (6,94:1) + peso 600, con `aria-current`. Foco: anillo `$color-focus-ring` 2 px. Sin iconos (A5: la sección ya tiene el icono en el sidebar) | Colores `INFERRED` (tokens existentes; el par `$color-primary-soft`/`$color-primary` es el del avatar, n.º 10) · `ESTIMATED` dimensiones |
| Teclado         | Tab entre enlaces (no roving tabindex: son enlaces, no pestañas ARIA)                                                                                                                                                                                                                                                                | `INFERRED`                                                                                                                               |

**Patrón recomendado — A · Lista vertical lateral** (≥ 1024) que pasa a fila horizontal desplazable (< 1024). Escala a 6–10 subsecciones sin cambiar de patrón (`PROD` §5.1 enumera hasta 11 temas, L249-259), conserva el contexto y cada subsección tiene URL propia. `INFERRED`.

| Alternativa                                                                    | Pros                                 | Contras                                                                       | Estado                      |
| ------------------------------------------------------------------------------ | ------------------------------------ | ----------------------------------------------------------------------------- | --------------------------- |
| B · Pestañas horizontales en todos los tamaños (`mat-tab-nav-bar` con enlaces) | Familiar; buena con 2–4 subsecciones | Satura con > 5; `MatTabsModule` no está en `MAT` (añadirlo es cambio shared)  | `INFERRED`                  |
| C · Página índice con lista de subsecciones y navegación de ida y vuelta       | Sencilla en móvil                    | Un clic extra en cada visita; la página índice es una página sin tarea propia | `INFERRED` (no recomendada) |
| D · Subsecciones como ítems del sidebar principal                              | Sin navegación nueva                 | Contradice la lista plana de n.º 2 y "evitar más niveles" (manual L376)       | Descartada                  |

Estado: patrón `REQUIRES_DECISION` cuando llegue la segunda subsección (recomendación A). No bloquea nada hoy.

## Área de contenido

| Aspecto                             | Valor                                                                                                                                                                                     | Evidencia                                                                                              |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Contenedor                          | El del shell: 1440 px centrado (n.º 5 = A); padding lateral del shell (32 / 24 / 16 px)                                                                                                   | `KNOWN`                                                                                                |
| Ancho de formularios y preferencias | `max-width: 720px`, alineado a la izquierda de su columna                                                                                                                                 | `ESTIMATED`                                                                                            |
| Ancho de listados                   | 100 % de la columna de contenido; scroll horizontal dentro de `fleet-table`                                                                                                               | `KNOWN` (D9)                                                                                           |
| Columnas de formulario              | `fleet-form-layout [columns]="1"` para preferencias (una decisión por fila); `[columns]="2"` solo para datos de entidad cortos y relacionados (p. ej. nombre y NIT del negocio) en ≥ 1024 | `KNOWN` manual §15 (L329: "dos columnas cuando mejore el escaneo; en móvil, una") · `INFERRED` reparto |
| Colapso a una columna               | Hoy `fleet-form-layout` colapsa a 900 px (`FORM.scss` L42), no a 640/1024 (D5)                                                                                                            | `KNOWN` conflicto registrado (D5, `APP_SHELL_SPEC.md` "Gaps")                                          |
| Separación entre grupos             | `$spacing-xl` (24 px)                                                                                                                                                                     | `ESTIMATED`                                                                                            |

## Patrones de formularios y preferencias

### Grupos

- Agrupar por tarea, no por tipo de dato: un grupo responde a una pregunta ("¿Quién recibe los avisos?", "Datos fiscales"). `INFERRED` (manual §15 prioridad 4 "Agrupación lógica").
- Cada grupo: título (≤ 4 palabras) + descripción opcional de una línea + campos. Labels arriba del campo (Playbook §5, L46).
- Grupos de opciones de un mismo ajuste en `<fieldset>` + `<legend>`.

### Elección de control

| Caso                                                      | Control                                                                  | Disponible hoy                                                                                             | Evidencia                                                                                             |
| --------------------------------------------------------- | ------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Sí/No dentro de un formulario con "Guardar cambios"       | Checkbox (`mat-checkbox`) con label afirmativo ("Enviar resumen diario") | Sí (`MAT` L8, L22)                                                                                         | `INFERRED`                                                                                            |
| Sí/No que se aplica al instante (guardado inmediato)      | Interruptor (`mat-slide-toggle`, `role="switch"`)                        | **No**: `MatSlideToggleModule` no está en `MAT`; añadirlo es cambio shared                                 | `INFERRED` (un interruptor comunica efecto inmediato; usarlo en un formulario con "Guardar" confunde) |
| 2–3 opciones excluyentes que conviene comparar            | Radios en `<fieldset>`                                                   | **No**: `MatRadioModule` no está en `MAT` (añadir o usar `input type="radio"` nativo con estilos globales) | `INFERRED`                                                                                            |
| ≥ 4 opciones excluyentes, o lista de datos (sedes, roles) | Select (`mat-select` o `select` nativo con el estilo global de control)  | Sí (`MAT` L16)                                                                                             | `INFERRED`                                                                                            |
| Valor numérico con unidad (p. ej. días de anticipación)   | Input numérico con sufijo de unidad visible y rango validado             | Sí (input global)                                                                                          | `INFERRED`                                                                                            |
| Texto                                                     | Input / textarea globales                                                | Sí                                                                                                         | `KNOWN`                                                                                               |

Regla: **no** mezclar interruptores y botón "Guardar" en el mismo formulario. `INFERRED`.

### Guardado explícito vs inmediato

| Modelo                  | Cuándo                                                                                                                                          | Comportamiento                                                                                                                                                                                                                                                                    | Estado                                                                      |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| **Explícito (default)** | Formularios con varios campos, datos de entidad (negocio, sede, usuario), cualquier ajuste con validación, efecto en otros usuarios o auditoría | Botones "Guardar cambios" (`.btn`) y "Descartar" (`.btn.ghost`) en el slot `[fleetActions]` de cada formulario. "Guardar cambios" deshabilitado mientras el formulario está sin modificar; habilitado en cuanto hay cambios, aunque sean inválidos (el envío muestra los errores) | `INFERRED` (recomendado)                                                    |
| Inmediato               | Un único ajuste binario, reversible, sin validación y sin efecto sobre otros usuarios                                                           | Interruptor; mientras guarda, el control queda deshabilitado con `aria-busy="true"`; si falla, vuelve al valor anterior y se muestra el error. **No** optimista                                                                                                                   | `REQUIRES_DECISION` por ajuste (requiere añadir `mat-slide-toggle` a `MAT`) |

Durante el guardado explícito: spinner dentro del botón y etiqueta "Guardando…" (Playbook §6, L57), campos en solo lectura, `aria-busy="true"` en el formulario; sin spinner de pantalla completa. Éxito: toast "Cambios guardados." y el formulario vuelve a estado sin modificar con los valores devueltos por el repositorio. `INFERRED` (copys).

### Confirmación de descarte

- Se pide confirmación **solo si hay cambios sin guardar** (mismo criterio que DC-13 de Clientes, resuelto con n.º 19). `KNOWN` (criterio) · `INFERRED` (aplicación aquí).
- Momentos: botón "Descartar"; cambio de subsección; navegación por el sidebar o el botón Atrás (requiere un guard `canDeactivate` en las rutas de subsección **cuando existan**; hoy no hay ninguno en `src/`); cierre de la pestaña con `beforeunload` (`REQUIRES_DECISION`, opcional).
- Diálogo: `FleetDialogService.confirm({ title: '¿Descartar cambios?', message: 'Los cambios sin guardar se perderán.', confirmLabel: 'Descartar', cancelLabel: 'Seguir editando', danger: true })`. Botones según n.º 33 = A (`.btn.danger` / `.btn.ghost`). Copys `INFERRED`.
- "Descartar" sin cambios: no hace nada visible (el botón puede ocultarse o deshabilitarse mientras no hay cambios). `INFERRED`.

### Mensajes accesibles

| Mensaje                            | Patrón                                                                                                                                                                                               | Evidencia                                                                                                                                                                                         |
| ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Error de campo                     | Texto bajo el campo en español, color `$color-field-error-text` (7,20:1), enlazado con `aria-describedby`, campo con `aria-invalid="true"` y borde `$color-control-border-invalid`. Nunca solo color | `KNOWN` (MASTER §12 L188, D3)                                                                                                                                                                     |
| Envío con errores                  | Foco al primer campo inválido + resumen al inicio del formulario con `role="alert"` ("Revisa 2 campos marcados.")                                                                                    | `INFERRED`                                                                                                                                                                                        |
| Error al guardar (servidor o mock) | Mensaje persistente en el formulario (`role="alert"`) con el texto del error + toast de error; se conservan los valores escritos                                                                     | `INFERRED`. Con `API-00` (L36-46) los errores traen `code`, `message` y `details`: el error por campo depende de un contrato de `details` por campo (`UNKNOWN`; mismo bloqueo que B3 de Clientes) |
| Éxito                              | Toast `success` (anunciado por `aria-live="polite"` del host)                                                                                                                                        | `KNOWN` componente                                                                                                                                                                                |
| Ayuda                              | Texto de ayuda bajo el label, `aria-describedby`, `$color-text-secondary` (4,76:1 sobre blanco)                                                                                                      | `INFERRED`                                                                                                                                                                                        |
| Obligatorio                        | Marca visible + texto accesible; una línea al inicio del formulario explica la marca                                                                                                                 | `INFERRED`                                                                                                                                                                                        |
| Solo lectura                       | Aviso `role="note"` al inicio de la subsección                                                                                                                                                       | `INFERRED`                                                                                                                                                                                        |

### Estados

| Estado                                  | Formulario / preferencias                                                                                                                                                                                                                                                        | Listado (Usuarios, Roles, Sedes)                                                                                         | Evidencia                                        |
| --------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------ |
| Cargando (inicial)                      | `fleet-skeleton` con la forma de los grupos; sin controles editables                                                                                                                                                                                                             | `fleet-skeleton` de tabla                                                                                                | `KNOWN` (MASTER §10, Playbook §6)                |
| Recargando                              | Se conservan los valores, `aria-busy`                                                                                                                                                                                                                                            | Barra de progreso fina + `aria-busy` (precedente de Clientes)                                                            | `INFERRED`                                       |
| Vacío                                   | **No existe** para preferencias: se muestran los valores por defecto que devuelva el repositorio. Si el repositorio no devuelve valores, es un error de datos, no un vacío                                                                                                       | `fleet-empty-state` explicando qué falta y la siguiente acción (manual §31, L645-649); CTA solo con permiso de escritura | `INFERRED` / `KNOWN`                             |
| Error de carga                          | `fleet-error-state` con "Reintentar"; sin formulario detrás                                                                                                                                                                                                                      | Igual                                                                                                                    | `KNOWN`                                          |
| Guardando                               | Ver "Guardado explícito vs inmediato"                                                                                                                                                                                                                                            | Acción de fila con spinner en el botón                                                                                   | `INFERRED`                                       |
| Error al guardar                        | Ver "Mensajes accesibles"                                                                                                                                                                                                                                                        | Toast + fila sin cambios                                                                                                 | `INFERRED`                                       |
| Deshabilitado                           | Solo para dependencias dentro del formulario (un campo que depende de otro). Estilo D3: fondo `$color-surface`, borde `$color-border-strong`, texto `$color-text-secondary`, `cursor: not-allowed`, sin `opacity` (MASTER L170). Se explica con texto por qué está deshabilitado | Acciones sin permiso: **no se renderizan**                                                                               | `KNOWN` (D3) · `INFERRED`                        |
| Solo lectura (sin permiso de escritura) | Valores como texto (`<dl>`), **no** controles deshabilitados; sin botones de guardar ni descartar; aviso `role="note"`                                                                                                                                                           | Tabla sin CTA ni acciones de fila de escritura                                                                           | `INFERRED` (precedente `canWrite()` de Clientes) |

### Permisos: lectura vs escritura

| Nivel                   | Regla                                                                                                                                                                                                                                                                     | Evidencia                                 |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| Entrada de sección      | Permiso nuevo de navegación (nombre propuesto `NavSettings: 'nav.settings'`, convención `nav.*` de `PERM` L8-22). Invariante: un rol recibe `nav.settings` **solo si** puede leer al menos una subsección; se fija con una prueba sobre `ROLE_PERMISSIONS`                | Nombre `INFERRED` · invariante `INFERRED` |
| Lectura de subsección   | Un permiso por subsección en `data.permissions` de su ruta hija; filtra la navegación secundaria                                                                                                                                                                          | `INFERRED`                                |
| Escritura de subsección | Un permiso de escritura por subsección (patrón `<dominio>.write` / `.admin` de `PERM` L23-30). `UsersAdmin: 'users.admin'` ya existe, está asignado a `ADMIN` (`ROLES` L41) y **no se usa en ninguna parte de `src/`**: es el candidato natural para escribir en Usuarios | `KNOWN` (permiso) · `INFERRED` (uso)      |
| Roles con acceso        | `REQUIRES_DECISION` por subsección; recomendado solo `ADMIN` (`API-01` L32-34 y L58)                                                                                                                                                                                      | `INFERRED`                                |
| Sin permiso de lectura  | La subsección no se renderiza en la navegación; si se entra por URL, `permissionGuard` redirige a la primera ruta permitida (`GUARD` L13-24)                                                                                                                              | `KNOWN`                                   |

## Candidatos de subsección (`PROD` §37, Administración)

| Subsección                                                                                                                                                 | Qué existe hoy                                                                                                                                                                                                                                                                                                              | Qué falta (contrato · repositorio · permiso)                                                                                                                                                                                                                                                                           | Estado                                                                                                                                                                                  |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Usuarios**                                                                                                                                               | Ruta `/app/users` (`ROUTES` L40-46) con `NavUsers`; página de listado (`users.page.ts`) con `fleet-filters` + `fleet-table`; modelo `User` (`AUTHM` L33-41); `AuthRepository.listUsers` (`AUTHREPO` L7) y mock; contrato `GET/POST/PATCH /businesses/{businessId}/users` (`API-01` L32-42); permiso `UsersAdmin` sin usar   | Métodos `createUser` / `updateUser` en el repositorio y su mock (el contrato ya los define); uso de `UsersAdmin` en la UI; listado sin paginación de repositorio (filtra en cliente). Por n.º 2 (resuelta) **Usuarios es un ítem propio de la lista principal**, no una subsección                                     | Funcionalidad real de **lectura** (`KNOWN`). Moverla a Configuración activaría la sección con una subsección → `REQUIRES_DECISION` (no en esta fase). Escritura `BLOCKED` (repositorio) |
| **Roles**                                                                                                                                                  | Modelos `Role` (con `permissionCodes`) y `Permission` (`AUTHM` L19-31); roles fijos en `API-01` L44-46; mapa rol → permisos en cliente (`ROLES`, "sustituible cuando el API envíe permissionCodes", L1-5)                                                                                                                   | Contrato (listar roles, permisos y, si se editan, asignarlos); `RoleRepository` + token + mock; permisos `nav`/escritura. Decisión de producto: ¿roles fijos (solo consulta de la matriz) o personalizables? (`UNKNOWN`). La UI no puede leer `ROLES` directamente como fuente de datos (regla: datos vía repositorio) | `BLOCKED`                                                                                                                                                                               |
| **Sedes**                                                                                                                                                  | Solo texto de producto: `PROD` §5.1 (L252) y §37 (L1874)                                                                                                                                                                                                                                                                    | Entidad de dominio (no figura en `DOMAIN` L16-31 ni en las tablas de `PLAN` §4), contrato, modelo con `businessId`, repositorio + token + mock, permisos. Decisión de producto: ¿órdenes, inventario y usuarios se acotan por sede? (`UNKNOWN`; condiciona el selector de sede del shell)                              | `BLOCKED`                                                                                                                                                                               |
| **Configuración general del negocio** (`PROD` §5.1: negocio, datos de la empresa, logo y branding, parámetros operativos, configuración de notificaciones) | Modelo `Business` (`name`, `nit`, `logoUrl`, `status`; `AUTHM` L11-17) que llega solo en la sesión (`API-01` L15-21); `NotificationChannel` (`NOTIFM` L1); contrato futuro `GET/PATCH /businesses/{businessId}/notification-settings` (`API-12` L11, MVP2 stub); `PLAN` L712 "Configuración de canales por negocio/usuario" | Negocio: contrato `GET/PATCH` del negocio, `BusinessRepository` + token + mock, subida de logo (contrato de storage, `API-00` L59-63), permiso de escritura. Notificaciones: modelo `NotificationSettings`, repositorio + token + mock, permiso. "Parámetros operativos": sin definición (`UNKNOWN`)                   | `BLOCKED`                                                                                                                                                                               |

Fuera de Configuración por decisiones vigentes: "Catálogos / Tipos de servicio" (`PROD` §5.1 L257-258) ya es "Servicios" (`/app/service-catalog`) en la lista principal (n.º 2). `KNOWN`.

Orden recomendado de subsecciones cuando existan (`INFERRED`, frecuencia de uso de un administrador): Negocio · Sedes · Usuarios (si se traslada) · Roles · Notificaciones.

## Punto de entrada en `NAVIGATION_CONFIG` (cuando exista la primera funcionalidad)

Forma actual de un ítem (`NAVT` L30-37): `id`, `label`, `route`, `group` (`'primary' | 'upcoming'`), `icon` (tipo cerrado `NavigationIcon`, ligaduras de Material Symbols Outlined, n.º 4 = A), `permissions`. `KNOWN`.

```ts
{
  id: 'settings',
  label: 'Configuración',
  route: APP_ROUTES.settings,
  group: 'primary',
  icon: 'settings',
  permissions: [FleetPermission.NavSettings],
}
```

| Aspecto                   | Especificación                                                                                                                                                                             | Evidencia                                                                         |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------- |
| Posición                  | **Última entrada del grupo `primary`**, después de "Portal empresa" (en el array, tras `portal-fleet` y antes de las entradas `upcoming`)                                                  | `KNOWN` (instrucción "posición al final"; manual §17 L373 también la pone última) |
| Icono                     | `'settings'` (Material Symbols Outlined). **Hay que añadir `'settings'` al tipo `NavigationIcon`** (`NAVT` L14-28 hoy no lo incluye)                                                       | `KNOWN`                                                                           |
| Permiso                   | `NavSettings` nuevo en `PERM` y asignado en `ROLES` según el invariante de lectura                                                                                                         | `INFERRED` (nombre) · `REQUIRES_DECISION` (roles)                                 |
| Ruta                      | `APP_PATHS.settings = 'app/settings'` y `APP_ROUTES.settings` en `PATHS`; ruta lazy en `ROUTES` con `canActivate: [permissionGuard]` y `data.permissions: [FleetPermission.NavSettings]`   | `INFERRED`                                                                        |
| Efecto en el aterrizaje   | Al ir la última, no cambia la ruta de aterrizaje de ningún rol actual (`GUARD` L13-16). La tabla `EXPECTED_LANDING` de `permission.guard.spec.ts` (L30-37) debe seguir pasando sin cambios | `KNOWN` (mecanismo) · `INFERRED` (resultado)                                      |
| Lo que **no** se hace hoy | Ninguno de estos cambios. Hoy `'settings'` no existe en `PATHS`, `PERM`, `NAVT` ni `NAV`                                                                                                   | `KNOWN`                                                                           |

## Typography

| Element                                                | Font                        |                                                                                              Size |           Weight | Line Height | Status                                                       |
| ------------------------------------------------------ | --------------------------- | ------------------------------------------------------------------------------------------------: | ---------------: | ----------: | ------------------------------------------------------------ |
| H1 "Configuración"                                     | Inter (`$font-family-sans`) |                                                                          32 px (`$font-size-3xl`) |              700 |        1.25 | `KNOWN` (D4, n.º 8 = A)                                      |
| H2 subsección                                          | Inter                       |                                                                          24 px (`$font-size-2xl`) |              700 |        1.25 | `KNOWN` (manual §9 L217)                                     |
| Título de grupo (H2 o H3, ver "Niveles de encabezado") | Inter                       | 20 px (`$font-size-xl`) si es H3; hoy `fleet-form-layout` usa `1.15rem` literal (`FORM.scss` L17) |              600 |        1.25 | `KNOWN` escala · literal pendiente de tokenizar (IT-9/n.º 8) |
| Ítem de navegación secundaria                          | Inter                       |                                                                           14 px (`$font-size-sm`) | 500 (activo 600) |        1.25 | `ESTIMATED` (igual que el sidebar)                           |
| Label                                                  | Inter                       |                                                                                             14 px |              500 |        1.25 | `INFERRED` (estilo global de label)                          |
| Ayuda / error                                          | Inter                       |                                                                   12–14 px (`$font-size-xs`/`sm`) |              400 |        1.45 | `INFERRED`                                                   |
| Valor en solo lectura                                  | Inter                       |                                                                                          14–16 px |              400 |        1.45 | `INFERRED`                                                   |

## Colors

Solo tokens existentes (D1, D3; la creación de los tokens D3 está en curso en `src/styles/_colors.scss`, observado el 2026-10-12, pendiente de validación visual). Ningún hex nuevo.

| Element                               | Token                                                      | Value                        | Status                      |
| ------------------------------------- | ---------------------------------------------------------- | ---------------------------- | --------------------------- |
| Fondo de página                       | `$color-canvas`                                            | `#F7F9FA`                    | `KNOWN`                     |
| Superficie de formulario              | `$color-surface` + borde `$color-border` (decorativo)      | `#FFFFFF` / `#E2E8F0`        | `KNOWN` (`FORM.scss` L5-10) |
| Texto principal / secundario          | `$color-text-primary` / `$color-text-secondary`            | `#0F172A` / `#64748B`        | `KNOWN`                     |
| Borde de control                      | `$color-control-border` (+ `-hover`, `-focus`, `-invalid`) | `#7A8699` …                  | `KNOWN` (D3, 6c = A)        |
| Error de campo                        | `$color-field-error-text`                                  | `#A12C2F`                    | `KNOWN` (D3)                |
| Botón primario                        | `$color-primary` / `$color-text-on-primary`                | `#0F5B5B` / `#FFFFFF` (7,87) | `KNOWN` (D2)                |
| Botón destructivo                     | estilo `.btn.danger` existente                             | —                            | `KNOWN`                     |
| Nav secundaria activa                 | `$color-primary-soft` / `$color-primary`                   | 6,94:1                       | `INFERRED`                  |
| Nav secundaria hover                  | `$color-surface-muted`                                     | `#F1F5F9`                    | `INFERRED`                  |
| Foco                                  | `$color-focus-ring`                                        | alias de `$color-primary`    | `KNOWN` (D3, IT-5)          |
| Estados (Activo/Inactivo en listados) | `tone-ok` con `$color-success-text` / `tone-muted` (D11)   | —                            | `KNOWN`                     |

Distribución (manual §7): el verde de marca solo en el CTA y el ítem activo; el resto neutros.

## Spacing y Dimensions

| Item                                  | Valor                                         | Status                       |
| ------------------------------------- | --------------------------------------------- | ---------------------------- |
| Navegación secundaria (≥ 1024)        | 240 px de ancho                               | `ESTIMATED`                  |
| Separación nav secundaria ↔ contenido | 32 px (`$spacing-2xl`)                        | `ESTIMATED`                  |
| Ancho máximo de formularios           | 720 px                                        | `ESTIMATED`                  |
| Separación entre grupos               | 24 px (`$spacing-xl`)                         | `ESTIMATED`                  |
| Padding de grupo                      | `$spacing-lg` (actual de `fleet-form-layout`) | `KNOWN`                      |
| Ítem de nav secundaria y controles    | ≥ 40 px de alto                               | `KNOWN` (Playbook L70; IT-4) |
| Radio de ítems y controles            | `$radius-md` (8 px)                           | `KNOWN`                      |
| Radio de tarjeta de grupo             | `$radius-lg` (12 px)                          | `KNOWN` (`FORM.scss` L8)     |

## Assets

| Asset            | Source                                                  | Usage                             | Status                                                      |
| ---------------- | ------------------------------------------------------- | --------------------------------- | ----------------------------------------------------------- |
| Icono `settings` | Material Symbols Outlined (`src/index.html`, n.º 4 = A) | Ítem del sidebar                  | `KNOWN` fuente · se usa solo cuando exista la sección       |
| Logo del negocio | `Business.logoUrl`                                      | Subsección Negocio (vista previa) | `BLOCKED` (sin contrato de edición ni de storage para logo) |

## Interactions

Solo patrones; no hay interacción real hasta que exista una subsección.

| Interacción                                   | Comportamiento                                            | Evidencia              |
| --------------------------------------------- | --------------------------------------------------------- | ---------------------- |
| Entrar en "Configuración" (sidebar)           | Abre la única subsección o, con ≥ 2, la primera permitida | `INFERRED`             |
| Cambiar de subsección con cambios sin guardar | Diálogo "¿Descartar cambios?"                             | `INFERRED`             |
| Guardar                                       | Validación → guardado → toast → estado sin modificar      | `INFERRED`             |
| Error al guardar                              | Mensaje persistente + toast; valores conservados          | `INFERRED`             |
| Acción destructiva                            | `fleet-confirm-dialog` con `danger: true`                 | `KNOWN` (Playbook L40) |

## Fidelity Requirements

### CRITICAL

- No existe ningún rastro de Configuración en la UI (ruta, enlace, ítem, placeholder) hasta su primera funcionalidad real (A1–A4).
- Con una sola subsección no hay navegación secundaria (A5).
- Datos siempre vía repositorio y token; permisos de lectura y escritura separados; sin permiso de escritura no hay controles editables.

### HIGH

- Guardado explícito por defecto y confirmación de descarte solo con cambios.
- Errores de campo con texto y `aria-describedby`; error de guardado persistente (no solo toast).
- Reutilización de `fleet-page-header`, `fleet-form-layout`, `fleet-table`, `fleet-filters`, `fleet-empty-state`, `fleet-error-state`, `fleet-confirm-dialog`, `fleet-toast-host` y `.btn` / `.btn.ghost` / `.btn.danger`.
- Navegación secundaria responsive (vertical ≥ 1024, fila horizontal desplazable < 1024).

### MEDIUM

- Ancho máximo de formularios (720 px), ancho de la navegación secundaria (240 px).
- Estilo del ítem activo de la navegación secundaria.

### LOW

- Separaciones entre grupos; orden de subsecciones.

## Accessibility

- Focus: anillo global (IT-5) en enlaces de navegación secundaria, controles y botones; tras guardar, el foco permanece en "Guardar cambios"; tras un envío inválido, al primer campo con error.
- Labels: todo control con `<label>` visible; grupos con `fieldset`/`legend`; navegación secundaria con `aria-label`.
- Contrast: tokens D3 (bordes de control ≥ 3:1, errores ≥ 4,5:1).
- Target sizes: ≥ 40 px.
- Keyboard: Tab en orden visual; Escape cierra diálogos; la fila horizontal de navegación secundaria es alcanzable con Tab (no solo con scroll).
- Estado: `aria-current="page"` en la subsección activa; `aria-busy` al cargar y guardar.

## Unknowns / Decisions Required

| ID   | Pregunta                                                                                                                          | Recomendación                                                                                                     | ¿Bloquea hoy?                    |
| ---- | --------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | -------------------------------- |
| ST-1 | ¿Cuál será la primera funcionalidad real?                                                                                         | Depende de producto; ninguna tiene contrato y repositorio completos (ver candidatos)                              | — (`BLOCKED`)                    |
| ST-2 | ¿Usuarios se traslada a Configuración cuando la sección exista?                                                                   | Mantener Usuarios como ítem propio (n.º 2) hasta que existan ≥ 2 subsecciones de administración; entonces decidir | No                               |
| ST-3 | Patrón de navegación secundaria                                                                                                   | A (lista vertical → fila horizontal)                                                                              | No (al llegar la 2.ª subsección) |
| ST-4 | Nivel de encabezado de `fleet-form-layout` con subsecciones                                                                       | A (input opcional de nivel)                                                                                       | No (al llegar la 2.ª subsección) |
| ST-5 | ¿Guardado inmediato en algún ajuste?                                                                                              | Solo para un binario reversible aislado; requiere añadir `mat-slide-toggle` a `MAT`                               | No                               |
| ST-6 | Roles con `nav.settings` y permisos de cada subsección                                                                            | Solo `ADMIN`                                                                                                      | No                               |
| ST-7 | ¿"Configuración de notificaciones" va en Configuración o en Notificaciones? `PROD` §37 la pone en ambos (L1864-1867 y L1871-1875) | Configuración, si se trata de canales por negocio; Notificaciones, si es por usuario (`PLAN` L712 menciona ambos) | No                               |
| ST-8 | ¿Confirmar al cerrar la pestaña (`beforeunload`)?                                                                                 | No en MVP (aviso del navegador no personalizable)                                                                 | No                               |

Desconocidos: alcance de "parámetros operativos" (`UNKNOWN`); si las sedes acotan datos operativos (`UNKNOWN`); formato de errores por campo en `details` (`UNKNOWN`); eventos de auditoría de configuración (no figuran en `API-00` L48-57, `UNKNOWN`).

## Gaps / Risks

- **DESIGN CONFLICT — Sedes.** Source A: `PROD` §5.1 (L252) y §37 (L1874) incluyen "Sedes". Source B: `DOMAIN` (L16-31) y `PLAN` §4 no tienen entidad de sede. Conflict: la visión de producto pide sedes y el modelo de dominio no las contempla. Impact: subsección Sedes y selector de sede del shell. Status: `REQUIRES_DECISION` (producto).
- **DESIGN CONFLICT — Usuarios.** Source A: `PROD` §37 ubica Usuarios en "Administración" (L1871-1875) y la referencia de composición bajo "Configuración". Source B: `DECISIONS.md` n.º 2 (resuelta 2026-10-12): Usuarios es un ítem propio de la lista principal. Conflict: ubicación de Usuarios. Impact: activar Configuración trasladando Usuarios. Status: resuelto para esta fase por n.º 2; revisión futura en ST-2.
- `fleet-form-layout` colapsa a 900 px y usa un literal de tamaño de título (`FORM.scss` L17, L42): heredado; se corrige en la normalización global, no en Configuración.
- Toasts de error efímeros (5 s): si se usa solo el toast, el usuario puede no ver el error.
- Añadir `MatSlideToggleModule`, `MatRadioModule` o `MatTabsModule` a `MAT` es un cambio shared: hacerlo solo con la primera funcionalidad que lo necesite.

## Implementation Constraints

- Hoy: **nada** que implementar. No tocar `PATHS`, `ROUTES`, `PERM`, `ROLES`, guards, `NAV` ni `NAVT` por esta spec.
- Futuro: UI con `inject(XXX_REPOSITORY)`, nunca `HttpClient` (regla `arquitectura-fleet.mdc`); entidades con `businessId`; tokens SCSS, sin hex nuevos; español; JSDoc en español en archivos nuevos.

## Checklist de implementación por funcionalidad

Se aplica a **cada** subsección nueva. La primera además activa la sección (pasos 7 y 8).

1. **Contrato** en `docs/api-contracts/` (endpoints, entidad, reglas, errores, auditoría). Sin contrato no se empieza.
2. **Modelo** en `src/app/data-access/models/` con `businessId`; exportado en `models/index.ts`.
3. **Repositorio abstracto** `XxxRepository` en `data-access/repositories/` (solo métodos respaldados por el contrato).
4. **Token** `XXX_REPOSITORY` en `TOKENS`.
5. **Mock** `XxxMockRepository` + datos en `mock-db.ts` (incluida la auditoría que pida el contrato) y registro en `provideDataAccess()` (`PROVIDE`).
6. **Permisos**: lectura y escritura en `PERM`; asignación en `ROLES`; prueba del invariante de `nav.settings`.
7. **Ruta** (solo la primera vez: `APP_PATHS.settings` / `APP_ROUTES.settings`) y ruta hija lazy por subsección con `canActivate: [permissionGuard]`, `data.permissions` y, si edita, `canDeactivate` de descarte.
8. **Entrada en `NAV`** (solo la primera vez): ítem `settings` al final del grupo `primary`, icono `'settings'` (añadido a `NavigationIcon`), permiso `NavSettings`. Comprobar que `permission.guard.spec.ts` sigue pasando sin cambiar `EXPECTED_LANDING`.
9. **Navegación secundaria** (solo al llegar la segunda subsección visible): `SETTINGS_SECTIONS` filtrado por permisos; resolver ST-3 y ST-4.
10. **Shared UI**: `fleet-page-header`, `fleet-form-layout`, `fleet-filters`, `fleet-table`, `fleet-skeleton`, `fleet-empty-state`, `fleet-error-state`, `fleet-confirm-dialog` (vía `FleetDialogService`), `fleet-toast-host` (vía `FleetToastService`), `.btn` / `.btn.ghost` / `.btn.danger`. Nada de HTML ad hoc si existe el patrón.
11. **Estados**: cargando, error con reintento, vacío (solo listados), guardando, error al guardar, solo lectura, deshabilitado justificado.
12. **Accesibilidad**: labels, `fieldset`/`legend`, `aria-describedby`, `aria-invalid`, foco al primer error, `aria-current`, ≥ 40 px.
13. **Pruebas**: visibilidad por permiso (lectura y escritura), modo solo lectura, confirmación de descarte, error al guardar, aterrizaje por rol sin cambios.
14. **Spec**: sección o archivo en `design-system/screens/settings/` con la subsección concreta (campos, validaciones, copys) antes de implementarla.

## Handoff to Frontend Developer

```text
HANDOFF

Task:
Ninguna implementación en esta fase. Esta spec es el contrato estructural para
cuando exista la primera funcionalidad real de Configuración.

Specification:
design-system/screens/settings/SETTINGS_SPEC.md

Files that must not change por esta spec:
src/app/core/navigation/{routes,navigation.config,navigation.types}.ts,
src/app/app.routes.ts, src/app/core/permissions/**, guards, data-access/**

Required tokens (futuro):
$color-canvas, $color-surface, $color-border, $color-surface-muted,
$color-primary, $color-primary-soft, $color-text-*, $color-control-border*,
$color-field-error-text, $color-focus-ring, $font-size-3xl/2xl/xl/sm/xs,
$spacing-*, $radius-md/lg

Required assets:
Material Symbols Outlined 'settings' (solo cuando exista la sección)

Critical fidelity:
Nada visible hasta que exista funcionalidad real; navegación secundaria solo
con ≥ 2 subsecciones; datos vía repositorio; lectura y escritura separadas.

Open decisions:
ST-1…ST-8 (ninguna bloquea esta fase porque no hay nada que construir).

Ready for implementation:
NO (BLOCKED: no existe ninguna subsección con contrato + repositorio completos).
```
