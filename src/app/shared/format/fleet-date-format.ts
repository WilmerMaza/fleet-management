/**
 * Formatos de fecha de la UI KONTI.
 *
 * Formato numérico día/mes/año (es-CO) para todas las tablas, detalles e
 * historiales: no depende de nombres de mes ni de abreviaturas del locale y
 * se lee igual en cualquier pantalla (DECISIONS.md n.º 21, IT-1).
 *
 * Uso: `{{ value | date: FLEET_DATE_TIME_FORMAT }}` o `DatePipe.transform`.
 */
export const FLEET_DATE_FORMAT = 'dd/MM/yyyy';
export const FLEET_DATE_TIME_FORMAT = 'dd/MM/yyyy HH:mm';
