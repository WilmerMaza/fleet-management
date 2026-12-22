# Auditoría KMDS — Accessibility Closure & Residual Edge Cases (2026-12-22)

- Alcance: varios toasts sobre un diálogo en móvil, restauración de foco tras cambio de viewport o rotación, toast sobre el diálogo QR a 360, re-anuncio de regiones vivas.
- Sin cambios: tokens KMDS, KMDS-016/017, Shared Element Transitions, duraciones, curvas y animaciones, arquitectura de toasts (host único, top layer, dos regiones, re-elevación del popover), política de duración del servicio, contratos, modelos, permisos y lógica de negocio. Sin dependencias nuevas ni commits.
- Datos: postobom en solo lectura; escrituras bloqueadas por fixtures. Sin cámara ni escáner (el QR se abrió con datos de prueba en memoria).
- Pruebas: base 476 → final 485 (+9).

## Diagnóstico (antes de tocar código)

| #   | Escenario                              | Evidencia                                                                                                                                                                                                                            | Causa raíz                                                                                                                                                                                                                                    |
| --- | -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | 3 toasts sobre «Completar orden» a 360 | Error persistente, éxito e info en la misma celda (`y` 4–54); solo se ve el error. Los «Cerrar» tapados no reciben el toque (hit-test cae en el del error). Éxito e info vencieron sin haberse visto. Ningún indicador de pendientes | La pila de una celda (tarea anterior) ocultaba visualmente los avisos de debajo pero su temporizador seguía corriendo; nada informaba de que había más                                                                                        |
| 1b  | Altura de la pila                      | Tras añadir el contador: un aviso de una línea encima de otro de dos medía 67 px con hueco vacío (la grilla estira cada celda al más alto)                                                                                           | `align-items: stretch` de la grilla y avisos tapados pintados debajo                                                                                                                                                                          |
| 2   | Foco tras cruzar breakpoint            | 1440 sin resize: «Completar» (OK). Abierto en 834 desde la cabecera → 390 → Cancelar: `body` (~90 ms). Abierto en 390 desde el dock → rotación a 844×390 → Cancelar: `body`                                                          | CDK restaura el foco al disparador; el CTA de cabecera se oculta por debajo de 768 px (`display: none`) y el dock por encima: el disparador existe pero no es enfocable y el foco cae en `body`. El corte real de la página es 767 px, no 640 |
| 3   | QR a 360                               | Superficie 15–725; icono decorativo 40–88 (glifo 51–77, `aria-hidden`); título 99–123; toast 4–54. Solapa 14 px del círculo y 3 px del glifo. Solo hay 15 px libres sobre el panel                                                   | Falta de espacio vertical en 360×740; el toast no puede ir más arriba sin salir de pantalla y mover el panel cambiaría su posición                                                                                                            |
| 4   | Re-anuncio                             | Sin lectores de pantalla ni dispositivos reales disponibles                                                                                                                                                                          | —                                                                                                                                                                                                                                             |

## Decisiones (propuestas y consecuencias, antes de implementar)

- Punto 1 — opción **contador** (elegida por el usuario): solo el aviso de arriba visible; «+N» fuera de las regiones vivas y `aria-hidden` (no provoca re-anuncios); los tapados pausan su vencimiento (`hold`/`release` existentes) y siguen en el árbol de accesibilidad; cerrar el de arriba muestra el siguiente; los errores van siempre arriba; altura de la pila sin cambios. Consecuencia aceptada: el contador reserva 32 px a la derecha del mensaje, así que un mensaje de 34–37 caracteres puede pasar a 2 líneas (máx. 67 px, el mismo tope que ya existía).
- Punto 3 — **aceptar** (elegido por el usuario): sin cambio de código; el solape afecta solo a decoración.

## Cambios

- `shared/a11y/dialog-focus-recovery.ts` (nuevo, `providedIn: 'root'`, carga diferida desde `app.ts`): escucha `focusin` fuera del overlay y recuerda el `data-fleet-focus-twin` del último foco (solo un string, nunca un nodo). En cada `Dialog.afterOpened` asocia ese gemelo al `closed` del diálogo. Tras cerrar (`afterNextRender`), **solo si** el foco está en `body`, nulo o desconectado: enfoca el gemelo visible (`checkVisibility`) o, sin él, el H1 de `main` (`tabindex="-1"`) o `main`. Si CDK ya restauró el foco no hace nada.
- `order-detail.page.html`: los dos CTA del ciclo de vida (cabecera y dock) con `data-fleet-focus-twin="order-primary"`.
- `shared/toast/fleet-toast-host.ts`: `coveredIds` (computed: todos salvo el de arriba, solo con diálogo abierto y < 640 px vía `matchMedia`); efecto que sincroniza `hold`/`release`; contador «+N»; en la pila, `align-self: start` en cada aviso y `.is-covered { opacity: 0; pointer-events: none }`. Se usa opacidad y no `visibility` para que un aviso que llega tapado (éxito bajo un error) siga anunciándose.
- `design-system/components/DIALOGS.md`: notas de contador y de recuperación de foco (`data-fleet-focus-twin`).

## Pruebas nuevas (+9)

