/**
 * Reintenta una vez tras 401 renovando la sesión (cookie HttpOnly o mock token).
 *
 * Alt A: solo limpia sesión si el refresh responde 401 (credencial inválida).
 * 403 FORBIDDEN (CSRF) y errores transitorios (503, 5xx, red) no hacen logout.
 */
import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from '../auth/auth.service';

const RETRY_HEADER = 'X-Auth-Retry';

function isExemptAuthUrl(url: string): boolean {
  return (
    url.includes('/auth/login') ||
    url.includes('/auth/google') ||
    url.includes('/auth/refresh') ||
    url.includes('/auth/restore') ||
    url.includes('/auth/logout') ||
    /\/portal(\/|\?|$)/.test(url)
  );
}

/**
 * true ⇒ credencial refresh inválida/expirada/revocada (401).
 * false ⇒ CSRF (403), transitorio u otro; no destruir la sesión local.
 */
export function shouldClearSessionOnRefreshFailure(error: unknown): boolean {
  if (!(error instanceof HttpErrorResponse)) {
    return false;
  }
  return error.status === 401;
}

export const apiAuthRefreshInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(environment.apiBaseUrl)) {
    return next(req);
  }

  // inject() solo es válido en el cuerpo del interceptor, no dentro de
  // callbacks RxJS (catchError/switchMap) que corren fuera del contexto DI.
  const auth = inject(AuthService);

  return next(req).pipe(
    catchError((error: unknown) => {
      if (!(error instanceof HttpErrorResponse) || error.status !== 401) {
        return throwError(() => error);
      }
      if (isExemptAuthUrl(req.url) || req.headers.has(RETRY_HEADER)) {
        return throwError(() => error);
      }

      const session = auth.session();
      const canRefresh = !!session && (!!session.refreshToken || environment.useHttpBackend);
      if (!canRefresh) {
        auth.clearSession();
        return throwError(() => error);
      }

      return auth.refreshSession().pipe(
        switchMap(() => {
          const nextSession = auth.session();
          if (!nextSession?.accessToken) {
            return throwError(() => error);
          }
          let headers = req.headers
            .set(RETRY_HEADER, '1')
            .set('Authorization', `Bearer ${nextSession.accessToken}`);
          const businessId = auth.businessId();
          if (businessId) {
            headers = headers.set('X-Business-Id', businessId);
          }
          return next(req.clone({ headers }));
        }),
        catchError((refreshError) => {
          if (shouldClearSessionOnRefreshFailure(refreshError)) {
            auth.clearSession();
          }
          return throwError(() => refreshError);
        }),
      );
    }),
  );
};
