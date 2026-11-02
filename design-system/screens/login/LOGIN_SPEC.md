# Login — KONTI Screen Specification

## Meta

- Objective: Reproducir el Login aprobado (marketing + autenticación) con fidelidad visual al mockup.
- User: Usuario no autenticado que accede a la plataforma.
- Job-to-be-done: Identificarse (correo/contraseña u opciones sociales visibles) para entrar a la cabina.
- Route: `/auth/login` (`APP_PATHS.login` / `APP_ROUTES.login`). Evidence: `KNOWN` (código de rutas).
- Scope: Composición visual, copy visible, anatomía, tokens, assets, desktop + móvil evidenciados en el mockup, estados/interacciones solo si hay evidencia.
- Out of scope: Rediseño; OAuth real; flujo de recuperación de contraseña; arquitectura de auth; lógica de repositorios/API; chrome del artboard de presentación (fondo azul-gris alrededor de las dos vistas); status bar / Dynamic Island del iPhone (son marco del mockup, no UI web).

## References

- Approved design: `design-system/screens/login/mockup.png` (única referencia visual aprobada de esta invocación).
- Figma: no disponible.
- Mockup: `design-system/screens/login/mockup.png`.
- MASTER: `design-system/MASTER.md`.
- Design Manual: `design-system/KONTI_MANUAL_DE_MARCA_Y_DESIGN_SYSTEM.md`.
- DESIGN.md: `design-system/DESIGN.md`.
- Assets: `design-system/ASSETS.md`, `public/brand/`.
- Design Playbook: `docs/DESIGN_PLAYBOOK.md`.
- Skills index: `docs/README-skills-diseno.md` (Login → clerk-ui-skills + redesign + frontend-design; **gana MASTER / manual KONTI** ante paleta/tipo Clerk).
- Existing implementation (evidencia, no requisito visual): `src/app/features/auth/login.page.html`, `login.page.ts`, `login.page.scss`.
- Prior spec: **ninguno**. No existían `LOGIN_SPEC.md` ni `LOGIN.md`. Este archivo es la primera especificación.

## Layout

### Desktop

Composición de **pantalla partida** a viewport completo (`min-height: 100vh`), sin shell de aplicación.

```text
┌─────────────────────────────────┬──────────────────────────┐
│ HERO FOTO (~2/3)                │ PANEL CLARO (~1/3)       │
│ overlay oscuro a la izquierda   │ selector idioma (tr)     │
│ lockup marca                    │ banda teal diagonal      │
│ titular + subtítulo             │   ┌──────────────────┐   │
│ 4 features                      │   │ CARD blanca      │   │
│ vehículo/carretera a la derecha │   │ lockup + form    │   │
└─────────────────────────────────┴───┴──────────────────┴───┘
```

- **Región A — Hero fotográfico (izquierda):** fotografía a sangre. Viñeta/gradiente oscuro en el tercio–mitad izquierdo para leer texto blanco. Contenido en columna izquierda, distribución vertical: lockup arriba, titular al centro-izquierda, lista de beneficios abajo-izquierda. El SUV y la carretera ocupan el tercio derecho del hero, sin texto encima del vehículo. Evidence: `KNOWN`.
- **Región B — Transición geométrica:** banda diagonal teal/menta que corta el borde foto→panel, más ancha arriba-derecha y afilada hacia abajo. Se ve **detrás y a la izquierda** de la card, no tapada por completo. Evidence: `KNOWN`.
- **Región C — Panel de autenticación (derecha):** fondo canvas/blanco. Selector de idioma anclado arriba-derecha del panel, **fuera** de la card. Card blanca flotante, centrada verticalmente en el panel, con sombra, superpuesta a la banda teal. Evidence: `KNOWN`.
- Proporción de columnas: el hero es claramente más ancho que el panel. Estimación visual ~**62–70% hero / 30–38% panel**. Evidence: `ESTIMATED`. La implementación actual usa `70% / 30%` (`login.page.scss`); eso es evidencia de código, no medida del mockup.
- El artboard del PNG incluye un margen claro alrededor de las dos vistas. Ese margen **no** forma parte de la pantalla Login en producto. Evidence: `INFERRED` (es presentación).

### Tablet

`NOT_DEFINED` en el mockup (solo hay vista desktop ancha + teléfono). No inventar un layout tablet oficial.

