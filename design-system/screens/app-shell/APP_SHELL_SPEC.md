# App Shell (layout global autenticado) — KONTI Screen Specification

> Invocación 1 de 2 del Design Analyst (layout global). Las decisiones D1–D13 y los conflictos documentales se registran en `design-system/screens/DECISIONS.md`. El detalle de Clientes vive en `design-system/screens/customers/CUSTOMERS_SPEC.md` (no se modifica aquí).
>
> Actualización 2026-10-12: el Lote A está implementado y con PASS del Visual Auditor. Se añade la sección "Auditoría complementaria 2026-10-12 — sidenav y shell" (hallazgos SN-1…SN-8 y SH-1…SH-5, retícula del sidenav y Lote C). Las columnas "Hoy (código)" de Spacing y Dimensions describen el estado **previo** al Lote A; el estado vigente y sus líneas de código están en esa sección.
>
> Actualización 2026-10-12 (fase integral): el usuario resolvió la mayoría de las decisiones del shell (n.º 2, 3, 4, 5, 9, 10, 26–32). Donde esta spec dice `REQUIRES_DECISION` para esos números, prevalece `DECISIONS.md` → "Resoluciones 2026-10-12 (fase integral)"; siguen abiertos el umbral del drawer (n.º 1, se mantiene 900 px) y lo `BLOCKED`. Se añade la sección "Capacidades futuras y puntos de integración" (búsqueda global, notificaciones, selector de negocio/sede y Configuración).
>
> Actualización 2026-10-12 (estabilización): sección "Estado implementado — estabilización 2026-10-12" con el comportamiento real del sidenav (pestaña en el borde), drawer, header, menú de usuario, campana y breadcrumbs. **Prevalece** sobre las descripciones anteriores de esta spec (p. ej. "Salir" visible, lista plana, rail no implementable), que se conservan como historial.
>
> Leyenda de evidencia: `KNOWN` · `ESTIMATED` · `INFERRED` · `UNKNOWN` · `NOT_DEFINED` · `REQUIRES_DECISION` · `BLOCKED` (falta funcionalidad, datos o asset: no se puede implementar sin inventar).

## Estado implementado — estabilización 2026-10-12

Evidencia: pruebas unitarias (Vitest, 133/133: `admin-shell.spec.ts`, `breadcrumb.service.spec.ts`, `fleet-breadcrumbs.spec.ts`) y auditoría visual en navegador (1920, 1440, 1280×600, 1024, 820, 768 y 390 px; capturas en `/tmp/cursor/screenshots/audit-shell7/`, ruta temporal no versionada). Decisiones: `DECISIONS.md` n.º 35–42. Cierre de estabilización (2026-10-12): 133/133 pruebas; `ng build` de producción EXIT 0, bundle inicial 390,51 kB, único aviso el presupuesto de `admin-shell.scss`.

| Área              | Comportamiento real                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | Estado                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Sidenav · estados | `sidebarState` explícito `expanded` (260 px) / `collapsed` (rail 72 px), persistido en `localStorage` `konti.sidebarState`. Solo lo cambia el `mat-icon-button` `.sidebar-toggle` (pestaña circular fija sobre el borde derecho del sidebar, centrada en la banda de cabecera en ambos estados; fuera del aside en el DOM pero antes que la nav en el orden de tab, `aria-expanded`, `aria-label` "Contraer/Expandir menú lateral", iconos `chevron_left` / `chevron_right`). Hover, foco o clic en iconos no expanden | Implementado (prueba + auditoría)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Sidenav · rail    | Iconos navegan sin expandir (ancho medido 72 px antes y después); `aria-label` con el nombre del módulo; tooltip a la derecha, no interactivo, en superficie clara con borde (`.fleet-nav-tooltip`) para no fundirse con el rail; grupos separados por línea fina; títulos y etiquetas ocultos                                                                                                                                                                                                                         | Implementado                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Sidenav · grupos  | General · Operación · Inventario · Mantenimiento · Configuración, en capitalización normal (D12, n.º 39); grupo plegable "Próximamente"                                                                                                                                                                                                                                                                                                                                                                                | Implementado                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Sidenav · scroll  | La nav hace scroll vertical en alturas reducidas (1280×600); barra fina de 8 px con hueco reservado; las bandas de sombra de scroll descuentan ese hueco                                                                                                                                                                                                                                                                                                                                                               | Implementado                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Drawer (< 900 px) | Botón de menú en el topbar (tooltip "Abrir menú" desactivado con el drawer abierto). Drawer `role="dialog"` + `aria-modal`, `inert` cerrado, foco al primer ítem, scroll bloqueado en la raíz (`html { overflow: hidden }`, n.º 42) y backdrop a todo el ancho (768 de 768 px medidos); Escape y backdrop cierran y devuelven el foco al botón; elegir cualquier enlace (también la página actual) cierra y enfoca `#main-content`                                                                                     | Implementado. **Comprobación manual con Tab / Shift+Tab no realizada**: el navegador disponible solo emite eventos de teclado sintéticos (Tab no mueve el foco) y la pestaña no tiene el foco del sistema (`document.hasFocus()` = false). Comprobación **asistida** del mecanismo: las dos anclas de `FocusTrap` (CDK) rodean el drawer con `tabindex="0"`; al recibir el foco, la final lo lleva a "Inicio" (primer elemento) y la inicial a "Mostrar próximos módulos" (último); Escape (disparado por script) cierra, devuelve el foco a "Abrir menú", desactiva las anclas y restaura la barra. Falta la prueba con teclado real |
| Header            | Topbar de 64 px: campana `mat-icon-button` centrada (enlaza a `/app/notifications`, solo con `NavNotifications`, sin contador) y disparador del menú de usuario (avatar con iniciales, nombre, rol, chevron que gira); en móvil solo avatar y chevron                                                                                                                                                                                                                                                                  | Implementado                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Menú de usuario   | `MatMenu` con cabecera (nombre, correo, rol; el clic no lo cierra), separador y única acción "Cerrar sesión" (logout real). Sin Perfil ni Configuración. Escape cierra y devuelve el foco                                                                                                                                                                                                                                                                                                                              | Implementado                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Breadcrumbs       | Derivadas de `data.breadcrumbs` de las rutas reales con enlaces desde `NAVIGATION_CONFIG` según permiso; no se muestran en Inicio ni en Login; página actual sin enlace con `aria-current`; en detalle, nombre del registro (`setCurrentLabel`) en lugar del id; < 640 px solo "‹ padre" cuando hay más de un nivel                                                                                                                                                                                                    | Implementado                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Carga             | El shell se carga en diferido (`loadComponent` en `app.routes.ts`): el bundle inicial (Login) baja de 607 kB a 390,5 kB                                                                                                                                                                                                                                                                                                                                                                                                | Implementado                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |

Pendientes:

- **Resuelto (n.º 42) · menús desplazados 15 px y backdrop incompleto.** Causa medida en Chrome: con `scrollbar-gutter: stable` y sin scroll, `documentElement.clientWidth` (que usa la CDK en `FlexibleConnectedPositionStrategy`) no descontaba el hueco (1066 px) y los elementos fijos sí (1051 px). Solución: `overflow-y: scroll` en `html:has(app-admin-shell)` y bloqueo del drawer en la raíz. Revalidado: menú de usuario 1019 = 1019 y menú de fila 1002 = 1002 sin scroll (1066×1000); 1233 = 1233 y 712 = 712 con scroll (1280×450); backdrop 768 de 768 px. Efectos conocidos: carril de la barra visible en páginas cortas con barras clásicas; al abrir el drawer en escritorio estrecho el contenido bajo el backdrop se ensancha lo que mide la barra. En móvil (barras superpuestas) no hay ninguno de los dos.
- **Pendiente · drawer con teclado real:** repetir Tab, Shift+Tab y Escape con un navegador con foco de sistema (ver la fila Drawer).
- **LOW · posible parpadeo al cerrar sesión** (sin confirmar visualmente): `AuthService.logout` limpia la sesión antes de navegar, y el shell puede pintarse un instante sin usuario. Se deja sin cambiar `AuthService` (fuera de alcance).
- **Presupuesto:** `admin-shell.scss` pesa 7,42 kB (aviso a partir de 4 kB, error a 8 kB). Bajar del aviso exige sacar más de 3,4 kB del shell (p. ej. dividir sidebar y topbar en componentes): refactorización que no se hace en esta fase.
- **Observado, fuera de alcance:** el H1 del dashboard dice "Dashboard" y el ítem del menú "Inicio"; el enlace "‹ Clientes" en móvil mide 32 px de alto (cumple el mínimo de 24 px de WCAG 2.2 AA, pero no los 40 px del resto de controles).
- Siguen `BLOCKED`: búsqueda global, contador de notificaciones, selector de negocio/sede y Configuración.

## Meta

- Objective: Especificar el layout global autenticado (sidenav + topbar + área de contenido) para que el Frontend Developer lo implemente sin decidir aspectos visuales, de navegación o de accesibilidad por su cuenta.
- User: Usuario interno autenticado de un negocio (roles `ADMIN`, `OPERATOR`, `TECHNICIAN`, `INVENTORY`, `FLEET_MANAGER`, `CUSTOMER`; `src/app/data-access/models/auth.model.ts` L3-9). `KNOWN`.
- Job-to-be-done: Orientarse (dónde estoy, quién soy, en qué negocio) y moverse entre módulos permitidos por sus permisos, en escritorio, tablet y móvil, con teclado o táctil.
- Route: `/app/**`, componente `AdminShell` montado en `src/app/app.routes.ts` L21-25 con `authGuard`; hijos L26-177. `KNOWN`.
- Scope:
  - Sidebar (marca, navegación filtrada por permisos, bloque de negocio).
  - Topbar (toggle de menú, identidad de usuario, salida).
  - Área de contenido (`main#main-content`): fondo, padding, ancho máximo, scroll, host de toasts.
  - Comportamiento responsive con los breakpoints de D5 (640 / 1024 / 1440).
  - Drawer móvil y su accesibilidad (inert, focus trap, retorno de foco, Escape, backdrop).
  - Estados de la navegación (default, hover, focus-visible, active; disabled/loading cuando aplique).
  - Sticky de sidebar y topbar.
- Out of scope:
  - Contenido de cada página (dashboard, clientes, etc.). El H1 de página se trata solo como **contrato del área de contenido** (D4).
  - Búsqueda global, campana de notificaciones con contador, selector multi-negocio o de sede: **no existe funcionalidad** (ver sección Topbar y Unknowns). `BLOCKED`.
  - Nuevas rutas (p. ej. `Configuración`), nuevos permisos, cambios en `NAVIGATION_CONFIG` que no estén decididos (D6), cambios en `AuthService`, repositorios o contratos.
  - Navegación inferior tipo app móvil: la vista móvil de la referencia es el **portal del cliente** ("Hola, Juan", tab bar Inicio/Vehículos/Notificaciones/Más), no el shell administrativo. `KNOWN` (lectura de `design-system/assets/KONTI_manual_marca_visual.png`).
  - Tema oscuro, i18n.

## References

- Approved design (composición, **no pixel-perfect**; manual §41 L954): dashboard dentro de `design-system/assets/KONTI_manual_marca_visual.png` (cuadrante inferior izquierdo, aprox. x 10–960 / y 580–940 sobre 1536×1024).
  - **Corrección de referencia** `KNOWN`: el handoff cita como "dashboard de referencia" el archivo `design-system/assets/KONTI_ Vehículos Siempre Contigo.png`. Ese archivo es **byte a byte idéntico** al mockup de Login (`design-system/screens/login/mockup.png`, SHA-256 `d73d7cc4…f27587` en ambos) y no contiene dashboard. La única referencia de shell disponible es la del manual visual. Registrado en DECISIONS.md (D13).
- Referencia de composición aportada por el usuario el 2026-10-12: `design-system/assets/KONTI Fleet Client Dashboard.png` (PNG 1536×1024; shell + listado de Clientes). **Jerarquía:** queda **por debajo** del Design System (MASTER, manual, tokens) y de las decisiones aprobadas D1–D13. Sirve para composición y proporciones, no para colores, mayúsculas ni funcionalidad. Conflictos con decisiones aprobadas (títulos en mayúsculas → D12; "Inactivo" en rojo → D11; búsqueda, campana y avatar → D7; "Programación", "Historial" y "Ajustes" sin ruta → D6; botón de colapsar « → D5-b opción B; píldora con borde de acento y ≈ 30 px de alto → "sin barra inset" y ≥ 40 px) registrados en `DECISIONS.md` → "Referencia KONTI Fleet Client Dashboard". Mediciones por píxeles: `/tmp/cursor/screenshots/audit5/EVIDENCE.md` §1.14 y §3.1 (equivalentes CSS `ESTIMATED`: la escala del PNG es desconocida).
- Evidencia de implementación del Lote A: `/tmp/cursor/screenshots/audit5/EVIDENCE.md` (Visual Auditor, 2026-10-12) y capturas en la misma carpeta. Fuera del repositorio: si se borra `/tmp`, la evidencia se pierde; los valores clave se copian en la sección de auditoría.
- Styleguide: `design-system/assets/KONTI Brand Identity Styleguide.png` (paleta, iconografía de módulos outline, logo, tamaños mínimos).
- Figma: no disponible.
- MASTER: `design-system/MASTER.md` (§2 principios L38-48, §8 navegación L124-128, §9 paleta L142-151, §10 estados L160-172).
- Design Manual: `design-system/KONTI_MANUAL_DE_MARCA_Y_DESIGN_SYSTEM.md` §6 (L131-165), §7 (L167-177), §8 (L180-208), §9 (L211-224), §10 (L227-255), §12 (L270-280), §14 (L296-317), §17 (L360-376), §25 (L521-531), §27 (L549-566), §28 (L570-580), §30 (L609-637), §36 (L750-776).
- DESIGN.md: `design-system/DESIGN.md` (paleta L15-31, logos L37-41, tipografía L43-47, motion/radios L49-53).
- ASSETS: `design-system/ASSETS.md` (uso en producto L29-43, tamaños mínimos L52-56).
- Design Playbook: `docs/DESIGN_PLAYBOOK.md` §4 acciones (L37-41), §8 responsive (L66-70), §9 transiciones (L72-74).
- Skills: `docs/README-skills-diseno.md` → "Dashboard / tablas densas / ops → retool-ui-skills + redesign + ui-ux-pro-max" (L25-26). Aplicado **solo** como referencia de estructura/densidad; sus tokens de marca **no** aplican (MASTER/manual ganan; ver D13).
- ARCHITECTURE.md: **no existe** en el repositorio (referenciado por el workflow y los agentes; ver D13). Fuentes de arquitectura usadas en su lugar: `design-system/MASTER.md` §3-§8 y `docs/api-contracts/00-architecture.md`.
- AGENTS.md: **no existe** con ese nombre; el contenido está en `AssGENTS.mdss` (raíz). Ver D13.
- Producto (navegación conceptual, no visual): `docs/plataforma_gestion_trazabilidad_vehicular.md` §37 "Estructura de navegación sugerida" (L1834-1876).
- Existing implementation (evidencia, no requisito visual):
  - `src/app/core/layout/admin-shell.html`, `admin-shell.scss`, `admin-shell.ts`
  - `src/app/core/navigation/navigation.config.ts`, `routes.ts`, `navigation.types.ts`, `placeholder-loader.ts`
  - `src/app/core/permissions/permissions.ts`, `role-permissions.map.ts`, `permission.service.ts`, `permission.guard.ts`
  - `src/app/core/auth/auth.service.ts`
  - `src/styles.scss`, `src/styles/_colors.scss`, `_typography.scss`, `_spacing.scss`, `_radius.scss`, `_motion.scss`, `_z-index.scss`, `_elevation.scss`
  - `src/index.html`
  - `src/app/shared/toast/fleet-toast-host.ts`, `src/app/shared/page-header/fleet-page-header.ts`
