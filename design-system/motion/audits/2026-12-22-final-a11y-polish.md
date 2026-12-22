# Auditoría KMDS — Final Accessibility Polish & Focus Integrity (2026-12-22)

- Alcance: posición de toasts sobre diálogos en móvil (O-06 residual), foco tras escribir en «Completar orden», `valuemax="0"` del kilometraje, re-anuncio por la re-elevación del popover, verificación de la pausa de toasts.
- Sin cambios: Motion Design System, tokens, KMDS-016/017, Shared Element Transitions, navegación, arquitectura de toasts (host único, top layer, regiones A-03), política de duración, contratos, modelos, permisos y diseño general de diálogos. Sin dependencias nuevas ni commits.
- Datos: postobom en solo lectura. Escrituras bloqueadas por fixtures (409); el éxito de «Completar» se simuló en memoria (`PATCH` y `POST …/complete` respondidos por fixture). Sin cámara ni escáner.
- Base de pruebas: 468. Final: 476 (+8).

## Diagnóstico

| Defecto                     | Evidencia                                                                                                                                                                                                                                                                                   | Causa raíz                                                                                                                                                                                              |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Toast sobre el título (360) | Panel en `y=49`, título 50–97. Toasts desde `y=76` (bajo un topbar que con diálogo está tras el backdrop); error de 3 líneas + éxito hasta `y=225`. `evidence/2026-12-22-polish-o06-before-360.png`                                                                                         | En móvil la posición no distinguía «hay diálogo»: se quedaba bajo el topbar y la pila crecía en vertical sobre la franja del título                                                                     |
| Foco en `body` tras error   | Recorrido medido: `#complete-mileage` → «Procesando…» (~87 ms, `restoreFocus` de MatDialog) → `body` (~120 ms)                                                                                                                                                                              | El CTA que abrió el diálogo pasa a `[disabled]` nativo mientras corre la mutación; Chrome saca el foco de un control deshabilitado. En éxito además el CTA desaparece (orden completada)                |
| `valuemax="0"`              | CDP `Accessibility.getFullAXTree` en un documento vacío: `type=number min=100000` → `valuemin 100000, valuemax 0`. `aria-valuemax=""` y `max=""` siguen en 0. `type=text inputmode=numeric` → `textbox` sin rango                                                                           | Comportamiento nativo de Chromium para `type=number` sin `max`; la app no lo genera. No se puede retirar sin cambiar el tipo. Decisión del usuario: migrar a `fleetInteger` (regla `formularios-fleet`) |
| Re-anuncio del popover      | Réplica aislada: `hidePopover()` + `showPopover()` producen 0 mutaciones de DOM en las regiones; el contenido persiste; solo se emite `toggle: open` (el cierre se fusiona). El estado intermedio calcula `display: none`. En Chromium el id AX = id DOM: no sirve para detectar recreación | Sin evidencia de re-anuncio a nivel DOM, pero no se puede descartar que un lector trate el `alert` como nuevo tras el `display: none` intermedio. Mecanismo sin cambios (sin evidencia para tocarlo)    |

## Cambios

- `fleet-toast-host.ts`: señal `overDialog` (CDK `Dialog.openDialogs`, actualizada en `afterOpened` / `afterAllClosed`) → clase `is-over-dialog`. Solo por debajo de 640 px: anclaje a `$spacing-2xs` + safe area, pila en una celda (`grid-area: 1 / 1`, el último encima, `alert` sobre `status`) y mensaje limitado a 2 líneas. Escritorio y tablet sin cambios. Mismo host, misma top layer, mismas animaciones.
- `order-detail.page.html`: CTA del ciclo de vida (cabecera y dock) con `disabledInteractive` (sigue enfocable, `aria-disabled`, Material bloquea el clic; `runStatus` conserva su guarda) y clase `order-primary-action`; el del dock gana `aria-busy` como el de cabecera.
- `order-detail.page.ts`: `recoverLostFocus()` tras éxito y error. En `afterNextRender`, solo si el foco está en `body`, nulo o desconectado: CTA visible (`checkVisibility`) o, sin él, el H1 de la página con `tabIndex = -1`. Consulta en el momento; no guarda referencias.
- `order-complete-dialog.*`: km con `type="text" inputmode="numeric" autocomplete="off" fleetInteger` (vista `100.000`, control `number`). Mínimo y obligatorio siguen en el `FormControl`; se retira el atributo `[min]` (sin efecto en texto).
- `DIALOGS.md`: nota de toasts en móvil.