El manual define breakpoints `640 / 1024 / 1440`. El código actual colapsa a stacked en `900px`. Usar el manual como guía de sistema; el momento exacto de stack **no está en el mockup**. Evidence: `REQUIRES_DECISION` solo si se necesita un breakpoint numérico distinto del que ya existe en implementación.

### Mobile

Vista del contenido **dentro** del iPhone del mockup (ignorar notch, hora `9:41` y barra de home).

```text
┌─────────────────────────┐
│ FOTO full-bleed (alto)  │
│ lockup on-dark top-left │
│ (sin H1, sin features)  │
├─────────────────────────┤  ← card solapa la foto
│ CARD blanca radio grande│
│ Inicia sesión + form    │
│ (sin lockup de marca)   │
│ (sin selector idioma)   │
└─────────────────────────┘
```

- Foto ocupa aproximadamente el **40% superior** del viewport; la card blanca cubre el resto y **solapa** el borde inferior de la foto. Evidence: `ESTIMATED` (proporción).
- Lockup de marca **sobre la foto**, no dentro de la card. Evidence: `KNOWN`.
- Hero copy (H1, subtítulo) y lista de features **no aparecen**. Evidence: `KNOWN` (ausentes en la vista móvil).
- Selector de idioma **no aparece**. Evidence: `KNOWN` (ausente).
- Radio superior de la card grande (esquinas superiores redondeadas; inferiores alineadas al borde de pantalla). Evidence: `KNOWN`.
- Formulario: misma anatomía que desktop (campos, recordarme, CTA, social, pie), en una columna, con padding lateral menor. Evidence: `KNOWN`.

## Visual Hierarchy

Orden de lectura **desktop**:

1. Fotografía + lockup KONTI (ancla de marca).
2. Titular (“Toda la vida…” / énfasis “en un solo lugar.”).
3. Card de login (acción).
4. CTA “Iniciar sesión →” (acción primaria).
5. Subcopy del hero y features (soporte).
6. Social y pie (secundario).
7. Idioma (utilidad, esquina).

Orden de lectura **móvil**:

1. Foto + lockup.
2. “Inicia sesión” + hint.
3. Campos → CTA → social → contacto.

Jerarquía de tipo: Manrope en lockups y titulares de marca; Inter en campos, hints, links y botones de formulario. Evidence: `KNOWN` (DESIGN.md / manual); tamaños exactos `ESTIMATED`.

Alineación en la card **desktop**:

- Lockup de marca de la card: **centrado**. Evidence: `KNOWN`.
- Título “Inicia sesión”, hint, campos, CTA, divider, social y pie: **alineados a la izquierda** (el pie está centrado). Evidence: `KNOWN` para título/campos/CTA; pie `KNOWN` centrado.
- Fila Recordarme (izquierda) / ¿Olvidaste…? (derecha). Evidence: `KNOWN`.

## Anatomy

| Zone         | Content                     | Component             | Notes                                      | Evidence                            |
| ------------ | --------------------------- | --------------------- | ------------------------------------------ | ----------------------------------- |
| Page         | Split hero + panel          | layout de página auth | Sin sidenav                                | KNOWN                               |
| Hero media   | Foto carretera/SUV amanecer | `background-image`    | `/brand/login-hero.jpg` documentado        | KNOWN path; match visual ESTIMATED  |
| Hero overlay | Viñeta oscura izquierda     | capa CSS              | Para contraste del texto                   | KNOWN                               |
| Hero brand   | Símbolo + KONTI + tagline   | lockup on-dark        | Arriba-izquierda                           | KNOWN                               |
| Hero H1      | Titular 2–3 líneas          | heading Manrope       | Última frase en acento                     | KNOWN                               |
| Hero sub     | Párrafo beneficios          | body Inter            | Blanco semitransparente                    | KNOWN                               |
| Features     | 4 filas icono+texto         | lista                 | Solo desktop                               | KNOWN                               |
| Diagonal     | Banda teal                  | shape / SVG           | Entre foto y card                          | KNOWN                               |
| Lang         | Globe + Español + chevron   | botón/select compacto | Solo desktop, fuera de card                | KNOWN                               |
| Card         | Superficie blanca + sombra  | panel elevado         | Flota sobre diagonal                       | KNOWN                               |
| Card brand   | Símbolo + KONTI + tagline   | lockup on-light       | Solo desktop                               | KNOWN                               |
| Header form  | Inicia sesión + hint        | heading + body        | Móvil: primer bloque de la card            | KNOWN                               |
| Email        | Icono sobre + placeholder   | input                 | Sin label visible                          | KNOWN                               |
| Password     | Candado + placeholder + ojo | input + toggle        | Ojo visible en ambas vistas                | KNOWN                               |
| Meta row     | Recordarme + forgot         | checkbox + link       | Defaults distintos entre vistas del mockup | KNOWN UI; default REQUIRES_DECISION |
| Submit       | Iniciar sesión →            | botón filled pill     | Color acento                               | KNOWN                               |
| Divider      | o continúa con              | texto + líneas        |                                            | KNOWN                               |
| Social       | Google \| Microsoft         | 2 botones outline     | Marcas oficiales de los proveedores        | KNOWN                               |
| Footer       | ¿No tienes…? Contáctanos    | texto + link          |                                            | KNOWN                               |