| Archivo                         | Prueba                                                                                                   |
| ------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `dialog-focus-recovery.spec.ts` | Sin cambios de layout CDK restaura al disparador (no interfiere)                                         |
| `dialog-focus-recovery.spec.ts` | Disparador retirado: foco al gemelo visible, nunca a `body`                                              |
| `dialog-focus-recovery.spec.ts` | Sin gemelo: H1 con `tabindex=-1`                                                                         |
| `dialog-focus-recovery.spec.ts` | Foco ya válido: no se mueve                                                                              |
| `fleet-toast-dialog.spec.ts`    | «+N» fuera de las regiones y `aria-hidden`                                                               |
| `fleet-toast-dialog.spec.ts`    | Tapados pausados y transparentes (`is-covered`), el error de arriba no; el tapado sigue en `role=status` |
| `fleet-toast-dialog.spec.ts`    | Cerrar el de arriba reanuda el siguiente y retira el contador                                            |
| `fleet-toast-dialog.spec.ts`    | Cerrar el diálogo reanuda todos                                                                          |
| `fleet-toast-dialog.spec.ts`    | ≥ 640 px: sin contador ni pausa                                                                          |

Comprobación por mutación: con la recuperación de foco y la pausa desactivadas fallan 5 pruebas; con el código pasan.

## Resultados por escenario

| Escenario                                            | Viewport       | Resultado              | Detalle                                                                                                                                                                                                                                           |
| ---------------------------------------------------- | -------------- | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Un toast sobre diálogo                               | 360, 390       | PASS                   | Borde superior, título libre                                                                                                                                                                                                                      |
| Varios toasts sobre diálogo                          | 360            | PASS                   | Error arriba, «+2» (258–292) sin tocar «Cerrar» (295–343); toast 4–71, título desde 73. `evidence/2026-12-22-closure-360-stack.png`                                                                                                               |
| Varios toasts sobre diálogo                          | 390            | PASS                   | «+1» (288–322) / «Cerrar» (325–373); título desde 123. `evidence/2026-12-22-closure-390-stack.png`                                                                                                                                                |
| Varios toasts sobre diálogo                          | 834            | PASS                   | Sin contador ni pausa; pila 905–1096 bajo el panel (fin 832). `evidence/2026-12-22-closure-834-toasts.png`                                                                                                                                        |
| Varios toasts sobre diálogo                          | 1440           | PASS                   | Sin contador ni pausa; toasts desde x 1057, panel hasta 969. `evidence/2026-12-22-closure-1440-toasts.png`                                                                                                                                        |
| Error persistente + pausa                            | 360            | PASS                   | Línea de tiempo: 0–6 s solo error, «+2», éxito e info siguen vivos; 6 s cierro el error → «+1», info arriba; 10 s vence la info (4 s); 14 s vence el éxito (4 s)                                                                                  |
| Cierre individual                                    | 360            | PASS                   | Toque real en «Cerrar» del error: aparece el siguiente, foco sigue en `#complete-mileage`                                                                                                                                                         |
| Diálogos apilados                                    | 390            | PASS                   | Confirmación sobre «Completar orden»: «+1», `is-over-dialog`; «Seguir editando» → foco a `#complete-mileage`; Cancelar → foco a «Completar», contador retirado, toasts en lista normal                                                            |
| Cambio de viewport 834 → 390                         | —              | PASS                   | Cabecera → dock: foco en «Completar» del dock (antes `body`)                                                                                                                                                                                      |
| Cambio de viewport 390 → 834                         | —              | PASS                   | Dock → cabecera: «Completar» de cabecera                                                                                                                                                                                                          |
| Rotación 390×844 → 844×390                           | —              | PASS                   | Foco en «Completar» de cabecera (antes `body`)                                                                                                                                                                                                    |
| Cruce de 640 (700 → 600)                             | —              | PASS                   | Mismo CTA visible; CDK restaura directo                                                                                                                                                                                                           |
| Cancelar sin resize                                  | 360, 834, 1440 | PASS                   | «Completar»                                                                                                                                                                                                                                       |
| Diálogo abierto sin foco en el CTA (como Safari iOS) | 360            | PASS                   | Sin disparador ni gemelo: foco al H1 «Orden #OT-000001», no a `body`                                                                                                                                                                              |
| QR a 360                                             | 360            | PASS WITH OBSERVATIONS | Tras corregir la altura: toast visible 4–54, tapado transparente; título 99–123 libre; acciones 48 px visibles. El toast solapa 14 px del círculo decorativo y 3 px del glifo (`aria-hidden`). Aceptado. `evidence/2026-12-22-closure-360-qr.png` |
| Consola                                              | todos          | PASS                   | Sin errores ni avisos                                                                                                                                                                                                                             |

## No ejecutado

- **Matriz de lectores de pantalla — NOT EXECUTED.** NVDA + Chrome/Edge, VoiceOver + Safari, VoiceOver iOS y TalkBack + Chrome, con `alert` y `status`, con y sin diálogo y con diálogos apilados: no hay lectores ni dispositivos reales en este entorno. La inspección del DOM o del árbol de Chromium no sustituye esa prueba. La re-elevación del popover queda sin cambios (sin evidencia para tocarla).
- Rotación en dispositivo físico: solo emulada (CDP).

## Riesgos residuales

- Con un diálogo modal abierto el teclado no alcanza los toasts (trampa de foco de CDK, comportamiento previo). Los persistentes se leen en la región viva y se cierran al cerrar el diálogo.
- En la pila móvil, un mensaje que con el contador pasa a 2 líneas ocupa 67 px (mismo tope previo); el texto completo sigue en la región viva.
- El cuerpo del toast deja pasar toques al backdrop (decisión previa de área táctil): un toque en el texto sobre un diálogo cerrable por backdrop lo cerraría.
- El re-anuncio de `alert` tras la re-elevación del popover no está verificado con lectores reales.
- Las acciones duplicadas por breakpoint fuera de `order-detail` no tienen `data-fleet-focus-twin`; sin él, la recuperación va al H1 (nunca `body`).

## Veredicto

**PASS WITH OBSERVATIONS.** Puntos 1 y 2 corregidos y verificados en navegador y con pruebas. Punto 3 aceptado con observación. Punto 4 NOT EXECUTED.
