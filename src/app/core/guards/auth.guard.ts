import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../auth/auth.service';
import { RoleCode } from '../../data-access/models';
import { NAVIGATION_CONFIG } from '../navigation/navigation.config';
import { APP_ROUTES } from '../navigation/routes';
import { PermissionService } from '../permissions/permission.service';

function homeForSession(): string {
  const permissions = inject(PermissionService);
  const item = NAVIGATION_CONFIG.find((n) => permissions.hasAny([...n.permissions]));
  return item?.route ?? APP_ROUTES.login;
}

export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (auth.isAuthenticated()) {
    return true;
  }
  return router.createUrlTree(['/auth/login']);
};

export const guestGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (!auth.isAuthenticated()) {
    return true;
  }
  return router.createUrlTree([homeForSession()]);
};

export function roleGuard(...roles: RoleCode[]): CanActivateFn {
  return () => {
    const auth = inject(AuthService);
    const router = inject(Router);
    if (!auth.isAuthenticated()) {
      return router.createUrlTree(['/auth/login']);
    }
    if (auth.hasRole(...roles) || auth.hasRole('ADMIN')) {
      return true;
    }
    return router.createUrlTree([homeForSession()]);
  };
}
