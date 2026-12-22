# KMDS — Tokens de movimiento

**Fuente única:** `src/styles/_motion.scss`.  
**Exposición CSS:** `:root` en `src/styles.scss` → `--konti-motion-*`.  
**Regla KMDS-013:** los módulos no redefinen estos tokens; pueden declarar variables locales **asignadas desde** tokens (p. ej. `--ease-out: #{$motion-easing-emphasized}`).

Uso:

```scss
@use 'styles/motion' as *;

.panel {
  transition: transform $motion-duration-moderate $motion-easing-enter;
}
```

```css
/* En estilos inline o sin acceso a SCSS */
.panel {
  transition: opacity var(--konti-motion-duration-fast) var(--konti-motion-easing-standard);
}
```

Las CSS custom properties de distancia, escala, blur y stagger **se reducen automáticamente** con `prefers-reduced-motion: reduce` (ver §8). Las variables SCSS son estáticas: en SCSS usar el mixin `motion-reduced` para la variante reducida.

## 1. Duración

| Token SCSS                    | CSS                                  | Valor | Uso                                                |
| ----------------------------- | ------------------------------------ | ----: | -------------------------------------------------- |
| `$motion-duration-instant`    | `--konti-motion-duration-instant`    |   0ms | Cambios sin animación (reduced motion, estados)    |
| `$motion-duration-micro`      | `--konti-motion-duration-micro`      | 100ms | Press, check, cambio de color mínimo               |
| `$motion-duration-fast`       | `--konti-motion-duration-fast`       | 150ms | Hover, foco, tooltips, salidas de componentes      |
| `$motion-duration-normal`     | `--konti-motion-duration-normal`     | 200ms | Componentes: tabs, toasts, menús, filas            |
| `$motion-duration-moderate`   | `--konti-motion-duration-moderate`   | 280ms | Superficies: diálogos, drawer, crossfade de módulo |
| `$motion-duration-slow`       | `--konti-motion-duration-slow`       | 380ms | Navegación a detalle, shared elements              |
| `$motion-duration-emphasis`   | `--konti-motion-duration-emphasis`   | 500ms | Énfasis puntual (nivel 5)                          |
| `$motion-duration-expressive` | `--konti-motion-duration-expressive` | 650ms | Marca: login, onboarding (nivel 5)                 |

## 2. Easing

| Token SCSS                   | CSS                                 | Curva                               | Uso                                       |
| ---------------------------- | ----------------------------------- | ----------------------------------- | ----------------------------------------- |
| `$motion-easing-standard`    | `--konti-motion-easing-standard`    | `cubic-bezier(0.2, 0, 0, 1)`        | Cambios de estado en sitio                |
| `$motion-easing-enter`       | `--konti-motion-easing-enter`       | `cubic-bezier(0, 0, 0.2, 1)`        | Elementos que entran                      |
| `$motion-easing-exit`        | `--konti-motion-easing-exit`        | `cubic-bezier(0.4, 0, 1, 1)`        | Elementos que salen                       |
| `$motion-easing-emphasized`  | `--konti-motion-easing-emphasized`  | `cubic-bezier(0.2, 0.8, 0.2, 1)`    | Entradas destacadas, navegación a detalle |
| `$motion-easing-spring-soft` | `--konti-motion-easing-spring-soft` | `cubic-bezier(0.34, 1.25, 0.64, 1)` | Énfasis con rebote leve (restringido)     |
| `$motion-easing-linear`      | `--konti-motion-easing-linear`      | `linear`                            | Loops de progreso                         |

## 3. Distancia

| Token                 | CSS                          | Valor |
| --------------------- | ---------------------------- | ----: |
| `$motion-distance-xs` | `--konti-motion-distance-xs` |   4px |
| `$motion-distance-sm` | `--konti-motion-distance-sm` |   8px |
| `$motion-distance-md` | `--konti-motion-distance-md` |  16px |
| `$motion-distance-lg` | `--konti-motion-distance-lg` |  24px |

## 4. Escala

