/**
 * Adjunta `X-XSRF-TOKEN` en refresh/logout (D4).
 *
 * Cross-origin: el SPA no puede leer la cookie del API; el valor vive en
 * `sessionStorage` tras login/refresh (ver AuthService).
 */
import { HttpInterceptorFn } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { CSRF_STORAGE_KEY } from '../auth/auth-csrf';

function needsCsrf(url: string): boolean {
  return (
    url.includes('/auth/refresh') || url.includes('/auth/restore') || url.includes('/auth/logout')
  );
}

export const apiCsrfInterceptor: HttpInterceptorFn = (req, next) => {
  if (!environment.useHttpBackend || !req.url.startsWith(environment.apiBaseUrl)) {
    return next(req);
  }
  if (req.method !== 'POST' || !needsCsrf(req.url)) {
    return next(req);
  }
  let csrf = '';
  try {
    csrf = sessionStorage.getItem(CSRF_STORAGE_KEY) ?? '';
  } catch {
    csrf = '';
  }
  if (!csrf) {
    return next(req);
  }
  return next(req.clone({ setHeaders: { 'X-XSRF-TOKEN': csrf } }));
};
