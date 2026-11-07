/**
 * Pruebas de orquestación de la página de Login.
 *
 * Verifican la navegación a `LOGIN_REDIRECT_ROUTE` tras autenticar, el
 * mensaje de error cuando AuthService falla y el ciclo de vida del aviso de
 * acciones pendientes (`LOGIN_NOTICE_DURATION_MS`).
 *
 * AuthService se sustituye por un stub; HttpClient de pruebas solo existe
 * para que `MatIconRegistry` pueda pedir los SVG de los iconos del hero al
 * renderizar la página completa.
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
import { mockDb } from '../../../../data-access/mocks/mock-db';
import { LOGIN_NOTICE_DURATION_MS, LOGIN_REDIRECT_ROUTE } from '../../constants/login.constants';
import { LoginFormValue } from '../../models/login.models';
import { LoginPage } from './login.page';

const CREDENTIALS: LoginFormValue = {
  email: 'admin@fleet.local',
  password: 'demo123',
  rememberMe: true,
};

const SESSION: AuthSession = {
  accessToken: 'test-access-token',
  refreshToken: 'test-refresh-token',
  user: mockDb.users[0],
  business: mockDb.business,
  availableBusinesses: [{ id: mockDb.business.id, name: mockDb.business.name }],
};

describe('LoginPage', () => {
  async function createPage(login: () => Observable<AuthSession>): Promise<LoginPage> {
    await TestBed.configureTestingModule({
      imports: [LoginPage],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: { login } },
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

  it('pide negocio cuando la identidad tiene más de un tenant', async () => {
    const page = await createPage(() =>
      throwError(
        () =>
          new BusinessSelectionRequiredError([
            { id: 'biz-001', name: 'Taller Demo Fleet' },
            { id: 'biz-002', name: 'Lubricantes del Norte' },
          ]),
      ),
    );

    page.submit(CREDENTIALS);

    expect(page.businesses()).toHaveLength(2);
    expect(page.error()).toBeNull();
    expect(page.notice()).toContain('más de un negocio');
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
