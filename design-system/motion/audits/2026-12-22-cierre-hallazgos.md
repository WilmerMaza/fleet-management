# Auditoría KMDS — Cierre de hallazgos y hardening (2026-12-22)

- Alcance: A-01, O-01, A-03, O-02, O-03, O-04, P-01-API y conflicto KMDS-007 ↔ `motion-fleet.mdc`.
- Sin cambios: transiciones de navegación, Shared Element Transitions aprobadas, tabs/accordions/progreso `scaleX`, QR, fallback de View Transitions, reduced motion, foco de fidelización, L-01…L-06, M-07, M-08.
- Stack real: Angular 22.2 (no 20). Ruta real del normalizador HTTP: `src/app/core/http/api-error.ts`.
- Datos: negocio postobom en solo lectura. Todo método distinto de GET quedó bloqueado por fixtures (`__kmdsNet.blocked`); el portal se consultó con el seed `ABC123` / `1234567890` en un contexto aislado.

## Fase 0 — Diagnóstico

| Hallazgo           | Estado al empezar        | Evidencia                                                                                                                                                                                                                              | Acción                                                                           |
| ------------------ | ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| A-01               | Pendiente                | Órdenes: sin `aria-controls`, sin roving `tabindex`, sin flechas. Inventario y portal: `aria-controls` apuntaba a paneles que no existen (`@if`), sin roving ni teclado. Cámara: pestañas sin panel. Programa: flechas sin Home/End.   | Corregido en los 5 grupos con activación automática (paneles locales y baratos). |
| O-01               | Pendiente                | Con 2+ tarjetas, varios botones «Registrar visita» / «Agregar a Wallet» con el mismo nombre.                                                                                                                                           | Corregido: nombre con el programa (y el cliente si el documento es compartido).  |
| A-03               | Pendiente                | Región `aria-live="polite"` con `role="status"` anidado en cada toast; los errores se anunciaban como polite.                                                                                                                          | Corregido: dos regiones persistentes sin anidar.                                 |
| O-02               | Pendiente                | `column-reverse` en `dialog-actions-mobile-stack` y en el bloque global de `styles.scss` (6 diálogos).                                                                                                                                 | Corregido con `column`.                                                          |
| O-03               | **Ya resuelto**          | Material 22 con densidad −1 mantiene `--mat-icon-button-touch-target-display: block`: el `more_vert` ya tenía una zona de 48 × 48 (hit-test en el anillo de 4 px: 4/4 en 360, 390 y 1440). El informe medía la caja visual de 40 × 40. | Sin cambios de código (se probó una regla y se retiró por redundante).           |
| O-04               | Pendiente (doc ≠ código) | El código acorta el morph en `pointer: coarse` a `moderate`; `MOTION-PATTERNS` decía «crossfade sin morph de tamaño».                                                                                                                  | Decisión KMDS-017 y documentos alineados al código. Sin cambios de CSS.          |
| P-01-API           | Pendiente                | Con cuerpo en texto (`responseType: 'text'`), Blob o status 0 se mostraba `HttpErrorResponse.message` («Http failure response for <url>…»).                                                                                            | Corregido en `toApiError`.                                                       |
| Conflicto de regla | Pendiente                | KMDS-007 aceptaba transiciones de sombra; la regla 4 de `motion-fleet.mdc` prohibía `box-shadow` sin matiz.                                                                                                                            | KMDS-016 + regla 4 + `MOTION-IMPLEMENTATION` §7 unificados.                      |

## Cambios

### A-01 — Pestañas WAI-ARIA

- `src/app/shared/a11y/tablist-keyboard.ts` (+ spec): `tablistKeyTarget(key, index, count)` devuelve el índice para ArrowLeft/ArrowRight (con ciclo), Home y End; ignora el resto.
- Órdenes, inventario, portal, cámara y programa de fidelización: `aria-selected`, roving `tabindex` (0 en la activa, −1 en el resto), `aria-controls` solo cuando el panel existe, panel con `role="tabpanel"` + `aria-labelledby`, `preventDefault` en las teclas manejadas (End/Home no desplazan la página). El portal gana `aria-label` en el `tablist`.
- Rutas sin cambios: inventario y programa ya sincronizaban `?tab=` al cambiar de pestaña; el teclado reutiliza el mismo `setView` / `selectTab`.

