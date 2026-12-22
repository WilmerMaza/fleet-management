# Design Playbook — KONTI

Cómo diseñar pantallas y módulos para que dos desarrolladores produzcan UI coherente.

Stack: **Angular Material + CDK + SCSS KONTI**. Fuente de verdad: `design-system/MASTER.md` + manual KONTI.

---

## 1. Anatomía de una pantalla de listado

```text
page-header (título + descripción + CTA primaria)
toolbar / fleet-filters
fleet-table | fleet-skeleton | fleet-empty-state | fleet-error-state
```

- Un H1; una frase de contexto.
- CTA primaria a la derecha (crear / nueva orden).
- Acciones de fila en menú o iconos con tooltip — no 5 botones visibles.

## 2. ¿Tabla o card?

| Usar tabla                      | Usar card              |
| ------------------------------- | ---------------------- |
| Muchas filas, comparar, ordenar | Resumen KPI tocable    |
| Acciones por ítem               | Wizard step / picker   |
| Densidad operativa              | Diálogo / confirmación |

Evitar grids de “cards iguales” para catálogos de vehículos/órdenes.

## 3. Filtros

- Texto libre + 1–3 selects en la barra (estado, cliente, rango).
- “Limpiar filtros” visible cuando hay query activa.
- No abrir modal para filtros básicos.

## 4. Acciones

- Primaria: Verde Petrol (`$color-primary`) o Acento (`$color-accent`) según énfasis.
- Destructiva / warning / primary en confirmaciones: estándar vigente
  (`design-system/components/DIALOGS.md`). Entry: `FleetDialogService`.
- Secundarias: ghost / outline.

## 5. Formularios

**Fuente de verdad enforce:** `.cursor/rules/formularios-fleet.mdc`  
**API shared:** `src/app/shared/forms/` (`fleet-form-normalize`, `fleet-search-select`, `fleetPlate`)  
**Referencia:** `features/vehicles` (UI Material + payload) y `features/customers` (payload).

- Reactive Forms.
- Labels arriba (`.fleet-field-label`); errores bajo el campo.
- Controles con **Angular Material** + tokens KONTI:
  - Texto / número: `mat-form-field.fleet-field` + `matInput`
  - Select: `mat-form-field.fleet-field` + `mat-select` (`panelClass="fleet-select-panel"`)
  - Select con búsqueda: `fleet-search-select` (`mat-autocomplete`, tipar en el mismo campo)
  - Placa: `matInput` + directiva `fleetPlate` (máscara `ABC-123`)
- **Normalizar en el payload** — obligatorio en formularios nuevos:
  1. `utils/<dominio>-form-payload.ts` con `build*FieldsPayload`
  2. Helpers de `shared/forms/fleet-form-normalize.ts` (nunca `getRawValue()` crudo al repo)
  3. Email minúsculas · teléfono dígitos · códigos/placa mayúsculas · catálogos canónicos · opcionales vacíos → `undefined`
- `form-grid` / grilla de sección: 2 columnas en desktop → 1 en móvil.
- Wizards: pasos numerados; no perder estado al navegar atrás dentro del wizard.

## 6. Estados

| Situación                       | Componente                                           |
| ------------------------------- | ---------------------------------------------------- |
| Cargando lista/detalle conocido | `fleet-skeleton`                                     |
| Sin datos                       | `fleet-empty-state` (ilustración mínima + CTA)       |
| Error recuperable               | `fleet-error-state` + Reintentar                     |
| Guardando / acción < 2s         | spinner en botón o `fleet-loading` acotado           |
| Deshabilitado                   | `disabled` nativo + estilo token; mantener contraste |

**Regla:** no usar spinner a pantalla completa para listas.

## 7. Cumplimiento / semántica

Estados de documento o mantenimiento: color **y** texto (“Vigente”, “Por vencer”, “Vencido”). Nunca solo color.

## 8. Responsive

- Shell: sidebar colapsable / drawer en <900px (evolución).
- Tablas: scroll horizontal en `table-wrap`; no ocultar columnas críticas sin menú.
- Touch: targets ≥ 40px en acciones.

## 9. Transiciones

Estándar: KONTI Motion Design System (`design-system/motion/`). Resumen:

