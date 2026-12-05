/**
 * Bloquea módulos operativos si el tenant no está ACTIVE (empresa en revisión).
 */
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../auth/auth.service';
import { APP_ROUTES } from '../navigation/routes';

export const operationalTenantGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (auth.session()?.onboarding?.registrationStatus === 'PENDING') {
    return router.createUrlTree([APP_ROUTES.onboardingPending]);
  }
  if (auth.user()?.platformRole === 'SUPER_ADMIN' && !auth.businessId()) {
    return true;
  }
  if (auth.businessId() && !auth.session()?.onboarding) {
    return true;
  }
  if (auth.session()?.onboarding) {
    return router.createUrlTree([APP_ROUTES.onboardingPending]);
  }
  return true;
};