## Components

| Component                    | Existing/New                                          | Priority           | Notes                                                                                                   |
| ---------------------------- | ----------------------------------------------------- | ------------------ | ------------------------------------------------------------------------------------------------------- |
| Login page layout            | Existente (`LoginPage`)                               | CRITICAL           | Reutilizar página; ajustar presentación al spec. No crear feature nueva.                                |
| Brand lockup                 | Existente (markup en página)                          | CRITICAL           | Dos variantes: on-dark (hero) y on-light (card desktop).                                                |
| Feature list                 | Existente                                             | HIGH               | Glifo outline **suelto, sin círculo** (~28px). Decisión de producto 2026-10-11, alineada con el mockup. |
| Language selector            | Existente                                             | HIGH               | Visible desktop; oculto móvil según mockup. Menú abierto `NOT_DEFINED`.                                 |
| Login card                   | Existente                                             | CRITICAL           |                                                                                                         |
| Text fields (email/password) | Custom en página (no Material form-field obligatorio) | HIGH               | Placeholder como label visual. Material/CDK opcional para a11y; look KONTI.                             |
| Password visibility toggle   | Existente                                             | HIGH               | Visible en mockup.                                                                                      |
| Checkbox Recordarme          | Nativo / custom                                       | MEDIUM             |                                                                                                         |
| Primary CTA                  | Botón página                                          | CRITICAL           | Pill, flecha a la derecha del texto.                                                                    |
| Social buttons               | Existente                                             | HIGH               | Outline, logos oficiales, dos columnas.                                                                 |
| Text links                   | Existente                                             | HIGH               | Color acento.                                                                                           |
| Demo hint                    | Existente en código                                   | CRITICAL (ocultar) | **No está en el mockup.** No forma parte del diseño aprobado.                                           |
| iOS status bar               | N/A                                                   | —                  | No implementar.                                                                                         |

No crear un design-system component nuevo si la página auth ya concentra estos bloques. Clerk-ui-skills informa densidad/estructura de auth (card, social, inputs), **no** colores púrpura ni Inter-only.

## Typography

Familias del sistema (no introducir otras):

- Marca / titulares login: `$font-family-brand` → **Manrope**.
- UI de formulario: `$font-family-sans` → **Inter**.

| Element                     | Font                   | Size             | Weight          | Line Height                       | Status           |
| --------------------------- | ---------------------- | ---------------- | --------------- | --------------------------------- | ---------------- |
| Hero wordmark KONTI         | Manrope                | ~22–28px         | 700             | ~1.0, tracking amplio             | ESTIMATED        |
| Hero tagline                | Inter o Manrope medium | ~11–13px         | 500             | 1.25, 2 líneas                    | ESTIMATED        |
| Hero H1                     | Manrope                | ~36–46px desktop | 700             | ~1.1, tracking levemente negativo | ESTIMATED        |
| Hero H1 emphasis            | Manrope                | igual H1         | 700             | color acento                      | KNOWN color role |
| Hero sub                    | Inter                  | ~15–16px         | 400             | ~1.5                              | ESTIMATED        |
| Feature title               | Inter                  | ~14–15px         | 600             | 1.25                              | ESTIMATED        |
| Feature detail              | Inter                  | ~12–13px         | 400             | 1.35, opacidad menor              | ESTIMATED        |
| Card wordmark               | Manrope                | ~28–32px         | 700             | 1.0, tracking amplio              | ESTIMATED        |
| Card tagline                | Inter                  | ~12–13px         | 500             | 1.3                               | ESTIMATED        |
| “Inicia sesión”             | Manrope                | ~22–26px         | 700             | 1.2                               | ESTIMATED        |
| Hint                        | Inter                  | ~13–14px         | 400             | 1.45, muted                       | ESTIMATED        |
| Input text / placeholder    | Inter                  | ~14–15px         | 400             | —                                 | ESTIMATED        |
| Recordarme / links / footer | Inter                  | ~13–14px         | 400 / 600 links | —                                 | ESTIMATED        |
| CTA                         | Inter                  | ~15–16px         | 600             | —                                 | ESTIMATED        |
| Divider                     | Inter                  | ~12px            | 400             | muted                             | ESTIMATED        |
| Social labels               | Inter                  | ~14px            | 500             | —                                 | ESTIMATED        |
| Lang selector               | Inter                  | ~13–14px         | 500             | —                                 | ESTIMATED        |

