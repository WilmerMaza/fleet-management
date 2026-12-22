# Auditoría KMDS — Accessibility & Feedback Hardening (2026-12-22)

- Alcance: O-06 (toasts bajo diálogos), O-07 (acciones de fila), WCAG 2.2.1 (duración de toasts), D-01 (padding de diálogos, pedido explícito «vuelve a validar el modal de completar orden»), O-08 (toasts sin host fuera del shell).
- Sin cambios: animaciones KMDS aprobadas (entrada/salida de toasts, diálogos, navegación, Shared Element Transitions, tabs, accordions, `scaleX`, QR, fallback de View Transitions), tokens de duración/easing, KMDS-016/017, contratos de backend, modelos, permisos.
- Datos: postobom en solo lectura. Todo método distinto de GET quedó bloqueado por fixtures (409 `KMDS_FIXTURE_BLOCKED`); la emisión de pases Wallet se respondió con fixture.
- Decisiones validadas por el usuario tras la Fase 0: O-06 opción B, política de duración propuesta, O-07 zona táctil de 48 px sin cambio visual, D-01 bloque global «Content inset canónico».

## Fase 0 — Diagnóstico

| Hallazgo   | Estado                | Evidencia                                                                                                                                                                                                                                   | Causa raíz                                                                                                                                                                                                           | Archivos                                                   | Solución                                                                                                       |
| ---------- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| O-06       | Reproducido           | Con «Completar orden» abierto: `app-root[aria-hidden=true]`; los toasts no estaban en el árbol de accesibilidad y el overlay los tapaba; foco en `#complete-mileage`. `evidence/2026-12-22-o06-dialog-toast-hidden-360.png`                 | Host dentro de `admin-shell` (dentro de `app-root`), que CDK oculta al abrir un diálogo. Además, CDK 22 pinta cada overlay como `popover="manual"` en la top layer: ningún `z-index` compite (descubierto en Fase 1) | `admin-shell.html`, `fleet-toast-host.ts`, `_z-index.scss` | B: host único en `.cdk-overlay-container`, popover manual siempre abierto y re-elevado en `Dialog.afterOpened` |
| O-08       | Confirmado en código  | El host solo existía en el shell; `invitation.page.ts` (ruta auth) llamaba a `toast.*` sin host                                                                                                                                             | Host acoplado al layout                                                                                                                                                                                              | `app.ts`, `admin-shell.*`                                  | Montar el host una vez desde `App`                                                                             |
| O-07       | Reproducido           | Acción única «Editar» de 91 × 40 sin zona ampliada (0/4 puntos a 3 px fuera) en `/app/roles` (roles de sistema) y en la propia fila de `/app/users`; 360 y 1440. No depende de hover. `evidence/2026-12-22-o07-roles-single-action-360.png` | `.row-action` con `min-height: $control-height` (40)                                                                                                                                                                 | `fleet-table.scss`                                         | Pseudo-elemento de 48 px de alto, sin cambio visual                                                            |
| WCAG 2.2.1 | Reproducido en código | Info/éxito 3,5 s, error 5 s, sin pausa                                                                                                                                                                                                      | `setTimeout` fijo                                                                                                                                                                                                    | `fleet-toast.service.ts`, `fleet-toast-host.ts`            | Política por tono + pausa con hover/foco                                                                       |
| D-01       | Reproducido           | Completar orden: texto a 1 px del borde; QR de tarjeta: 18 px y panel de 743 px en 740; escáner: 20 px. Confirm / result correctos (envuelven el contenido)                                                                                 | Reset global de `styles.scss` (0,2,1) gana a `mat-dialog-content` encapsulado (0,1,1); el footer ya se restauraba globalmente, el cuerpo no                                                                          | `styles.scss`, SCSS de los 3 diálogos                      | Bloque global «Content inset canónico»                                                                         |

Hallazgo adicional durante la verificación (F-01): `<form (ngSubmit)>` con solo `ReactiveFormsModule` y sin `[formGroup]` no tiene directiva que emita `ngSubmit` ni cancele el envío nativo. Pulsar «Completar orden» recargaba la página (GET de documento a `…?`) en vez de cerrar el diálogo con el kilometraje. Mismo patrón en `role-form.page.html` (guardar rol). Ya estaba en `HEAD`.

## Alternativas O-06

| Opción                                             | Resultado                                                                                                                                                                                                                                                                                                                                              |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| A — host hijo de `body` con `aria-live`            | Expuesto, pero el atributo en el host choca con las dos regiones de A-03 (anidación/duplicado) y no resuelve el apilamiento                                                                                                                                                                                                                            |
| **B — host en `.cdk-overlay-container` (elegida)** | CDK nunca oculta el contenedor; las regiones `alert`/`status` se conservan; no toca el foco. Como los overlays de CDK 22 son popovers de la top layer, el host también es `popover="manual"` (CDK exime a `[popover]` de `aria-hidden`) y se re-eleva en `Dialog.afterOpened`. Sin soporte de popover: `$z-overlay-toast` (1010) dentro del contenedor |
| C — subir `z-index` del host actual                | Descartada: seguiría oculto para lectores y bajo la top layer                                                                                                                                                                                                                                                                                          |

