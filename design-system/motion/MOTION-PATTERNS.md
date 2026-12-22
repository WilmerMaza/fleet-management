# KMDS — Patrones de movimiento

Tokens: [MOTION-TOKENS.md](./MOTION-TOKENS.md). Primitivas: `src/styles/_motion-primitives.scss`.  
**Activación:** `G` = activo globalmente · `O` = opt-in · `R` = restringido (ver MOTION-DESIGN-SYSTEM §8).

Convención de ficha: **Duración · Easing · Distancia · Escala · Opacidad**. "Reducido" describe la variante con `prefers-reduced-motion: reduce`. "Responsive" usa: D = desktop (hover + pointer fine), T = tablet (táctil ≥ 640 px), M = mobile (< 640 px y/o `pointer: coarse`).

## Resumen

|   # | Patrón               | Act. | Duración               | Primitiva                                                  |
| --: | -------------------- | :--: | ---------------------- | ---------------------------------------------------------- |
|   1 | Crossfade            |  O   | normal                 | `.fleet-motion-crossfade` / `fleet-motion-fade-in`         |
|   2 | Shared element       |  O   | slow                   | `[fleetViewTransitionName]`                                |
|   3 | Magnification        |  R   | fast                   | `@include motion-hover-lift`                               |
|   4 | Blur transition      |  R   | normal                 | `.fleet-motion-enter-blur`                                 |
|   5 | Spring motion        |  R   | moderate               | `$motion-easing-spring-soft`                               |
|   6 | Stagger              |  O   | normal + step          | `.fleet-motion-stagger` + `--fleet-motion-index`           |
|   7 | Slide                |  O   | normal                 | `.fleet-motion-enter-fade-up/down`                         |
|   8 | Reveal               |  O   | normal                 | `.fleet-motion-enter-fade`                                 |
|   9 | Expand / collapse    |  O   | moderate               | `.fleet-motion-collapsible`                                |
|  10 | Morphing             |  R   | moderate               | WAAPI (FLIP)                                               |
|  11 | Motion feedback      |  G   | micro–fast             | `@include motion-press` / `motion-focus`                   |
|  12 | Scroll-based         |  R   | normal                 | —                                                          |
|  13 | Parallax             |  R   | —                      | —                                                          |
|  14 | Loading              |  G   | loops                  | `fleet-loading`, spinner Material                          |
|  15 | Skeleton             |  G   | loop pulse + normal    | `fleet-skeleton`                                           |
|  16 | List insert / remove |  O   | normal / fast          | `.fleet-motion-enter-fade-up` / `.fleet-motion-leave-fade` |
|  17 | Reordering           |  R   | moderate               | WAAPI (FLIP)                                               |
|  18 | Tabs                 |  O   | fast–normal            | `.fleet-motion-tab-panel`                                  |
|  19 | Dialog               |  G   | moderate in / fast out | `fleet-*-dialog`                                           |
|  20 | Drawer               |  G   | moderate               | shell `.sidebar`                                           |
|  21 | Toast                |  G   | normal in / fast out   | `fleet-toast-host`                                         |
|  22 | Navigation           |  G   | moderate / slow        | `::view-transition-*`                                      |
|  23 | Empty state          |  O   | normal                 | `.fleet-motion-enter-fade-up`                              |
|  24 | Success / error      |  O   | moderate / emphasis    | `.fleet-motion-enter-scale` / `.fleet-motion-shake`        |

---

## 1. Crossfade (O)

- **Propósito:** sustituir un contenido por otro en el mismo lugar.
- **Casos:** cambio de panel, skeleton → contenido, cambio de valor de un KPI al refrescar.
- **Prohibido:** entre contenidos de distinto tamaño que provoquen salto de layout (usar reserva de altura).
- **Ficha:** normal · standard · 0 · 1 · 0 → 1.
- **Responsive:** igual en D/T/M.
- **Reducido:** se mantiene (fundido breve es funcional).
- **Implementación:** `animate.enter="fleet-motion-enter-fade"` en el contenido nuevo; si ambos conviven, `.fleet-motion-crossfade` en el contenedor (grid de una celda).

