# KMDS — Auditoría de movimiento

Obligatoria para toda implementación que añada o cambie movimiento (KMDS-012). La ejecuta el Visual Auditor (`.cursor/agents/VISUAL-AUDITOR.md`) dentro del flujo `.cursor/workflows/UI-IMPLEMENTATION.md`.

**Una captura estática no es evidencia suficiente para validar una animación.**

## 1. Criterios

| Criterio        | Validación                                                                          | Severidad si falla |
| --------------- | ----------------------------------------------------------------------------------- | ------------------ |
| Duration        | Usa el token del patrón (`MOTION-PATTERNS.md`); sin literales                       | MEDIUM             |
| Easing          | Curva del patrón (enter para entrar, exit para salir)                               | LOW                |
| Distance        | ≤ `distance-lg`; M usa distancias menores                                           | MEDIUM             |
| Scale           | Solo tokens `scale-*`                                                               | LOW                |
| Opacity         | Fundido completo, sin estados intermedios congelados                                | MEDIUM             |
| Blur            | Texto legible en el estado estable; blur ≤ medium                                   | HIGH               |
| Stagger         | ≤ 8 elementos, sin stagger en tablas paginadas                                      | MEDIUM             |
| Shared elements | Continuidad sin saltos; sin colisión (consola sin "duplicate view-transition-name") | HIGH               |
| Reduced motion  | Sin desplazamiento/escala/stagger/shared; feedback conservado                       | CRITICAL           |
| Keyboard        | Foco visible inmediato, orden intacto, restauración tras diálogo/drawer             | CRITICAL           |
| Responsive      | Adaptación D/T/M; hover solo con puntero fino                                       | MEDIUM             |
| Performance     | Solo transform/opacity en interacciones frecuentes; sin CLS; ≥ 55 fps sostenidos    | HIGH               |
| Interruption    | Clic/navegación durante la animación deja estado consistente                        | HIGH               |
| Navigation      | Crossfade de contenido; sidebar/topbar estables; query params sin transición        | MEDIUM             |

## 2. Severidades

- **CRITICAL:** rompe accesibilidad o funcionalidad (foco perdido, contenido bloqueado, reduced motion ignorado).
- **HIGH:** degrada la experiencia de forma visible (salto, colisión, jank, blur sobre texto).
- **MEDIUM:** desvío del estándar sin impacto funcional (token incorrecto, distancia excesiva).
- **LOW:** detalle de pulido (curva subóptima, escala levemente distinta).

## 3. Estados

- **PASS:** sin CRITICAL ni HIGH abiertos.
- **FAIL:** al menos un CRITICAL o HIGH.
- **AUDIT_BLOCKED:** no se pudo observar el movimiento real (entorno caído, login no disponible, navegador sin la capacidad).

## 4. Evidencia aceptada

1. **CDP `Animation` domain** (`Animation.enable` + eventos `animationStarted`): duración, delay, easing reales.
2. **`document.getAnimations()`** vía `Runtime.evaluate` durante la animación: propiedades animadas y timing.
3. **Trazas de Performance** (`Performance.getMetrics`, trace con FPS y layout shifts).
4. **Capturas secuenciales** (≥ 3 fotogramas: inicio, mitad, final) como complemento visual.
5. **Emulación:** `Emulation.setEmulatedMedia` con `prefers-reduced-motion: reduce`; `Emulation.setDeviceMetricsOverride` + `setTouchEmulationEnabled` para T/M.
6. **Revisión de código:** grep de literales (`\d+ms`, `cubic-bezier(`, `ease\b`) y de bloques reduced motion en los archivos tocados.

## 5. Matriz mínima

| Viewport       | Tamaño     | Emulación                        |
| -------------- | ---------- | -------------------------------- |
| Desktop        | 1440 × 900 | hover + pointer fine             |
| Tablet         | 834 × 1112 | touch, pointer coarse            |
| Mobile         | 390 × 844  | touch, pointer coarse            |
| Reduced motion | 1440 × 900 | `prefers-reduced-motion: reduce` |

## 6. Plantilla de registro

Guardar en `design-system/motion/audits/AAAA-MM-DD-<slug>.md`:

```markdown
# Auditoría de motion — <pantalla/componente>

- Fecha:
- Auditor:
- Build / commit:
- Estado: PASS | FAIL | AUDIT_BLOCKED

| Pantalla | Componente | Patrón | Viewport | Dispositivo | Evidencia | Resultado |
| -------- | ---------- | ------ | -------- | ----------- | --------- | --------- |

## Hallazgos

| ID  | Criterio | Severidad | Descripción | Recomendación |
| --- | -------- | --------- | ----------- | ------------- |

## Recomendaciones
```
