/**
 * Envía cookies (refresh HttpOnly) en llamadas al API Nest.
 *
 * Solo con `useHttpBackend`. CORS del API exige `credentials: true`.
 */
import { HttpInterceptorFn } from '@angular/common/http';
import { environment } from '../../../environments/environment';

export const apiCredentialsInterceptor: HttpInterceptorFn = (req, next) => {
  if (!environment.useHttpBackend || !req.url.startsWith(environment.apiBaseUrl)) {
    return next(req);
  }
  return next(req.clone({ withCredentials: true }));
};