## 2. Shared element (O)

- **Propósito:** continuidad de identidad entre lista y detalle.
- **Casos:** placa del vehículo (lista → hoja de vida), nombre de producto, avatar, encabezado de entidad.
- **Prohibido:** elementos semánticamente distintos con el mismo nombre; más de un nombre igual en la página; listas completas con nombre.
- **Ficha:** slow · emphasized · (morph de caja) · — · —.
- **Responsive:** D completo (slow); T/M con `pointer: coarse` conserva el morph de caja (posición y tamaño) pero acortado a `moderate` · emphasized (KMDS-017). Sin pareja en destino → fundido (`:only-child`), nunca morph.
- **Reducido:** desactivado (solo crossfade de raíz).
- **Implementación:** `fleetViewTransitionName="vehicle-{{ id }}"` en ambos extremos. En tablas, solo la fila activada recibe el nombre (`FleetTableColumn.viewTransitionName`). Ver MOTION-IMPLEMENTATION §4.

## 3. Magnification (R)

- **Propósito:** señalar que una tarjeta/acción es interactiva con puntero fino.
- **Casos:** tarjetas de acceso (dashboard, selección de negocio), miniaturas de evidencias.
- **Prohibido:** filas de tabla, texto, botones del formulario, táctil.
- **Ficha:** fast · standard · 0 · `scale-hover` (1.015) · 1.
- **Responsive:** solo D (`(hover: hover) and (pointer: fine)`); T/M sin efecto.
- **Reducido:** desactivado.
- **Implementación:** `@include motion-hover-lift;`.

## 4. Blur transition (R)

- **Propósito:** suavizar la aparición de un contenido visual (imagen, QR, preview).
- **Casos:** preview de tarjeta de fidelización, imagen cargada.
- **Prohibido:** texto que se esté leyendo, tablas, formularios.
- **Ficha:** normal · enter · 0 · 1 · 0 → 1 con `blur(subtle)` → 0.
- **Responsive:** D/T `subtle`; M sin blur (solo fade).
- **Reducido:** sin blur.
- **Implementación:** `animate.enter="fleet-motion-enter-blur"`.

## 5. Spring motion (R)

- **Propósito:** énfasis de llegada de un elemento único.
- **Casos:** icono de resultado de éxito, sello de fidelización ganado.
- **Prohibido:** navegación, salidas, listas, cualquier cosa repetitiva.
- **Ficha:** moderate · spring-soft · 0 · `scale-enter` → 1 · 0 → 1.
- **Responsive:** igual.
- **Reducido:** easing standard, sin overshoot (la variable CSS se iguala a standard).
- **Implementación:** `.fleet-motion-enter-scale.fleet-motion-spring`.

## 6. Stagger (O)

- **Propósito:** leer una pequeña colección como secuencia.
- **Casos:** filas de un diálogo de selección (≤ 8), líneas de venta añadidas, sugerencias.
- **Prohibido:** tablas paginadas, colecciones > 8 visibles, recargas por filtro.
- **Ficha:** normal + `stagger-step` × índice (tope `stagger-max`) · enter · `distance-sm` · 1 · 0 → 1.
- **Responsive:** D completo; T/M (`pointer: coarse`) paso a la mitad.
- **Reducido:** sin retardo (`--konti-motion-stagger-step: 0ms`), sin desplazamiento.
- **Implementación:** `class="fleet-motion-stagger" [style.--fleet-motion-index]="$index"`.

## 7. Slide (O)

- **Propósito:** indicar dirección de llegada corta.
- **Casos:** aparición de bloques, paneles inline, mensajes en línea.
- **Prohibido:** desplazamientos > `distance-lg`; slide de página completa (usar Navigation).
- **Ficha:** normal · enter · `distance-sm`–`md` · 1 · 0 → 1. Salida: fast · exit.
- **Responsive:** M usa `distance-xs`–`sm`.
- **Reducido:** solo fade.
- **Implementación:** `.fleet-motion-enter-fade-up`, `.fleet-motion-enter-fade-down`, `.fleet-motion-leave-fade-down`.

