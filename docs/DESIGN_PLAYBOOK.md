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
- Destructiva: danger + confirmación (`fleet-confirm-dialog`).
- Secundarias: ghost / outline.

## 5. Formularios

- Reactive Forms.
- Labels arriba; errores bajo el campo.
- `form-grid` 2 columnas en desktop → 1 en móvil.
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

150–250 ms en hover/press/abrir diálogo. Sin parallax ni loops.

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
- Campos: `.fleet-field-label` + input nativo (DX-9 B), no `mat-form-field` salvo filtros.
- Mutación: `disabled` nativo + «Guardando…». Confirmaciones: `fleet-confirm-dialog` (Material).

### Shell

- `Route.title` (`… · KONTI`).
- `data.breadcrumbs` con `navCrumb` (listado de primer nivel: Inicio › Módulo).
- Contexto de filtros en la URL si el usuario vuelve de una ficha.

Referencia viva: `features/customers`. No extraer un «super listado» hasta que un tercer módulo lo necesite.

## 12. Checklist antes de merge UI

- [ ] Tokens `$color-*` (sin hex sueltos nuevos)
- [ ] Estados loading/empty/error contemplados
- [ ] Permiso de ruta declarado
- [ ] No tocó Repository/contratos si era design-only
- [ ] `ng build` OK
