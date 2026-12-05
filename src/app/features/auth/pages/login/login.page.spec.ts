/**
 * Pruebas de orquestación de la página de Login.
 *
 * Verifican la navegación tras autenticar, el paso inline de negocio
 * multi-tenant y el ciclo de vida del aviso de acciones pendientes.
 *
 * Relacionados: login.page.ts, constants/login.constants.ts.
 */
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { Observable, of, throwError } from 'rxjs';
import { AuthService } from '../../../../core/auth/auth.service';
import { AuthSession, BusinessSelectionRequiredError } from '../../../../data-access/models';
import { LOGIN_NOTICE_DURATION_MS, LOGIN_REDIRECT_ROUTE } from '../../constants/login.constants';
import { LoginFormValue } from '../../models/login.models';
import { LoginPage } from './login.page';

const CREDENTIALS: LoginFormValue = {
  email: 'aleja13258@gmail.com',
  password: 'demo123*',
  rememberMe: true,
};

const SESSION: AuthSession = {
  accessToken: 'test-access-token',
  refreshToken: 'test-refresh-token',
  user: {
    id: 'user-1',
    businessId: 'f16d7fe2-3f0d-4f87-a908-38d892e996c0',
    email: 'aleja13258@gmail.com',
    fullName: 'Alejandra Alfaro',
    status: 'ACTIVE',
    roleCodes: ['ADMIN'],
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
  },
  business: {
    id: 'f16d7fe2-3f0d-4f87-a908-38d892e996c0',
    name: 'postobom',
    status: 'ACTIVE',
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
  },
  availableBusinesses: [{ id: 'f16d7fe2-3f0d-4f87-a908-38d892e996c0', name: 'postobom' }],
};

describe('LoginPage', () => {
  async function createPage(
    login: (credentials: LoginFormValue) => Observable<AuthSession>,
  ): Promise<LoginPage> {
    await TestBed.configureTestingModule({
      imports: [LoginPage],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: AuthService,
          useValue: {
            login,
            session: () => null,
            user: () => SESSION.user,
          },
        },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(LoginPage);
    await fixture.whenStable();
    return fixture.componentInstance;
  }

  afterEach(() => {
    vi.useRealTimers();
  });

  it('navega a LOGIN_REDIRECT_ROUTE tras un login exitoso', async () => {
    const page = await createPage(() => of(SESSION));
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);

    page.submit(CREDENTIALS);

    expect(navigate).toHaveBeenCalledWith(LOGIN_REDIRECT_ROUTE);
    expect(page.loading()).toBe(false);
    expect(page.error()).toBeNull();
  });

  it('pasa al paso de negocio cuando la identidad tiene más de un tenant', async () => {
    const login = vi.fn().mockReturnValue(
      throwError(
        () =>
          new BusinessSelectionRequiredError([
            { id: 'biz-001', name: 'Taller Demo Fleet' },
            { id: 'biz-002', name: 'Lubricantes del Norte' },
          ]),
      ),
    );

    const page = await createPage(login);
    page.submit(CREDENTIALS);

    expect(login).toHaveBeenCalledTimes(1);
    expect(page.step()).toBe('business');
    expect(page.businesses()).toHaveLength(2);
    expect(page.loading()).toBe(false);
    expect(page.error()).toBeNull();
  });

  it('reintenta con businessId desde el paso de negocio', async () => {
    const login = vi
      .fn()
      .mockReturnValueOnce(
        throwError(
          () =>
            new BusinessSelectionRequiredError([
              { id: 'biz-001', name: 'Taller Demo Fleet' },
              { id: 'biz-002', name: 'Lubricantes del Norte' },
            ]),
        ),
      )
      .mockReturnValueOnce(of(SESSION));

    const page = await createPage(login);
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);

    page.submit(CREDENTIALS);
    page.confirmBusiness('biz-002');

    expect(login).toHaveBeenCalledTimes(2);
    expect(login).toHaveBeenLastCalledWith({
      email: CREDENTIALS.email,
      password: CREDENTIALS.password,
      businessId: 'biz-002',
    });
    expect(navigate).toHaveBeenCalledWith(LOGIN_REDIRECT_ROUTE);
  });

  it('vuelve a credenciales al usar otra cuenta', async () => {
    const login = vi.fn().mockReturnValue(
      throwError(
        () =>
          new BusinessSelectionRequiredError([
            { id: 'biz-001', name: 'Taller Demo Fleet' },
            { id: 'biz-002', name: 'Lubricantes del Norte' },
          ]),
      ),
    );

    const page = await createPage(login);
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl');

    page.submit(CREDENTIALS);
    page.useOtherAccount();

    expect(page.step()).toBe('credentials');
    expect(page.businesses()).toHaveLength(0);
    expect(navigate).not.toHaveBeenCalled();
  });

  it('muestra el mensaje del error cuando el login falla', async () => {
    const page = await createPage(() => throwError(() => new Error('Credenciales inválidas')));
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl');

    page.submit(CREDENTIALS);

    expect(page.error()).toBe('Credenciales inválidas');
    expect(page.loading()).toBe(false);
    expect(navigate).not.toHaveBeenCalled();
  });

  it('muestra el aviso de acción pendiente y lo limpia tras LOGIN_NOTICE_DURATION_MS', async () => {
    const page = await createPage(() => of(SESSION));
    vi.useFakeTimers();

    page.showPending('X');
    expect(page.notice()).toBe('X: próximamente.');

    vi.advanceTimersByTime(LOGIN_NOTICE_DURATION_MS - 1);
    expect(page.notice()).toBe('X: próximamente.');

    vi.advanceTimersByTime(1);
    expect(page.notice()).toBeNull();
  });
});
