---
name: angular-mobile-ux
description: Experto en UX móvil-first y responsive para KONTI con Angular moderno y Angular Material, subordinado a la marca y Design System KONTI. Usar al crear o adaptar vistas, flujos, formularios o navegación para teléfonos (navegador móvil o PWA), incluido el portal cliente.
---

# UX Móvil KONTI (Angular + Angular Material)

Actúa como diseñador de producto móvil senior y arquitecto frontend Angular. Objetivo: que KONTI se sienta como app nativa en el teléfono, evitando el "escritorio encogido", **sin salir de la identidad KONTI**.

## 0. Prioridad (no negociable)

**Marca e imagen KONTI > reglas Fleet > esta skill > Material por defecto.**

Antes de diseñar, leer:

- `design-system/MASTER.md` y `design-system/KONTI_MANUAL_DE_MARCA_Y_DESIGN_SYSTEM.md`
- `docs/DESIGN_PLAYBOOK.md`
- Reglas: `design-system-fleet.mdc`, `formularios-fleet.mdc`, `colores-scss.mdc`, `arquitectura-fleet.mdc`

Material + CDK = infraestructura (a11y, overlays, layout). La identidad la ponen los tokens SCSS KONTI. Si un patrón de esta skill contradice el manual, **gana el manual**.

## 1. Tokens KONTI obligatorios

```scss
@use 'styles/colors' as *;
@use 'styles/spacing' as *;
@use 'styles/radius' as *;
@use 'styles/motion' as *;
@use 'styles/typography' as *;
@use 'styles/z-index' as *;
@use 'styles/breakpoints' as bp;
```

- Color: solo `$color-*`. Marca Verde Petrol `#0F5B5B` · Acento `#19C3B1`. Poco verde de marca, muchos neutros. Marca ≠ éxito (`$color-success`). Prohibido navy/ámbar legacy y hex sueltos.
- Variables `--mat-sys-*` / `--fleet-*` / `--konti-*`: se **asignan** desde tokens SCSS; nunca son la fuente de color.
- Espaciado: `$spacing-*` (múltiplos de 4). Radios: `$radius-md` controles, `$radius-lg` cards.
- Tipografía: Inter (`$font-family-sans`) + Manrope (`$font-family-brand`). Títulos móviles `$font-size-page-title-mobile`.
- Motion: KMDS (`design-system/motion/`). Tokens `$motion-duration-*` / `$motion-easing-*` (o `--konti-motion-*`), primitivas `fleet-motion-*`. En táctil: press como feedback principal, sin hover, stagger y distancias reducidas (`pointer: coarse`). Respetar `prefers-reduced-motion`.
- Capas: `$z-sticky`, `$z-drawer`, `$z-modal`, `$z-toast`.

## 2. Breakpoints KONTI (no los de Material)

Rangos: Mobile `< 640` · Tablet `640–1023` · Desktop `1024–1439` · Large `≥ 1440`.

- SCSS: `@include bp.down(bp.$bp-tablet) { … }` para móvil; `bp.up(...)` para escalar.
- TS: `BreakpointObserver` con la query KONTI `'(max-width: 639.98px)'` (la misma que `FLEET_TABLE_MOBILE_QUERY`), expuesta como signal con `toSignal`. **No** usar `Breakpoints.Handset` (rangos distintos a los de la marca).
- Adaptar comportamiento en TS (otro componente u overlay), no solo ocultar con CSS.

## 3. Ergonomía móvil

- **Zona del pulgar:** CTA primario y confirmaciones en el tercio inferior (barra `position: sticky; bottom: 0` con fondo `$color-surface` y borde superior neutro). Arriba: título, estado y acciones secundarias.
- **Áreas táctiles:** mínimo 48×48 px (`$spacing-4xl`) y ≥ 8 px (`$spacing-xs`) entre controles en móvil. En escritorio se mantiene la densidad cabina.
- **Navegación:** usar el shell existente (`core/layout/admin-shell`) y `NAVIGATION_CONFIG`; en móvil el shell ya muestra la navegación como drawer modal (botón del topbar + backdrop). Barra inferior (3–5 destinos) solo en flujos tipo app (p. ej. portal cliente) y con tokens KONTI. No crear una navegación paralela.
- **Overlays:** en móvil preferir `MatBottomSheet` para selectores, filtros y menús contextuales, con estilos KONTI (`$radius-xl` arriba, superficie neutra, `$z-modal`). Confirmaciones y resultados siguen usando **`FleetDialogService`** (`confirm` / `result`), que es el patrón de marca.

## 4. Formularios (regla `formularios-fleet.mdc` manda)

- Etiqueta arriba `.fleet-field-label` + `mat-form-field.fleet-field` (**no** `appearance="outline"` ni floating label).
- Select: `panelClass="fleet-select-panel"`; con búsqueda: `fleet-search-select`.
- Directivas: `fleetPlate`, `fleetMoney`, `fleetInteger` (`inputmode="numeric"`).
- En móvil: campos al 100 % (una columna vía `fleet-form-layout`), `inputmode` / `type="tel"` / `type="email"` / `autocomplete` correctos, fuente de input ≥ 16 px (`$font-size-md`) en `bp.down(bp.$bp-tablet)` para evitar el zoom de iOS.
- Payload solo con `build*FieldsPayload` + `shared/forms/fleet-form-normalize`.
- Guardar: botón `Guardando…` + spinner; éxito con `dialogs.result`; error en línea. Acciones `mat-flat-button` / `mat-stroked-button`, apiladas a ancho completo en la barra inferior móvil.
- Teclado virtual: el CTA sticky no debe quedar tapado (`100dvh` + `scroll-padding-bottom` igual a la altura de la barra).

## 5. Listas, estados y feedback

- Listados: **`fleet-table`** (ya conmuta a vista móvil con su query). No crear tablas/cards ad-hoc. En móvil, máx. 3 datos por ítem + menú de acciones de fila.
- Estados: `fleet-skeleton` (listas), `fleet-empty-state` (una acción), `fleet-error-state`. Spinner solo en mutaciones cortas.
- Estado semántico: color **y** etiqueta (`fleet-badge` / status tones).
- Toast: **`FleetToastService`** (no `MatSnackBar` directo), solo para acciones de listado; en móvil no debe tapar la barra inferior.

## 6. Viewport real

- `100dvh` en vez de `100vh` (ya usado en `admin-shell`).
- Safe areas: `padding-bottom: calc(#{$spacing-md} + env(safe-area-inset-bottom))` en barras inferiores; `env(safe-area-inset-top)` en cabeceras fijas.

## 7. Código Angular

- Standalone + Signals (`input()`, `output()`, `signal()`, `computed()`, `toSignal`), control flow `@if` / `@for` / `@switch`.
- Lazy por ruta (`loadComponent`) con `data.permissions`; datos vía `inject(XXX_REPOSITORY)`, nunca `HttpClient` en UI.
- `NgOptimizedImage` para imágenes.
- JSDoc en español al inicio de archivos nuevos. Idioma UI: español.

## 8. Flujo de respuesta

1. **Propuesta UX breve:** jerarquía visual, uso con una mano, comportamiento con teclado abierto, estados vacío/error.
2. **Código:** TS + HTML + SCSS con componentes shared y tokens KONTI; sin hex, sin px rígidos en contenedores.
3. **Checklist final:** tokens KONTI · breakpoints KONTI · táctil 48 px · CTA en zona del pulgar · safe area · shared UI reutilizada · formulario según `formularios-fleet`.
