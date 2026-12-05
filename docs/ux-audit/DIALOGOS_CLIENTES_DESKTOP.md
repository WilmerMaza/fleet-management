# Auditoría desktop — Diálogos Clientes (2026-12-05)

**Viewport:** 1440×900 · **Sin trabajo responsive.**  
**Contrato:** `design-system/components/DIALOGS.md`

## Diagnóstico (antes)

| ID        | Problema                                                                     | Causa                                                     | Patrón           |
| --------- | ---------------------------------------------------------------------------- | --------------------------------------------------------- | ---------------- |
| D-RHYTHM  | Descarte: título↔cuerpo 8 px vs ~40 px hasta botones; pie visualmente pesado | `$dialog-gap-header` 8 + `$dialog-pad-y-header-bottom` 20 | Danger confirm   |
| D-SEM     | Warning/Danger solo se diferenciaban por color del CTA                       | Confirm sin icono; Result sí                              | Warning / Danger |
| D-PATTERN | Success y Confirm compartían hairline “de formulario”                        | Mixin de actions siempre con `border-top`                 | Success          |

Footer flush (D-FOOT) ya corregido en lote anterior (pad 20/24).

## Correcciones

1. Ritmo: gap título/mensaje **12**; copy→hairline **16**.
2. Confirm Warning/Danger: icono semántico (soft) + `data-tone`.
3. Result (Success/Info/Danger feedback): **sin hairline**.
4. `CUSTOMER_SAVE_RESULT` con `tone: 'success'` explícito.

## Medidas post (Chrome)

| Diálogo           | Icono          | Hairline | Pad footer | CTA→borde         | Evidencia                         |
| ----------------- | -------------- | -------- | ---------- | ----------------- | --------------------------------- |
| Warning           | sí             | 1 px     | 20/24      | 25×21             | `13-audit-warning-after-1440.png` |
| Danger (descarte) | sí             | 1 px     | 20/24      | 25×21             | `14-audit-discard-after-1440.png` |
| Success           | check centrado | **0**    | 20/24      | 112×21 (centrado) | `15-audit-success-after-1440.png` |

## Antes (referencia)

- Warning: `10-audit-warning-before-1440.png`
- Descarte: `11-audit-discard-before-1440.png`
- Success: `12-audit-success-before-1440.png`

## Aprobación

- Diálogos Clientes desktop: **aprobado** (2026-12-05).

## Seguimiento módulo (post-diálogos)

Ver `CLIENTES_DESKTOP_FOLLOWUP.md` (lista / form / detalle).
