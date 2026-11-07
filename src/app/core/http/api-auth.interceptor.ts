/**
 * Adjunta Bearer y X-Business-Id a las llamadas al API.
 *
 * El login no lleva token. El negocio sale de la sesión, no del body.
 */
import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { environment } from '../../../environments/environment';
import { AuthService } from '../auth/auth.service';

export const apiAuthInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(environment.apiBaseUrl)) {
    return next(req);
  }
  if (req.url.includes('/auth/login')) {
    return next(req);
  }
  const auth = inject(AuthService);
  const session = auth.session();
  let headers = req.headers;
  if (session?.accessToken) {
    headers = headers.set('Authorization', `Bearer ${session.accessToken}`);
  }
  const businessId = auth.businessId();
  if (businessId) {
    headers = headers.set('X-Business-Id', businessId);
  }
  return next(req.clone({ headers }));
};
