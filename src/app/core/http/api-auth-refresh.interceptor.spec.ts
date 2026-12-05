/**
 * Pruebas del interceptor de refresh tras 401.
 *
 * Verifican un solo reintento, no-ciclos, y que errores transitorios del
 * refresh no destruyan la sesión local (logout indebido).
 */
import {
  HttpClient,
  HttpErrorResponse,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthSession } from '../../data-access/models';
import { AuthService } from '../auth/auth.service';
import {
  apiAuthRefreshInterceptor,
  shouldClearSessionOnRefreshFailure,
} from './api-auth-refresh.interceptor';

const API = environment.apiBaseUrl;

const SESSION: AuthSession = {
  accessToken: 'access-1',
  refreshToken: 'refresh-1',
  user: {
    id: 'user-1',
    businessId: 'biz-001',
    email: 'aleja13258@gmail.com',
    fullName: 'Admin',
    status: 'ACTIVE',
    roleCodes: ['ADMIN'],
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
  },
  business: {
    id: 'biz-001',
    name: 'Taller KONTI',
    status: 'ACTIVE',
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
  },
  availableBusinesses: [{ id: 'biz-001', name: 'Taller KONTI' }],
};

describe('shouldClearSessionOnRefreshFailure', () => {
  it('limpia solo en 401', () => {
    expect(
      shouldClearSessionOnRefreshFailure(
        new HttpErrorResponse({ status: 401, url: `${API}/auth/refresh` }),
      ),
    ).toBe(true);
  });

  it('no limpia en 403 CSRF, 503, 500 ni error de red', () => {
    expect(
      shouldClearSessionOnRefreshFailure(
        new HttpErrorResponse({ status: 403, url: `${API}/auth/refresh` }),
      ),
    ).toBe(false);
    expect(
      shouldClearSessionOnRefreshFailure(
        new HttpErrorResponse({ status: 503, url: `${API}/auth/refresh` }),
      ),
    ).toBe(false);
    expect(
      shouldClearSessionOnRefreshFailure(
        new HttpErrorResponse({ status: 500, url: `${API}/auth/refresh` }),
      ),
    ).toBe(false);
    expect(
      shouldClearSessionOnRefreshFailure(
        new HttpErrorResponse({ status: 0, statusText: 'Unknown Error' }),
      ),
    ).toBe(false);
    expect(shouldClearSessionOnRefreshFailure(new Error('network'))).toBe(false);
  });
});