| Token                  | CSS                           | Valor | Uso                               |
| ---------------------- | ----------------------------- | ----: | --------------------------------- |
| `$motion-scale-press`  | `--konti-motion-scale-press`  |  0.98 | Botón/fila presionados            |
| `$motion-scale-hover`  | `--konti-motion-scale-hover`  | 1.015 | Magnification (solo puntero fino) |
| `$motion-scale-enter`  | `--konti-motion-scale-enter`  |  0.96 | Scale-in de elementos             |
| `$motion-scale-dialog` | `--konti-motion-scale-dialog` |  0.98 | Entrada de diálogos               |

## 5. Opacidad

| Token                     | CSS                              | Valor |
| ------------------------- | -------------------------------- | ----: |
| `$motion-opacity-hidden`  | `--konti-motion-opacity-hidden`  |     0 |
| `$motion-opacity-muted`   | `--konti-motion-opacity-muted`   |  0.65 |
| `$motion-opacity-visible` | `--konti-motion-opacity-visible` |     1 |

`muted` es para estados transitorios (contenido saliendo en crossfade), **no** para disabled (el disabled usa contraste AA, MASTER §10).

## 6. Blur

| Token                 | CSS                          | Valor |
| --------------------- | ---------------------------- | ----: |
| `$motion-blur-subtle` | `--konti-motion-blur-subtle` |   4px |
| `$motion-blur-medium` | `--konti-motion-blur-medium` |   8px |
| `$motion-blur-strong` | `--konti-motion-blur-strong` |  12px |

## 7. Secuencia y loops

| Token                    | CSS                           | Valor | Uso                                                         |
| ------------------------ | ----------------------------- | ----: | ----------------------------------------------------------- |
| `$motion-stagger-step`   | `--konti-motion-stagger-step` |  40ms | Retardo por elemento                                        |
| `$motion-stagger-max`    | —                             |     8 | Máximo de elementos escalonados (el resto entra con el 8.º) |
| `$motion-loop-attention` | —                             |  1.2s | Pulso de atención (cámara)                                  |
| `$motion-loop-pulse`     | —                             |  1.5s | Skeleton                                                    |
| `$motion-loop-scan`      | —                             |  1.8s | Barrido de escáner                                          |

## 8. Reduced motion (CSS custom properties)

Con `@media (prefers-reduced-motion: reduce)` el `:root` redefine:

| Variable                                           | Valor reducido         |
| -------------------------------------------------- | ---------------------- |
| `--konti-motion-distance-*`                        | 0px                    |
| `--konti-motion-scale-*`                           | 1                      |
| `--konti-motion-blur-*`                            | 0px                    |
| `--konti-motion-stagger-step`                      | 0ms                    |
| `--konti-motion-easing-spring-soft`                | igual a `standard`     |
| `--konti-motion-duration-slow/emphasis/expressive` | igual a `fast` (150ms) |

Duraciones micro–moderate se mantienen: los fundidos breves son feedback funcional.

## 9. Alias legados (compatibilidad)

Los nombres anteriores siguen disponibles para no tocar los consumidores existentes. **Código nuevo usa los nombres canónicos.**

| Alias                |                     Antes | Ahora apunta a              |                         Valor |
| -------------------- | ------------------------: | --------------------------- | ----------------------------: |
| `$motion-fast`       |                     120ms | `$motion-duration-fast`     |                         150ms |
| `$motion-base`       |                     180ms | `$motion-duration-normal`   |                         200ms |
| `$motion-slow`       |                     250ms | `$motion-duration-moderate` |                         280ms |
| `$motion-panel`      |                     300ms | `$motion-duration-moderate` |                         280ms |
| `$easing-standard`   | `cubic-bezier(0.2,0,0,1)` | `$motion-easing-standard`   |                         igual |
| `$easing-emphasized` | `cubic-bezier(0.2,0,0,1)` | `$motion-easing-emphasized` | `cubic-bezier(0.2,0.8,0.2,1)` |
| `--fleet-motion`     |                     180ms | `$motion-duration-normal`   |                         200ms |

## 10. Relación con Material

Material 22 gestiona sus propias animaciones (menús, select, tooltip, dialog container, ripple). KMDS no las sobrescribe; las superficies propias (`fleet-*-dialog`, toast, drawer) usan tokens KMDS. En specs se desactivan con `MATERIAL_ANIMATIONS: { animationsDisabled: true }`.
