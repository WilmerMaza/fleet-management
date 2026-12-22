/**
 * Pruebas de la vista previa de navegación lista → detalle de venta.
 *
 * Postobom no tiene ventas, así que el morph no se puede ver en navegador sin
 * crear datos: estas pruebas fijan el contrato del `state` que lee el detalle.
 */
import { readEntityPreview } from '../../../shared/motion/fleet-entity-preview';
import { saleDetailTitle, salePreviewState } from './sale-preview';

describe('sale-preview', () => {
  it('el título del detalle es «Venta <número>»', () => {
    expect(saleDetailTitle({ saleNumber: 'V-000012' })).toBe('Venta V-000012');
  });

  it('el detalle lee el state solo para la misma venta', () => {
    const state = salePreviewState({ id: 'sale-1', saleNumber: 'V-000012' });
    expect(readEntityPreview(state, 'sale', 'sale-1')).toEqual({
      id: 'sale-1',
      title: 'Venta V-000012',
    });
    expect(readEntityPreview(state, 'sale', 'sale-2')).toBeNull();
  });
});
