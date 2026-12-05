/**
 * Guards del portal cliente (placa + documento).
 *
 * No usan AuthService de cabina: el dueño del vehículo no necesita cuenta
 * de administrador. Un fallo de sesión de taller no debe afectar estas rutas.
 */
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { PortalSessionService } from '../portal/portal-session.service';

export const portalSessionGuard: CanActivateFn = () => {
  const portal = inject(PortalSessionService);
  const router = inject(Router);
  if (portal.isAuthenticated()) {
    return true;
  }
  return router.createUrlTree(['/portal']);
};

/** Evita ver el login del portal si ya hay sesión portal. */
export const portalGuestGuard: CanActivateFn = () => {
  const portal = inject(PortalSessionService);
  const router = inject(Router);
  if (!portal.isAuthenticated()) {
    return true;
  }
  return router.createUrlTree(['/portal/home']);
};
