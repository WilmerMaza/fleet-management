# KONTI Dialog Design System

> **Estado:** VIGENTE (2026-12-05).  
> **Implementación:** `src/styles/_dialogs.scss` + shell en `styles.scss` · `FleetDialogService` · regla `.cursor/rules/dialogs-fleet.mdc`.  
> **Evidencias:** `docs/ux-audit/evidence/dialogs/`.

Fuente de marca: [`MASTER.md`](../MASTER.md) · [`DESIGN.md`](../DESIGN.md) · tokens `src/styles/_*.scss`.  
Consumidores: `fleet-confirm-dialog` / `fleet-result-dialog` · `order-complete-dialog` (mismo shell).

---

## 1. Principios

1. Un solo shell visual para confirm, result y diálogos de contenido corto.
2. Padding del shell nunca lo anula Material — tokens + selectores globales alineados.
3. Flex column + footer en flujo normal — prohibido `position: absolute` para el footer.
4. Sin alturas fijas del contenedor; scroll interno solo en región content si crece.
5. Semántica por tono de CTA (`primary` | `warning` | `danger`).
6. Página > modal para CRUD largos. Modal: confirmación, resultado o ≤ ~4 campos.
7. Entry point de features: `FleetDialogService`.

---

## 2. Anatomía

```text
┌─ surface (radio, borde, elevación, overflow:hidden) ─────────────┐
│ ┌─ header / copy ──────────────────────────────────────────────┐ │
│ │  título (h2)                                                 │ │
│ │  descripción (opcional)                                      │ │
│ └──────────────────────────────────────────────────────────────┘ │
│ ┌─ content (opcional) ─────────────────────────────────────────┐ │
│ │  scroll interno si excede max-height                         │ │
│ └──────────────────────────────────────────────────────────────┘ │
│ ┌─ footer / actions ───────────────────────────────────────────┐ │
│ │  [secundaria]              [primaria | warning | danger]     │ │
│ └──────────────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────────────┘
```

| Región      | Elementos                                         |
| ----------- | ------------------------------------------------- |
| Contenedor  | `mat-mdc-dialog-surface` + `fleet-*-dialog-panel` |
| Header      | Título + descripción                              |
| Título      | `h2` Manrope 18 / 600                             |
| Descripción | Inter 14 / 400 secondary                          |
| Contenido   | Form / lista corta (opcional)                     |
| Footer      | Flex end (confirm) o center (result)              |
| Acciones    | Stroked + Flat · Flat único (result)              |

---

## 3. Tokens (`src/styles/_dialogs.scss`)

| Token                         | Valor                |
| ----------------------------- | -------------------- |
| `$dialog-width-sm`            | `24rem`              |
| `$dialog-width-md`            | `32rem`              |
| `$dialog-width-max`           | `calc(100vw - 2rem)` |
| `$dialog-radius`              | `$radius-lg` (12 px) |
| `$dialog-elevation`           | `$elevation-2`       |
| `$dialog-pad-x`               | `$spacing-xl` (24)   |
| `$dialog-pad-y-header-top`    | `$spacing-xl` (24)   |
| `$dialog-pad-y-header-bottom` | `$spacing-md` (16)   |
| `$dialog-pad-y-footer`        | `$spacing-lg` (20)   |
| `$dialog-gap-header`          | `$spacing-sm` (12)   |
| `$dialog-gap-actions`         | `$spacing-sm` (12)   |
| `$dialog-confirm-icon-size`   | `2.5rem`             |
| `$dialog-content-max-h`       | `min(60vh, 28rem)`   |

**Anti-regresión D-FOOT:** el reset MDC pone `padding: 0` en actions; el footer se restaura en `styles.scss`:

```scss
.mat-mdc-dialog-container:has(fleet-confirm-dialog) .fleet-confirm-actions { … }
```

Nunca depender solo del SCSS encapsulado del componente.

**Anti-regresión D-BODY (2026-12-22):** el mismo reset pone `padding: 0` y `max-height: none` en `mat-dialog-content` con especificidad (0,2,1), que gana a `mat-dialog-content` encapsulado (0,1,1). El inset del cuerpo de los diálogos que no envuelven su contenido (completar orden, QR de tarjeta, escáner) se restaura en `styles.scss` («Content inset canónico»), igual que el footer. Al añadir un diálogo al reset, añadir también su inset de cuerpo allí o envolver el contenido en un bloque propio con padding. Si el panel puede superar la altura del viewport (360 × 740 con acciones apiladas), la cabecera y el pie quedan fijos y solo el cuerpo se desplaza.

