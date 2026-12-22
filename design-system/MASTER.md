# Design System MASTER — KONTI

**Fuente de verdad** para arquitectura, diseño y trabajo con agentes en este repositorio.  
**Marca:** KONTI · **Tagline:** Más que mantenimiento. Es continuidad.  
**Idioma UI y docs:** español.  
**Stack UI:** Angular Material + CDK (infraestructura) · SCSS tokens KONTI (identidad) · **sin** Tailwind / React / shadcn.

**Manual de marca:** `design-system/KONTI_MANUAL_DE_MARCA_Y_DESIGN_SYSTEM.md`  
**Referencia visual:** `design-system/assets/KONTI_manual_marca_visual.png`

| Dial         | Nivel  | Lectura                                        |
| ------------ | ------ | ---------------------------------------------- |
| **Densidad** | `7/10` | Cabina operativa: tablas, km, estados, órdenes |
| **Motion**   | `5/10` | KMDS: feedback + continuidad de navegación     |
| **Variance** | `4/10` | Shell predecible; asimetría leve solo en auth  |

---

## 1. Visión del producto

Plataforma de **Gestión y Trazabilidad Vehicular**. La hoja de vida digital del vehículo concentra servicios, evidencias, mantenimientos, documentos, alertas y flotas.

El cambio de aceite es el **primer caso de uso**, no el núcleo de datos. **No existe** tabla/`feature` exclusiva `oil_changes`.

Cadena conceptual:

```text
Cliente → Vehículo/Flota → Orden/Servicio → Evidencias → Historial → Alertas
```

Principios de dominio (no negociables): multiempresa (`businessId`), servicios genéricos, evidencias polimórficas, mantenimiento por reglas, auditoría.

Docs: `docs/PLAN_EJECUCION_COMPLETO.md`, `docs/domain-model.md`, `docs/plataforma_gestion_trazabilidad_vehicular.md`.

---

## 2. Principios

1. **Material = infraestructura; KONTI DS = identidad.** No “Material con otro color”.
2. **Números y estados primero.** km, fechas, SLA, badges con etiqueta (nunca solo color).
3. **Una decisión por zona.** Listar, filtrar, crear, completar — no mezclar marketing con cockpit.
4. **Tablas densas > grids de cards.** Cards solo si envuelven interacción.
5. **Verde Petrol primario + Verde Acento.** Neutros slate; semánticos solo para estados.
6. **Skeleton > spinner** para listas/detalle; spinner solo en mutaciones cortas.
7. **Repository / Mock / tokens se conservan.** UI no habla HTTP directo.
8. **Navegación y permisos canónicos.** Un `NAVIGATION_CONFIG`, no menús por feature.
9. **Marca ≠ éxito.** `#0F5B5B` / `#19C3B1` son identidad; “al día” usa semántico success.

---

## 3. Arquitectura técnica

```text
UI (features + shared)
  → Application (guards, shell, permissions)
  → Domain contracts (data-access/models + XxxRepository)
  → Infrastructure (Mock ahora / Http después)
```

```text
Angular Material + CDK
        ↓
Componentes base
        ↓
KONTI Design System (tokens + patrones)
        ↓
Fleet UI Patterns (shared/)
        ↓
Módulos del producto (features/)
```

---

## 4. Estructura del proyecto

```text
src/app/
  core/           auth, guards, layout, permissions, navigation, interceptors
  data-access/    models, repositories abstractos, tokens, mocks
  features/       páginas lazy por dominio
  shared/         table, filters, skeleton, states, dialogs, forms, material
src/styles/       tokens SCSS ($color-*, spacing, motion…)
design-system/    MASTER.md, DESIGN.md, manual KONTI, ASSETS.md
  assets/         referencias visuales de marca (png)
  components/     specs de componentes compartidos (p. ej. DIALOGS.md)
  screens/        specs de pantallas por slug
docs/             plan, contratos API, playbook, skills
.cursor/rules/    reglas IA
AGENTS.md         contexto operativo para agentes
```

---

## 5. Arquitectura modular

- Cada dominio es un feature lazy bajo `features/`.
- Rutas hijas del `AdminShell` con `data.permissions`.
- Expansión (SOAT, RTM, llantas…) reutiliza servicios/documentos/evidencias — no tablas especiales en `vehicles`.

---

## 6. Data Access · Repository · Mock · DI

Patrón obligatorio:

1. Interfaces TS en `data-access/models`
2. `XxxRepository` abstracto
3. `InjectionToken` en `tokens/repositories.tokens.ts`
4. `XxxMockRepository` + `MockDb` (DEV)
5. `XxxHttpRepository` (futuro) sin reescribir UI

`provideDataAccess()` conmuta providers. **No** inyectar HttpClient en páginas.

---

## 7. Permisos

- Catálogo estable en `core/permissions/permissions.ts` (`FleetPermission`).
- Mapa rol → permisos en `role-permissions.map.ts`.
- `PermissionService` (signals) + `permissionGuard` en rutas.
- Roles mock actuales: `ADMIN`, `OPERATOR`, `TECHNICIAN`, etc.

---

## 8. Navegación