## Cambios

### O-06 / O-08 — Toasts

- `app.ts`: monta el único `FleetToastHostComponent` con `import()` tras el primer render (`createComponent` + `ApplicationRef.attachView`). Cubre rutas sin shell (auth, invitación, portal) y deja CDK overlay/dialog fuera del bundle inicial. `admin-shell` ya no lo monta.
- `fleet-toast-host.ts`: al crearse mueve su elemento a `.cdk-overlay-container`; si el navegador soporta popover, `popover="manual"` + `showPopover()` y re-elevación (`hidePopover` + `showPopover`) en cada `Dialog.afterOpened`. `:host` anula los estilos UA de `[popover]` (lienzo transparente, `pointer-events: none`). Regiones A-03 sin cambios.
- Cerrar con el puntero no mueve el foco (`mousedown` + `preventDefault`): antes el foco caía en `body` con el diálogo abierto; ahora sigue en `#complete-mileage`.
- `_z-index.scss`: `$z-overlay-toast: 1010` (respaldo sin popover; `$z-toast` sigue en uso por el shell).

### WCAG 2.2.1 — Duración

| Tipo                                                  | Comportamiento                                                                                              |
| ----------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Info / éxito                                          | Se cierran solos: 4 s + 50 ms por carácter a partir de 40, tope 7 s                                         |
| Error recuperable (`error()`, ~77 llamadas)           | 10 s                                                                                                        |
| Error importante (`error(msg, { persistent: true })`) | No vence; solo «Cerrar». Opt-in: no se migró ninguna llamada                                                |
| Todos los que vencen                                  | Pausa reentrante con hover (puntero fino) y foco; reanuda con el tiempo restante. Siempre hay cierre manual |

- `show(message, tone, options)` sustituye el tercer argumento numérico por `{ durationMs?, persistent? }`; ningún consumidor externo lo usaba. `success` / `error` aceptan opciones y devuelven el id.
- En táctil el cuerpo del aviso sigue sin capturar toques (solo «Cerrar», 48 px); con puntero fino recibe hover para pausar.
- Cumplimiento: 2.2.1 se satisface porque el usuario puede detener el vencimiento (hover/foco) y cerrar manualmente, y los errores que exigen acción van en línea o como persistentes. Lo que exige corregir un formulario o diálogo se queda en línea (p. ej. `#complete-mileage-error`, `role="alert"`).

### O-07 — Acción única de fila

- `fleet-table.scss`: `.row-action { position: relative }` + `::before` con `inset: calc((40px − 48px) / 2) 0` → zona de 48 px de alto. Caja visual 91 × 40 sin cambios (densidad de cabina). El menú `more_vert` ya tenía 48 × 48 (O-03); no se tocó.
- WCAG 2.5.8 (AA, 24 × 24) ya se cumplía; esto alinea con el objetivo KONTI de 48 px (cercano a 2.5.5 AAA, 44 px).

| Viewport   | Caja    | Zona | 3 px fuera | 5 px fuera | Contexto        | Separación entre acciones         |
| ---------- | ------- | ---- | ---------- | ---------- | --------------- | --------------------------------- |
| 360 × 740  | 91 × 40 | 48   | sí / sí    | no         | card            | 80 px                             |
| 390 × 844  | 91 × 40 | 48   | sí / sí    | no         | card            | 80 px                             |
| 834 × 1112 | 91 × 40 | 48   | sí / sí    | no         | tabla (fila 49) | 9 px de caja; zonas sin solaparse |
| 1440 × 900 | 91 × 40 | 48   | sí / sí    | no         | tabla (fila 49) | 9 px de caja; zonas sin solaparse |

### D-01 — Padding de diálogos

- `styles.scss`, tras «Footer inset canónico»: completar orden (`padding: 0 24 16`, el top lo anula igualmente `.mat-mdc-dialog-title + .mat-mdc-dialog-content` de Material, especificidad 0,3,0; `max-height: min(60vh, 28rem)`), QR (`0 24 16`), escáner (`sm md`; `md 24 sm` desde tablet). Se quitó el padding muerto de los SCSS encapsulados.
- QR: `max-height: calc(100dvh − 32px)` en el contenedor, cabecera y pie fijos, cuerpo con scroll. Antes el panel medía 761 px en 740 y la superficie (`overflow: hidden`) recortaba los botones.
- `DIALOGS.md`: regla anti-regresión D-BODY y nota de toasts con diálogo abierto.

