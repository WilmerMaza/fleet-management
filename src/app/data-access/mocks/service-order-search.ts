/**
 * Alcance de `search` del mock de órdenes: número, placa, cliente y nombres
 * de servicio. El contrato documenta `search`; el mock ensancha el texto
 * para el taller (encontrar por placa) sin inventar query params.
 *
 * Relacionados: service-order-mock.repository.ts, 06-service-orders.md.
 */
import { customerDisplayName, ServiceOrder } from '../models';
import { mockDb } from './mock-db';

export function serviceOrderSearchHaystack(order: ServiceOrder): string {
  const vehicle = mockDb.vehicles.find((v) => v.id === order.vehicleId);
  const customer = mockDb.customers.find((c) => c.id === order.customerId);
  const services = order.items.map((item) => `${item.serviceTypeName} ${item.serviceTypeCode}`);
  return [
    order.orderNumber,
    vehicle?.plate,
    vehicle?.brand,
    vehicle?.line,
    customer ? customerDisplayName(customer) : '',
    ...services,
  ]
    .join(' ')
    .toLowerCase();
}

export function matchesServiceOrderSearch(order: ServiceOrder, search?: string): boolean {
  const q = search?.trim().toLowerCase();
  if (!q) {
    return true;
  }
  return serviceOrderSearchHaystack(order).includes(q);
}