## 8. Reveal (O)

- **Propósito:** mostrar contenido que se hace disponible (resultado de búsqueda, sección condicional).
- **Ficha:** normal · enter · 0–`xs` · 1 · 0 → 1.
- **Prohibido:** contenido crítico que debe estar presente al cargar (no retrasar datos).
- **Reducido:** fade breve.
- **Implementación:** `animate.enter="fleet-motion-enter-fade"`.

## 9. Expand / collapse (O)

- **Propósito:** mostrar/ocultar detalle in situ.
- **Casos:** grupos del sidebar, detalles de una línea, filtros avanzados.
- **Prohibido:** animar `height` con valores fijos; contenido > 1 viewport (usar navegación).
- **Ficha:** moderate (abrir) / fast (cerrar) · standard · — · 1 · 0 → 1.
- **Responsive:** igual.
- **Reducido:** instantáneo (duración 0) manteniendo el estado.
- **Implementación:** `.fleet-motion-collapsible` + `[class.is-open]` (anima `grid-template-rows: 0fr → 1fr`); siempre con `aria-expanded` en el disparador.

## 10. Morphing (R)

- **Propósito:** transformar un control en otro relacionado (botón → panel).
- **Implementación:** View Transition con nombre compartido o WAAPI FLIP. Requiere spec y auditoría.
- **Reducido:** crossfade.

## 11. Motion feedback (G)

- **Propósito:** confirmar interacción.
- **Casos:** press de botones, hover de filas/ítems, foco, check/switch.
- **Ficha:** micro (press) / fast (hover, foco) · standard · 0 · `scale-press` (0.98) · —.
- **Responsive:** hover solo D; press en todos; en M el press es el feedback principal.
- **Reducido:** sin escala; cambios de color se mantienen.
- **Implementación:** `@include motion-press;`, `@include motion-focus;` (anillo de foco nunca animado en su aparición inicial para no retrasarlo).

## 12. Scroll-based motion (R)

- **Propósito:** reveal de una sola vez en superficies de marca.
- **Prohibido:** `/app/**`, listados, efectos ligados al scroll continuo ("scroll-theater").
- **Implementación:** `IntersectionObserver` con cleanup o `animation-timeline: view()` como mejora progresiva.
- **Reducido:** contenido visible desde el inicio.

## 13. Parallax (R)

- **Propósito:** profundidad en fondos de marca (login, portal público).
- **Prohibido:** contenido operativo, táctil (`pointer: coarse`), reduced motion.
- **Ficha:** desplazamiento ≤ `distance-lg`, `transform` únicamente.
- **Implementación:** CSS con `animation-timeline` (mejora progresiva) dentro de `@media (prefers-reduced-motion: no-preference) and (pointer: fine)`.

## 14. Loading motion (G)

- **Propósito:** indicar espera de una mutación corta.
- **Ficha:** loop lineal (spinner Material).
- **Reglas:** botón con `Guardando…` + spinner; no animación extra. Skeleton para listas (MASTER §2.6).
- **Reducido:** el spinner se mantiene (indicador necesario).

## 15. Skeleton transitions (G)

- **Ficha:** pulso `loop-pulse` (1.5 s, ease-in-out) tras 140 ms de retardo; salida por crossfade (normal).
- **Reducido:** sin pulso, bloque estático.
- **Implementación:** `fleet-skeleton`; el contenido que lo sustituye entra con `fleet-motion-enter-fade`.

## 16. List insertion / removal (O)

- **Casos:** línea añadida en venta/orden, adjunto subido, toast apilado.
- **Ficha:** entrada normal · enter · `distance-sm` · 1 · 0 → 1; salida fast · exit · 0 · 1 · 1 → 0.
- **Prohibido:** recargas completas de tabla (sin animación por fila).
- **Reducido:** fade breve.
- **Implementación:** `animate.enter="fleet-motion-enter-fade-up"` / `animate.leave="fleet-motion-leave-fade"`.