- Mediciones en navegador: realizadas por el Orchestrator (auditoría previa). Este análisis las cita como tales; no se tomaron capturas nuevas.
- Assets: `public/brand/` (inventario verificado en disco), `public/icons/login/`, `public/icons/social/`.
- Prior spec: ninguna para el shell. Convención de nombre seguida: `LOGIN_SPEC.md` → `APP_SHELL_SPEC.md` (ver D13 sobre `<SLUG>.md` vs `<SLUG>_SPEC.md`).

## Lectura de la referencia (dashboard del manual visual)

Hechos observados en el recorte del dashboard (`KNOWN` = visible; valores de color = muestreo de píxeles sobre PNG comprimido, por tanto `ESTIMATED`):

| Elemento          | Observación                                                                                                                                                                     | Evidencia                                                                  |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| Sidebar           | Columna oscura a la izquierda, a toda altura; ~15–16 % del ancho del dashboard (≈150 px de ≈950 px en el recorte)                                                               | KNOWN presencia; proporción ESTIMATED                                      |
| Color sidebar     | Muestreo ≈ `#081B24`–`#091D27` (entre `#0F172A` y `#101820`; PNG generado/comprimido)                                                                                           | ESTIMATED · `COLOR_REQUIRES_VERIFICATION` → se mapea a `$color-nav` por D1 |
| Marca             | Símbolo KONTI on-dark + wordmark "KONTI" blanco; **sin** tagline, **sin** nombre de negocio                                                                                     | KNOWN                                                                      |
| Ítems             | Inicio, Vehículos, Flotas, Mantenimiento, Documentos, Inventario, Clientes, Notificaciones, Reportes, Configuración (10 ítems, **sin** "Servicios", **sin** títulos de sección) | KNOWN                                                                      |
| Iconos            | Un icono outline a la izquierda de cada etiqueta; el activo ("Inicio", casa) se lee relleno/claro                                                                               | KNOWN presencia; estilo del activo ESTIMATED                               |
| Texto ítems       | Gris claro ≈ `#D2D4D9` sobre el fondo oscuro                                                                                                                                    | ESTIMATED                                                                  |
| Ítem activo       | Píldora redondeada de fondo petróleo oscuro (≈ `#094447`), texto e icono menta claro (≈ `#B4E8E6` / `#C0F6EE`); **sin** barra lateral de acento                                 | KNOWN forma; colores ESTIMATED                                             |
| Contador          | Círculo acento (≈ `#14D2B0`) con número oscuro "3" a la derecha de "Notificaciones"                                                                                             | KNOWN presencia                                                            |
| Pie sidebar       | Tarjeta ligeramente más clara que el fondo, miniatura (foto de vehículo), "Centro de Servicios" / "Sucursal Principal", chevron                                                 | KNOWN presencia                                                            |
| Topbar            | Sin barra blanca ni borde visibles: mismo tono que el canvas (≈ `#F4F8FC`)                                                                                                      | ESTIMATED                                                                  |
| Búsqueda          | Campo píldora blanco con lupa, placeholder "Buscar vehículo, cliente, orden…" a la izquierda                                                                                    | KNOWN                                                                      |
| Campana           | **No aparece** en el topbar de la referencia (el contador está en el sidebar). El handoff menciona "campana": no se confirma en la imagen                                       | KNOWN (ausencia)                                                           |
| Usuario           | Avatar fotográfico circular + nombre "Alejandra" + rol legible "Administradora" a la derecha                                                                                    | KNOWN                                                                      |
| Logout            | No visible en la referencia                                                                                                                                                     | KNOWN (ausencia)                                                           |
| Área de contenido | Bloque claro (≈ `#FAFBFD`) sobre canvas; H1 "Dashboard" + subtítulo; selector "Últimos 30 días" (propio de la página)                                                           | KNOWN; tono ESTIMATED                                                      |

## Layout

### Estructura (todas las vistas)

```text
┌──────────────┬──────────────────────────────────────────────┐
│ SIDEBAR      │ TOPBAR (sticky)                              │
│ (sticky ≥BP) ├──────────────────────────────────────────────┤
│ marca        │ MAIN #main-content                           │
│ nav (scroll) │   contenedor de contenido (max-width D10)    │
│ bloque neg.  │   <router-outlet/>                           │
│              │   fleet-toast-host (fixed)                   │
└──────────────┴──────────────────────────────────────────────┘
```

- Grid de dos columnas `[sidebar] [main]` en escritorio (`admin-shell.scss` L25-30, hoy `260px 1fr`). `KNOWN` (código) / `KNOWN` (referencia: sidebar fijo a la izquierda).
- `.main` es columna flex con `min-width: 0` (L132-136): **se conserva**; es la condición para que el scroll horizontal de tablas ocurra dentro de su contenedor (D9). `KNOWN`.
- `fleet-toast-host` es `position: fixed` (`fleet-toast-host.ts` L30-39); su ubicación en el DOM dentro de `main` no afecta al layout. Se conserva. `KNOWN`.

### Desktop (≥ 1024 px) y Large (≥ 1440 px)

- Sidebar persistente visible, ancho **260 px** (`KNOWN` código L27). La referencia sugiere ≈ 230–245 px a 1440 (`ESTIMATED`, no pixel-perfect): **se mantiene 260 px** salvo decisión contraria (no bloqueante).
- Sidebar `position: sticky; top: 0; height: 100dvh` (fallback `100vh`), con la zona de navegación con `overflow-y: auto` y el bloque de negocio anclado abajo. Hoy **no** es sticky (medición del Orchestrator: en `/app/plan` con scroll 700 el sidebar queda en top −700). `KNOWN` defecto; solución `INFERRED` (requisito de composición: la referencia muestra sidebar a altura completa).
- Topbar sticky dentro de `.main`: `position: sticky; top: 0; z-index: $z-sticky` (10). Hoy no es sticky. `INFERRED` (D7 "funcional").
- Contenido: contenedor interno con `max-width` (D10, valor `REQUIRES_DECISION`, propuesta 1440 px `ESTIMATED`). Por debajo del máximo ocupa el 100 % del ancho disponible.
- ≥ 1440 px: único cambio respecto a 1024–1439 es que el ancho máximo del contenido empieza a actuar (a 1920 px: main = 1660 px; con 1440 px de máximo quedan 220 px libres). La alineación del contenedor (centrado vs izquierda) es `REQUIRES_DECISION` (D10).

### Tablet (640–1023 px)

- `REQUIRES_DECISION` (D5-b, ver DECISIONS.md): **dónde pasa a drawer**.
  - Opción A (recomendada): drawer por debajo de 1024 px (tablet = móvil en navegación). No requiere iconos.
  - Opción B: rail compacto con solo símbolo + iconos entre 640 y 1023 (manual §36 L761-765 "Símbolo para sidebar compacto"). **Depende** del set de iconos (`REQUIRES_DECISION`) y de tooltips; no implementable hoy.
- Hoy el código cambia a drawer en **900 px** (`admin-shell.ts` L23 `MOBILE_MQ`, `admin-shell.scss` L174) y el Playbook §8 (L68) dice "<900px (evolución)". 900 no es un umbral de D5.
- Mientras D5-b no se decida, **no cambiar** `MOBILE_MQ` (Lote A del Gate 1).

### Mobile (< 640 px)

- Sidebar convertido en drawer modal desde la izquierda, ancho `min(280px, 86vw)` (`KNOWN` código L192), sobre backdrop `$color-scrim` (`rgba(15,23,42,.45)`).
- Topbar: una sola línea, altura 64 px (`ESTIMATED`; hoy 100 px a 390 px de ancho según el Orchestrator). Contenido: toggle de menú (izquierda) · nombre de usuario truncado con elipsis · botón Salir (derecha). Rol oculto < 640 px (`INFERRED`, para no romper a 2 líneas).
- Sin búsqueda, sin campana, sin tagline.
- Contenido: padding lateral 16 px (`$spacing-md`). Tablas con scroll horizontal dentro de su contenedor; el documento **no** debe tener scroll horizontal (D9).
- La navegación inferior de la referencia móvil **no aplica** (es portal cliente).

### Tabla de umbrales (qué ocurre en cada uno)

| Viewport  | Sidebar                                    | Topbar                                     | Contenido                           | Estado                                |
| --------- | ------------------------------------------ | ------------------------------------------ | ----------------------------------- | ------------------------------------- |
| < 640     | Drawer modal (oculto + `inert` al cerrar)  | Toggle + usuario compacto + Salir; 1 línea | padding 16 px                       | KNOWN umbral (D5); contenido INFERRED |
| 640–1023  | Opción A: drawer · Opción B: rail compacto | Opción A: toggle visible; rol visible      | padding 24 px                       | REQUIRES_DECISION (D5-b)              |
| 1024–1439 | Persistente 260 px, sticky                 | Sin toggle; nombre + rol + Salir           | padding 24/32 px; sin tope práctico | KNOWN umbral; dims ESTIMATED          |
| ≥ 1440    | Igual que 1024                             | Igual                                      | `max-width` activo (D10)            | REQUIRES_DECISION (valor/alineación)  |

Media queries: usar `min-width` mobile-first con 640 / 1024 / 1440, o sus equivalentes `max-width: 639.98px / 1023.98px / 1439.98px`. **No** mezclar con 900 px. El `matchMedia` de TS y el `@media` de SCSS deben usar el **mismo** valor (hoy ambos 900 px).

## Visual Hierarchy

1. Área de contenido (H1 de página → datos). El shell es marco, no protagonista (MASTER §2.3 "Una decisión por zona", L41; manual §7 5–10 % de color de marca, L171).
2. Ítem activo del sidebar (único elemento de marca saturado del shell).
3. Marca (símbolo + wordmark) arriba del sidebar.
4. Resto de ítems de navegación.
5. Identidad de usuario (topbar derecha).
6. Bloque de negocio (pie del sidebar).

Orden de lectura y de tabulación (DOM): skip link → toggle de menú (si visible) → sidebar (marca no focusable, ítems) → topbar (usuario/acciones) → main. **Nota**: hoy el `aside` precede al topbar en el DOM (`admin-shell.html` L13 vs L75); en móvil el toggle está en el topbar. Con drawer cerrado + `inert`, el foco salta del skip link al toggle correctamente. `INFERRED`.

## Anatomy

| Zone                           | Content                                                            | Component                                                      | Notes                                                                                                                                                                                                                      | Evidence                                               |
| ------------------------------ | ------------------------------------------------------------------ | -------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| Skip link                      | "Saltar al contenido" → `#main-content`                            | `<a class="skip-link">` existente (html L1, scss L8-23)        | Visible solo con foco; añadir `:focus-visible` con anillo                                                                                                                                                                  | KNOWN                                                  |
| Sidebar · marca                | Símbolo on-dark + "KONTI" (+ nombre del negocio si se decide aquí) | `<img>` + texto Manrope                                        | Posición del nombre del negocio: la referencia del manual lo omite y la nueva referencia lo muestra bajo el wordmark (igual que el código actual) → `REQUIRES_DECISION` (`DECISIONS.md` n.º 27, que sustituye a la n.º 11) | KNOWN (ambas refs)                                     |
| Sidebar · nav                  | Lista de ítems con icono + etiqueta                                | `<nav aria-label="Navegación principal">` + `<a routerLink>`   | Ítems desde `NAVIGATION_CONFIG` filtrado; nunca hardcode                                                                                                                                                                   | KNOWN (código + regla navegación)                      |
| Sidebar · contador             | Número de notificaciones                                           | badge                                                          | Sin fuente de datos                                                                                                                                                                                                        | BLOCKED                                                |
| Sidebar · grupo "Próximamente" | Toggle + placeholders                                              | botón `aria-expanded` (html L49-69)                            | Su existencia depende de D6                                                                                                                                                                                                | REQUIRES_DECISION                                      |
| Sidebar · pie                  | Nombre del negocio (estático), solo si n.º 27 = B                  | bloque de texto                                                | Sin chevron ni interacción (no hay selector)                                                                                                                                                                               | INFERRED (ref del manual) · REQUIRES_DECISION (n.º 27) |
| Topbar · inicio                | Toggle de menú (solo cuando hay drawer)                            | `<button aria-controls="app-nav" aria-expanded>` (html L78-86) | Target ≥ 40 px                                                                                                                                                                                                             | KNOWN                                                  |
| Topbar · tagline               | "Más que mantenimiento. Es continuidad."                           | `<p class="muted">` (html L88)                                 | **Eliminar**: no está en la referencia; D7 "sobria"                                                                                                                                                                        | KNOWN (ausencia en ref)                                |
| Topbar · búsqueda              | Campo "Buscar vehículo, cliente, orden…"                           | —                                                              | No existe búsqueda global ni contrato                                                                                                                                                                                      | BLOCKED                                                |
| Topbar · campana               | —                                                                  | —                                                              | No está en la referencia; notificaciones = placeholder                                                                                                                                                                     | BLOCKED / no requerido                                 |
| Topbar · usuario               | Nombre + rol legible                                               | texto                                                          | Hoy muestra códigos crudos `ADMIN` (html L93)                                                                                                                                                                              | KNOWN nombre; etiquetas de rol REQUIRES_DECISION       |
| Topbar · avatar                | Foto circular                                                      | —                                                              | `User` no tiene foto (`auth.model.ts` L33-41)                                                                                                                                                                              | REQUIRES_DECISION (iniciales u omitir)                 |
| Topbar · salir                 | "Salir"                                                            | `.btn.ghost` (html L95)                                        | Ausente en la ref; se conserva (D7 funcional)                                                                                                                                                                              | KNOWN (código)                                         |
| Main                           | `<main id="main-content" tabindex="-1">`                           | existente (html L98)                                           | Recibe foco tras navegar desde el drawer                                                                                                                                                                                   | KNOWN                                                  |
| Contenedor                     | `max-width` + padding                                              | wrapper nuevo dentro de main o regla en `.content`             | Valor D10                                                                                                                                                                                                                  | REQUIRES_DECISION                                      |
| Toasts                         | `fleet-toast-host`                                                 | existente                                                      | fixed, `$z-toast`                                                                                                                                                                                                          | KNOWN                                                  |
| Backdrop                       | botón "Cerrar menú" (html L4-11)                                   | existente                                                      | Solo con drawer abierto                                                                                                                                                                                                    | KNOWN                                                  |