| Diálogo                                      | 360                                          | 390              | 834                         | 1440             |
| -------------------------------------------- | -------------------------------------------- | ---------------- | --------------------------- | ---------------- |
| Completar orden (inset texto / cabe)         | 25 px / sí (scroll interno)                  | 25 / sí (scroll) | 25 / sí                     | 25 / sí          |
| QR tarjeta (inset / cabe / botones visibles) | 25 / sí (710 px, cuerpo con scroll) / 3 de 3 | 25 / sí / 3 de 3 | 32 (centrado) / sí / 3 de 3 | 32 / sí / 3 de 3 |
| Escáner / cámara                             | NOT EXECUTED (privacidad, ver incidencia)    | —                | —                           | —                |

### F-01 — Envío nativo de formularios

- `order-complete-dialog.html` y `role-form.page.html`: `(submit)="$event.preventDefault(); …"`. Specs nuevos verifican `defaultPrevented` y la llamada.
- Verificado en navegador: el envío cierra el diálogo; la escritura bloqueada (409) muestra «Error: Bloqueado por la auditoría» en la región `alert`.

## Matriz de pruebas O-06

| #   | Caso                                | Unit (jsdom + `MatDialog` real) | Navegador (Chrome, CDP)                                                                                                                                              |
| --- | ----------------------------------- | ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Éxito con diálogo abierto           | PASS                            | PASS — `status`, expuesto, arriba, foco en diálogo                                                                                                                   |
| 2   | Error de servidor con diálogo       | PASS                            | PASS — flujo real: POST bloqueado → `alert`                                                                                                                          |
| 3   | Error de validación con diálogo     | PASS (en línea + toast)         | PASS — `#complete-mileage-error` en línea                                                                                                                            |
| 4   | Cerrar el diálogo con toast visible | PASS                            | PASS — toast sigue; `app-root` vuelve a exponerse                                                                                                                    |
| 5   | Abrir otro diálogo / reabrir        | PASS (dos apilados)             | PASS — al reabrir, toast arriba y expuesto                                                                                                                           |
| 6   | Varios toasts                       | PASS                            | PASS — 1 `alert` + 1 `status`, sin anidación                                                                                                                         |
| 7   | Foco permanece en el diálogo        | PASS                            | PASS — incluso tras «Cerrar» con clic real                                                                                                                           |
| 8   | Árbol de accesibilidad real         | —                               | PASS — `alert`/`status` como hermanos del `dialog` en el snapshot de Chrome                                                                                          |
| 9   | Pausa por hover/foco                | PASS (eventos) + servicio       | PARCIAL — `pointer-events: auto` y hit-test del cuerpo OK; la herramienta `hover` de DevTools no logró interactuar con el elemento en top layer (el `click` real sí) |
| 10  | Ruta sin shell (`/portal`)          | PASS (`App` monta 1 host)       | PASS — host único, toast visible                                                                                                                                     |

Evidencias: `evidence/2026-12-22-o06-dialog-toast-fixed-360.png`, `evidence/2026-12-22-o06-dialog-toast-1440.png`, `evidence/2026-12-22-d01-qr-dialog-360.png`.

## QA

| Comprobación                   | Resultado                                                                                                                                                                                     |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ng test`                      | 72 archivos, 468 pruebas PASS                                                                                                                                                                 |
| `tsc` app + spec               | PASS                                                                                                                                                                                          |
| `ng build`                     | PASS; inicial 501,37 kB (aviso de presupuesto 500 kB, como antes: 500,56 kB; HEAD 499,76). Montar el host directo en `App` subía a 601,74 kB y con `@defer` a 509,14 kB; se eligió `import()` |
| Prettier (archivos tocados)    | PASS                                                                                                                                                                                          |
| `code-map:update` + `validate` | PASS, sin errores ni avisos                                                                                                                                                                   |
| Consola (Chrome)               | Sin errores ni avisos                                                                                                                                                                         |

## NOT EXECUTED

- Lectores de pantalla reales: NVDA, JAWS, VoiceOver (macOS/iOS), TalkBack. El árbol de accesibilidad de Chrome sí se comprobó.
- Re-anuncio al re-elevar el popover (`hidePopover` + `showPopover` en la misma tarea): sin lector real no se puede afirmar que no se repita el aviso vigente.
- Diálogos de escáner QR y cámara abiertos en vivo: al medir el escáner en Fase 0 se activó la cámara real del equipo; se cerró de inmediato (0 pistas de vídeo), se borró la captura y no se volvieron a abrir.
- Hover real sobre el toast (limitación de la herramienta; cubierto por unit + hit-test).

## Observaciones

- En móvil (< 640) el toast arriba puede tapar el título del diálogo mientras está visible; en táctil no captura toques y vence solo.
- Tras cerrar «Completar orden» con escritura fallida, el foco quedó en `body` (la página re-renderiza el disparador). Previo a esta intervención; no corregido.
- El input de kilometraje expone `valuemax="0"` en el árbol de accesibilidad (atributo `max` vacío). Previo; no corregido.

## Veredicto

**PASS WITH OBSERVATIONS** — O-06, O-07, WCAG 2.2.1, D-01, O-08 y F-01 resueltos y verificados en 4 viewports; quedan sin ejecutar las pruebas con lector de pantalla real y los diálogos de cámara.
