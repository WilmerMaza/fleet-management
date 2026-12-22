# KONTI Motion Design System (KMDS)

**Estado:** vigente (2026-12-22) · **Ámbito:** toda la UI del frontend `fleet-management`, módulos actuales y futuros.  
**Capa:** presentación. KMDS no toca arquitectura, contratos, dominio, permisos ni persistencia.

Documentos del sistema:

| Documento                                              | Contenido                                                                     |
| ------------------------------------------------------ | ----------------------------------------------------------------------------- |
| [MOTION-TOKENS.md](./MOTION-TOKENS.md)                 | Escala de duración, easing, distancia, escala, opacidad, blur y alias legados |
| [MOTION-PATTERNS.md](./MOTION-PATTERNS.md)             | Los 24 patrones: cuándo, cuánto, cómo y su variante reducida                  |
| [MOTION-ACCESSIBILITY.md](./MOTION-ACCESSIBILITY.md)   | Reduced motion, foco, lectores de pantalla, WCAG                              |
| [MOTION-IMPLEMENTATION.md](./MOTION-IMPLEMENTATION.md) | CSS, `animate.enter`/`animate.leave`, View Transitions, WAAPI, testing        |
| [MOTION-AUDIT.md](./MOTION-AUDIT.md)                   | Criterios, severidades y plantilla de auditoría visual                        |
| [audits/](./audits/)                                   | Registros de auditoría                                                        |

Código fuente de verdad:

- Tokens y mixins: `src/styles/_motion.scss` (SCSS, sin salida CSS) → CSS custom properties `--konti-motion-*` en `src/styles.scss`.
- Primitivas globales: `src/styles/_motion-primitives.scss` (keyframes, clases `fleet-motion-*`, `::view-transition-*`), cargadas una vez al final de `styles.scss`.
- Navegación: `src/app/core/navigation/view-transition.ts` + `withViewTransitions` en `src/app/app.config.ts`.
- Shared elements: `src/app/shared/motion/fleet-view-transition-name.directive.ts`.

---

## 1. Objetivo

Dar a KONTI un lenguaje de movimiento propio, centralizado y obligatorio que transmita **precisión, continuidad, agilidad, profesionalismo, claridad, consistencia y control**. El movimiento explica cambios de estado y de lugar; nunca decora por decorar.

## 2. Filosofía

> Más que mantenimiento. Es continuidad.

El movimiento KONTI es el de una cabina operativa: breve, firme y legible. Conecta el origen con el destino (lista → detalle), confirma que una acción ocurrió (press, guardado) y orienta cuando algo aparece o desaparece (diálogo, toast, drawer). Si un usuario experto lo nota como espera, sobra.

## 3. Principios

1. **Propósito antes que efecto.** Cada animación responde a una de estas preguntas: ¿qué cambió?, ¿de dónde vino?, ¿a dónde fue?, ¿mi acción funcionó?
2. **Breve por defecto.** Micro 100–150 ms, componentes 150–280 ms, paneles y navegación 200–380 ms. 500–650 ms solo para énfasis puntuales documentados.
3. **Entrar desacelerando, salir acelerando.** `enter` para lo que llega, `exit` para lo que se va (las salidas son más cortas que las entradas).
4. **Distancias cortas.** 4–24 px. Nada viaja por la pantalla.
5. **Composite only.** Se anima `transform` y `opacity`; `filter`/`clip-path` con moderación.
6. **Interrumpible.** Ninguna animación bloquea clics, teclado ni navegación.
7. **Accesible siempre.** `prefers-reduced-motion` reduce a fundidos breves sin perder feedback.
8. **Una sola fuente.** Tokens y primitivas globales; los módulos consumen, no redefinen.

## 4. Jerarquía de movimiento

| Nivel          | Qué mueve                     | Duración                         | Ejemplos                                   |
| -------------- | ----------------------------- | -------------------------------- | ------------------------------------------ |
| 1 · Feedback   | Un control                    | micro–fast (100–150 ms)          | hover, press, foco, check                  |
| 2 · Componente | Una pieza dentro de la página | fast–normal (150–200 ms)         | tab panel, fila nueva, toast, menú         |
| 3 · Superficie | Una capa sobre la página      | normal–moderate (200–280 ms)     | diálogo, drawer, bottom sheet              |
| 4 · Navegación | El contenido principal        | normal–slow (200–380 ms)         | cambio de módulo, lista → detalle, regreso |
| 5 · Énfasis    | Un momento único              | emphasis–expressive (500–650 ms) | resultado de éxito, onboarding, login      |

Nunca se animan dos niveles altos a la vez (p. ej., navegación + diálogo).

## 5. Arquitectura conceptual

```text
_motion.scss  (tokens SCSS + mixins, única fuente)
   ├─▶ mixins                   → SCSS encapsulado de componentes
   ├─▶ :root --konti-motion-*   (CSS custom properties; se reducen con prefers-reduced-motion)
   └─▶ _motion-primitives.scss  (global, una vez)
          ├─ keyframes  → fleet-motion-*
          ├─ clases     → animate.enter / animate.leave / templates
          └─ ::view-transition-* → navegación (router withViewTransitions)
Componentes shared / features  → consumen; no definen tokens propios
```