## Navegación — inventario (manual §17 ↔ ruta real ↔ permiso)

Fuente del orden y etiquetas: manual §17 (L362-374). Referencia visual: orden distinto y sin "Servicios" (ver conflicto). D6 aprueba "alinear con el manual", pero **no** resuelve los huecos de la tabla.

| #   | Ítem manual §17 | Ítem en ref. visual       | Ruta real (`APP_ROUTES`)                                      | Permiso                                   | Ítem actual (`navigation.config.ts`)                 | Estado                                                                                     |
| --- | --------------- | ------------------------- | ------------------------------------------------------------- | ----------------------------------------- | ---------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| 1   | Inicio          | Inicio                    | `/app/dashboard` (`routes.ts` L8)                             | `nav.dashboard`                           | "Dashboard" (L11-17)                                 | KNOWN ruta; cambio de etiqueta a "Inicio" por D6 → VALIDATED                               |
| 2   | Vehículos       | Vehículos                 | `/app/vehicles`                                               | `nav.vehicles`                            | "Vehículos" (L32-38)                                 | KNOWN                                                                                      |
| 3   | Flotas          | Flotas                    | `/app/fleets`                                                 | `nav.fleets`                              | "Flotas" (L39-45)                                    | KNOWN                                                                                      |
| 4   | Servicios       | — (ausente)               | ¿`/app/service-catalog`? ¿`/app/orders`?                      | `nav.service_catalog` / `nav.orders`      | "Catálogo de servicios" (L53-59), "Órdenes" (L46-52) | REQUIRES_DECISION                                                                          |
| 5   | Mantenimiento   | Mantenimiento             | `/app/maintenance`                                            | `nav.maintenance`                         | "Mantenimientos" (L67-73)                            | KNOWN; etiqueta singular por D6                                                            |
| 6   | Inventario      | Inventario (7.º en ref)   | `/app/inventory`                                              | `nav.inventory`                           | "Inventario" (L60-66)                                | KNOWN; orden REQUIRES_DECISION                                                             |
| 7   | Documentos      | Documentos (5.º en ref)   | `/app/documents` (placeholder MVP2, `app.routes.ts` L130-141) | `nav.documents`                           | "Próximamente" (L81-87)                              | KNOWN ruta; ubicación REQUIRES_DECISION                                                    |
| 8   | Clientes        | Clientes                  | `/app/customers`                                              | `nav.customers`                           | "Clientes" (L25-31)                                  | KNOWN                                                                                      |
| 9   | Notificaciones  | Notificaciones + contador | `/app/notifications` (placeholder MVP2, L118-129)             | `nav.notifications`                       | "Próximamente" (L74-80)                              | KNOWN ruta; ubicación REQUIRES_DECISION; contador BLOCKED                                  |
| 10  | Reportes        | Reportes                  | `/app/reports` (placeholder MVP3, L142-153)                   | `nav.reports`                             | "Próximamente" (L88-94)                              | KNOWN ruta; ubicación REQUIRES_DECISION                                                    |
| 11  | Configuración   | Configuración             | **No existe ruta** ni permiso                                 | —                                         | —                                                    | BLOCKED (no inventar ruta)                                                                 |
| —   | (no está)       | (no está)                 | `/app/orders`                                                 | `nav.orders`                              | "Órdenes"                                            | REQUIRES_DECISION (flujo principal del README: "Login → órdenes → nueva orden")            |
| —   | (no está)       | (no está)                 | `/app/plan`                                                   | `nav.plan`                                | "Plan del producto" (L18-24)                         | REQUIRES_DECISION (página interna)                                                         |
| —   | (no está)       | (no está)                 | `/app/users`                                                  | `nav.users`                               | "Usuarios" (L109-115)                                | REQUIRES_DECISION (doc. de producto §37 la ubica en "Administración", L1871-1875)          |
| —   | (no está)       | (no está)                 | `/app/portal-customer`, `/app/portal-fleet`                   | `nav.portal_customer`, `nav.portal_fleet` | "Portal particular"/"Portal empresa" (L95-108)       | REQUIRES_DECISION (para `CUSTOMER` y parte de `FLEET_MANAGER` son su navegación principal) |

Visibilidad por rol (`role-permissions.map.ts`): `ADMIN` todo (L37-42); `OPERATOR` L43-55; `TECHNICIAN` L56-64; `INVENTORY` L65-70; `FLEET_MANAGER` L71-82; `CUSTOMER` solo portal particular + documentos (L83-86). El filtrado por `PermissionService.hasAny` (`admin-shell.ts` L46-48) **se conserva**; los ítems sin permiso **no se renderizan** (no existe estado "disabled" de navegación). `KNOWN`.

Agrupación: el manual pide lista plana y "evitar más niveles" (L376); la referencia no muestra títulos de sección; el código usa 6 secciones con títulos en MAYÚSCULAS (scss L86-91) y el documento de producto §37 propone secciones (L1834-1876). → `REQUIRES_DECISION` (ver DECISIONS.md D6). Si se mantienen títulos mientras tanto, aplicar D12 (capitalización normal, sin `text-transform: uppercase` ni tracking 0.08em).

`routerLinkActiveOptions`: hoy `exact` solo para rutas que terminan en `/dashboard` (html L40). Se conserva: así `/app/vehicles/:id` y `/app/orders/:id` marcan activo su ítem padre. `KNOWN`.

## Components

| Component                  | Existing/New                 | Priority | Notes                                                                                                                                                                                                                                                                                                                                                                |
| -------------------------- | ---------------------------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `AdminShell`               | Existente                    | CRITICAL | Modificar en sitio; no crear un shell nuevo.                                                                                                                                                                                                                                                                                                                         |
| Ítem de navegación         | Existente (markup en shell)  | CRITICAL | Añadir slot de icono cuando se decida el set. No crear componente compartido salvo que se reutilice fuera del shell.                                                                                                                                                                                                                                                 |
| Drawer                     | Existente (CSS transform)    | CRITICAL | Completar a11y con `@angular/cdk/a11y` (`FocusTrap`/`cdkTrapFocus`, `FocusMonitor`) + atributo `inert`. Alternativa: `MatSidenav` (`mode="side"`/`"over"`), que ya trae trap y restauración de foco pero cambia el contenedor de scroll a `mat-sidenav-content` (afecta sticky y `window.scrollY`). Recomendado: CDK sobre markup actual (menor riesgo). `INFERRED`. |
| Toggle de menú             | Existente (`.btn.ghost`)     | HIGH     | Mantener texto "Menú" mientras no haya set de iconos; con iconos: icono + nombre accesible "Abrir menú"/"Cerrar menú".                                                                                                                                                                                                                                               |
| Backdrop                   | Existente                    | HIGH     | Se conserva.                                                                                                                                                                                                                                                                                                                                                         |
| Skip link                  | Existente                    | HIGH     | Añadir anillo de foco.                                                                                                                                                                                                                                                                                                                                               |
| Bloque de negocio          | Nuevo markup (no componente) | MEDIUM   | Texto estático; sin interacción.                                                                                                                                                                                                                                                                                                                                     |
| Contador de notificaciones | —                            | —        | BLOCKED. No renderizar placeholder ni "0".                                                                                                                                                                                                                                                                                                                           |
| Búsqueda global            | —                            | —        | BLOCKED. No renderizar campo decorativo.                                                                                                                                                                                                                                                                                                                             |
| Avatar                     | —                            | LOW      | REQUIRES_DECISION. Manual §30 lista "Avatar" como componente base (L631), pero no existe en `shared/`.                                                                                                                                                                                                                                                               |
| Menú de usuario (mat-menu) | —                            | LOW      | REQUIRES_DECISION; por defecto se mantiene botón "Salir" visible.                                                                                                                                                                                                                                                                                                    |
| `fleet-toast-host`         | Existente                    | —        | Sin cambios.                                                                                                                                                                                                                                                                                                                                                         |
| `fleet-page-header`        | Existente (shared)           | Contrato | No forma parte del shell; D4 fija su H1 (Inter 32 px). Ver DECISIONS.md.                                                                                                                                                                                                                                                                                             |

## Typography

Familias existentes: `$font-family-sans` (Inter) para UI; `$font-family-brand` (Manrope) solo para el wordmark (manual §8 L180-208; DESIGN.md L45-46). No introducir otras.

| Element                                   | Font                           |                     Size | Weight |                                             Line Height | Status                                                                    |
| ----------------------------------------- | ------------------------------ | -----------------------: | -----: | ------------------------------------------------------: | ------------------------------------------------------------------------- |
| Wordmark "KONTI" sidebar                  | Manrope (`$font-family-brand`) |  18 px (`$font-size-lg`) |    700 | `$line-height-tight` 1.25; tracking 0.06em (código L62) | Tamaño ESTIMATED (ref ≈ altura del símbolo); familia KNOWN                |
| Ítem de navegación                        | Inter                          |  14 px (`$font-size-sm`) |    500 |                             1.25 (`$line-height-tight`) | ESTIMATED (ref); hoy 14,72 px literal `.92rem` (L98)                      |
| Ítem activo                               | Inter                          |                    14 px |    600 |                                                    1.25 | INFERRED (refuerzo no cromático del activo)                               |
| Título de sección (si D6 los mantiene)    | Inter                          |  12 px (`$font-size-xs`) |    600 |                                                    1.25 | Capitalización normal (D12); color `$color-nav-muted`                     |
| Toggle "Mostrar/Ocultar próximos módulos" | Inter                          |  12 px (`$font-size-xs`) |    400 |                                                       — | KNOWN (código L120)                                                       |
| Contador notificaciones                   | Inter                          |                    12 px |    600 |                                                       — | BLOCKED                                                                   |
| Pie: nombre de negocio                    | Inter                          |                    14 px |    600 |                               1.25; 1 línea con elipsis | ESTIMATED (ref)                                                           |
| Topbar: nombre usuario                    | Inter                          |                    14 px |    600 |                                                    1.25 | ESTIMATED (ref)                                                           |
| Topbar: rol                               | Inter                          |                    12 px |    400 |                                                    1.25 | ESTIMATED (ref)                                                           |
| Botones topbar                            | Inter                          |                    14 px |    600 |                                                       — | `.btn` hereda 16 px (`styles.scss` L214 `font: inherit`); 14 px ESTIMATED |
| Skip link                                 | Inter                          |                    14 px |    600 |                                                       — | KNOWN peso (L18)                                                          |
| H1 de página (contrato de contenido)      | Inter                          | 32 px (`$font-size-3xl`) |    700 |                                                    1.25 | KNOWN por D4 + manual §9 (L216)                                           |

Prohibido en el shell: tamaños rem literales (`.78rem`, `.92rem`, `.7rem`, `.55rem`…; scss L70, L87, L98). Usar `$font-size-*`. `KNOWN` (regla `colores-scss` §1 extendida a tokens; validador del Orchestrator: 142 literales en `src/app`).

## Colors

Paleta canónica = MASTER + tokens existentes (D1). Ningún hex nuevo en el shell.

| Element                                  | Token                                         | Value                                        | Contraste (WCAG 2.x)                                                           | Status                                                                                               |
| ---------------------------------------- | --------------------------------------------- | -------------------------------------------- | ------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------- |
| Fondo sidebar / drawer                   | `$color-nav`                                  | `#0F172A`                                    | —                                                                              | KNOWN (D1; ref ≈ `#091D27` COLOR_REQUIRES_VERIFICATION)                                              |
| Wordmark                                 | `$color-text-on-primary`                      | `#FFFFFF`                                    | 17,85 sobre nav                                                                | KNOWN                                                                                                |
| Texto ítem default                       | `$color-nav-muted`                            | `#94A3B8`                                    | 6,96 sobre nav                                                                 | KNOWN token. La ref se lee más clara (≈ `#D2D4D9`, 11,85): diferencia MEDIUM, sin crear color        |
| Icono ítem default                       | `$color-nav-muted`                            | `#94A3B8`                                    | 6,96 (≥ 3:1 no-texto)                                                          | INFERRED                                                                                             |
| Hover fondo                              | `$color-nav-hover`                            | `rgba(25,195,177,.12)` → compuesto `#102C3A` | —                                                                              | KNOWN (código L102-105); NOT_DEFINED en ref                                                          |
| Hover texto                              | `$color-text-on-primary`                      | `#FFFFFF`                                    | 14,55 sobre hover                                                              | KNOWN (código)                                                                                       |
| Activo fondo                             | `$color-nav-active`                           | `#0F5B5B`                                    | 2,27 vs nav (por eso se refuerza con peso 600 + texto blanco + `aria-current`) | KNOWN token; ref ≈ `#094447` (más oscuro) ESTIMATED                                                  |
| Activo texto                             | `$color-text-on-primary`                      | `#FFFFFF`                                    | 7,87 sobre `#0F5B5B`                                                           | KNOWN                                                                                                |
| Activo icono                             | `$color-accent`                               | `#19C3B1`                                    | 3,55 sobre `#0F5B5B` (≥ 3:1 no-texto)                                          | INFERRED (ref: icono claro menta)                                                                    |
| Barra inset activo                       | —                                             | —                                            | —                                                                              | **Eliminar** (`box-shadow: inset 3px 0 0 accent`, L110): no está en la ref. KNOWN (ausencia)         |
| Contador fondo / número                  | `$color-accent` / `$color-ink`                | `#19C3B1` / `#0F172A`                        | 8,06                                                                           | BLOCKED (funcionalidad); colores KNOWN (ref)                                                         |
| Separador marca                          | `color-mix($color-text-on-primary 10%)`       | —                                            | decorativo                                                                     | KNOWN (código L46)                                                                                   |
| Pie: fondo bloque negocio                | `$color-surface-dark`                         | `#1E293B`                                    | —                                                                              | INFERRED (ref: tarjeta algo más clara que el fondo)                                                  |
| Pie: texto                               | `$color-text-on-primary` / `$color-nav-muted` | `#FFFFFF` / `#94A3B8`                        | 14,63 / 5,71 sobre `#1E293B`                                                   | INFERRED                                                                                             |
| Topbar fondo                             | `$color-canvas`                               | `#F7F9FA`                                    | —                                                                              | KNOWN (ref: mismo tono que canvas). Hoy `surface 92%` (L143)                                         |
| Topbar borde inferior                    | `$color-border`                               | `#E2E8F0`                                    | decorativo                                                                     | INFERRED (necesario para separar el topbar sticky del contenido que se desplaza; la ref es estática) |
| Topbar nombre                            | `$color-text-primary`                         | `#0F172A`                                    | 16,91 sobre canvas                                                             | KNOWN                                                                                                |
| Topbar rol                               | `$color-text-secondary`                       | `#64748B`                                    | 4,51 sobre canvas (AA justo)                                                   | KNOWN. No reducir con `opacity` (hoy `.7`, L69): con opacidad cae por debajo de AA                   |
| Fondo de la app / main                   | `$color-canvas`                               | `#F7F9FA`                                    | —                                                                              | KNOWN (D1). El bloque más claro de la ref (≈ `#FAFBFD`) se considera presentación: UNKNOWN, LOW      |
| Backdrop                                 | `$color-scrim`                                | `rgba(15,23,42,.45)`                         | —                                                                              | KNOWN                                                                                                |
| Foco sobre oscuro (sidebar/drawer)       | `$color-accent`                               | `#19C3B1`                                    | 8,06 vs nav; 3,55 vs activo; 6,57 vs hover                                     | INFERRED (manual §28 "focus visible", L575)                                                          |
| Foco sobre claro (topbar/main/skip link) | `$color-primary`                              | `#0F5B5B`                                    | 7,87 vs surface; 7,45 vs canvas                                                | INFERRED. **No** usar accent sobre claro (2,21, falla 3:1)                                           |
| Skip link                                | `$color-primary` / `$color-text-on-primary`   | —                                            | 7,87                                                                           | KNOWN (código L14-15)                                                                                |