- Hover/press/foco 100–150 ms; componentes (tabs, toasts, menús) 150–200 ms; diálogos y drawer 200–280 ms; navegación 200–380 ms (View Transitions, solo el contenido).
- Tokens `$motion-duration-*` / `$motion-easing-*` o `--konti-motion-*`; primitivas `fleet-motion-*` con `animate.enter` / `animate.leave`.
- Parallax, spring y magnification: permitidos con condiciones (opt-in, superficies de marca o énfasis, nunca en tablas ni formularios densos, desactivados con reduced motion y en táctil).
- Loops solo como indicador de espera (skeleton, spinner, escáner).
- `prefers-reduced-motion` obligatorio.

## 10. Consistencia entre módulos

1. Misma estructura de page-header.
2. Mismos shared components.
3. Misma nav/permisos.
4. Misma semántica de badges.
5. Copy en español, tono operativo (claro, sin marketing).

## 11. Cómo construir un listado (estándar)

No copiar HTML de Clientes. Ensamblar **los mismos shared** en este orden:

```text
fleet-page-header   → H1 + descripción operativa + CTA `mat-flat-button` (icono `add` + verbo)
fleet-filters       → label visible, placeholder honesto, summary `N ítems`, Limpiar si hay query
resultados          → skeleton | error | vacío | fleet-table
```

### Tabla (`fleet-table`)

| Pieza           | Cómo                                                                                                                                    |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Celda principal | `column.link` a la ficha (n.º 22 A). Fila clicable opcional, **sin** `role="button"`.                                                   |
| Anchos          | `minWidth` en **todas** las columnas si hay scroll interno (D9).                                                                        |
| Acciones        | 1 visible → botón de texto (verbo). 2+ → `more_vert` + `MatMenu`.                                                                       |
| Icono de acción | Ligadura Material Symbols en `FleetTableAction.icon`. Siempre con `label`. Tamaño 24 px en el menú (token `--mat-menu-item-icon-size`). |
| Sticky          | `column.sticky: 'start' \| 'end'`. Sombra del borde solo al hacer scroll horizontal.                                                    |
| Texto recortado | Tooltip (`fleetOverflowTooltip`) con el valor completo; solo si la celda desborda.                                                      |
| Fila            | `rowLabel` para `aria-label` del menú («Acciones de {nombre}»).                                                                         |
| Hover           | Lo pinta `fleet-table` (`hover: hover` + `pointer: fine`). No redefinir en la página.                                                   |
| Paginador       | `hidePageSize` si el tamaño lo fija el servidor.                                                                                        |

### Formulario de alta/edición

- Preferir **página** (`/new`, `/:id/edit`) + `unsavedChangesGuard` (Clientes, Vehículos). No usar modal ni tarjeta embebida en el listado para el CRUD.
- Tarjeta en la misma página solo si la spec del módulo lo exige (p. ej. alta corta de catálogo).
- Campos: `.fleet-field-label` + `mat-form-field.fleet-field` (Material); selects con búsqueda → `fleet-search-select`.
- Payload: `build*FieldsPayload` + `fleet-form-normalize` (ver §5 y regla `formularios-fleet`).
- Mutación: «Guardando…» + spinner mientras corre la petición. Éxito en formulario: `FleetDialogService.result` (feedback tipo SweetAlert, un CTA) y luego navegar — no toast + salto abrupto. Confirmaciones sí/no: `fleet-confirm-dialog`. Toast: listados / cambio de estado.

### Shell

- `Route.title` (`… · KONTI`).
- `data.breadcrumbs` con `navCrumb` (listado de primer nivel: Inicio › Módulo).
- Contexto de filtros en la URL si el usuario vuelve de una ficha.

Referencia viva: `features/customers`. No extraer un «super listado» hasta que un tercer módulo lo necesite.

## 12. Checklist antes de merge UI

- [ ] Tokens `$color-*` (sin hex sueltos nuevos)
- [ ] Estados loading/empty/error contemplados
- [ ] Permiso de ruta declarado
- [ ] Formularios: Material + `build*FieldsPayload` normalizado (regla `formularios-fleet`)
- [ ] No tocó Repository/contratos si era design-only
- [ ] `ng build` OK