### O-01 — Nombres accesibles del escritorio

- `registerActionLabel` / `walletActionLabel` en `loyalty-desk.page.ts`: «Registrar visita en {programa}», «Agregar a Wallet: tarjeta {programa}»; con documento compartido se añade el cliente. Contienen el texto visible (WCAG 2.5.3).
- Spec nuevo `loyalty-desk.page.spec.ts` (stubs de `matchMedia` y `scrollIntoView` para jsdom).

### A-03 — Toasts

- `fleet-toast-host.ts`: dos regiones persistentes; `danger` → `role="alert"` con prefijo oculto «Error:»; `info` / `success` → `role="status"` + `aria-live="polite"`. Sin roles anidados; cada aviso se anuncia una vez, al insertarse. Animación de entrada y salida intacta.

### O-02 — Orden de acciones en móvil

- `_dialogs.scss` (`dialog-actions-mobile-stack`) y el bloque global de `styles.scss`: `column-reverse` → `column`. En los 6 diálogos el DOM ya tenía secundarias primero y primaria al final: la primaria queda abajo (zona del pulgar), plana y full-width, y el orden visual coincide con el DOM y con Tab. Sin `tabindex` ni `order`.
- `DIALOGS.md` y `.cursor/rules/dialogs-fleet.mdc` actualizados (prohíben `column-reverse` / `order` que separen el orden visual del de tabulación).

### O-04 — Morph de shared element en táctil (KMDS-017)

- Política: en `pointer: coarse` se conserva el morph de caja con duración `moderate` y easing `emphasized`; un elemento nombrado por navegación; sin pareja, fundido (`:only-child`); sin animación con reduced motion.
- Docs: `MOTION-DESIGN-SYSTEM.md` (KMDS-017), `MOTION-PATTERNS.md` §2, `MOTION-IMPLEMENTATION.md` §4. Comentario en `_motion-primitives.scss`. Sin cambios de CSS.

### Conflicto KMDS-007 ↔ regla (KMDS-016)

- Preferidas: `transform` / `opacity`. Permitidas como feedback: `color`, `background-color`, `border-color`, `outline-color`. `box-shadow` solo si comunica algo y nunca en hover, press o filas; las sombras estáticas no se tocan. Prohibido `transition: all` y layout para simular progreso (`scaleX`).
- Actualizados: KMDS-007, KMDS-016 y la lista «Prohibido siempre» (§8) de `MOTION-DESIGN-SYSTEM.md`, `MOTION-IMPLEMENTATION.md` §7 y la regla 4 de `motion-fleet.mdc`.
- Inventario de transiciones de `box-shadow`: foco (`motion-focus`, controles, login), estado activo (pestañas de la cámara), selección (radio del diálogo de negocio) y M-07: todas comunican estado. El único hover con sombra animada (opciones del diálogo de negocio del login) queda registrado en la excepción de marca existente (§9).

### P-01-API

- `toApiError`: parsea el JSON de cuerpos en texto; ignora Blob; une `message` en arreglo; si no hay mensaje usable, uno por estado (0 = sin conexión, 5xx = servidor, resto = genérico). Nunca usa `HttpErrorResponse.message`. El error original queda en `cause`. `SELECT_BUSINESS` y `ACCOUNT_EXISTS` funcionan también con cuerpo en texto.
- Spec nuevo `api-error.spec.ts` (13 casos). Sin cambios de contrato ni refactor HTTP.
- Límite: un Blob de error (QR de Wallet) no se puede leer de forma síncrona; muestra el mensaje genérico en lugar del del API.

## Matriz de pruebas

Chrome (DevTools MCP), `ng serve`. «Táctil» = emulación `mobile,touch` (`pointer: coarse` verificado).