Distribución (manual §7): el único bloque saturado del shell es el ítem activo; el resto, neutros. `KNOWN`.

## Spacing

Escala `$spacing-*` (múltiplos de 4; `_spacing.scss`). Valores del shell `ESTIMATED` salvo indicación; sustituyen literales actuales.

| Zona                             | Valor propuesto                                                                                                                                                             | Token                                           | Hoy (código)                    |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- | ------------------------------- |
| Padding sidebar                  | 20 px vertical / 16 px horizontal                                                                                                                                           | `$spacing-lg` / `$spacing-md`                   | `1.25rem 1rem 2rem` (L35)       |
| Gap marca → nav                  | 20 px                                                                                                                                                                       | `$spacing-lg`                                   | `1.25rem` (L38)                 |
| Padding marca                    | 8 px / 8 px, borde inferior                                                                                                                                                 | `$spacing-xs`                                   | `.5rem .4rem 1rem` (L45)        |
| Gap entre ítems                  | 4 px                                                                                                                                                                        | `$spacing-2xs`                                  | `.25rem` (L82)                  |
| Padding ítem                     | 8 px vertical / 12 px horizontal (alto final ≥ 40 px)                                                                                                                       | `$spacing-xs` / `$spacing-sm`                   | `.55rem .75rem` (L96)           |
| Gap icono → etiqueta             | 12 px                                                                                                                                                                       | `$spacing-sm`                                   | — (sin iconos)                  |
| Gap entre secciones (si existen) | 16 px                                                                                                                                                                       | `$spacing-md`                                   | `1.25rem` (L77)                 |
| Padding bloque negocio           | 12 px                                                                                                                                                                       | `$spacing-sm`                                   | —                               |
| Padding topbar                   | 0 / **igual al padding lateral del contenido**: 32 px (≥ 1024), 24 px (640–1023), 16 px (< 640). Corregido 2026-10-12: el valor anterior (24 px en escritorio) causaba SH-1 | `$spacing-2xl` / `$spacing-xl` / `$spacing-md`  | `1rem 1.5rem` (L142)            |
| Gap topbar                       | 12 px                                                                                                                                                                       | `$spacing-sm`                                   | `1rem` (L141), `.85rem` (L161)  |
| Padding contenido ≥ 1024         | 24 px arriba · 32 px lados · 40 px abajo                                                                                                                                    | `$spacing-xl` · `$spacing-2xl` · `$spacing-3xl` | `1.5rem 1.75rem 2.25rem` (L166) |
| Padding contenido 640–1023       | 24 px arriba · 24 px lados · 32 px abajo                                                                                                                                    | `$spacing-xl` · `$spacing-xl` · `$spacing-2xl`  | idem                            |
| Padding contenido < 640          | 16 px arriba · 16 px lados · 32 px abajo                                                                                                                                    | `$spacing-md` · `$spacing-md` · `$spacing-2xl`  | idem                            |

Retícula horizontal del sidebar (paddings, columna de texto, reserva del anillo de foco) y ritmo vertical entre secciones: ver "Auditoría complementaria 2026-10-12" → "Retícula estructural del sidenav". Sustituye a las filas de sidebar de esta tabla donde difieran.

## Dimensions

| Item                       | Valor                                                                                                                     | Status                                                                                                                                                                                        |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Ancho sidebar (≥ 1024)     | 260 px (variable SCSS local del shell; si se reutiliza en ≥ 2 archivos, proponer `_layout.scss`)                          | KNOWN (código); ref ≈ 230–245 px ESTIMATED                                                                                                                                                    |
| Ancho drawer (< BP drawer) | `min(280px, 86vw)`                                                                                                        | KNOWN (código)                                                                                                                                                                                |
| Alto sidebar               | `100dvh` (fallback `100vh`), sticky                                                                                       | INFERRED                                                                                                                                                                                      |
| Alto ítem nav              | ≥ 40 px (`min-height`)                                                                                                    | KNOWN (Playbook §8 L70 targets ≥ 40 px)                                                                                                                                                       |
| Radio ítem / activo        | 8 px (`$radius-md`)                                                                                                       | ESTIMATED (ref píldora ≈ 8–10 px); manual §12 L272-278                                                                                                                                        |
| Icono nav                  | 20 px                                                                                                                     | ESTIMATED (ref) — pendiente del set                                                                                                                                                           |
| Símbolo marca              | Caja de 40 px recomendada (≥ 16 px mínimo, ASSETS L55); asset y tamaño `REQUIRES_DECISION` (`DECISIONS.md` n.º 28)        | ESTIMATED. Revisado 2026-10-12: la tinta del símbolo en la nueva referencia mide ≈ 29 px CSS de alto; con caja de 40 px la tinta del SVG mide 31,5 px y con 32 px, 25,2 px. Hoy: PNG de 40 px |
| Contador                   | círculo 20 px                                                                                                             | ESTIMATED · BLOCKED                                                                                                                                                                           |
| Alto topbar                | 64 px (`$spacing-5xl`) en todos los viewports; 1 línea                                                                    | ESTIMATED (ref ≈ 60 px a 1440); hoy 79 px desktop / 100 px a 390 (Orchestrator)                                                                                                               |
| Toggle de menú             | ≥ 40 × 40 px                                                                                                              | KNOWN (Playbook)                                                                                                                                                                              |
| Botón Salir                | alto ≥ 40 px                                                                                                              | KNOWN (Playbook)                                                                                                                                                                              |
| Ancho máximo contenido     | 1440 px (propuesta)                                                                                                       | ESTIMATED · REQUIRES_DECISION (D10)                                                                                                                                                           |
| Radio bloque negocio       | 8 px (`$radius-md`)                                                                                                       | ESTIMATED                                                                                                                                                                                     |
| z-index                    | topbar `$z-sticky` 10 · backdrop `$z-overlay` 150 · drawer `$z-drawer` 200 · modal 300 · toast 400 · skip link `$z-toast` | KNOWN (`_z-index.scss`)                                                                                                                                                                       |
| Transición drawer          | `transform` `$motion-slow` (250 ms) `$easing-standard`; sin transición con `prefers-reduced-motion: reduce`               | Duración INFERRED: satisface MASTER (150–250 ms), DESIGN.md (paneles ≤ 300 ms, L52) y manual §27 (paneles 250–350 ms, L562). Hoy `$motion-base` 180 ms (L195)                                 |
| Transición hover ítems     | `$motion-fast` 120 ms                                                                                                     | KNOWN (código L99)                                                                                                                                                                            |
| Sombras                    | ninguna en sidebar/topbar; drawer abierto puede usar `$elevation-3`                                                       | Manual §13 prioriza borde + fondo (L286-292). Drawer: INFERRED                                                                                                                                |

## Assets

| Asset                 | Source                                                               | Usage                                           | Status                                                                                                                                                                                                                                                                                                                                                                   |
| --------------------- | -------------------------------------------------------------------- | ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Símbolo on-dark       | `public/brand/konti-symbol-on-dark.svg` (preferente) o `.png` 512 px | Marca del sidebar (y rail compacto si D5-b = B) | KNOWN (ASSETS.md L39; manual §36 L761-765). Hoy PNG (html L21)                                                                                                                                                                                                                                                                                                           |
| Wordmark              | Texto HTML "KONTI" en Manrope                                        | Junto al símbolo                                | KNOWN. **No** usar `konti-logo-horizontal-on-dark.svg` en `<img>`: su wordmark es `<text>` con `font-family="Manrope"` y en un SVG cargado como imagen no se aplican webfonts (cae a Arial)                                                                                                                                                                              |
| Iconos de navegación  | —                                                                    | Ítems del sidebar                               | **MISSING_ASSET** · REQUIRES_DECISION. No hay set aprobado; `index.html` L24 carga _Material Icons_ (estilo relleno), que contradice el estilo outline del manual §10 (L229). En `public/icons/login/` solo hay `car`, `document`, `fleet`, `bell` (precedente de registro SVG en `login-icons.ts`); mezclarlos con otra familia violaría "sin mezcla de estilos" (L237) |
| Miniatura del negocio | `Business.logoUrl?` (`auth.model.ts` L15)                            | Pie del sidebar                                 | Datos: el mock no define `logoUrl` (`mock-db.ts` L24-31). La foto de vehículo de la ref es ilustrativa → no usar. Fallback REQUIRES_DECISION                                                                                                                                                                                                                             |
| Avatar de usuario     | —                                                                    | Topbar                                          | `User` sin foto. MISSING data · REQUIRES_DECISION                                                                                                                                                                                                                                                                                                                        |
| Fuentes               | Inter 400–700, Manrope 500–700 (Google Fonts, `index.html` L20-23)   | Todo el shell                                   | KNOWN                                                                                                                                                                                                                                                                                                                                                                    |

No usar ninguna imagen de `design-system/assets/` en runtime (ASSETS.md L9-13).

## States

| Elemento                  | Default                                                                                                         | Hover                                                                  | Focus-visible                                                                                                                      | Active (ruta actual)                                                                                                               | Disabled                                    | Loading                                                      |
| ------------------------- | --------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- | ------------------------------------------------------------ |
| Ítem nav                  | texto/icono `$color-nav-muted`, fondo transparente                                                              | fondo `$color-nav-hover`, texto blanco (KNOWN código; NOT_DEFINED ref) | `outline: 2px solid $color-accent; outline-offset: 2px` (dentro del área del sidebar: usar offset −2 px si el overflow lo recorta) | fondo `$color-nav-active`, texto blanco 600, icono `$color-accent`, `aria-current="page"` (ya presente, html L41); sin barra inset | **No existe**: sin permiso = no renderizado | NOT_DEFINED (no hay indicador de carga de ruta; no inventar) |
| Toggle menú               | `.btn.ghost`                                                                                                    | `filter: brightness(1.05)` (KNOWN `styles.scss` L222-224)              | anillo 2 px `$color-primary` offset 2 px                                                                                           | `aria-expanded="true"` con drawer abierto                                                                                          | NOT_DEFINED                                 | N/A                                                          |
| Botón Salir               | `.btn.ghost`                                                                                                    | idem                                                                   | anillo `$color-primary`                                                                                                            | N/A                                                                                                                                | NOT_DEFINED                                 | N/A (logout síncrono, `auth.service.ts` L31-35)              |
| Toggle "próximos módulos" | borde discontinuo (L116)                                                                                        | texto blanco, borde accent 50 % (L127-130)                             | anillo `$color-accent`                                                                                                             | `aria-expanded`                                                                                                                    | N/A                                         | N/A — existencia depende de D6                               |
| Skip link                 | fuera de pantalla                                                                                               | —                                                                      | visible (`top: $spacing-md`) + anillo `$color-text-on-primary` 2 px sobre fondo primary o `$color-primary` offset 2 px             | —                                                                                                                                  | —                                           | —                                                            |
| Drawer                    | cerrado: `transform: translateX(-105%)`, `inert`, `aria-hidden="true"`, `visibility: hidden` tras la transición | —                                                                      | trap activo mientras está abierto                                                                                                  | abierto: `translateX(0)`, backdrop visible                                                                                         | —                                           | —                                                            |
| Contador                  | BLOCKED                                                                                                         | —                                                                      | —                                                                                                                                  | —                                                                                                                                  | —                                           | —                                                            |

Reglas:

- Anillos con `:focus-visible` (no `:focus`) para no mostrar anillo al hacer clic con ratón. Hoy no hay estilos `:focus-visible` en shell ni `.btn` (`styles.scss` L210-246). `KNOWN` defecto.
- Disabled de botones: hoy `opacity: .55` (`styles.scss` L226-230); MASTER §10 exige "contraste AA + no solo opacidad" (L170). Fuera del shell (botones globales); impacto anotado en DECISIONS.md (D3).
- Error/empty/success: no aplican al shell.

## Interactions

