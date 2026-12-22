/**
 * Título y vista previa de navegación del detalle de venta (KMDS-006).
 *
 * El listado envía el título como `state` para que el detalle pinte su H1
 * mientras carga y el número de la fila morfe hacia él.
 *
 * Relacionados: sales.page.ts, sale-detail.page.ts,
 * shared/motion/fleet-entity-preview.ts.
 */
import { Sale } from '../../../data-access/models';
import { entityPreviewState } from '../../../shared/motion/fleet-entity-preview';

/** Título del H1 del detalle: `Venta <número>`. */
export function saleDetailTitle(sale: Pick<Sale, 'saleNumber'>): string {
  return `Venta ${sale.saleNumber}`;
}

export function salePreviewState(sale: Pick<Sale, 'id' | 'saleNumber'>): Record<string, unknown> {
  return entityPreviewState('sale', sale.id, saleDetailTitle(sale));
}