Copy **exacto** (KNOWN, mockup):

- Tagline: `Más que mantenimiento.` / `Es continuidad.`
- H1: `Toda la vida de tu vehículo` + `en un solo lugar.`
- Sub: `Mantenimiento, documentos, flotas, seguros, SOAT, tecnomecánica y más. Simple, seguro y siempre contigo.`
- Features:
  - `Historial completo` — `Todos tus mantenimientos en un solo lugar.`
  - `Documentos al día` — `SOAT, RTM, seguros y más.`
  - `Gestión de flotas` — `Control, reportes y costos.`
  - `Recordatorios inteligentes` — `Te avisamos antes de cada mantenimiento o vencimiento.`
- Form: `Inicia sesión` / `Accede a tu plataforma y continúa gestionando la vida de tus vehículos.`
- Placeholders: `Correo electrónico` / `Contraseña`
- `Recordarme` / `¿Olvidaste tu contraseña?` / `Iniciar sesión` + flecha / `o continúa con` / `Google` / `Microsoft`
- `¿No tienes una cuenta?` + `Contáctanos`
- Idioma: `Español`

## Colors

Mapear al sistema; no crear hex nuevos. Verde de marca ≠ success.

| Element                                 | Token                                | Value               | Status                                                      |
| --------------------------------------- | ------------------------------------ | ------------------- | ----------------------------------------------------------- |
| Texto hero principal                    | `$color-text-on-primary`             | `#FFFFFF`           | KNOWN                                                       |
| Énfasis H1, links, CTA fill, diagonal   | `$color-accent`                      | `#19C3B1`           | KNOWN visual; mapeo INFERRED (más cercano)                  |
| Overlay hero                            | scrim / gradiente a `$color-ink`     | `#0F172A` con alpha | ESTIMATED alpha                                             |
| Tagline/sub/features secondary on photo | blanco ~70–88%                       | —                   | ESTIMATED                                                   |
| Panel / page behind card                | `$color-canvas`                      | `#F7F9FA`           | INFERRED (mockup blanco-frío)                               |
| Card / inputs fill                      | `$color-surface`                     | `#FFFFFF`           | KNOWN                                                       |
| Wordmark card / títulos form            | `$color-ink` / `$color-text-primary` | `#0F172A`           | KNOWN                                                       |
| Hint, placeholders, Recordarme, divider | `$color-text-secondary`              | `#64748B`           | INFERRED                                                    |
| Bordes input / social                   | `$color-border`                      | `#E2E8F0`           | INFERRED                                                    |
| CTA texto                               | `$color-text-on-accent`              | `#FFFFFF`           | KNOWN                                                       |
| Spot del isologo                        | `$color-brand-spot`                  | `#52B021`           | KNOWN (marca)                                               |
| Petrol en diagonal (capa)               | `$color-primary`                     | `#0F5B5B`           | INFERRED (capa más oscura del mockup)                       |
| Soft en shapes                          | `$color-primary-soft` / `#D1FAE5`    | exist.              | INFERRED (SVG actual)                                       |
| Error de validación                     | `$color-danger`                      | `#DC3E42`           | NOT_DEFINED en mockup; token de sistema si se muestra error |

### DESIGN CONFLICT — rol del CTA

**Source A (mockup aprobado):** el botón “Iniciar sesión” es teal/menta claro, emparejado con el énfasis del H1 y los links (`#19C3B1`).

**Source B (MASTER paleta):** Secondary `#0F5B5B` se describe como “Movilidad, botones primary”.

**Source C (manual §14):** Primary button = `#0F5B5B`; **Accent button = `#19C3B1` para “acciones destacadas y CTA”.**

**Conflict:** MASTER nombra el petrol como CTA; el mockup y el manual §14 Accent coinciden en teal para CTA destacado.