| Interacción                            | Comportamiento                                                                                                                                                                                                         | Evidencia                                                                                              |
| -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Clic en ítem                           | Navega a `item.route`; marca activo                                                                                                                                                                                    | KNOWN (código)                                                                                         |
| Abrir drawer (toggle)                  | `navOpen=true`; añade `body.nav-drawer-open` (bloquea scroll, `styles.scss` L97-99); quita `inert`; **mueve el foco al primer ítem de navegación** (o al contenedor del drawer con `tabindex="-1"`); activa focus trap | Apertura KNOWN; foco/trap INFERRED (manual §28 teclado). Hoy el foco se queda en "Menú" (Orchestrator) |
| Cerrar con Escape                      | Cierra y **devuelve el foco al toggle**                                                                                                                                                                                | Cierre KNOWN (`admin-shell.ts` L78-83); retorno de foco INFERRED                                       |
| Cerrar con backdrop                    | Cierra y devuelve el foco al toggle                                                                                                                                                                                    | Cierre KNOWN (html L4-11); retorno INFERRED                                                            |
| Navegar desde el drawer                | Cierra (KNOWN, ts L63-69) y **mueve el foco a `#main-content`**                                                                                                                                                        | INFERRED (evita perder el foco en un elemento oculto)                                                  |
| Cruce de breakpoint con drawer abierto | Al pasar a escritorio: cerrar, quitar `inert`, liberar trap, quitar clase del body                                                                                                                                     | KNOWN cierre (ts L115-120); resto INFERRED                                                             |
| Tab con drawer cerrado (< BP)          | Ningún ítem del sidebar recibe foco                                                                                                                                                                                    | INFERRED (requisito WCAG 4.1.2: hoy 11 enlaces enfocables con `aria-hidden="true"`, Orchestrator)      |
| Skip link                              | Enter → foco en `main#main-content`                                                                                                                                                                                    | KNOWN                                                                                                  |
| Salir                                  | `auth.logout()` → `/auth/login`                                                                                                                                                                                        | KNOWN (ts L111-113; auth L31-35)                                                                       |
| Mostrar/ocultar "Próximamente"         | Toggle de grupo                                                                                                                                                                                                        | KNOWN código; continuidad REQUIRES_DECISION (D6)                                                       |
| Búsqueda / campana / selector de sede  | No hay interacción                                                                                                                                                                                                     | BLOCKED                                                                                                |

Atributos del drawer abierto (modal): `role="dialog"`, `aria-modal="true"`, `aria-label="Menú principal"` en el `aside` **solo** cuando actúa como drawer; en escritorio, `aside` sin rol de diálogo y sin `inert`. `INFERRED`.

## Fidelity Requirements

### CRITICAL

- Layout de dos columnas con sidebar oscuro a la izquierda a altura completa, sticky en escritorio.
- Topbar sticky de una línea.
- Ítem activo como píldora de fondo petróleo con texto blanco (único acento saturado).
- Navegación filtrada por permisos desde `NAVIGATION_CONFIG` (sin menús hardcodeados).
- Drawer accesible por debajo del umbral decidido (inert al cerrar, trap, retorno de foco).
- Ningún scroll horizontal del documento en 390 px (D9).
- No mostrar elementos sin funcionalidad (búsqueda, campana, contador, selector de sede).

### HIGH

- Marca: símbolo on-dark + wordmark, sin tagline. Nombre del negocio bajo el wordmark o al pie según `DECISIONS.md` n.º 27.
- Tagline eliminada del topbar.
- Ítems ≥ 40 px, 14 px Inter, radio 8 px.
- Foco visible con los colores y contrastes especificados.
- Altura del topbar 64 px.
- Tokens en lugar de literales en `admin-shell.scss`.
- Capitalización normal (D12).

### MEDIUM

- Color de texto default de ítems (token `#94A3B8` vs ref más clara).
- Tono exacto del fondo activo (token `#0F5B5B` vs ref ≈ `#094447`).
- Bloque de negocio en el pie.
- Borde inferior del topbar.
- Duración de la transición del drawer.

### LOW

- Tracking del wordmark.
- Tamaño exacto del símbolo (32 vs 40 px).
- Tono del bloque de contenido (canvas vs ≈ `#FAFBFD`).

## Accessibility

- Focus: `:focus-visible` en todos los interactivos del shell; 2 px; accent sobre oscuro (8,06:1), primary sobre claro (7,87:1). Prohibido `outline: none` sin sustituto (hoy existe en inputs globales con sustituto `border-color` + sombra; la sombra `primary-soft` sobre blanco da 1,13:1, el borde primary sí cumple).
- Labels: `nav aria-label="Navegación principal"` (KNOWN); toggle con `aria-controls="app-nav"` + `aria-expanded` (KNOWN); icono-solo (si se adoptan iconos en el toggle) requiere `aria-label`; imagen del símbolo `alt=""` porque el wordmark de texto adyacente da el nombre (KNOWN html L24).
- Estado actual: `aria-current="page"` (KNOWN). El contador (cuando exista) debe tener texto accesible ("3 notificaciones sin leer"), no solo número.
- Contrast: tabla de Colors. Rol en topbar sin `opacity` (4,51:1 justo AA sobre canvas).
- Target sizes: ≥ 40 px (Playbook §8). Ítems de nav, toggle, Salir, backdrop.
- Keyboard: Tab/Shift+Tab; Escape cierra drawer; trap en drawer abierto; ningún foco en contenido oculto; skip link primer elemento enfocable.
- Motion: respetar `prefers-reduced-motion` (precedente en `fleet-toast-host.ts` L92-96).
- Idioma: `lang="es"` (KNOWN `index.html` L2).

## Auditoría complementaria 2026-10-12 — sidenav y shell

Fuente: `/tmp/cursor/screenshots/audit5/EVIDENCE.md` (Visual Auditor; Chromium en Linux con barras de scroll clásicas de 15 px). Los IDs SN-n y SH-n coinciden con los de esa evidencia. Las capturas citadas están en la misma carpeta. Las líneas de código se **re-verificaron** en esta invocación; donde difieren de la evidencia se indica la línea correcta.

Estado de partida: Lote A implementado y con PASS. Siguen sin cambios `MOBILE_MQ` 900 px, `NAVIGATION_CONFIG`, el símbolo PNG de 40 px y el nombre del negocio bajo el wordmark.

### Geometría actual verificada (px CSS, idéntica en 1024–1440 de ancho)

| Línea vertical | Qué cae en ella                                                       | Responsable en código                                                                |
| -------------: | --------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
|             12 | Borde exterior de `.sidebar-nav` y borde izquierdo del anillo de foco | `admin-shell.scss` L135 (`margin: 0 (-$spacing-2xs)`)                                |
|             16 | Divisor de marca, cajas de las píldoras                               | L91 (padding del aside 20/16); L136 (padding 4 de la nav, que compensa el margen −4) |
|             24 | Caja del símbolo, caja del toggle                                     | L101 (padding 8 de `.brand`); L187 (margin 4/8 del toggle)                           |
|             28 | Texto de títulos e ítems                                              | L146 (margin 8/12/4 del título); L157 (padding 8/12 del ítem)                        |
|           ≈ 30 | Tinta visible del símbolo PNG                                         | margen transparente del asset (6,02 px a 40 px; bbox alfa 77/512)                    |
|             37 | Texto del toggle                                                      | L187 + L195 (padding 8/12)                                                           |
|             76 | Wordmark                                                              | 24 + 40 (símbolo) + 12 (gap L99)                                                     |
|      229 / 244 | Fin de las píldoras con / sin barra de scroll                         | barra clásica de 15 px dentro de la nav                                              |
|        233–248 | Barra de scroll de la nav                                             | sale 4 px por la derecha del divisor (244) por L135                                  |

Ritmo vertical: divisor → texto del primer título 32 (gap del aside 20 L90 + padding 4 L136 + margin 8 L146); título → ítem 8; ítem ↔ ítem 4 (L142); fin de sección → siguiente título 24 (gap 16 L134 + margin 8 L146). Bloque de marca 65,58 px (el texto de dos líneas, 40,58, es más alto que el símbolo de 40). Contenido de la nav: 706 px plegado y 957 px desplegado; sin scroll plegado solo con alto de ventana ≥ ≈ 832 px.

### Retícula estructural del sidenav (propuesta)

La solución se apoya en los **contenedores** responsables, no en márgenes sueltos por elemento. Valores `INFERRED` (derivados de la evidencia y de los tokens existentes) salvo indicación.

**1. Una sola retícula horizontal.** Variables locales del shell (no tokens nuevos):

- `$sidebar-gutter: $spacing-md` (16): padding horizontal de **cada región** del sidebar (marca, nav, pie).
- `$nav-item-padding-x: $spacing-sm` (12): padding horizontal de ítems, títulos y toggle.
- Resultado: borde de píldoras y toggle en x = 16; **columna de texto única en x = 28** para títulos, ítems y texto del toggle; borde derecho de las píldoras en x = 244 − g, donde g es el ancho de la barra de scroll reservada (0 con barras superpuestas).

**2. Dónde vive el padding horizontal.**

- `aside.sidebar`: `padding-inline: 0` (conserva el padding vertical de 20 px). Así la nav puede ocupar el ancho completo del aside (0–260) y su barra de scroll queda en el borde del sidebar, no dentro del contenido.
- `.brand`, `.sidebar-nav` y el pie (si existe): `padding-inline: $sidebar-gutter` cada uno.
- Títulos de sección: `padding-inline: $nav-item-padding-x` en lugar de `margin` (L146), para que la caja del título tenga el mismo ancho que la píldora.
- Toggle: `margin-inline: 0` y `padding-inline: $nav-item-padding-x` (caja 16 → 244 − g, texto en 28).
- Mientras no se decidan n.º 29 y n.º 30, `.brand` **conserva su geometría actual** (caja y divisor en 16–244 mediante `margin-inline: $sidebar-gutter`; símbolo en 24). Así el Lote C1 no adelanta esas decisiones al quitar el padding horizontal del aside.

**3. Reserva del anillo de foco sin margen negativo.** Se elimina `margin: 0 (-$spacing-2xs)` (L135). El anillo (2 px + offset 2 px = 4 px por fuera de la píldora) cabe dentro del padding de la propia nav: 12 px de holgura a la izquierda (anillo en x = 12, nav desde x = 0) y 12 px a la derecha antes de la barra. Vertical: `padding-block: $spacing-2xs` (4 px, igual a la extensión del anillo) para que el primer y el último ítem no se recorten al hacer scroll. Se conservan el color y el offset aprobados en el Lote A.

**4. Barra de scroll de la nav.**

- Parte sin decisión (corrige SN-2, defecto): barra oscura y fina con tokens existentes.
  - `scrollbar-width: thin`.
  - `scrollbar-color: color-mix(in srgb, $color-nav-muted 60%, transparent) transparent` → pulgar compuesto `#5F6B7F`, **3,31:1** sobre `$color-nav`; pista = fondo del sidebar.
  - `color-scheme: dark` en `aside.sidebar`, para que los navegadores sin `scrollbar-color` (p. ej. Safari) pinten barras oscuras nativas. Los colores del aside ya están fijados explícitamente, así que no cambian.
- Parte con decisión (`DECISIONS.md` n.º 26): reservar o no el hueco.

| Opción                                                             | Efecto                                                                                             | Riesgo                                                                                                                                                                                      |
| ------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A · `scrollbar-gutter: stable` en `.sidebar-nav` (**recomendada**) | Las píldoras miden siempre lo mismo, haya o no scroll; desplegar "Próximamente" no cambia el ancho | Con barras clásicas se pierden g px a la derecha también cuando no hay scroll (g con `thin` ≈ 8–11 px según navegador, `UNKNOWN` hasta medir). Con barras superpuestas (macOS, móvil) g = 0 |
| B · Sin reserva                                                    | Ancho completo cuando no hay scroll                                                                | Las píldoras se estrechan g px al aparecer la barra (salto al desplegar "Próximamente"); la holgura del anillo cae a 0 con scroll (hoy SN-7)                                                |
| C · Barra oculta (`scrollbar-width: none`) + indicador             | Retícula perfecta en todas las plataformas                                                         | Sin affordance de arrastre para ratón sin rueda; depende del indicador del punto 8. No recomendada como única vía                                                                           |

**5. Alineación óptica del símbolo.** El margen transparente desplaza la tinta respecto a la caja: PNG 15,1 % (6,02 px a 40 px) y SVG 17,5 % (`viewBox 0 0 80 80`, tinta x 14–69: 7 px a 40 px, 5,6 px a 32 px). Para que la tinta caiga en la columna de texto (x = 28): `padding-inline-start` de `.brand` = `$sidebar-gutter + $nav-item-padding-x − $brand-mark-ink-inset`, con `$brand-mark-ink-inset` como variable local documentada como propiedad del asset (6 px con el PNG, 7 px con el SVG de 40 px). La referencia **no** alinea el logo con los títulos (logo en x 41 frente a títulos en x 30 del PNG), así que alinear es una propuesta de retícula y no un requisito de la referencia → `REQUIRES_DECISION` (n.º 29; asset y tamaño en n.º 28).

**6. Altura del bloque de marca y horizonte del topbar.** Hoy el divisor está en y = 85,58 y la línea del topbar en y = 64. En la referencia **tampoco** coinciden (y 86 frente a y 73 del PNG). Por tanto es **preferencia, no requisito**. Si se decide alinear (n.º 31, opción B): `aside.sidebar` con `padding-top: 0`; `.brand` con `box-sizing: border-box`, `min-height: $topbar-height` (64), contenido centrado verticalmente y el borde inferior en y = 63–64, en la misma línea que el borde del topbar. Cabe el bloque de texto de dos líneas (40,58 px) con ≈ 11,7 px arriba y abajo. La extensión del divisor (ancho completo, con margen o desde la columna de texto) es la n.º 30.

**7. Ritmo vertical entre categorías.** Propuesta (`ESTIMATED`, conserva la jerarquía por proximidad: separación entre secciones = 2 × título→ítem = 4 × ítem↔ítem):

| Tramo                             | Hoy | Propuesto | Cómo                                                                    |
| --------------------------------- | --: | --------: | ----------------------------------------------------------------------- |
| Divisor → texto del primer título |  32 |        24 | `margin-top: 0` en los títulos (gap del aside 20 + padding 4 de la nav) |
| Título → primer ítem              |   8 |         8 | sin cambio (`margin-bottom` 4 + gap 4)                                  |
| Ítem ↔ ítem                       |   4 |         4 | sin cambio                                                              |
| Fin de sección → siguiente título |  24 |        16 | solo el gap de la nav (L134)                                            |
| Último ítem → toggle              |  20 |        16 | `margin-block: 0` en el toggle                                          |

Ahorro estimado: ≈ 48 px plegado (contenido de 706 a ≈ 658 px; sin scroll plegado desde ≈ 784 px de alto en vez de 832). No elimina el scroll a 768 px de alto: los ítems de 40 px son requisito (Playbook L70). Si D6 elimina los títulos de sección (n.º 2), el ahorro aumenta (≈ 15 px por título).

