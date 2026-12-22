# KMDS — Accesibilidad del movimiento

Referencias: WCAG 2.2 — 2.2.2 (Pausar, detener, ocultar), 2.3.1 (Tres destellos), 2.3.3 (Animación por interacción, AAA), 2.4.3 (Orden del foco), 2.4.7 / 2.4.11 (Foco visible / no oculto), 4.1.2 (Nombre, función, valor).

## 1. `prefers-reduced-motion`

Obligatorio (KMDS-007). Estrategia en dos capas, **sin** regla global destructiva (`* { animation: none !important }` está prohibido):

1. **Tokens CSS** (`--konti-motion-*`) se reducen en `:root`: distancias 0, escalas 1, blur 0, stagger 0, spring = standard, duraciones largas = fast.
2. **Cada archivo que anima** tiene su bloque `@media (prefers-reduced-motion: reduce)` (o usa el mixin `motion-reduced`) que decide qué conservar.

| Se desactiva                                 | Se conserva                                                                         |
| -------------------------------------------- | ----------------------------------------------------------------------------------- |
| Desplazamientos, escalas, blur, spring       | Fundidos breves (≤ 150 ms) que indican cambio de estado                             |
| Stagger                                      | Spinner y barras de progreso (indicadores necesarios)                               |
| Shared elements y transiciones de navegación | Estados de éxito y error (color + icono + texto)                                    |
| Parallax, scroll-based, magnification        | Cambios de color de hover/foco                                                      |
| Loops decorativos (pulso de skeleton)        | Loops de escaneo/captura si son el único indicador (se vuelven estáticos con texto) |

Para la navegación, `view-transition.ts` llama a `transition.skipTransition()` cuando `matchMedia('(prefers-reduced-motion: reduce)')` coincide; además los pseudo-elementos `::view-transition-*` tienen `animation: none` en reduced motion.

## 2. Teclado y foco

- Ninguna animación mueve el foco ni lo retrasa. El foco se asigna al estado final (el nodo existe desde el inicio de `animate.enter`).
- El anillo de foco (`_focus.scss`) **aparece sin transición**; solo puede animarse su desaparición.
- Elementos que salen (`animate.leave`) no son enfocables: Angular los saca del flujo lógico; no dejar `tabindex` en nodos saliendo.
- Durante una View Transition el DOM real ya está actualizado: el foco tras navegar (shell → `#main-content`) se mantiene.

## 3. Diálogos y drawers

- Diálogos: `MatDialog` gestiona `role="dialog"`, `aria-modal`, trap de foco y restauración. La animación no cambia ese contrato.
- Drawer del shell: cerrado = `inert` + `aria-hidden="true"` + `visibility: hidden` **después** de la transición (patrón `visibility 0s linear $motion-slow`); abierto = `role="dialog"` + FocusTrap; disparador con `aria-expanded`.
- Bottom sheet (filtros < 640 px): contrato Material.
- Nunca usar `display: none` a mitad de animación para elementos que deben anunciarse.

## 4. Lectores de pantalla

- El movimiento no comunica información por sí solo. Toasts usan región `aria-live` (el contenido se anuncia al insertarse, no al terminar la animación).
- Elementos en `animate.leave` no deben duplicar anuncios (no re-insertar texto).
- Shared elements: el nombre accesible no cambia; `view-transition-name` es solo visual.

## 5. Parpadeos y exceso de movimiento

- Ningún elemento destella más de 3 veces por segundo (WCAG 2.3.1). Loops ≥ 1.2 s.
- Máximo una superficie de nivel ≥ 3 animando a la vez.
- Loops solo como indicadores de espera; se detienen al terminar la espera.
- Sin auto-play de movimiento decorativo > 5 s (WCAG 2.2.2).

## 6. Feedback visual alternativo

Toda señal animada tiene equivalente estático: éxito = icono + título; error = texto en línea + color danger; carga = skeleton/spinner con `aria-busy` o texto "Guardando…".

## 7. Navegación accesible

- Las transiciones de ruta no alteran el orden del foco ni el título del documento (`KontiTitleStrategy`).
- `canceledNavigationResolution: 'computed'` y los guards (`unsavedChangesGuard`) siguen funcionando: una navegación cancelada no deja snapshot congelado (el router aborta la transición).
- Back/forward del navegador: misma regla de profundidad (regreso).

## 8. Checklist

- [ ] Bloque reduced motion en el archivo.
- [ ] Foco visible inmediato; restauración intacta.
- [ ] `aria-expanded` / `aria-hidden` / `inert` coherentes con el estado final.
- [ ] Información no dependiente del movimiento.
- [ ] Sin destellos; loops solo de espera.
- [ ] Contraste AA en todos los frames estables (no evaluar frames intermedios de fade).
