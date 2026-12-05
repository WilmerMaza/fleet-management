import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../auth/auth.service';
import { RoleCode } from '../../data-access/models';
import { NAVIGATION_CONFIG } from '../navigation/navigation.config';
import { PLATFORM_NAVIGATION_CONFIG } from '../navigation/platform-navigation.config';
import { APP_ROUTES } from '../navigation/routes';
import { PermissionService } from '../permissions/permission.service';

function homeForSession(): string {
  const auth = inject(AuthService);
  if (auth.hasOnboarding()) {
    return APP_ROUTES.onboardingPending;
  }
  const permissions = inject(PermissionService);
  const nav =
    auth.user()?.platformRole === 'SUPER_ADMIN' ? PLATFORM_NAVIGATION_CONFIG : NAVIGATION_CONFIG;
  const item = nav.find((n) => permissions.hasAny([...n.permissions]));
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