- `APP_PATHS` / `APP_ROUTES` en `core/navigation/routes.ts`.
- `NAVIGATION_CONFIG` filtra sidenav por permisos.
- Placeholders vía `ModulePlaceholderComponent` + `route.data` (title, description, status).

---

## 9. Design System

Tokens en `src/styles/_*.scss`. Import:

```scss
@use 'styles/colors' as *;
```

Requiere `stylePreprocessorOptions.includePaths: ["./src"]`.

Paleta seed KONTI (styleguide):

| Token           | Hex       | Rol                        |
| --------------- | --------- | -------------------------- |
| Ink / Primary   | `#0F172A` | Confianza, texto, sidebar  |
| Secondary (CTA) | `#0F5B5B` | Movilidad, botones primary |
| Accent          | `#19C3B1` | Acción, highlights         |
| Brand spot      | `#52B021` | Punto del isologo          |
| Canvas          | `#F7F9FA` | Fondo app                  |
| Border          | `#E2E8F0` | Separadores                |

Tipografía: **Manrope** (marca) · **Inter** (producto UI).  
Assets de producto: `public/brand/` — ver `ASSETS.md`.  
Referencias de marca (docs): `design-system/assets/`.  
Detalle en `DESIGN.md` y el manual completo.

---

## 10. UX/UI · Componentes · Estados

Ver `docs/DESIGN_PLAYBOOK.md`. Resumen:

| Estado         | Preferencia                      |
| -------------- | -------------------------------- |
| Loading lista  | Skeleton                         |
| Empty          | `fleet-empty-state` + CTA        |
| Error          | `fleet-error-state` + reintentar |
| Mutación corta | Spinner / botón loading          |
| Disabled       | contraste AA + no solo opacidad  |

Shared: `shared/table`, `filters`, `skeleton`, `empty-state`, `loading`, `error-state`, `dialogs`, `forms`.

**Diálogos:** contrato vigente en [`components/DIALOGS.md`](./components/DIALOGS.md) · tokens `src/styles/_dialogs.scss` · regla `.cursor/rules/dialogs-fleet.mdc`.

Controles (DECISIONS.md n.º 38): acciones con `mat-flat-button` (CTA petrol), `mat-stroked-button` (secundaria) y `mat-button` (terciaria); campos con `mat-form-field appearance="outline"` + clase `.fleet-field` (40 px, etiqueta visible encima); menús con `MatMenu`; tooltips con `MatTooltip`. La identidad sale de los tokens KONTI asignados a las variables `--mat-*` en `styles.scss`, nunca de estilos locales por pantalla. `.btn` queda en Login; `fleet-confirm-dialog` ya usa Material.

**Movimiento:** KONTI Motion Design System (KMDS) en [`motion/MOTION-DESIGN-SYSTEM.md`](./motion/MOTION-DESIGN-SYSTEM.md) · tokens `src/styles/_motion.scss` · primitivas `src/styles/_motion-primitives.scss` · regla `.cursor/rules/motion-fleet.mdc`. Micro 100–150 ms, componentes 150–280 ms, navegación 200–380 ms; 500–650 ms solo énfasis. Parallax, spring y magnification son patrones restringidos (solo con las condiciones del KMDS §8). Reduced motion obligatorio.

Barra del documento (DECISIONS.md n.º 42): con el shell montado la raíz usa `overflow-y: scroll` y los bloqueos de scroll se aplican a `html`, no a `body`. No usar `scrollbar-gutter` en la raíz: desalinea los overlays de la CDK (menús, selects, tooltips) y los elementos fijos. Dentro de contenedores con scroll propio (p. ej. la nav del sidebar) sí se puede usar.

---

## 11. Tablas · Filtros · Formularios

- Listados densos con columnas tipadas y menú de acciones.
- Filtros en barra superior (texto + selects); no modales para filtros básicos.
- Formularios reactivos; wizards multi-paso (órdenes) mantienen estado en la feature.

---

## 12. Manejo de errores

- Errores de UI: componente de estado.
- Errores de API (futuro): interceptor + toast/banner; no `alert()`.
- Validación: mensajes junto al campo en español.

---

## 13. Convenciones de código

- Standalone components, signals para estado UI.
- JSDoc de archivo en español (qué / por qué) — ver regla `documentacion-codigo`.
- Prefijo `app-` / `fleet-` en selectores shared.
- Prettier del repo.

---

## 14. Reglas para IA / Cursor

1. Leer este MASTER y el manual KONTI antes de UI o arquitectura.
2. Seguir `.cursor/rules/*.mdc`.
3. Skills: `docs/README-skills-diseno.md` — **una** `*-ui-skills` por pantalla.
4. Design-only: no cambiar Repository, contratos ni reglas de negocio.
5. No inventar `oil_changes` ni romper multi-tenant.
6. No reintroducir navy/ámbar Fleet legacy.

---

## 15. Estrategia de implementación

Orden del plan de ejecución (`docs/PLAN_EJECUCION_COMPLETO.md`). Esta base (Fase 1 visual/tooling) habilita módulos consistentes; HttpRepository y backend llegan en fases posteriores sin reescribir UI.
