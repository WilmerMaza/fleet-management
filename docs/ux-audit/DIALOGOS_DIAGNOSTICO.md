# Diagnóstico UX — Diálogos compartidos (2026-12-05)

**Estado:** estándar **implementado** (fix D-FOOT + tokens + shell).

Contrato: [`design-system/components/DIALOGS.md`](../../design-system/components/DIALOGS.md).

## Hallazgo original (P1) — corregido

El footer de `fleet-confirm-dialog` tenía **padding computed = 0** porque el reset MDC en `styles.scss` ganaba al SCSS del componente.

**Fix:** restauración global con especificidad `:has(...) .fleet-*-actions` + tokens `$dialog-pad-y-footer` / `$dialog-pad-x` (20 / 24) en `src/styles/_dialogs.scss`.

## Evidencias pre-fix

| Variante          | Archivo                                                     |
| ----------------- | ----------------------------------------------------------- |
| Warning flush     | `evidence/dialogs/01-confirm-warning-footer-flush-1440.png` |
| Danger flush      | `evidence/dialogs/02-discard-danger-footer-flush-1440.png`  |
| Preview propuesto | `evidence/dialogs/03-preview-before-after-1440.png`         |

## Post-fix (Chrome 1440)

| Variante          | Pad actions | CTA→borde  | Evidencia                           |
| ----------------- | ----------- | ---------- | ----------------------------------- |
| Warning           | 20/24/20/24 | 25 / 21 px | `06-confirm-warning-fixed-1440.png` |
| Danger (descarte) | 20/24/20/24 | 25 / 21 px | `07-discard-danger-fixed-1440.png`  |
