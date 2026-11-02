/**
 * Restaura búsqueda, filtros, orden y página al entrar a Órdenes sin params.
 *
 * Relacionados: services/order-list-state.service.ts, utils/order-list-query.ts.
 */
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { APP_ROUTES } from '../../../core/navigation/routes';
import { OrderListStateService } from '../services/order-list-state.service';
import { hasOrderListParams, orderListQueryToParams } from '../utils/order-list-query';

export const orderListContextGuard: CanActivateFn = (route) => {
  const saved = inject(OrderListStateService).query;
  if (!saved || hasOrderListParams(route.queryParamMap)) {
    return true;
  }
  const queryParams = orderListQueryToParams(saved);
  if (!Object.keys(queryParams).length) {
    return true;
  }
  return inject(Router).createUrlTree([APP_ROUTES.orders], { queryParams });
};
