# Vehículos — Auditoría UX/UI desktop

> **Estado:** CORRECCIONES APLICADAS (lotes A–D) — pendiente aprobación de cierre.  
> **Fecha diagnóstico:** 2026-12-05 · **Implementación:** 2026-12-05  
> **Viewport:** 1440×900 únicamente (sin responsive).  
> **Registro de cierre:** [VEHICULOS_IMPLEMENTATION.md](./VEHICULOS_IMPLEMENTATION.md)

---

## 1. Resumen ejecutivo

El módulo Vehículos estaba funcionalmente maduro. El gap vs Clientes / Dialog DS era semántica de inactivación (primary), tipografía de sección (16 px), códigos `CAMBIO_ACEITE` en UI, API `danger` legado y unidad `km` en listado.

**Gate actual (tras lotes A–D):** PASS en alcance autorizado. VE-F1 sigue fuera.

---

## 2. Hallazgos → estado

| ID    | Hallazgo                                          | Estado                           |
| ----- | ------------------------------------------------- | -------------------------------- |
| VE-M1 | Inactivar primary → warning                       | **Solucionado**                  |
| VE-T1 | Section titles 16 → `fleet-section-title` 18/600  | **Solucionado**                  |
| VE-C1 | `CAMBIO_ACEITE` en UI → etiquetas catálogo        | **Solucionado**                  |
| VE-A1 | `danger: true` / SAVE sin tone → `tone` explícito | **Solucionado**                  |
| VE-L1 | Listado Km sin unidad → `… km`                    | **Solucionado**                  |
| VE-F1 | Acciones form no sticky                           | **Pendiente** (fuera de alcance) |

---

## 3. Evidencias

| Pantalla         | Antes                                    | Después                                     |
| ---------------- | ---------------------------------------- | ------------------------------------------- |
| Listado + km     | `evidence/vehiculos/01-listado-1440.png` | `after-01-listado-km-1440.png`              |
| Inactivar        | `02-modal-inactivar-primary-1440.png`    | `after-02-modal-inactivar-warning-1440.png` |
| Alta / secciones | `03-alta-form-1440.png`                  | `after-03-alta-section-titles-1440.png`     |
| Descartar        | `04-modal-descartar-1440.png`            | `after-04-modal-descartar-danger-1440.png`  |
| Guardar success  | —                                        | `after-05-modal-save-success-1440.png`      |
| Hoja de vida     | `05-hoja-vida-1440.png`                  | `after-06-hoja-vida-labels-1440.png`        |

---

## 4. Criterios de aceptación

- [x] Inactivar: icono warning + CTA `$color-warning-strong` (como Clientes).
- [x] Form: h2 sección 18px / 600 vía `fleet-section-title`.
- [x] Hoja de vida: sin `CAMBIO_ACEITE` crudo en KPI/historial/panel.
- [x] Descarte danger + Success tone OK; sin regresiones de footer.
- [x] Listado Km con unidad y alineación derecha.

---

## 5. Pendiente / siguiente

- Aprobación formal del cierre por el solicitante.
- VE-F1 solo si se autoriza unificar sticky actions con Clientes.
- No avanzar a Flotas hasta OK.

---

_Diagnóstico original conservado en historial git; este archivo refleja el estado post-lote._