**Impact:** Un petrol `#0F5B5B` filled cambia de forma material el Login respecto al aprobado.

**Status:** `REQUIRES_DECISION` de producto si se insiste en petrol. **Requisito visual de esta spec:** reproducir el fill del mockup con `$color-accent` (no hex suelto). La implementación actual usa `$color-primary` + gradiente — **diverge del mockup**.

No usar degradado en el CTA salvo que se demuestre en el mockup. El mockup se lee **plano**. Evidence: `KNOWN` (sin gradiente visible).

## Spacing

Escala: `$spacing-*` (múltiplos de 4). Valores de pantalla `ESTIMATED`.

- Padding hero desktop: amplio, ~32–56px laterales e interiores. Token guía: `$spacing-2xl`–`$spacing-4xl` / clamp. `ESTIMATED`.
- Gap features: ~12–16px entre filas. `$spacing-sm`–`$spacing-md`. `ESTIMATED`.
- Gap icono feature → texto: ~12px. `ESTIMATED`.
- Padding card desktop: ~28–36px. Cerca de `$spacing-2xl`. `ESTIMATED`.
- Gap vertical interno card: ~12–16px entre bloques; un poco más entre lockup y título, y entre fila meta y CTA. `ESTIMATED`.
- Gap social: ~8–12px. `$spacing-xs`–`$spacing-sm`. `ESTIMATED`.
- Card móvil: padding ~20–24px; radio superior grande; solape negativo sobre la foto. `ESTIMATED`.

## Dimensions

| Item                   | Guidance                                                                            | Status                                                 |
| ---------------------- | ----------------------------------------------------------------------------------- | ------------------------------------------------------ |
| Split width            | Hero dominante ~2/3                                                                 | ESTIMATED                                              |
| Card max-width desktop | Contenido estrecho, ~360–400px                                                      | ESTIMATED                                              |
| Card radius            | Grande; `$radius-2xl` (20px) es el tope del manual; el mockup puede leerse ~20–24px | ESTIMATED + posible tensión con radio 20px del sistema |
| Input height           | ~44–48px, radio ~8–12px (`$radius-md` / `$radius-lg`)                               | ESTIMATED                                              |
| CTA height             | ~48px, **pill** (`$radius-pill`) — más redondo que los inputs                       | KNOWN shape; size ESTIMATED                            |
| Social height          | Similar a input, radio como input (no pill)                                         | ESTIMATED                                              |
| Hero symbol            | ~36–44px                                                                            | ESTIMATED                                              |
| Card symbol desktop    | Mayor que el del hero (~56–72px)                                                    | ESTIMATED                                              |
| Feature icon           | Glifo outline ~28px, sin contenedor (decisión de producto 2026-10-11)               | ESTIMATED tamaño; KNOWN sin círculo                    |
| Lang control           | Compacto, chip/pill outline                                                         | ESTIMATED                                              |
| Touch targets          | Playbook ≥ 40px                                                                     | INFERRED (sistema, no mockup)                          |

Tensión radios: el manual dice 8px inputs / 12px cards / 20px especiales. El mockup usa card muy redondeada y CTA pill. Mapear: card → `$radius-2xl` (especial); CTA → `$radius-pill` (token existente); inputs → `$radius-md` o `$radius-lg` según se acerque más al PNG. No inventar un radio fuera de escala sin necesidad; si 20px no alcanza el look de la card, marcar implementación vs mockup para el auditor — no crear token nuevo en este análisis.

Sombra de la card: visible, media, hacia abajo. El manual prioriza border+fondo sobre sombras fuertes. El mockup **sí** usa sombra de elevación. Evidence: `KNOWN` presencia; valores `ESTIMATED`. Usar `$elevation-3` o equivalente; no copiar sombras CSS de la implementación como si fueran el diseño.

## Assets