| Caso                                                                              | 360 × 740 | 390 × 844 | 834 × 1112 | 1440 × 900 | Resultado                                                                              |
| --------------------------------------------------------------------------------- | --------- | --------- | ---------- | ---------- | -------------------------------------------------------------------------------------- |
| Pestañas inventario: →, ciclo, Home, End, foco visible, `aria-controls` existente | ✔         | —         | —          | —          | PASS                                                                                   |
| Pestañas orden: ← desde la primera (ciclo), Home, →, roving, ruta intacta         | ✔         | —         | roving ✔   | —          | PASS                                                                                   |
| Pestañas portal: End, → en la última (ciclo), `aria-label` del tablist            | —         | —         | —          | ✔ (1024)   | PASS                                                                                   |
| Pestañas programa: End, Home, foco visible                                        | —         | ✔         | —          | —          | PASS                                                                                   |
| Pestañas cámara                                                                   | —         | —         | —          | —          | NOT EXECUTED (requiere asistente + dispositivo); revisión de código + helper con tests |
| O-01 nombres únicos (documento KMDS1002, 2 tarjetas)                              | —         | ✔         | —          | —          | PASS (4/4 únicos, contienen el texto visible)                                          |
| O-02 diálogo Completar: orden visual = DOM = Tab, primaria plana abajo            | ✔         | —         | fila ✔     | —          | PASS                                                                                   |
| O-03 `more_vert`: botón 40, zona 48, anillo de 4 px 4/4, fuera de 48 px no        | ✔         | ✔         | —          | ✔          | PASS (ya resuelto)                                                                     |
| A-03 toasts: `alert` con «Error:», `status` polite, sin anidar                    | ✔         | —         | —          | —          | PASS                                                                                   |
| P-01-API: vista previa (POST texto → 409) muestra el mensaje del API, sin URL     | —         | —         | ✔          | —          | PASS                                                                                   |
| Fallback sin `startViewTransition` (3 rutas)                                      | —         | ✔         | —          | —          | PASS, sin errores                                                                      |
| Consola (errores / avisos)                                                        | —         | ✔         | —          | —          | 0                                                                                      |
| Escrituras                                                                        | —         | —         | —          | —          | 0 (salvo el POST de vista previa, bloqueado a propósito)                               |
| Reduced motion                                                                    | —         | —         | —          | —          | Sin cambios de movimiento en esta pasada; validado en pasadas previas                  |

Evidencia (`evidence/`): `2026-12-22-o02-complete-dialog-360.png`, `2026-12-22-a03-toasts-360.png`, `2026-12-22-a01-portal-tabs-1024.png`, `2026-12-22-p01-preview-error-834.png`.

### NOT EXECUTED

Cámara QR real, iOS, Android, Safari, Firefox, VoiceOver, TalkBack, NVDA. Los anuncios de las regiones vivas se verificaron por estructura DOM, no con lector de pantalla.

## Validación automática

- `ng test`: 70 archivos, 450 tests, PASS, sin errores no manejados (línea base: 67 / 430).
- `npm run build`: OK. Avisos: NG8011 (previo) y presupuesto inicial de 500 kB superado por 562 B (500,56 kB). HEAD mide 499,76 kB; el aumento acumulado de las tres pasadas es `main` +0,59 kB (sobre todo `api-error.ts`, que cargan todos los repositorios HTTP) y `styles` +0,22 kB (reglas de press de L-05). Es un aviso, no un error; decidir si se ajusta el presupuesto o se recorta.
- `code-map:update` + `code-map:validate`: OK.

## Pendientes e incidencias independientes

| ID         | Descripción                                                                                                                                                                                                                  | Tipo                                        |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| P-02       | Restauración de scroll al navegar                                                                                                                                                                                            | Incidencia independiente (fuera de alcance) |
| O-05       | Arquitectura del portal                                                                                                                                                                                                      | Deuda registrada                            |
| O-06       | Con un diálogo abierto, los toasts quedan bajo el overlay (`z-toast` 400 < overlay 1000) y dentro de `app-root`, que Material marca `aria-hidden`: un error durante un diálogo no se ve ni se anuncia. Previo a este cambio. | Nuevo, MEDIUM                               |
| O-07       | La acción única de fila (`.row-action`, botón de texto) mide 40 px de alto sin zona ampliada. No había datos con acción única para verificarlo en navegador; no se cambió.                                                   | Nuevo, LOW                                  |
| WCAG 2.2.1 | Los errores se cierran solos a los 5 s; con `role="alert"` se anuncian, pero la lectura visual puede ser corta.                                                                                                              | Observación                                 |

M-07 y M-08 siguen aceptados sin cambios.
