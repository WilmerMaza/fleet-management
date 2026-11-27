/**
 * Guard funcional: exige al menos uno de `route.data.permissions`.
 *
 * Si no hay permissions en data, permite el acceso (solo authGuard aplica).
 * Ante denegación, redirige a la primera ruta permitida del sidenav (evita loops).
 */
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../auth/auth.service';
import { NAVIGATION_CONFIG } from '../navigation/navigation.config';
import { PLATFORM_NAVIGATION_CONFIG } from '../navigation/platform-navigation.config';
import { APP_ROUTES } from '../navigation/routes';
import { PermissionService } from './permission.service';

function firstAllowedRoute(permissions: PermissionService, isSuperAdmin: boolean): string {
  const nav = isSuperAdmin ? PLATFORM_NAVIGATION_CONFIG : NAVIGATION_CONFIG;
  const item = nav.find((n) => permissions.hasAny([...n.permissions]));
  return item?.route ?? APP_ROUTES.login;
}

export const permissionGuard: CanActivateFn = (route) => {
  const required = route.data['permissions'] as string[] | undefined;
  const permissions = inject(PermissionService);
  const auth = inject(AuthService);
  if (permissions.hasAny(required)) {
    return true;
  }
  const isSuperAdmin = auth.user()?.platformRole === 'SUPER_ADMIN';
  return inject(Router).createUrlTree([firstAllowedRoute(permissions, isSuperAdmin)]);
};