**8. Indicador de desplazamiento.** Cuando hay contenido oculto arriba o abajo, una banda de 12 px en el borde correspondiente de la nav. CSS sin JS con la técnica de "scroll shadows" (`background-attachment: local, scroll`): una capa de `$color-nav` que viaja con el contenido tapa la banda cuando el borde está alcanzado; la banda usa `color-mix(in srgb, $color-text-on-primary 10%, transparent)`, el mismo tratamiento que el divisor. Las píldoras pintan por encima de la banda (aceptable). Compatible con todos los navegadores actuales.

**9. Toggle "Mostrar/Ocultar próximos módulos".** `min-height: $control-min-height` (40), caja en x = 16 y texto en x = 28. Su existencia depende de D6 (n.º 2d).

**Partes que dependen de decisiones pendientes** (no implementar hasta decidir):

- Iconos en ítems (n.º 4): el texto pasaría de x = 28 a 28 + 20 (icono) + 12 (gap) = 60. La columna de títulos seguiría en 28, alineada con los iconos, como en la referencia (títulos ≈ iconos).
- Ítems, títulos y grupo "Próximamente" (D6, n.º 2): cambian el alto del contenido y, por tanto, cuándo aparece el scroll.
- Rail compacto (D5-b, n.º 1, opción B): el botón « de la nueva referencia es su disparador. Requiere iconos.
- Nombre del negocio (n.º 27), asset y tamaño del símbolo (n.º 28), alineación óptica (n.º 29), divisor (n.º 30), horizonte (n.º 31), hueco de la barra (n.º 26).

### Hallazgos del sidenav (SN)

**SN-1 · La nav necesita scroll en la mayoría de alturas de escritorio** — Prioridad **HIGH** · Causa **CONFIRMADA**

- Evidencia: plegado, scroll con alto de ventana < ≈ 832 px (1366×768, 1280×720, 1024×768, 1440×600); desplegado, en todos los casos medidos, también a 1440×900 (scrollHeight 706 / 957 frente a clientHeight 474–774). Capturas `sn-1366x768-collapsed.png`, `sn-1280x720-collapsed.png`, `sn-1440x900-expanded.png`.
- Causa: `admin-shell.scss` L131 (`overflow-y: auto`, correcto) con un contenido más alto que el hueco: L134 (gap 16), L142 (gap 4), L146 (margin del título), L156 (ítems de 40 px), L186–197 (toggle). No es un error en sí; el defecto es cómo se presenta (SN-2, SN-3).
- Afecta: `admin-shell.scss`, `admin-shell.html`; todas las rutas `/app/**`.
- Impacto: en portátiles de 768 px de alto los últimos ítems ("Usuarios", el toggle) quedan bajo el borde sin señal.
- Solución: ritmo compacto (Retícula, punto 7) + indicador (punto 8). El scroll a ≤ 768 px se acepta: los ítems de 40 px son requisito.
- Aceptación: criterio 21.
- Regresión: compactar el ritmo cambia la posición vertical de todos los ítems (afecta a capturas de referencia previas, no a la lógica).
- DECISIONS: D6 (n.º 2) cambia el volumen de contenido.

**SN-2 · La barra de scroll es la clásica clara sobre el chrome oscuro** — **HIGH** · **CONFIRMADA**

- Evidencia: pista `#FCFCFC` (17,4:1 frente a `#0F172A`) y pulgar `#8B8B8B` en x 233–247 (`zoom-1280-brand-divider-dpr1.png`, `zoom-1440-scrollbar-pill.png`); computado `scrollbar-color: auto`, `color-scheme: light`.
- Causa: ningún `scrollbar-*` ni `::-webkit-scrollbar` en `src/` (búsqueda sin resultados); `color-scheme: light` en `body`, `src/styles.scss` **L88** (la evidencia cita L87).
- Afecta: `admin-shell.scss` (`.sidebar`, `.sidebar-nav`).
- Impacto: una franja blanca de 15 px rompe el bloque oscuro; es el defecto más visible del sidebar.
- Solución: Retícula, punto 4, parte sin decisión (barra fina y oscura con `color-scheme: dark`).
- Aceptación: criterio 16.
- Regresión: `color-scheme: dark` cambia los colores por defecto del navegador para controles nativos dentro del aside (hoy solo el toggle, con colores explícitos). Verificar el toggle y el anillo.
- DECISIONS: n.º 26 (hueco).

**SN-3 · Con scroll, las píldoras se estrechan 15 px y la barra sobresale 4 px del divisor** — **HIGH** · **CONFIRMADA**

- Evidencia: borde derecho de las píldoras de 244 a 229; barra en 233–248 frente al divisor que acaba en 244 (`zoom-1280-brand-divider-dpr1.png`).
- Causa: `admin-shell.scss` **L135** (`margin: 0 (-$spacing-2xs)`) y **L136** (`padding: $spacing-2xs`) (la evidencia cita L136–137): la caja exterior de la nav va de 12 a 248 y la barra se pinta dentro de ella; el divisor pertenece a otro contenedor (`.brand`, L102) con caja 16–244.
- Afecta: `admin-shell.scss`.
- Impacto: el borde derecho del sidebar no tiene una línea limpia; la píldora activa cambia de ancho al desplegar "Próximamente".
- Solución: Retícula, puntos 2–4 (nav a ancho completo con padding propio, sin margen negativo) + n.º 26 (hueco estable) + n.º 30 (divisor a ancho completo, que deja de compararse con el borde de las píldoras).
- Aceptación: criterios 17 y 18.
- Regresión: con n.º 26 = A, las píldoras pierden g px también sin scroll en plataformas con barras clásicas.
- DECISIONS: n.º 26, n.º 30.

**SN-4 · El margen negativo no desalinea nada visible salvo la barra y el anillo** — **LOW** · **CONFIRMADA** (observación)

- Evidencia: cajas de contenido de `.brand` y de los ítems en 16–244; exterior de la nav en 12–248.
- Causa: L135–136. Es la causa estructural de SN-3 y SN-7.
- Solución y aceptación: se resuelve con la Retícula, punto 3 (criterio 15: margen horizontal de la nav = 0).
- DECISIONS: ninguna.

**SN-5 · Las líneas verticales no coinciden y el toggle mide 35,39 px** — **MEDIUM** (toggle < 40 px: **HIGH**) · **CONFIRMADA**

- Evidencia: píldoras y divisor en 16; caja del símbolo en 24 y su tinta en ≈ 30; texto en 28; caja del toggle en 24 y su texto en 37; wordmark en 76; toggle de 35,39 px de alto (tabla 1.1 de la evidencia; `sn-1440x900-collapsed.png`).
- Causa: L101 (padding de `.brand`), L105–108 (símbolo 40×40), **L146** (margin del título; la evidencia cita L147), **L157** (padding del ítem; la evidencia cita L158), L187 (margin del toggle), L195 (padding del toggle, sin `min-height`); `admin-shell.html` L28–33 (PNG con margen transparente).
- Afecta: `admin-shell.scss`, `admin-shell.html`.
- Impacto: lectura desordenada del borde izquierdo; el toggle incumple el objetivo de 40 px (Playbook L70).
- Solución: Retícula, puntos 1, 2 y 9 (sin decisión) y punto 5 (n.º 29).
- Aceptación: criterios 15 y 20 (y 22 para la marca).
- Regresión: cambiar margin por padding en los títulos no altera la semántica; verificar que `.nav-section-title` sigue sin ser enfocable.
- DECISIONS: n.º 28, n.º 29.

**SN-6 · La marca no coincide con la spec (PNG, 40 px, nombre del negocio bajo el wordmark)** — **MEDIUM** · **CONFIRMADA** (discrepancia spec ↔ código, mantenida a propósito en el Lote A)

- Evidencia: bloque de 65,58 px; `zoom-1440-brand-divider.png`. La nueva referencia muestra el nombre bajo el wordmark, igual que el código.
- Causa: `admin-shell.html` L29 (`konti-symbol-on-dark.png`), L30–31 (40×40), L36 (`<small>{{ auth.business()?.name }}</small>`); `admin-shell.scss` L106–107.
- Afecta: `admin-shell.html/scss`; `public/brand/konti-symbol-on-dark.svg` (asset existente, preferente según ASSETS.md L39).
- Impacto: bajo para el usuario; impide cerrar el punto 6 del Lote A tal como estaba escrito.
- Solución: decidir n.º 27 (posición del nombre) y n.º 28 (asset y tamaño). Recomendado: nombre bajo el wordmark y SVG de 40 px.
- Aceptación: criterio 22.
- Regresión: el SVG tiene un margen transparente distinto del PNG (7 frente a 6 px a 40 px): ajustar `$brand-mark-ink-inset`.
- DECISIONS: n.º 27 (sustituye a la n.º 11), n.º 28.

**SN-7 · El anillo de foco no se recorta, pero sin holgura** — **LOW** · **CONFIRMADA** (observación de riesgo)

- Evidencia: anillo en x 12–13 (borde de la nav) y hasta x 232 con la barra empezando en 233 (`zoom-1280-states.png`).
- Causa: L22–23 (2 px + 2 px), L31–34 (mixin), L181–184; reserva de 4 px exactos por L135–136.
- Impacto: cualquier cambio de padding u offset recortaría el anillo.
- Solución: Retícula, punto 3 (12 px de holgura lateral).
- Aceptación: criterio 19.
- DECISIONS: ninguna.

**SN-8 · Sin indicador de contenido desplazado con poca altura** — **MEDIUM** · **CONFIRMADA** (ausencia)

- Evidencia: a 1440×600 la marca queda fija, solo se desplaza la nav y nada indica el corte bajo el divisor (`sn-1440x600-expanded-navscrolled-doc400.png`). El sticky funciona.
- Causa: L82–94 (sticky, 100dvh, columna flex), L97–98 (`.brand` sin encoger), L129–131; no hay tratamiento de bordes de scroll.
- Impacto: el usuario no sabe que hay más ítems arriba o abajo.
- Solución: Retícula, punto 8.
- Aceptación: criterio 21.
- Regresión: las bandas no deben tapar el anillo de foco (quedan por debajo de los ítems en el orden de pintado).
- DECISIONS: n.º 26 (si se elige C, el indicador pasa a ser obligatorio).

### Hallazgos del shell global (SH)

**SH-1 · Topbar y contenido no comparten líneas verticales** — **HIGH** · **CONFIRMADA**

- Evidencia: el contenido del topbar empieza y termina 8 px por fuera del de `.content` desde 640 px (1440: 284/1401 frente a 292/1393) y 16 px a 390 (16/359 frente a 32/343). Capturas `sn-1440x900-collapsed.png`, `sh-cl-768x1024.png`, `sh-cl-390x844.png`.
- Causa: `admin-shell.scss` L214 (`padding: 0 $spacing-xl`, 24) frente a L76 (`padding: $spacing-xl $spacing-2xl $spacing-3xl`, 32 laterales) y L319 (16 en el topbar < 640). **El origen es la propia spec**: la tabla Spacing pedía 24 px en el topbar y 32 en el contenido (corregida en esta actualización).
- Afecta: `admin-shell.scss`; todas las rutas `/app/**`.
- Impacto: "Salir" y el CTA de cada página no caen en la misma vertical; el borde izquierdo del H1 no coincide con el botón "Menú".
- Solución: una variable local `$shell-gutter` por umbral (32 ≥ 1024, 24 en 640–1023, 16 < 640) aplicada al `padding-inline` del topbar y del contenido. Mientras `MOBILE_MQ` siga en 900, los umbrales de padding se aplican con 640 / 1024 (son independientes del drawer). Con D10 decidido, el contenido del topbar debe compartir el mismo contenedor de ancho máximo que el contenido (n.º 5).
- Aceptación: criterio 23.
- Regresión: desplaza 8 px hacia dentro los controles del topbar en escritorio.
- DECISIONS: D10 (n.º 5).

**SH-2 · A 390 px el contenido mantiene 32 px laterales** — **HIGH** · **CONFIRMADA** (incumple la spec)

- Evidencia: padding 24/32/40/32 a 390; ancho útil 311 de 375 px (`sh-cl-390x844.png`).
- Causa: L75–78 sin media query; el bloque `@media (max-width: $bp-compact-max)` (L317–325) solo ajusta `.topbar` y `.user-role`.
- Afecta: `admin-shell.scss`; todas las pantallas en móvil.
- Impacto: se pierden 32 px útiles en móvil (tablas, formularios, filtros apilados).
- Solución: la de SH-1 (16 px < 640; 24 px en 640–1023).
- Aceptación: criterio 24.
- Regresión: verificar en 390 que ninguna página dependía del padding de 32 (p. ej. elementos con márgenes negativos).
- DECISIONS: ninguna (requisito ya especificado).

**SH-3 · Divisor de marca y línea del topbar no comparten horizonte** — **LOW** · **CONFIRMADA** (preferencia)

- Evidencia: y 85,58 frente a 64 (Δ 21,58); en la referencia, y 86 frente a 73 del PNG (Δ ≈ 9 px CSS, `ESTIMATED`). Capturas `zoom-1440-brand-topbar-horizon.png`, `ref-zoom-brand-divider-horizon.png`.
- Causa: L20 y L213 (topbar de 64) frente a L91 (padding superior 20 del aside) + L101 + bloque de texto de 40,58.
- Impacto: estético; ninguna fuente lo exige.
- Solución: Retícula, punto 6, si se decide n.º 31 = B.
- Aceptación: criterio 22.
- DECISIONS: n.º 31.

**SH-4 · Salto horizontal de 15 px al cambiar la altura del contenido** — **MEDIUM** · **CONFIRMADA**

- Evidencia: al pasar a la página 2 de Clientes (o en los estados vacío y error) desaparece la barra del documento: CTA 1393 → 1408 y "Salir" 1401 → 1416 (`sn-1440x900-collapsed.png` frente a `cl-1440-page2-hover-inactive.png`).
- Causa: el documento es el contenedor de scroll (`html`, `src/styles.scss` L15) sin `scrollbar-gutter` (búsqueda sin resultados en `src/`).
- Afecta: todas las rutas `/app/**`; si se aplica a `html` sin acotar, también Login.
- Impacto: el topbar y el contenido "saltan" al paginar o filtrar.
- Solución: `scrollbar-gutter: stable` en el elemento raíz **solo cuando el shell está montado** (p. ej. `html:has(app-admin-shell)`; selector del componente en `admin-shell.ts` L50). Alcance en `DECISIONS.md` n.º 32 e IT-6.
- Aceptación: criterio 25.
- Regresión: con barras clásicas, se reservan 15 px también en páginas cortas. Aplicado a `html` sin acotar, aparecería una franja de 15 px en el Login (hero a sangre). `body.nav-drawer-open { overflow: hidden }` (`styles.scss` L97–99) deja de provocar salto al abrir el drawer (mejora). `:has()` requiere Firefox ≥ 121; sin soporte, el comportamiento queda como hoy.
- DECISIONS: n.º 32, IT-6.