## 17. Reordering (R)

- **Implementación:** FLIP con `element.animate()` (WAAPI), duración moderate, easing standard; cancelar animaciones previas antes de iniciar.
- **Reducido:** sin animación.

## 18. Tab transitions (O)

- **Ficha:** fast–normal · standard · `distance-xs` · 1 · 0 → 1 (solo entrada del panel; el saliente desaparece al instante para no duplicar contenido).
- **Accesibilidad:** `role="tablist"`/`tab`/`tabpanel`, foco en la pestaña, no en el panel animado.
- **Reducido:** fade breve.
- **Implementación:** `class="fleet-motion-tab-panel"` en el `tabpanel` (con `@if`/`@switch` re-crea el nodo y la animación corre al entrar).

## 19. Dialog transitions (G)

- **Ficha:** entrada moderate · emphasized · 0 · `scale-dialog` → 1 · 0 → 1; salida fast · exit.
- **Reglas:** contenedor Material; contenido propio (`fleet-result-dialog`, `fleet-confirm-dialog`) con tokens.
- **Reducido:** fade sin escala.

## 20. Drawer transitions (G)

- **Ficha:** moderate (280 ms) · enter (abrir) / exit (cerrar) · `translateX(-105%)` → 0 · 1 · —.
- **Responsive:** drawer lateral en T/M (< 900 px); bottom sheet Material para filtros en M (< 640 px).
- **Reducido:** sin transición (estado final inmediato), `inert`/foco intactos.

## 21. Toast transitions (G)

- **Ficha:** entrada normal · enter · `distance-sm` desde abajo · 1 · 0 → 1; salida fast · exit · fade.
- **Implementación:** `animate.enter` / `animate.leave` en `fleet-toast-host`.
- **Reducido:** fade.

## 22. Navigation transitions (G)

| Tipo                      | Detección                                | Ficha                                                                                                                                                                                                     |
| ------------------------- | ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Módulo                    | Cambia el primer segmento bajo `/app`    | fade-through: salida micro (100 ms) · exit + entrada normal (200 ms) · standard con delay micro (total 300 ms). Nunca crossfade simultáneo: dos títulos en la misma posición se montarían uno sobre otro. |
| Detalle                   | El destino es más profundo que el origen | fade-up slow (380 ms; 300 ms efectivo de entrada) · emphasized · `distance-sm`                                                                                                                            |
| Regreso                   | El destino es menos profundo             | fade-down moderate (280 ms) · standard · `distance-xs`                                                                                                                                                    |
| Mismo path (query params) | Solo cambian query params / fragment     | **sin transición** (`skipTransition`)                                                                                                                                                                     |

- **Alcance:** solo `#main-content` (`view-transition-name: konti-main`); sidebar y topbar no se animan.
- **Reducido:** sin transición.
- **Fallback:** sin View Transition API, navegación inmediata.

## 23. Empty-state transitions (O)

- **Ficha:** normal · enter · `distance-sm` · 1 · 0 → 1.
- **Reglas:** solo al aparecer tras una acción (filtro sin resultados), no en cada render.
- **Implementación:** `fleet-motion-enter-fade-up`.

## 24. Success and error feedback (O)

- **Éxito:** icono de resultado con `fleet-motion-enter-scale` (+ `fleet-motion-spring` opcional), moderate–emphasis.
- **Error:** mensaje en línea con `fleet-motion-enter-fade-down` (normal). Sacudida `.fleet-motion-shake` solo para rechazo de acción explícita (p. ej. credenciales), máx. 1 ciclo, `distance-xs`.
- **Reglas:** color **y** texto/icono siempre (MASTER §2.9); el movimiento nunca es la única señal.
- **Reducido:** sin escala ni sacudida; el mensaje aparece con fade.
