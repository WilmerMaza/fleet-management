# Auditoría de motion — Navegación del shell + Vehículos (lista ↔ hoja de vida)

- Fecha: 2026-12-22
- Auditor: agente (Cursor), navegador integrado + CDP
- Build / commit: `cbe7087` + cambios KMDS sin commitear (`ng serve`, Angular 22.2, Chromium con View Transitions)
- Datos: API desplegada en Vercel (`environment.ts` de dev apunta a `back-fleet-management.vercel.app`), negocio postobom (`aleja13258@gmail.com`)
- Estado: **PASS** (2 HIGH detectados durante la auditoría, corregidos y verificados de nuevo)

## Método

- `document.startViewTransition` instrumentado vía `Runtime.evaluate`: por navegación se registró `html[data-konti-nav]` en `ready`, las animaciones de pseudo-elementos (`document.getAnimations()` con `effect.pseudoElement`), si se omitió (`ready` rechazado) y la duración hasta `finished`.
- Emulación: `Emulation.setDeviceMetricsOverride` (1440 / 834 / 390), `setTouchEmulationEnabled` (T/M), `setEmulatedMedia` (`prefers-reduced-motion: reduce`).
- Muestreo cada 16 ms de `document.getAnimations()` (propiedades animadas) + `PerformanceObserver('longtask')`.
- Revisión de código: `rg` de `cubic-bezier(` y literales `ms/s` en `transition`/`animation` fuera de `_motion*.scss` → 0 resultados.

## Matriz

| Pantalla                            | Componente                          | Patrón                                | Viewport | Dispositivo   | Evidencia                                                                                                                                       | Resultado        |
| ----------------------------------- | ----------------------------------- | ------------------------------------- | -------- | ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- |
| Dashboard → Vehículos               | shell / `konti-main`                | Navigation `module`                   | 1440     | hover + fine  | `new(konti-main)` `fleet-motion-fade-in` 280 ms · `old` `fade-out` 150 ms · root 150 ms; atributo retirado al terminar                          | PASS             |
| Vehículos → hoja de vida            | `fleet-table` + `fleet-page-header` | Navigation `forward` + shared element | 1440     | hover + fine  | `new(konti-main)` `fleet-motion-fade-up-in` 380 ms; `old(vehicle-<id>)` presente (fila activada nombrada)                                       | PASS (tras H-01) |
| Hoja de vida → Vehículos            | `konti-main`                        | Navigation `back`                     | 1440     | hover + fine  | `new(konti-main)` `fleet-motion-fade-down-in` 280 ms                                                                                            | PASS             |
| Hoja de vida → Vehículos            | todas                               | Reduced motion                        | 1440     | `reduce`      | transición omitida (12–14 ms, 0 animaciones); tokens: `slow` 150 ms, `distance-md` 0px, `scale-press` 1, `stagger` 0ms; 0 animaciones `running` | PASS             |
| Shell                               | drawer móvil                        | Drawer (abrir)                        | 390      | touch, coarse | `transform` 280 ms `cubic-bezier(0,0,.2,1)` (enter)                                                                                             | PASS             |
| Drawer → Clientes                   | drawer + router                     | Navigation desde drawer               | 390      | touch, coarse | transición omitida (12 ms)                                                                                                                      | PASS (tras H-02) |
| Vehículos (tarjetas) → hoja de vida | `fleet-table` (cards)               | `forward`                             | 390      | touch, coarse | `fade-up-in` 380 ms; tokens coarse: `distance-md` 12px, blur 0px                                                                                | PASS             |
| Hoja de vida → Vehículos → Órdenes  | `konti-main`                        | `back` / `module`                     | 834      | touch, coarse | 319 ms / 304 ms; propiedades animadas: solo `opacity` (pseudo), `color`, `background-color`, skeleton; 0 long tasks                             | PASS             |

Capturas: `evidence/2026-12-22-dashboard-desktop.png`, `evidence/2026-12-22-vehicle-life-mobile.png`.

## Hallazgos

| ID   | Criterio                             | Severidad | Descripción                                                                                                                                                                                                                                | Recomendación / estado                                                                                                                                                                                                                                                                                                                                  |
| ---- | ------------------------------------ | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| H-01 | Coherencia temporal / sin colisiones | HIGH      | La hoja de vida carga por HTTP: al capturar el estado nuevo aún hay skeleton y la placa queda sin pareja. La imagen vieja heredaba la duración del morph (380 ms) y quedaba como "fantasma" sobre la lista, que ya se había ido en 150 ms. | **Corregido:** `::view-transition-old/new(*.fleet-shared):only-child` usa `fade-out fast` / `fade-in moderate` (`_motion-primitives.scss`). Verificado: `old(vehicle-<id>)` 150 ms.                                                                                                                                                                     |
| H-02 | Navegación móvil                     | HIGH      | `AdminShell.onNavItemClick` cierra el drawer en el mismo clic; cuando el router crea la transición, `body.nav-drawer-open` ya no existe y la transición congelaba el drawer a medio cerrar en el snapshot de `root`.                       | **Corregido:** `onKontiViewTransitionCreated` también omite si `[data-konti-drawer]` tiene animaciones en curso (atributo añadido a la `<aside>`). Verificado: omitida en 12 ms. Test unitario añadido.                                                                                                                                                 |
| H-03 | Rendimiento percibido                | LOW       | La primera navegación a una sección lazy tardó ~1,4 s hasta `finished`.                                                                                                                                                                    | **Descartado (artefacto de medición):** el navegador integrado de Cursor limita `requestAnimationFrame` a ~1 fps cuando no está visible. Re-medido en Chrome (60 fps) sobre `npm run build` servido: update 17–52 ms, total 310–337 ms, clic → inicio 2–19 ms. Sin precarga necesaria.                                                                  |
| H-04 | Shared element                       | LOW       | El morph real lista → detalle no se veía con datos asíncronos (degradación a `forward`).                                                                                                                                                   | **Resuelto:** la lista pasa `{ id, title }` en el `state` de navegación (`vehicle-life-preview.ts`, `FleetTableColumn.linkState`) y la hoja de vida pinta el encabezado provisional nombrado mientras carga. Verificado: `group(vehicle-<id>)` 380 ms `emphasized` con crossfade old/new. Sin `state` (URL directa) sigue la degradación `:only-child`. |

| H-05 | Crossfade entre módulos | MEDIUM | Reportado por el usuario: al cambiar de módulo, el título anterior y el nuevo se montaban uno sobre otro. Causa: `old(konti-main)` (fade-out 150 ms) y `new(konti-main)` (fade-in 280 ms) arrancaban en simultáneo y ambos títulos ocupan la misma posición en el snapshot. | **Corregido:** fade-through en `konti-main` — salida `micro` · `exit`, entrada `normal` · `standard` con delay `micro` y fill `backwards` (total 300 ms). Verificado en Chrome (Dashboard → Clientes): con `ct=50` old=0.67 y new=0 (en delay); con `ct=100` old≈0 y new=0; recién entonces new sube (ct=150: 0.61). Nunca ambas imágenes visibles a la vez. |

## No cubierto en esta pasada

- Toasts, diálogos y pestañas: auditados después con CDP en `2026-12-22-componentes.md`.
- Firefox/Safari sin `startViewTransition`: fallback por diseño (Angular no la llama); no ejecutado en esos navegadores.

## Recomendaciones

1. ~~Repetir sobre build de producción~~ hecho (ver H-03).
2. ~~Auditar pestañas y componentes~~ hecho en `2026-12-22-componentes.md`; ventas no auditable en postobom (módulo no habilitado).