**Toasts con diálogo abierto:** el host de toasts vive en `.cdk-overlay-container` como `popover="manual"` y sube a la cima de la top layer en cada `Dialog.afterOpened`: los avisos se ven y se anuncian sobre el diálogo sin mover el foco. En móvil (< 640) suben al borde superior, se apilan en una celda y muestran como máximo dos líneas para no tapar el título del diálogo. Solo se ve el de arriba (el último error o, sin errores, el último aviso); un contador «+N» (`aria-hidden`, fuera de las regiones vivas) indica los que esperan debajo, que siguen en el árbol de accesibilidad y no vencen hasta quedar visibles.

**Foco al cerrar:** CDK devuelve el foco al disparador. Si ese elemento ya no existe o quedó oculto (p. ej. el CTA de cabecera ↔ dock al cruzar un breakpoint o rotar), `DialogFocusRecovery` (`shared/a11y`) lo lleva al gemelo visible marcado con `data-fleet-focus-twin="<id>"` o, sin gemelo, al H1 de `main` (`tabindex="-1"`). Nunca queda en `body`. Las acciones duplicadas por breakpoint deben compartir el mismo `data-fleet-focus-twin`.

Un error que exige una acción del formulario va en línea dentro del diálogo, no en un toast.

---

## 4. Patrones por propósito

| Patrón                 | Componente | Layout         | Icono                | Acciones             | Ejemplo Clientes    |
| ---------------------- | ---------- | -------------- | -------------------- | -------------------- | ------------------- |
| **Success**            | `result`   | Centrado       | check (soft green)   | 1 CTA petrol         | «Cliente creado»    |
| **Information**        | `result`   | Centrado       | info (soft blue)     | 1 CTA petrol         | Avisos neutros      |
| **Warning**            | `confirm`  | Izq. + icono   | warning (soft amber) | Cancel + CTA warning | «Inactivar cliente» |
| **Danger**             | `confirm`  | Izq. + icono   | error (soft red)     | Cancel + CTA danger  | «Descartar cambios» |
| **Primary** (decisión) | `confirm`  | Izq. sin icono | —                    | Cancel + CTA petrol  | Activar / continuar |

**Result** no usa hairline (feedback). **Confirm** sí (decisión).  
Marca (petrol) ≠ Success (verde semántico).

```ts
// confirm
tone?: 'primary' | 'warning' | 'danger';
// result
tone?: 'success' | 'info' | 'danger';
```

---

## 5. Responsive

| Viewport | Comportamiento                                                                                                                                                                            |
| -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ≥ 640    | Acciones en fila, `flex-end` / center                                                                                                                                                     |
| < 640    | Confirm / complete: columna full-width en orden del DOM (`column`: secundarias arriba, primaria abajo, en la zona del pulgar; orden visual = orden de tabulación); result: CTA full-width |

---

## 6. Accesibilidad

| Requisito         | Estándar                                               |
| ----------------- | ------------------------------------------------------ |
| Rol               | `role="dialog"` (MatDialog)                            |
| Título            | `h2` + `mat-dialog-title`                              |
| Escape / backdrop | Cierra sin confirmar                                   |
| Foco              | Confirm: `autoFocus: 'dialog'`; Result: first-tabbable |
| Restore           | `restoreFocus: true`                                   |
| Contraste CTA     | Warning/Danger strong + blanco ≥ AA                    |

---

## 7. Correcto / incorrecto

### Correcto

- Footer pad ≥ 20 vertical / 24 horizontal; CTA ≥ 20 px del borde.
- Hairline solo en **confirm**; result sin hairline.
- Warning/Danger confirm con icono; Success con icono centrado.
- CRUD largo en **página**.

### Incorrecto

- ❌ Botones a 0 px del borde.
- ❌ `position: absolute` en el footer.
- ❌ `height` fijo en el surface.
- ❌ Padding solo encapsulado vs reset global `padding: 0`.
- ❌ Inactivar con primary o danger — usar **warning**.

---

## 8. Criterios de aceptación

- [x] Computed `.fleet-confirm-actions` padding = 20 / 24 (no 0).
- [x] Distancia CTA → borde ≥ 16 px (ideal 20–24).
- [x] Ningún botón invade `$radius-lg`.
- [x] Warning / Danger verificados en Chrome (pad 20/24; CTA ≥ 21 px del borde).
- [x] Tokens centralizados + regla Cursor.
- [x] Documento **VIGENTE** enlazado desde MASTER + Playbook.

---

_Fin del contrato de diálogos KONTI._