| Asset                    | Source                                                   | Usage                                                  | Status                                                                                                                                                                                                          |
| ------------------------ | -------------------------------------------------------- | ------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Hero photo               | `public/brand/login-hero.jpg` → `/brand/login-hero.jpg`  | Fondo hero; `cover`, ancla hacia el vehículo/carretera | Path KNOWN (ASSETS.md). Correspondencia con el PNG `ESTIMATED` (hay que verificar crop: SUV negro, guardarraíl, bosque, amanecer).                                                                              |
| Shapes diagonal          | `public/brand/login-shapes.svg`                          | Banda teal en la junta foto/panel                      | Archivo KNOWN. Fidelidad al PNG `ESTIMATED` / posible gap (el mockup es una diagonal más nítida y saturada).                                                                                                    |
| Symbol on-dark           | `/brand/konti-symbol-on-dark.png` (también SVG)          | Lockup hero desktop + móvil                            | KNOWN                                                                                                                                                                                                           |
| Symbol on-light          | `/brand/konti-symbol.png`                                | Lockup card desktop                                    | KNOWN                                                                                                                                                                                                           |
| Wordmark                 | Texto “KONTI” (no imagen de lockup completo)             | Junto al símbolo                                       | KNOWN (el mockup es símbolo + texto, no PNG horizontal entero)                                                                                                                                                  |
| Photo campaign ref       | `design-system/assets/Amanecer alpino junto al lago.png` | Referencia de marca, **no** runtime                    | KNOWN docs                                                                                                                                                                                                      |
| Google / Microsoft marks | Logos de marca de proveedor (inline SVG actual)          | Botones sociales                                       | KNOWN necesidad; asset concreto = implementación existente                                                                                                                                                      |
| Feature icons            | Outline car, document, two-cars, bell, **sin círculo**   | Solo desktop                                           | SVG en `public/icons/login/` (`car`, `document`, `fleet`, `bell`), vía `mat-icon` + `MatIconRegistry`. El de flota es **dos vehículos**, no grupo de personas. Sin círculo por decisión de producto 2026-10-11. |
| Language globe           | Icono outline globo + chevron                            | Desktop                                                | KNOWN                                                                                                                                                                                                           |
| Mail / lock / eye        | Outline en inputs                                        | Ambas vistas                                           | KNOWN                                                                                                                                                                                                           |
| Arrow CTA                | Flecha hacia la derecha                                  | CTA                                                    | KNOWN                                                                                                                                                                                                           |

`MISSING_ASSET`: ninguno de marca obligatorio si se usan los paths de `ASSETS.md`. Verificar en implementación que `login-hero.jpg` y PNGs del símbolo existen (confirmado en disco).

No sustituir la foto por otra sin aprobación.

## States

| State                     | Spec                                                                                                                                                             |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Default                   | Mockup desktop: campos vacíos con placeholder; Recordarme **desmarcado**; CTA enabled. Mockup móvil: Recordarme **marcado**.                                     |
| Hover                     | `NOT_DEFINED` en mockup. Playbook: 150–250 ms. No especificar color de hover como requisito del diseño aprobado.                                                 |
| Focus                     | `NOT_DEFINED` en mockup. Sistema: anillo `$color-primary` / `$color-primary-soft` es implementación actual, no el PNG.                                           |
| Active / pressed          | `NOT_DEFINED`.                                                                                                                                                   |
| Disabled                  | `NOT_DEFINED` en mockup.                                                                                                                                         |
| Loading                   | `NOT_DEFINED` en mockup. Playbook: spinner en el botón en mutación corta. Copy actual “Entrando…” es de código, no del PNG.                                      |
| Error de campo            | `NOT_DEFINED` en mockup. Playbook + implementación: mensaje bajo el campo en español.                                                                            |
| Error de auth             | `NOT_DEFINED` en mockup.                                                                                                                                         |
| Success                   | N/A (navega fuera).                                                                                                                                              |
| Empty                     | N/A.                                                                                                                                                             |
| Password visible          | Icono de ojo presente; estado “texto visible” `NOT_DEFINED` visualmente (solo el control).                                                                       |
| Lang open                 | `NOT_DEFINED`.                                                                                                                                                   |
| Social / forgot / contact | En código actual: mensaje “próximamente”. Comportamiento de negocio **no** está en el mockup (`NOT_DEFINED` como flujo). Visual: los controles sí deben existir. |

## Interactions

Solo lo respaldado:

| Control                   | Evidence                        | Behavior to specify                                                                          |
| ------------------------- | ------------------------------- | -------------------------------------------------------------------------------------------- |
| Submit                    | Mockup (botón) + implementación | Enviar correo/contraseña. Destino post-login = implementación (`/app/dashboard`), no el PNG. |
| Toggle password           | Mockup (ojo) + código           | Mostrar/ocultar.                                                                             |
| Recordarme                | Mockup (checkbox)               | Control visible. Persistencia real `UNKNOWN` / código existente.                             |
| ¿Olvidaste tu contraseña? | Mockup (link)                   | Visible. Destino `NOT_DEFINED` en diseño (código: stub).                                     |
| Google / Microsoft        | Mockup (botones)                | Visibles. Auth real `NOT_DEFINED` (código: stub).                                            |
| Contáctanos               | Mockup (link)                   | Visible. Destino `NOT_DEFINED` (código: stub).                                               |
| Español                   | Mockup desktop                  | Visible. Cambio de idioma `NOT_DEFINED`.                                                     |
| Features / hero           | Mockup                          | Estáticos, no son navegación.                                                                |

