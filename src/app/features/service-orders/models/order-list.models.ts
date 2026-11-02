/**
 * Consulta del listado de órdenes: la misma forma que `ServiceOrderRepository.list`.
 *
 * Relacionados: orders.page.ts, utils/order-list-query.ts.
 */
import { Paginated, ServiceOrder, ServiceOrderListQuery } from '../../../data-access/models';

export type { ServiceOrderListQuery };

export interface OrderListRequest {
  readonly query: ServiceOrderListQuery;
  readonly debounce: boolean;
  readonly force: boolean;
}

export type OrderListOutcome =
  | {
      readonly ok: true;
      readonly query: ServiceOrderListQuery;
      readonly page: Paginated<ServiceOrder>;
    }
  | { readonly ok: false; readonly message: string };
