/**
 * Restaura el contexto del listado de clientes al entrar sin parámetros.
 *
 * Si la URL de `/app/customers` no trae búsqueda, filtros ni página y en la
 * sesión hay una consulta previa con alguno de ellos, redirige a la misma URL
 * con esos parámetros. Así el breadcrumb "Clientes", "Cancelar" o el menú
 * devuelven el listado tal como se dejó (AU-N2), sin navegar desde el
 * constructor de la página.
 *
 * La ruta declara `runGuardsAndResolvers: 'paramsOrQueryParamsChange'` para
 * que pulsar "Clientes" en el menú (mismo path, sin query) vuelva a pasar
 * por aquí y restaure `?q=` / filtros / página (AU-N2b).
 *
 * Relacionados: services/customer-list-state.service.ts, utils/customer-list-query.ts.
 */
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { APP_ROUTES } from '../../../core/navigation/routes';
import { CustomerListStateService } from '../services/customer-list-state.service';
import { customerListQueryToParams, hasCustomerListParams } from '../utils/customer-list-query';

export const customerListContextGuard: CanActivateFn = (route) => {
  const saved = inject(CustomerListStateService).query;
  if (!saved || hasCustomerListParams(route.queryParamMap)) {
    return true;
  }
  const queryParams = customerListQueryToParams(saved);
  if (!Object.keys(queryParams).length) {
    return true;
  }
  return inject(Router).createUrlTree([APP_ROUTES.customers], { queryParams });
};