## Pruebas nuevas (+8)

| Archivo                         | Prueba                                                                                      |
| ------------------------------- | ------------------------------------------------------------------------------------------- |
| `fleet-toast-dialog.spec.ts`    | Modo «sobre diálogo» activo con diálogos apilados y desactivado al cerrar el último         |
| `order-detail.page.spec.ts`     | Durante la mutación el CTA es enfocable (`aria-disabled`, no `disabled`) y conserva el foco |
| `order-detail.page.spec.ts`     | Error: el foco sigue en «Completar»                                                         |
| `order-detail.page.spec.ts`     | Error con foco perdido: vuelve al CTA, nunca a `body`                                       |
| `order-detail.page.spec.ts`     | Éxito: sin CTA, el foco va al H1 (`tabIndex -1`)                                            |
| `order-complete-dialog.spec.ts` | Texto numérico sin `min`/`max`/`aria-valuemax`, vista con miles                             |
| `order-complete-dialog.spec.ts` | `30.500 km` escrito → control `30500` → cierra con 30500                                    |
| `order-complete-dialog.spec.ts` | Vacío no cierra                                                                             |

Las dos pruebas de recuperación de foco fallan con la recuperación desactivada y pasan con ella (comprobado).

## Resultados

| Verificación                                    | Resultado    | Evidencia                                                                                                                          |
| ----------------------------------------------- | ------------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| Toast sobre «Completar orden» 360×740           | PASS         | Pila 4–71, texto del título desde 73; diálogo sin moverse (panel 49); foco en `#complete-mileage`. `polish-o06-after-360.png`      |
| Toast sobre «Completar orden» 390×844           | PASS         | Pila 4–71, panel desde 99. `polish-o06-after-390.png`                                                                              |
| Diálogo alto (QR Wallet) 390 / 360              | PASS         | Título libre (116 / 99). A 360 tapa parcialmente el icono decorativo `qr_code_2`. `polish-o06-qr-390.png`, `polish-o06-qr-360.png` |
| Diálogo corto (confirm/result)                  | PASS STATIC  | Centrados; la pila ocupa como máximo 4–71 px                                                                                       |
| Cerrar diálogo → toasts bajo el topbar          | PASS         | Clase retirada; toasts en 76 / 138                                                                                                 |
| Toques a través del cuerpo del toast (táctil)   | PASS         | `elementFromPoint` sobre el cuerpo → cabecera del diálogo; «Cerrar» 48×48 recibe el toque                                          |
| 834 / 1440 sin cambios                          | PASS         | Abajo a la derecha, sin solape con el panel, sin recorte de líneas. `polish-o06-834.png`, `polish-o06-1440.png`                    |
| Foco tras error (navegador, 409 de fixture)     | PASS         | `#complete-mileage` → «Procesando…» → «Completar»; nunca `body`                                                                    |
| Foco tras éxito (navegador, respuesta simulada) | PASS         | «Procesando…» → H1 «Orden #OT-000001»                                                                                              |
| Foco éxito / error                              | PASS UNIT    | 4 pruebas                                                                                                                          |
| Kilometraje en el árbol de accesibilidad        | PASS         | `textbox "Kilometraje al cierre"`, descripción «Mínimo 100.000 km.», sin `valuemin`/`valuemax`. `polish-km-360.png`                |
| Validación de mínimo (escritura real `50000`)   | PASS         | Error en línea, `aria-invalid=true`, foco en el campo, sin peticiones                                                              |
| Pausa por foco (Tab real)                       | PASS         | Toast de 6 s: `focusin` 1108 ms, `focusout` 10 873 ms, retirada 15 917 ms (5044 ms tras soltar; quedaban 4892 + salida)            |
| Pausa por hover (puntero fino, 1440)            | PASS         | Toast de 20 s: `mouseenter` 5231, `mouseleave` 7153, retirada 22 072 ms                                                            |
| Sin captura táctil fuera de «Cerrar»            | PASS         | `pointer-events: none` en táctil; ver fila de toques                                                                               |
| Cierre manual (toque real)                      | PASS         | Solo se retira ese aviso; el foco sigue en «Completar»                                                                             |
| Varios avisos                                   | PASS         | 3 avisos sobre diálogo en una celda (error encima); 2 avisos sin diálogo apilados                                                  |
| Re-anuncio al re-elevar el popover              | NOT EXECUTED | Sin lector de pantalla real. Evidencia DOM recogida (arriba); no se declara resuelto. Prueba manual abajo                          |
| `ng test` (unit + integración)                  | PASS         | 476 / 476, 72 archivos                                                                                                             |
| `ng build`                                      | PASS         | Inicial 501,36 kB (igual que antes); avisos de presupuesto y NG8011 de `loyalty-desk` preexistentes                                |
| `tsc` app + spec                                | PASS         |                                                                                                                                    |
| Prettier (archivos tocados)                     | PASS         |                                                                                                                                    |
| `code-map:update` + `validate`                  | PASS         |                                                                                                                                    |
| Consola                                         | PASS         | Sin errores ni avisos                                                                                                              |

