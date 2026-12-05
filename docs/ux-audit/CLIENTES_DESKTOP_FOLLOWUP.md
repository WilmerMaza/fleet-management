# Clientes — Follow-up desktop post-diálogos (2026-12-05)

**Viewport:** 1440×900 · sin responsive.  
**Diálogos:** aprobados (`DIALOGOS_CLIENTES_DESKTOP.md`).

## Inspección

| Pantalla            | Evidencia                                             | Veredicto                         |
| ------------------- | ----------------------------------------------------- | --------------------------------- |
| Listado             | `evidence/clientes/21-listado-desktop-audit-1440.png` | OK — H1 28, filtros, tabla, chips |
| Detalle + vehículos | `22-detail-abc-vehicles-1440.png`                     | CL-V1 corregido                   |
| Form editar         | `23-form-edit-desktop-audit-1440.png`                 | OK — Material, secciones 18/600   |

## Corrección aplicada

| ID    | Problema                   | Causa                                                                   | Fix                                       |
| ----- | -------------------------- | ----------------------------------------------------------------------- | ----------------------------------------- |
| CL-V1 | Km alineado a la izquierda | `type: 'number'` tenía `tabular-nums` pero `td` sin `text-align: right` | Shared: clase `.col-num` en `fleet-table` |

## Conservado (sin cambiar)

- Densidad fila ~49 px (CL-D1): aceptable con pocos registros; no densificar sin decisión.
- Contador «N clientes» en barra de filtros (CL-L2 desktop): anclado y legible.
- Layout form sección izquierda / campos derecha: patrón KONTI.

## Gate

**PASS** para desktop Clientes tras CL-V1 + diálogos aprobados.

## Cierre

**Clientes desktop cerrado** (2026-12-05). Siguiente módulo: Vehículos.