No inventar registro self-serve: el copy dice contactar, no “Crear cuenta”.

## Responsive behavior (evidenciado)

| Cambio              | Desktop                      | Mobile                               | Status                                                                                   |
| ------------------- | ---------------------------- | ------------------------------------ | ---------------------------------------------------------------------------------------- |
| Estructura          | Split horizontal             | Stack: foto / sheet                  | KNOWN                                                                                    |
| H1 + sub + features | Visibles                     | Ocultos                              | KNOWN                                                                                    |
| Lockup              | Hero + card                  | Solo sobre la foto                   | KNOWN                                                                                    |
| Idioma              | Visible                      | Oculto                               | KNOWN                                                                                    |
| Card radius         | Todas las esquinas           | Solo superiores; full-width          | KNOWN                                                                                    |
| Social              | 2 columnas                   | 2 columnas en el mockup (no stacked) | KNOWN (el código actual apila a `420px` — diverge si el viewport del PNG cabe en 2 cols) |
| Form row            | checkbox \| link en una fila | misma fila en el PNG                 | KNOWN                                                                                    |

Tablet: `NOT_DEFINED`.

## Fidelity Requirements

### CRITICAL

- Split desktop foto | panel + card superpuesta.
- Fotografía hero correcta (crop: vehículo + carretera + horizonte).
- Banda diagonal teal en la junta.
- Lockup on-dark en hero (desktop y móvil).
- Lockup on-light **solo en card desktop**; ausente en card móvil.
- Titular con énfasis acento “en un solo lugar.”
- Cuatro features solo en desktop, con glifo outline sin círculo.
- Card blanca elevada; CTA pill acento + flecha.
- Ausencia de hint de credenciales demo.
- Stack móvil foto + sheet; sin idioma, sin marketing copy.

### HIGH

- Alineación izquierda del bloque “Inicia sesión” (no centrar el heading del form en desktop).
- Placeholders + iconos leading; ojo en password.
- Fila Recordarme / forgot.
- Divider “o continúa con” y social outline 2 cols.
- Pie con “Contáctanos” en acento.
- Selector idioma desktop.
- Radios: card grande, CTA pill, inputs menos redondos que el CTA.
- CTA **sin** gradiente petrol.

### MEDIUM

- Tracking del wordmark KONTI.
- Opacidad del subcopy sobre foto.
- Peso de la sombra.
- Grosor de stroke de iconos feature.
- Fidelidad del SVG de shapes vs diagonal del PNG.

### LOW

- Micro-alineación óptima del símbolo vs wordmark.
- Alpha exacto del overlay.

## Accessibility

- Focus: `NOT_DEFINED` en mockup; debe existir anillo visible (playbook / a11y). No basarse solo en color del CTA.
- Labels: el mockup usa placeholders. La implementación actual tiene `sr-only` labels — **conservar** (no está en el PNG pero es requisito de producto/a11y, no rediseño).
- Contrast: texto blanco sobre overlay oscuro; ink sobre blanco; CTA blanco sobre acento. Verificar contraste del placeholder muted (`ESTIMATED` riesgo).
- Target sizes: ≥ 40px (playbook). CTA e inputs del mockup cumplen visualmente (`ESTIMATED`).
- Keyboard: no mostrado. Inferido: tab order form estándar. Lang, forgot, social, contact deben ser focuseables.
- Decorative images: hero y shapes `aria-hidden`; lockup con nombre accesible de marca.

## Unknowns / Decisions Required