No existe servicio, store ni componente "de animación". CSS resuelve; TypeScript solo para View Transitions (router) y la directiva de shared elements.

## 6. Reglas globales (decisiones normativas)

| ID       | Decisión                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| KMDS-001 | Todo movimiento usa tokens oficiales (`$motion-*` o `--konti-motion-*`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| KMDS-002 | No se permiten animaciones decorativas arbitrarias.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| KMDS-003 | CSS nativo (transitions, keyframes) es la tecnología principal.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| KMDS-004 | No se incorpora `@angular/animations` en nuevos desarrollos. Se usan `animate.enter` / `animate.leave`. `provideAnimationsAsync()` se conserva por compatibilidad con Material.                                                                                                                                                                                                                                                                                                                                                                                                               |
| KMDS-005 | View Transition API es mejora progresiva; sin soporte la navegación funciona igual, sin animación.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| KMDS-006 | Shared elements requieren identidad única (`fleetViewTransitionName` con id de entidad).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| KMDS-007 | Reduced motion es obligatorio en todo archivo con movimiento (transform, keyframes, desplazamiento, escala, tamaño). Las transiciones solo de color/fondo/borde/sombra no lo requieren: no desplazan nada, son feedback y se conservan. Qué propiedades se pueden animar lo fija KMDS-016.                                                                                                                                                                                                                                                                                                    |
| KMDS-008 | Los componentes funcionan sin animaciones (estado final correcto sin depender de `animationend`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| KMDS-009 | No se anima información crítica innecesariamente (importes, km, estados, errores de validación).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| KMDS-010 | Ninguna animación bloquea interacciones (`pointer-events` no se desactiva por animar).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| KMDS-011 | Desktop, tablet y mobile tienen adaptaciones por capacidades (hover, pointer) y viewport.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| KMDS-012 | Toda implementación con motion nuevo supera auditoría visual (`MOTION-AUDIT.md`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| KMDS-013 | Los módulos no redefinen tokens globales; solo pueden asignar variables locales desde tokens.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| KMDS-014 | Las excepciones se documentan en este archivo (§9) con motivo y alcance.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| KMDS-015 | KMDS no modifica arquitectura ni contratos existentes.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| KMDS-016 | Propiedades animables. **Preferidas** (movimiento): `transform` y `opacity`. **Permitidas como feedback** de estado: `color`, `background-color`, `border-color`, `outline-color`. **`box-shadow`**: solo si comunica algo (foco, elevación de un estado, borde de scroll) y no en interacciones frecuentes (hover, press, filas); las sombras estáticas no se tocan. **Prohibido**: `transition: all` y propiedades de layout (`width`, `height`, `top`, `left`, `margin`, `padding`) para simular progreso o movimiento; el progreso usa `transform: scaleX()`. Excepciones de layout → §9. |
| KMDS-017 | Shared element en táctil (`pointer: coarse`): se **conserva** el morph de caja (posición y tamaño) del agente de usuario, con duración `moderate` en lugar de `slow` y el mismo easing `emphasized`. Condiciones: un solo elemento nombrado por navegación, morph solo con pareja (sin pareja → fundido, regla `:only-child`) y sin animación con reduced motion. No se simplifica a crossfade: la continuidad es el valor del patrón y las auditorías táctiles no midieron long tasks.                                                                                                       |

## 7. Patrones permitidos

Activos globalmente (sin opt-in): feedback de botones y controles, foco, toasts, diálogos, drawer del shell, navegación entre rutas (crossfade del contenido), skeleton → contenido.

Opt-in (el desarrollador los aplica cuando el caso lo justifica): fade / slide / scale de entrada y salida, expand/collapse, stagger (≤ 8 elementos), tab transitions, crossfade de contenido, list insertion/removal, shared elements, success/error feedback, empty-state reveal, magnification (solo puntero fino), spring-soft (solo énfasis).

## 8. Patrones restringidos

Permitidos solo con las condiciones indicadas y documentados en la spec de pantalla:

| Patrón                             | Condición                                                                                                                                                                  |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Parallax                           | Solo superficies de marca (login, portal público, onboarding). Prohibido en `/app/**` operativo, tablas y formularios. Desactivado con reduced motion y `pointer: coarse`. |
| Scroll-based motion                | Solo reveal de una vez (sin "scroll-theater"), en superficies de marca. Nunca en listados.                                                                                 |
| Magnification                      | Solo `(hover: hover) and (pointer: fine)`, escala ≤ `$motion-scale-hover`, nunca en filas de tabla ni texto.                                                               |
| Spring-soft                        | Solo énfasis (resultado de éxito, aparición de un elemento único). Nunca en navegación ni en salidas.                                                                      |
| Blur transition                    | Solo sobre contenido no legible durante la transición (≤ `$motion-blur-medium`); nunca sobre texto que el usuario esté leyendo.                                            |
| Loops                              | Solo indicadores de progreso/espera (skeleton, spinner, escáner, cámara). Prohibidos como decoración.                                                                      |
| emphasis / expressive (500–650 ms) | Solo nivel 5 de jerarquía.                                                                                                                                                 |
| Morphing / reordering animado      | Solo con FLIP vía WAAPI y justificación en la spec.                                                                                                                        |

Prohibido siempre: `transition: all`, animar `width/height/top/left` en interacciones frecuentes o para simular progreso, animar `box-shadow` en hover/press/filas (KMDS-016), animaciones que retrasan la entrada de datos, stagger en colecciones grandes (> 8 elementos visibles), autoplay infinito decorativo.

## 9. Excepciones registradas

| Ámbito                                                                          | Excepción                                                                                               | Motivo                                                                                                                                                                                                                                                                                                                                                                                                       |
| ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `fleet-skeleton`                                                                | Loop de pulso `$motion-loop-pulse` (1.5 s)                                                              | Indicador de espera                                                                                                                                                                                                                                                                                                                                                                                          |
| `loyalty-qr-scanner-dialog`                                                     | Loop de barrido `$motion-loop-scan` (1.8 s)                                                             | Indicador de escaneo activo                                                                                                                                                                                                                                                                                                                                                                                  |
| `order-camera-dialog`                                                           | Loop `$motion-loop-attention` (1.2 s)                                                                   | Indicador de grabación/captura                                                                                                                                                                                                                                                                                                                                                                               |
| Login y diálogo de negocio                                                      | Easing `emphasized` y stagger; `box-shadow` (`fast`) en el hover de las opciones del diálogo de negocio | Superficie de marca (nivel 5). La sombra de hover (KMDS-016) se acepta porque el diálogo aparece una vez por sesión, solo con puntero fino y con pocas opciones; no se extiende a superficies operativas.                                                                                                                                                                                                    |
| Material (menús, select, tooltip, autocomplete, bottom sheet, dialog container) | Animación propia de Material                                                                            | Infraestructura; no se reescribe. Duraciones compatibles con la jerarquía.                                                                                                                                                                                                                                                                                                                                   |
| `admin-shell` (rail de escritorio)                                              | Transición de `grid-template-columns` (`normal` · `standard`) en lugar de `transform`                   | Interacción infrecuente iniciada por el usuario. Medido el 2026-12-22 (build de producción, 1440, dashboard, vehículos y órdenes): ningún fotograma > 17 ms ni long animation frames, también con CPU 4x. FLIP no aporta y añade WAAPI y riesgo de desalineación. Sin animación con reduced motion. Revisar si una pantalla nueva del shell supera 16 ms por fotograma (`audits/2026-12-22-componentes.md`). |
| `fleet-table` (sombra del borde fijo) — M-07                                    | Transición de `box-shadow` (`normal` · `standard`) en las columnas fijas                                | Solo cambia al llegar al borde del scroll horizontal, no por hover ni clic: no es una interacción frecuente. Tiene bloque reduced motion. Decisión aceptada el 2026-12-22 (`audits/2026-12-22-modulos.md`).                                                                                                                                                                                                  |
| Regreso detalle → lista — M-08                                                  | Sin morph inverso hacia la fila                                                                         | La fila solo recibe `view-transition-name` al activarla; al volver ya no está marcada y nombrar todas las filas está prohibido (KMDS-006). `konti-main` entra con `fade-down` y el nombre del detalle sale con `fade-out` `fast`, sin fantasma. Decisión aceptada el 2026-12-22.                                                                                                                             |

## 10. Compatibilidad

- View Transition API: Chromium 111+, Safari 18+, Firefox 144+. Sin soporte → navegación inmediata (Angular detecta `document.startViewTransition`).
- `animate.enter` / `animate.leave`: Angular ≥ 20.2 (proyecto en 22.2).
- `@starting-style` y `interpolate-size` **no** se usan como dependencia (soporte desigual); se usan keyframes.
- Navegadores sin `prefers-reduced-motion`: se aplica el movimiento estándar (breve).

## 11. Responsabilidades

| Rol                     | Responsabilidad                                                         |
| ----------------------- | ----------------------------------------------------------------------- |
| Design Analyst          | Elegir patrón KMDS por estado en la spec, con tokens y excepciones.     |
| Frontend Developer      | Implementar con primitivas y tokens; reduced motion; probar responsive. |
| Visual Auditor          | Auditar movimiento real con evidencia (no capturas estáticas).          |
| Dueño del Design System | Mantener tokens, primitivas y este documento; aprobar excepciones.      |

## 12. Criterios de aceptación

- Sin duraciones, curvas, distancias ni escalas literales en SCSS de componentes (salvo excepciones §9).
- Todo archivo con movimiento tiene bloque `prefers-reduced-motion: reduce` (KMDS-007).
- Ninguna animación bloquea interacción ni retrasa contenido.
- Navegación con View Transitions funciona y tiene fallback.
- Shared elements sin colisiones (un solo nombre activo por entidad).
- Auditoría visual registrada en `audits/`.