**SH-5 · Topbar conforme; contenido sin ancho máximo** — **MEDIUM** (pendiente de D10) · **CONFIRMADA** (observación)

- Evidencia: topbar de 64 px, sticky, "Salir" 64×43 y "Menú" 72×43; `.content` con `max-width: none`: 1101 px útiles a 1440 y 1581 px a 1920 (`sh-cl-1920x1080.png`).
- Causa: L77 (`max-width: none`); L206–217.
- Solución: la de D10 (n.º 5), sin cambios en el Lote C.
- DECISIONS: D10 (n.º 5).

### Plan ordenado de implementación futura (Lote C del shell)

Coherente con la prioridad del usuario (2026-10-12): primero tokens y componentes globales (`DECISIONS.md` → "Plan de fase: normalización de tokens y componentes globales"). El Lote C solo toca `admin-shell.*` y usa tokens existentes, así que puede ir en paralelo a esa fase. La excepción es C2-6 (`scrollbar-gutter` del documento), que es global y va con la fase F1.

**C1 · Sin decisiones pendientes**

1. `$shell-gutter` por umbral en topbar y contenido (SH-1, SH-2).
2. Retícula del sidenav: aside sin padding horizontal, padding en cada región, sin margen negativo en la nav, títulos con padding en lugar de margin (SN-3, SN-4, SN-5, SN-7).
3. Barra de scroll fina y oscura con `color-scheme: dark` (SN-2).
4. Toggle de 40 px alineado a la retícula (SN-5).
5. Ritmo vertical compacto (SN-1).
6. Indicador de desplazamiento CSS (SN-8).
7. Re-verificar los criterios 1–14 del Lote A (sticky, drawer, foco).

**C2 · Tras decidir n.º 26–32**

1. Hueco de la barra de la nav (n.º 26).
2. Posición del nombre del negocio (n.º 27).
3. Asset y tamaño del símbolo (n.º 28).
4. Alineación óptica de la marca (n.º 29).
5. Extensión del divisor (n.º 30) y horizonte con el topbar (n.º 31).
6. `scrollbar-gutter` del documento (n.º 32), coordinado con F1.

**C3 · Bloqueado por decisiones anteriores**

- Umbral del drawer o rail compacto (n.º 1; el botón « de la nueva referencia pertenece a la opción B).
- Navegación (n.º 2–3).
- Iconos (n.º 4).
- Ancho máximo y alineación del topbar con él (n.º 5).
- Etiquetas de rol, avatar y menú de usuario (n.º 9–10).

## Capacidades futuras y puntos de integración

Añadido el 2026-10-12 (fase integral). Reserva el lugar de cuatro capacidades que **no existen** y fija qué falta para construirlas. Estado del shell al escribir esta sección (árbol de trabajo, observado): lista principal plana con iconos Material Symbols y grupo plegable "Próximamente" (`navigation.config.ts`, `navigation.types.ts`); topbar con toggle de menú (solo con drawer), `fleet-user-identity` (avatar con iniciales, nombre y rol legible) y "Salir" (`admin-shell.html`); nombre del negocio bajo el wordmark (n.º 27 = A). Decisiones vigentes en `DECISIONS.md` → "Resoluciones 2026-10-12 (fase integral)".

### Regla común: ningún control inoperante

Hasta que cada capacidad tenga contrato, repositorio (abstracto + token + mock o Http) y datos, **no se renderiza** nada de ella: ni campo de búsqueda decorativo, ni campana, ni contador (tampoco "0"), ni chevron o botón de selector sin menú, ni enlace o ítem "Configuración", ni versiones deshabilitadas o con tooltip "Próximamente". `KNOWN` (instrucción del usuario; criterio de aceptación 10). La capacidad aparece completa (con sus estados) o no aparece.

### Mapa de zonas reservadas

```text
┌ SIDEBAR ─────────────┬ TOPBAR ────────────────────────────────────────────────┐
│ símbolo + KONTI      │ [Menú]* [Búsqueda global ······]   [Campana]? [Avatar  │
│ negocio/sede ◄─ (3)  │          ▲ (1)                      ▲ (2b)   Nombre·Rol│
│──────────────────────│                                              Salir]    │
│ Inicio … Usuarios    ├────────────────────────────────────────────────────────┤
│ Portal particular    │ MAIN                                                   │
│ Portal empresa       │                                                        │
│ Configuración ◄─ (4) │                                                        │
│ ▸ Próximamente       │                                                        │
│   Notificaciones (2a)│                                                        │
└──────────────────────┴────────────────────────────────────────────────────────┘
* solo con drawer (< 900 px, n.º 1 abierto)   ? ubicación REQUIRES_DECISION
```

| #   | Capacidad                                                                   | Zona del shell                                                                                                                                                                                                                                                                                                                                                                                  | Contrato / repositorio / datos que faltan                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | Estados requeridos cuando exista                                                                                                                                                                                                                                                                                                                                                                                                                   | Estado                                    |
| --- | --------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| 1   | **Búsqueda global** ("Buscar vehículo, cliente, orden…", ambas referencias) | Topbar, zona izquierda, tras el toggle de menú; ancho flexible con máximo `ESTIMATED` ≈ 480 px. < 640 px: botón de icono `search` (Material Symbols) que abre un panel de búsqueda a ancho completo bajo el topbar                                                                                                                                                                              | No hay contrato de búsqueda transversal en `docs/api-contracts/` (`README.md` L13-37) ni repositorio. Existen búsquedas **por entidad**: clientes `search` (`02-customers.md` L5; `CustomerRepository.list`), órdenes `search` (`06-service-orders.md` L5), vehículos `plate` (`VehicleRepository.list`, `vehicle.repository.ts` L5) y la paginación estándar `search` (`00-architecture.md` L23). Falta: endpoint o `SearchRepository` (federado o dedicado) con resultados tipados por entidad, filtrado por permisos (`nav.*`) y por `businessId`; decisión de ranking y de número de resultados por grupo (`UNKNOWN`). Federar los `list({ search })` existentes desde la UI es `INFERRED` posible, pero sin contrato de resultados ni de rendimiento: no recomendado | Vacío (sin texto: no se muestran resultados ni historial `NOT_DEFINED`) · escribiendo (debounce, precedente 300 ms de Clientes) · cargando (indicador en el campo, `aria-busy`) · resultados agrupados por entidad con su icono y etiqueta · sin resultados ("Sin resultados para «…»") · error con reintento · grupos sin permiso ocultos. Patrón ARIA combobox + listbox; Escape cierra; Enter abre el resultado; atajo de teclado `NOT_DEFINED` | `BLOCKED`                                 |
| 2   | **Notificaciones** (campana / contador)                                     | (2a) Contador junto al ítem "Notificaciones" del sidebar (referencia del manual; colores ya especificados: fondo `$color-accent`, número `$color-ink`, 8,06:1, círculo de 20 px `ESTIMATED`) o (2b) campana en el topbar, a la izquierda de la identidad del usuario (`KONTI Fleet Client Dashboard.png`, campana con punto). Las dos referencias discrepan → `REQUIRES_DECISION` cuando exista | Modelo `AppNotification` existe (`notification.model.ts` L4-19) pero **no hay** `NotificationRepository`, token ni mock (`repositories.tokens.ts` L12-28; `provide-data-access.ts`). Contrato MVP2 stub: `GET /businesses/{businessId}/notifications` y `POST …/{id}/read` (`12-notifications.md` L9-10), sin filtro de no leídas ni endpoint de recuento (`UNKNOWN`); mecanismo de actualización (polling, push) `UNKNOWN`. La ruta `/app/notifications` es placeholder (`app.routes.ts` L118-129) y el ítem vive en "Próximamente" (n.º 2, desviación 2d): con el grupo plegado, un contador en el sidebar quedaría oculto → cuando exista la bandeja, el ítem pasa al grupo `primary`                                                                                  | Sin no leídas: sin badge (nunca "0") · 1–99: número · > 99: "99+" (`ESTIMATED`) · cargando o error: sin badge, sin mensaje (no bloquea el shell) · texto accesible "N notificaciones sin leer" (no solo el número) · cambios anunciados con `aria-live="polite"` solo al aumentar · campana: botón ≥ 40 × 40 con `aria-label` que incluye el recuento y panel con la lista (accionable, manual §32 L664-674)                                       | `BLOCKED` · ubicación `REQUIRES_DECISION` |
| 3   | **Selector de negocio / sede**                                              | Sidebar, bajo el wordmark, en el mismo sitio donde hoy está el nombre del negocio (n.º 27 = A). Con un solo negocio/sede sigue siendo texto estático; con ≥ 2, el mismo bloque pasa a botón (nombre + chevron) que abre un menú/listbox. En el drawer, igual                                                                                                                                    | Negocio: el contrato prevé `businessIds[]` en el JWT (`00-architecture.md` L19), `X-Business-Id` (`api-contracts/README.md` L9) y "uno o más negocios (MVP1: un negocio activo por sesión)" (`01-auth.md` L50); `LoginRequest.businessId?` existe (`auth.model.ts` L50-54). Falta: endpoint que liste los negocios del usuario, cambio de negocio (¿nuevo login/refresh con `businessId`?, `UNKNOWN`), sesión con lista de negocios (`AuthSession` solo tiene `business`, `auth.model.ts` L43-48) y mock con más de un negocio. Sede: no existe entidad, modelo, contrato ni repositorio (`docs/domain-model.md` L16-31; ver `SETTINGS_SPEC.md` → "DESIGN CONFLICT — Sedes"); se desconoce si las sedes acotan los datos operativos (`UNKNOWN`)                           | Un elemento: texto estático, sin chevron · varios: botón con `aria-haspopup` y `aria-expanded`, opción actual con `aria-current`/marcada · cambiando: indicador en el bloque y navegación bloqueada · tras cambiar: se invalidan los datos cargados y se navega a la ruta de aterrizaje del rol · error: se mantiene el negocio anterior + toast de error · sin logo: iniciales o solo texto (n.º 27)                                              | `BLOCKED`                                 |
| 4   | **Configuración**                                                           | Sidebar: **última entrada del grupo `primary`** (tras "Portal empresa"), icono `settings`, permiso nuevo `NavSettings`. No va en un menú de usuario (n.º 10 = salida A, sin menú) ni en el topbar                                                                                                                                                                                               | Ninguna subsección tiene contrato + repositorio completos: Usuarios (lectura sí, ya es ítem propio por n.º 2), Roles, Sedes y Configuración general `BLOCKED`. Detalle, regla de activación y checklist en `design-system/screens/settings/SETTINGS_SPEC.md`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | Los de `SETTINGS_SPEC.md` (navegación secundaria solo con ≥ 2 subsecciones; guardado explícito; solo lectura sin permiso de escritura)                                                                                                                                                                                                                                                                                                             | `BLOCKED` (n.º 3 = A: no se muestra)      |

### Orden de foco cuando existan

Skip link → toggle de menú (si hay drawer) → **búsqueda** → **campana** (si 2b) → identidad/"Salir" → sidebar (marca, **selector**, ítems, **Configuración**) → main. Hoy el `aside` precede al topbar en el DOM; si se añade búsqueda, verificar que el orden de tabulación siga el visual en escritorio. `INFERRED`.

### Efectos en los criterios de aceptación

El criterio 10 ("No existen en el DOM: campo de búsqueda, campana, contador de notificaciones, selector de sede, tagline") sigue vigente y se amplía: tampoco existe un enlace a `/app/settings` ni un ítem "Configuración". Cada capacidad, al implementarse, sustituye su parte del criterio 10 por sus propios criterios de estados.

## Unknowns / Decisions Required

Todas registradas con opciones y recomendación en `design-system/screens/DECISIONS.md` (sección "Bloqueos y decisiones pendientes para el humano"). Resumen de las que afectan al shell:

1. D5-b — Umbral de drawer y existencia de rail compacto (640–1023). `REQUIRES_DECISION`.
2. D6 — Ítems, orden, etiquetas y agrupación de navegación ("Servicios", Órdenes, Plan, Usuarios, portales, placeholders, títulos de sección). `REQUIRES_DECISION`.
3. Configuración: no hay ruta. `BLOCKED`.
4. Set de iconos. `REQUIRES_DECISION` + `MISSING_ASSET`.
5. D10 — Valor y alineación del ancho máximo (propuesta 1440 px centrado). `REQUIRES_DECISION`.
6. Etiquetas legibles de rol para el topbar. `REQUIRES_DECISION`.
7. Avatar (iniciales u omitir) y logout (botón visible o menú). `REQUIRES_DECISION` (baja).
8. Posición del nombre del negocio (bajo el wordmark o al pie) y fallback sin `logoUrl`. `REQUIRES_DECISION` (`DECISIONS.md` n.º 27, que sustituye a la n.º 11 con la evidencia de la nueva referencia).
9. Contador de notificaciones, búsqueda global, selector de negocio/sede. `BLOCKED` (sin funcionalidad). Nota: el contrato backend prevé `businessIds[]` en el JWT (`docs/api-contracts/00-architecture.md` L19), pero la sesión de front solo tiene `business` (`auth.model.ts` L43-48; `auth.service.ts` L19) y el mock un único negocio (`mock-db.ts` L24-31). No hay modelo de sede/sucursal en `data-access`.
10. Auditoría 2026-10-12 (`DECISIONS.md` n.º 26 y 28–32): hueco de la barra de la nav; asset y tamaño del símbolo; alineación óptica de la marca; extensión del divisor; horizonte marca/topbar; alcance de `scrollbar-gutter` en el documento. `REQUIRES_DECISION` (ninguna bloquea el Lote C1).

## Gaps / Risks