## Prueba manual — re-anuncio (NVDA, VoiceOver, TalkBack)

Preparación: sesión en `/app/orders/<orden en progreso>` con escrituras bloqueadas (fixtures) o un entorno de pruebas.

1. Sin diálogo, provocar un error (p. ej. fallo de red simulado) para que aparezca un toast de error persistente o de 10 s. Anotar el anuncio («Error: …»).
2. Con el toast aún visible, abrir «Completar» (abre el diálogo y re-eleva el host).
3. Esperado: el lector anuncia el diálogo («Completar orden, diálogo») y **no** repite «Error: …».
4. Repetir con un toast de éxito (`status`) visible.
5. Repetir abriendo un segundo diálogo encima (p. ej. confirmación) con el toast visible.

| Lector               | Navegador      | Paso 3 | Paso 4 | Paso 5 |
| -------------------- | -------------- | ------ | ------ | ------ |
| NVDA 2024+ (Windows) | Chrome / Edge  |        |        |        |
| VoiceOver (macOS)    | Safari, Chrome |        |        |        |
| VoiceOver (iOS)      | Safari         |        |        |        |
| TalkBack (Android)   | Chrome         |        |        |        |

Si algún lector repite el aviso: sustituir la re-elevación por una que no pase por `display: none` (p. ej. mover solo cuando no hay avisos activos) y volver a probar. No cambiar sin este resultado.

## Riesgos residuales

- Mensajes de más de dos líneas sobre un diálogo en móvil se recortan visualmente («…»); el texto completo está en la región viva y se anuncia entero.
- Con varios avisos sobre un diálogo en móvil solo se ve el más reciente (el error encima); los demás siguen en el árbol de accesibilidad y su «Cerrar» queda tapado hasta cerrar el de encima.
- En diálogos altos a 360 la pila tapa parcialmente el icono decorativo superior (QR Wallet).
- Las regiones `alert`/`status` son atómicas por rol: al añadir un aviso, algunos lectores leen la región entera (avisos anteriores incluidos). Sin cambios en esta intervención (A-03).
- Si el viewport cruza 640 px con el diálogo abierto, el CTA que lo abrió puede quedar oculto por CSS y `restoreFocus` cae en `body` al cancelar (observado solo al emular el cambio de tamaño; la recuperación de foco solo corre tras escribir).
- Re-anuncio por re-elevación: pendiente de la prueba manual.
