/**
 * Formularios KONTI — punto de entrada del estándar.
 *
 * Usar en todo alta/edición nuevo:
 * - UI: `fleet-search-select`, `fleetPlate`, `fleetMoney`, `fleetInteger`, `mat-form-field.fleet-field`
 * - Datos: `fleet-form-normalize` desde `build*FieldsPayload` de la feature
 *
 * Regla Cursor: `.cursor/rules/formularios-fleet.mdc`
 * Playbook: `docs/DESIGN_PLAYBOOK.md` §5
 */
export * from './fleet-form-layout';
export * from './fleet-form-normalize';
export * from './fleet-form-validators';
export * from './document-types';
export * from './fleet-search-select';
export * from './fleet-plate';
export * from './fleet-plate.directive';
export * from './fleet-money';
export * from './fleet-money.directive';
export * from './fleet-integer';
export * from './fleet-integer.directive';
export * from './fleet-color-field';