- `MOBILE_MQ` (TS) y `@media` (SCSS) deben moverse juntos; hoy 900 px en 8 archivos (`admin-shell.ts` L23, `admin-shell.scss` L174, `styles.scss` L359, `fleet-page-header.ts` L53, `fleet-form-layout.scss` L42, `order-wizard.page.scss` L91, `dashboard.page.scss` L23, `features/auth/styles/_login-shared.scss` L8). Cambiar solo el shell crea un rango 900–1023 incoherente.
- Sticky + `body.nav-drawer-open { overflow: hidden }`: comprobar que no hay salto de layout por la barra de scroll (riesgo MEDIUM en escritorio Windows).
- `MatSidenav` cambiaría el elemento de scroll; si se elige, las páginas que usen `window.scrollY` se ven afectadas (UNKNOWN; no se auditó cada página).
- `inert` es Baseline (navegadores actuales); sin polyfill en navegadores antiguos (UNKNOWN qué soporte exige el producto).
- La referencia es una pieza generada; los colores muestreados no son autoridad (D1 manda).
- Quitar el nombre del negocio de la cabecera del sidebar sin colocarlo en el pie eliminaría contexto multiempresa → hacer ambos cambios juntos (solo si n.º 27 = B).
- Barras de scroll según plataforma (auditoría 2026-10-12): todo se midió con barras clásicas de Chromium en Linux (15 px). En macOS y móviles (barras superpuestas) SN-1…SN-3 y SH-4 pueden no verse; el ancho de `scrollbar-width: thin` varía entre navegadores (`UNKNOWN`, ≈ 8–11 px). Safari no aplica `scrollbar-color`; por eso se añade `color-scheme: dark` al aside. HIPÓTESIS pendiente de verificar en Firefox, Safari y Windows.
- `scrollbar-gutter: stable` en el documento sin acotar al shell dejaría una franja de 15 px en el Login (n.º 32).
- Compactar el ritmo del sidenav y quitar el margen negativo cambian la posición de todos los ítems: cualquier captura de referencia del Lote A deja de ser comparable píxel a píxel.
- El estado de drawer abierto (768 y 390), su anillo y su trampa de foco no se re-midieron en la auditoría 2026-10-12: el Lote C debe re-verificarlos (criterio 26).
- Material Icons (relleno) está cargado globalmente y lo usa al menos `fleet-table` (`<mat-icon>more_vert</mat-icon>`, `fleet-table.html` L48); quitarlo rompería iconos existentes (fuera de alcance).
- `CUSTOMERS_SPEC.md` remite a esta spec varios cambios globales de componentes shared: `MatPaginatorIntl` en español y `LOCALE_ID`, cabeceras de `fleet-table` sin mayúsculas (D12), H1 de `fleet-page-header` (D4), colapso de `fleet-form-layout` (D5), targets de 40 px en filtros y acciones de fila, y borde de controles / texto de error (D3). **No forman parte del shell ni del Lote A.** Su propuesta, estado y pantallas afectadas están en `DECISIONS.md` → "Impactos transversales" (IT-1 a IT-11) y en D3, D4 y D5. El shell solo comparte con ellos el umbral de D5-b (los 8 archivos con 900 px se mueven juntos).

## Implementation Constraints

- Design-only: no tocar `AuthService`, guards, `PermissionService`, `role-permissions.map.ts`, repositorios ni contratos.
- `NAVIGATION_CONFIG` solo puede cambiar en etiquetas/orden/sección cuando D6 esté decidido; nunca añadir rutas inexistentes. Regla `.cursor/rules/navegacion-permisos.mdc`: no hardcodear menús en el shell.
- Tokens SCSS (`@use 'styles/…' as *`); sin hex ni rem/px sueltos salvo dimensiones de layout (260 px, 280 px) como variables locales.
- No crear tokens en `src/styles/*` sin aprobación (propuestas en DECISIONS.md D3/D5).
- No añadir dependencias npm. Si se aprueba _Material Symbols Outlined_, es una `<link>` en `index.html` (cambio que requiere la aprobación de la decisión de iconos).
- UI en español; capitalización normal (D12).
- JSDoc de archivo en español en archivos modificados sustancialmente (regla `documentacion-codigo`).

## Criterios de aceptación verificables (para el Visual Auditor)

Medibles con DevTools / `getBoundingClientRect` / `getComputedStyle`:

1. A 1440×900 y 1920×1080, `aside#app-nav`: `width` = 260 px; tras `window.scrollTo(0, 700)` en `/app/plan`, `aside.getBoundingClientRect().top === 0` y `header.topbar.getBoundingClientRect().top === 0`.
2. A 1440 y a 390 px, `header.topbar` `offsetHeight` = 64 px (± 1) y una sola línea de contenido.
3. A 390 px: `document.documentElement.scrollWidth === document.documentElement.clientWidth` en `/app/customers`, `/app/orders`, `/app/vehicles`.
4. Con drawer cerrado (< umbral): `aside#app-nav` tiene atributo `inert`; pulsando Tab desde el skip link, el siguiente foco es el toggle de menú; ningún `a` del sidebar es `document.activeElement` en un ciclo completo de Tab.
5. Al abrir el drawer: `document.activeElement` está dentro de `#app-nav`; Tab/Shift+Tab no salen del drawer; Escape cierra y `document.activeElement` es el toggle; clic en backdrop, idem.
6. Navegar desde el drawer: se cierra y `document.activeElement.id === 'main-content'`.
7. Cada ítem de navegación: `offsetHeight ≥ 40`; `font-size` computado 14 px; `font-family` empieza por Inter; `border-radius` 8 px.
8. Ítem activo: `background-color` = `rgb(15, 91, 91)`; `color` = `rgb(255, 255, 255)`; `aria-current="page"`; `box-shadow` = `none`.
9. Foco por teclado en un ítem: `outline` 2 px `rgb(25, 195, 177)`; en botones del topbar: 2 px `rgb(15, 91, 91)`. Clic con ratón no muestra anillo.
10. No existen en el DOM: campo de búsqueda, campana, contador de notificaciones, selector de sede, tagline del topbar.
11. Títulos de sección (si existen): `text-transform` computado `none`.
12. Con D10 aprobado (p. ej. 1440 px): a 1920 px, el contenedor de contenido mide 1440 px de ancho de contenido.
13. Contraste: rol del topbar ≥ 4,5:1 (sin `opacity`); texto de ítems ≥ 4,5:1; anillos ≥ 3:1 respecto al fondo adyacente.
14. `prefers-reduced-motion: reduce`: el drawer abre sin transición (`transition-duration` 0 s).

Lote C (auditoría 2026-10-12). Medir a 1440×900, 1366×768, 1280×720 y 1440×600, con "Próximamente" plegado y desplegado, salvo indicación:

15. Retícula: `getComputedStyle(.sidebar-nav)` `margin-left` y `margin-right` = 0; caja de la nav de x = 0 a x = 260; borde izquierdo de cada píldora y del toggle en x = 16 (± 0,5); inicio de texto (`Range.getBoundingClientRect`) de títulos, ítems y toggle en x = 28 (± 0,5).
16. Barra de la nav: computado `scrollbar-width: thin` y pulgar `rgba(148, 163, 184, 0.6)` sobre pista transparente; `color-scheme` del aside `dark`. En una captura a 1280×720 (DPR 1) ningún píxel de las columnas de la barra es más claro que `#94A3B8` (desaparece la pista `#FCFCFC`).
17. Con n.º 26 = A: el borde derecho de la píldora activa es idéntico con el grupo plegado y desplegado a 1440×900 (Δ = 0).
18. Ningún píxel del sidebar se pinta más allá de x = 260; la barra de scroll queda a la derecha del borde de las píldoras, sin solaparse.
19. Anillo de foco forzado en el primer y el último ítem, con la nav desplazada al principio y al final: visible completo (4 lados), con ≥ 8 px de holgura lateral respecto al borde de la nav y a la barra.
20. Toggle "Mostrar/Ocultar próximos módulos": `offsetHeight` ≥ 40; caja en x = 16; texto en x = 28.
21. Ritmo vertical (± 1 px): divisor → texto del primer título 24; título → primer ítem 8; ítem ↔ ítem 4; fin de sección → siguiente título 16. Indicador: a 1440×600 con la nav desplazada a la mitad hay banda visible arriba y abajo; con `scrollTop = 0` no hay banda arriba; al final no hay banda abajo.
22. Según decisiones: n.º 29 = A → tinta del símbolo (análisis de píxeles) empieza en x = 28 (± 1); n.º 30 = A → divisor de x = 0 a 260; n.º 31 = B → divisor en la misma fila de píxeles que el borde inferior del topbar (y 63–64); n.º 27 y n.º 28 → posición del nombre y asset (`src` termina en `.svg` si n.º 28 = A).
23. Alineación topbar/contenido a 1440, 1024, 768 y 390: borde izquierdo del primer control del topbar ("Menú") o, sin él, del bloque de usuario = borde izquierdo de la caja de contenido de `.content`; borde derecho de "Salir" = borde derecho de la caja de contenido (Δ = 0).
24. Padding lateral de `.content`: 32 px a ≥ 1024, 24 px a 768, 16 px a 390. Ídem en el topbar.
25. A 1440×900 en `/app/customers`: la x derecha del CTA y de "Salir" es la misma en la página 1 (con barra del documento) y en la página 2 (sin barra). En `/auth/login` no aparece una franja de 15 px a la derecha (si n.º 32 = A).
26. Regresión: los criterios 1–14 siguen pasando, incluido el drawer abierto a 768 y 390 (trampa de foco, retorno de foco, anillo).

## Handoff to Frontend Developer

```text
HANDOFF

Task:
Implementar el layout global autenticado (AdminShell) según esta spec, en el
alcance parcial autorizado por el Gate 1 (Lote A). El Lote B espera decisiones.

Specification:
design-system/screens/app-shell/APP_SHELL_SPEC.md
Decisiones/conflictos: design-system/screens/DECISIONS.md

Approved visual (composición, no pixel-perfect):
design-system/assets/KONTI_manual_marca_visual.png (cuadrante dashboard)
(NO "KONTI_ Vehículos Siempre Contigo.png": es el mockup de Login)

Files to inspect:
src/app/core/layout/admin-shell.{html,scss,ts}
src/app/core/navigation/navigation.config.ts, routes.ts
src/app/core/permissions/permission.service.ts
src/styles.scss, src/styles/_*.scss, src/index.html

Files expected to change (Lote A):
src/app/core/layout/admin-shell.html
src/app/core/layout/admin-shell.scss
src/app/core/layout/admin-shell.ts

Files that must not change:
AuthService, guards, permissions.ts, role-permissions.map.ts, permission.service.ts,
data-access/**, docs/**, design-system/** (excepto specs), src/styles/_*.scss (tokens),
NAVIGATION_CONFIG / app.routes.ts (hasta D6), index.html (hasta decisión de iconos)

LOTE A (sin decisiones pendientes):
1. Sidebar sticky (100dvh) con nav scrollable; topbar sticky ($z-sticky).
2. Drawer: inert + aria-hidden al cerrar; role=dialog/aria-modal al abrir;
   focus trap (CDK a11y); foco al primer ítem al abrir; retorno al toggle con
   Escape/backdrop; foco a #main-content tras navegar; reduced-motion.
3. :focus-visible: accent sobre oscuro, primary sobre claro (2 px, offset 2 px);
   skip link con anillo.
4. Ítem activo según ref: fondo $color-nav-active, texto blanco 600, sin barra inset.
5. Ítems: min-height 40 px, Inter 14 px ($font-size-sm), radius $radius-md.
6. Marca: símbolo on-dark (SVG) 32 px + "KONTI" Manrope; quitar business name
   de la cabecera SOLO junto con el bloque de negocio en el pie (texto estático,
   sin chevron, sin imagen hasta decisión).
7. Topbar: quitar tagline; fondo $color-canvas + borde $color-border; 64 px;
   rol sin opacity; < 640 ocultar rol y truncar nombre.
8. Sustituir literales rem por tokens $spacing-* / $font-size-*.
9. D12: títulos de sección (mientras existan) sin uppercase ni tracking.
10. Mantener MOBILE_MQ = 900 px hasta D5-b.

LOTE B (bloqueado): breakpoint de drawer (D5-b), ítems/orden/etiquetas/secciones
(D6), Configuración (BLOCKED), iconos, contador (BLOCKED), max-width (D10),
etiquetas de rol, avatar/menú de usuario, fallback de logo de negocio.

Required tokens:
$color-nav, $color-nav-muted, $color-nav-hover, $color-nav-active, $color-accent,
$color-ink, $color-primary, $color-canvas, $color-surface-dark, $color-border,
$color-text-primary, $color-text-secondary, $color-text-on-primary, $color-scrim,
$font-family-sans, $font-family-brand, $font-size-xs/sm/lg, $font-weight-*,
$line-height-tight, $spacing-2xs…$spacing-5xl, $radius-md, $motion-fast,
$motion-slow, $easing-standard, $z-sticky, $z-overlay, $z-drawer, $z-toast

Required assets:
/brand/konti-symbol-on-dark.svg (o .png existente)

Measurements:
KNOWN: estructura, presencia/ausencia de elementos, tokens, ≥40 px, permisos.
ESTIMATED: 64 px topbar, 32 px símbolo, paddings, 14 px ítems, 1440 max-width.
No tratar ESTIMATED como exacto si el auditor justifica otra lectura de la ref.

Critical fidelity:
Sidebar oscuro sticky + activo petrol; topbar sticky 1 línea; drawer accesible;
sin elementos sin funcionalidad; sin scroll horizontal a 390 px.

Open decisions:
Ver DECISIONS.md → "Bloqueos y decisiones pendientes para el humano".

Ready for implementation:
PARCIAL — SÍ para Lote A; NO para Lote B.
```

Estado al 2026-10-12: **Lote A implementado con PASS**, con dos puntos diferidos a propósito: el punto 6 (se mantienen el PNG de 40 px y el nombre del negocio bajo el wordmark, pendientes de `DECISIONS.md` n.º 27 y 28) y el punto 10 (se mantiene). Siguiente entrega del shell:

```text
HANDOFF — LOTE C1 (sin decisiones pendientes)

Specification:
APP_SHELL_SPEC.md → "Auditoría complementaria 2026-10-12" → "Retícula estructural
del sidenav" y "Plan ordenado de implementación futura (Lote C del shell)".

Files expected to change:
src/app/core/layout/admin-shell.scss (y admin-shell.html solo si hace falta un
wrapper; no se espera cambio en admin-shell.ts)

Files that must not change:
los del Lote A + src/styles.scss (scrollbar-gutter del documento va con F1 / n.º 32),
NAVIGATION_CONFIG, MOBILE_MQ, asset del símbolo y posición del nombre del negocio.

Tasks: C1-1 … C1-7.
Required tokens: los del Lote A (ninguno nuevo). color-mix sobre $color-nav-muted
para el pulgar; color-mix sobre $color-text-on-primary para las bandas.

Acceptance: criterios 15–21, 23, 24 y 26 (17, 22 y 25 dependen de decisiones).

Ready for implementation:
SÍ para C1. NO para C2 (n.º 26–32) ni C3 (n.º 1–5, 9–10).
```
