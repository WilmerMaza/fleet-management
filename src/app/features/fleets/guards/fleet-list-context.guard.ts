/**
 * Restaura búsqueda, filtros, orden y página al entrar a Flotas sin params.
 *
 * Relacionados: services/fleet-list-state.service.ts, utils/fleet-list-query.ts.
 */
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { APP_ROUTES } from '../../../core/navigation/routes';
import { FleetListStateService } from '../services/fleet-list-state.service';
import { fleetListQueryToParams, hasFleetListParams } from '../utils/fleet-list-query';

export const fleetListContextGuard: CanActivateFn = (route) => {
  const saved = inject(FleetListStateService).query;
  if (!saved || hasFleetListParams(route.queryParamMap)) {
    return true;
  }
  const queryParams = fleetListQueryToParams(saved);
  if (!Object.keys(queryParams).length) {
    return true;
  }
  return inject(Router).createUrlTree([APP_ROUTES.fleets], { queryParams });
};