describe('apiAuthRefreshInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let clearSession: ReturnType<typeof vi.fn<() => void>>;
  let refreshSession: ReturnType<typeof vi.fn<() => ReturnType<AuthService['refreshSession']>>>;
  let sessionValue: AuthSession | null;

  beforeEach(() => {
    clearSession = vi.fn<() => void>();
    refreshSession = vi.fn<() => ReturnType<AuthService['refreshSession']>>();
    sessionValue = { ...SESSION };

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([apiAuthRefreshInterceptor])),
        provideHttpClientTesting(),
        {
          provide: AuthService,
          useValue: {
            session: () => sessionValue,
            businessId: () => sessionValue?.business?.id ?? '',
            refreshSession: () => refreshSession(),
            clearSession: () => clearSession(),
          },
        },
      ],
    });

    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('propaga 403/429/503 de la API sin iniciar refresh', () => {
    for (const status of [403, 429, 503]) {
      let captured: unknown;
      http.get(`${API}/vehicles`).subscribe({ error: (e) => (captured = e) });
      const req = httpMock.expectOne(`${API}/vehicles`);
      req.flush({ message: 'x' }, { status, statusText: 'Err' });
      expect((captured as HttpErrorResponse).status).toBe(status);
      expect(refreshSession).not.toHaveBeenCalled();
      expect(clearSession).not.toHaveBeenCalled();
      refreshSession.mockClear();
      clearSession.mockClear();
    }
  });

  it('tras 401 hace refresh y reintenta una vez', () => {
    refreshSession.mockReturnValue(
      of({
        ...SESSION,
        accessToken: 'access-2',
      }),
    );
    refreshSession.mockImplementation(() => {
      sessionValue = { ...SESSION, accessToken: 'access-2' };
      return of(sessionValue);
    });

    let body: unknown;
    http.get(`${API}/vehicles`).subscribe((r) => (body = r));

    const first = httpMock.expectOne(`${API}/vehicles`);
    expect(first.request.headers.has('X-Auth-Retry')).toBe(false);
    first.flush({ message: 'expired' }, { status: 401, statusText: 'Unauthorized' });

    const retry = httpMock.expectOne(`${API}/vehicles`);
    expect(retry.request.headers.get('X-Auth-Retry')).toBe('1');
    expect(retry.request.headers.get('Authorization')).toBe('Bearer access-2');
    retry.flush({ ok: true });

    expect(body).toEqual({ ok: true });
    expect(refreshSession).toHaveBeenCalledTimes(1);
    expect(clearSession).not.toHaveBeenCalled();
  });

  it('refresh 401 limpia sesión', () => {
    refreshSession.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 401, statusText: 'Unauthorized' })),
    );

    let captured: unknown;
    http.get(`${API}/vehicles`).subscribe({ error: (e) => (captured = e) });

    httpMock.expectOne(`${API}/vehicles`).flush({}, { status: 401, statusText: 'Unauthorized' });

    expect((captured as HttpErrorResponse).status).toBe(401);
    expect(clearSession).toHaveBeenCalledTimes(1);
  });

  it('refresh 403 FORBIDDEN no limpia sesión', () => {
    refreshSession.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 403, statusText: 'Forbidden' })),
    );

    let captured: unknown;
    http.get(`${API}/vehicles`).subscribe({ error: (e) => (captured = e) });
    httpMock.expectOne(`${API}/vehicles`).flush({}, { status: 401, statusText: 'Unauthorized' });

    expect((captured as HttpErrorResponse).status).toBe(403);
    expect(clearSession).not.toHaveBeenCalled();
  });

  it('refresh 503 no limpia sesión', () => {
    refreshSession.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 503, statusText: 'Unavailable' })),
    );

    let captured: unknown;
    http.get(`${API}/vehicles`).subscribe({ error: (e) => (captured = e) });
    httpMock.expectOne(`${API}/vehicles`).flush({}, { status: 401, statusText: 'Unauthorized' });

    expect((captured as HttpErrorResponse).status).toBe(503);
    expect(clearSession).not.toHaveBeenCalled();
  });

  it('refresh 500 no limpia sesión', () => {
    refreshSession.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 500, statusText: 'Error' })),
    );

    http.get(`${API}/vehicles`).subscribe({ error: () => undefined });
    httpMock.expectOne(`${API}/vehicles`).flush({}, { status: 401, statusText: 'Unauthorized' });

    expect(clearSession).not.toHaveBeenCalled();
  });

  it('error de red en refresh no limpia sesión', () => {
    refreshSession.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 0 })));

    http.get(`${API}/vehicles`).subscribe({ error: () => undefined });
    httpMock.expectOne(`${API}/vehicles`).flush({}, { status: 401, statusText: 'Unauthorized' });

    expect(clearSession).not.toHaveBeenCalled();
  });

  it('no reintenta rutas /auth/refresh, /auth/restore ni con X-Auth-Retry', () => {
    http.get(`${API}/auth/refresh`).subscribe({ error: () => undefined });
    httpMock
      .expectOne(`${API}/auth/refresh`)
      .flush({}, { status: 401, statusText: 'Unauthorized' });
    expect(refreshSession).not.toHaveBeenCalled();

    http.get(`${API}/auth/restore`).subscribe({ error: () => undefined });
    httpMock
      .expectOne(`${API}/auth/restore`)
      .flush({}, { status: 401, statusText: 'Unauthorized' });
    expect(refreshSession).not.toHaveBeenCalled();

    http
      .get(`${API}/vehicles`, { headers: { 'X-Auth-Retry': '1' } })
      .subscribe({ error: () => undefined });
    httpMock.expectOne(`${API}/vehicles`).flush({}, { status: 401, statusText: 'Unauthorized' });
    expect(refreshSession).not.toHaveBeenCalled();
  });
});