1. **CTA token:** visual = `$color-accent`. MASTER llama “CTA” al petrol. Manual §14 respalda Accent para CTA destacado. `REQUIRES_DECISION` solo si producto fuerza petrol. Default de esta spec para FE: **accent**, porque el diseño aprobado es prioridad 1.
2. **Default Recordarme:** desktop desmarcado vs móvil marcado en el **mismo** PNG. `REQUIRES_DECISION`. No unificar en silencio. Código actual: `true`.
3. **Breakpoint de stack:** mockup no da px. Código `900px`. Manual `1024` desktop. `REQUIRES_DECISION` si se quiere alinear al manual; si no, documentar `900px` como decisión de implementación existente.
4. **Radio card > 20px:** posible lectura visual ~24px vs tope de manual 20px. Preferir `$radius-2xl` salvo que el auditor exija más.
5. **Idioma:** solo Español visible. Otras lenguas `NOT_DEFINED`.
6. **Hover/focus/error/loading** del PNG: `NOT_DEFINED`.
7. **Tablet:** `NOT_DEFINED`.
8. **Hero JPG vs PNG:** no se midió pixel-a-pixel si `login-hero.jpg` es la misma toma que el mockup.
9. **Comportamiento** de Google, Microsoft, forgot, contact, idioma: visual sí, flujo `NOT_DEFINED`.

## Gaps / Risks

- La implementación centra el header del form (`text-align: center`); el mockup lo alinea a la izquierda.
- CTA implementación = petrol + gradiente; mockup = acento plano.
- `demo-hint` visible en HTML; no está aprobado.
- Feature “Gestión de flotas” usa icono `groups` (personas); el mockup muestra dos automóviles.
- Card móvil de la implementación aún incluye lockup de marca; el mockup no.
- Lang selector sigue en DOM en el CSS móvil (posicionado), no necesariamente oculto; el mockup no lo muestra.
- Shapes SVG actuales son translúcidas y complejas; el mockup muestra una diagonal más gráfica y saturada.
- clerk-ui-skills impone púrpura/Inter; **no aplicar** esos tokens. Conflicto resuelto por regla de proyecto (MASTER gana), no por preferencia.

## Implementation Constraints

- Design-only respecto a negocio: no cambiar `AuthService`, repositorios ni contratos.
- UI en **español**.
- Tokens `$color-*`, `$font-*`, `$spacing-*`, `$radius-*`, `$motion-*`. Sin Tailwind. Sin hex nuevos.
- No copiar look Micovi / navy `#0F2744` / ámbar.
- Motion 150–250 ms si se anima la card (el mockup es estático; una entrada sutil ya existe en CSS — no es requisito del PNG).
- No implementar chrome iOS.

## Handoff to Frontend Developer

```text
HANDOFF

Task:
Implementar el Login aprobado según esta especificación.

Specification:
design-system/screens/login/LOGIN_SPEC.md

Approved visual:
design-system/screens/login/mockup.png

Relevant implementation:
src/app/features/auth/login.page.html
src/app/features/auth/login.page.ts
src/app/features/auth/login.page.scss
src/app/app.routes.ts (path auth/login)

Must respect:
- KONTI Design System (MASTER, manual, tokens SCSS)
- Copy y composición del mockup
- Assets en public/brand/ (ASSETS.md)
- Split desktop + sheet móvil
- CTA visual tipo accent pill (mockup)
- Sin credenciales demo en UI

Do not modify:
- Auth architecture / AuthService / guards (salvo que un cambio de UI lo requiera de forma accidental: no hacerlo)
- Repositories, API contracts, unrelated modules

Measurements:
- KNOWN: structure, copy, presence/absence of regions, CTA shape/color family, alignment
- ESTIMATED: px, opacities, exact split %, type sizes
- Do not treat ESTIMATED as exact

Required tokens:
- $color-accent, $color-ink, $color-canvas, $color-surface, $color-text-*,
  $color-border, $color-text-on-primary, $color-text-on-accent,
  $font-family-brand, $font-family-sans, $radius-pill, $radius-2xl, $spacing-*

Required assets:
- /brand/login-hero.jpg
- /brand/login-shapes.svg (ajustar o sustituir solo si no logra la diagonal del PNG; no inventar otra foto)
- /brand/konti-symbol-on-dark.png
- /brand/konti-symbol.png

Critical fidelity:
- Split + diagonal + photo crop
- Hierarchy Manrope/Inter
- Desktop card lockup vs mobile photo lockup
- Hide marketing block and language on mobile
- Accent pill CTA, left-aligned form heading
- Feature outline icons without circle (~28px); fleet = vehicles not people
- Remove demo credentials from the approved UI

Open decisions:
- Recordarme default (mockup se contradice entre desktop y móvil)
- CTA petrol vs accent if product overrides the mockup (spec says accent)
- Stack breakpoint 900 vs 1024

Ready for implementation:
YES
```
