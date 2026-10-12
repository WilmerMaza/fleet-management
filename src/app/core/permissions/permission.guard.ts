/**
 * Guard funcional: exige al menos uno de `route.data.permissions`.
 *
 * Si no hay permissions en data, permite el acceso (solo authGuard aplica).
 * Ante denegación, redirige a la primera ruta permitida del sidenav (evita loops).
 */
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { NAVIGATION_CONFIG } from '../navigation/navigation.config';
import { APP_ROUTES } from '../navigation/routes';
import { PermissionService } from './permission.service';

function firstAllowedRoute(permissions: PermissionService): string {
  const item = NAVIGATION_CONFIG.find((n) => permissions.hasAny([...n.permissions]));
  return item?.route ?? APP_ROUTES.login;
}

export const permissionGuard: CanActivateFn = (route) => {
  const required = route.data['permissions'] as string[] | undefined;
  const permissions = inject(PermissionService);
  if (permissions.hasAny(required)) {
    return true;
  }
  return inject(Router).createUrlTree([firstAllowedRoute(permissions)]);
};
