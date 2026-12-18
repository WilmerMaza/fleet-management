/**
 * Sesión del usuario y negocio activo (un tenant por sesión).
 *
 * D4/D5: con HTTP el refresh vive en cookie HttpOnly; el access queda en
 * memoria. F5 → `restoreSession()` (A3 `/auth/restore`) sin rotar refresh;
 * CSRF se rehidrata desde JSON. Access expirado → `refreshSession()` rota.
 * Mocks siguen con refresh en memoria.
 *
 * Cada sesión aplica la marca blanca de su negocio (`BrandThemeService`);
 * al cerrar sesión vuelve KONTI. En `/portal` manda la marca del portal.
 */
import { DOCUMENT, Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import {
  Observable,
  catchError,
  finalize,
  from,
  map,
  of,
  shareReplay,
  switchMap,
  tap,
  throwError,
} from 'rxjs';
import { environment } from '../../../environments/environment';
import { AUTH_REPOSITORY } from '../../data-access/tokens/repositories.tokens';
import {
  AuthSession,
  BusinessBranding,
  GoogleLoginRequest,
  LoginRequest,
  RoleCode,
  User,
} from '../../data-access/models';
import { RegisterBusinessPayload } from '../../data-access/repositories/auth.repository';
import { BrandThemeService } from '../branding/brand-theme.service';
import { clearCsrfToken, persistCsrfToken } from './auth-csrf';
import { GoogleIdentityService } from './google-identity.service';

const LEGACY_STORAGE_KEY = 'fleet.auth.session';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly authRepo = inject(AUTH_REPOSITORY);
  private readonly router = inject(Router);
  private readonly googleIdentity = inject(GoogleIdentityService);
  private readonly brandTheme = inject(BrandThemeService);
  private readonly document = inject(DOCUMENT);

  private readonly sessionSignal = signal<AuthSession | null>(null);
  private refreshInFlight: Observable<AuthSession> | null = null;
  private restoreInFlight: Observable<boolean> | null = null;

  readonly session = this.sessionSignal.asReadonly();
  readonly isAuthenticated = computed(() => !!this.sessionSignal());
  readonly user = computed(() => this.sessionSignal()?.user ?? null);
  readonly business = computed(() => this.sessionSignal()?.business ?? null);
  readonly businessId = computed(() => this.sessionSignal()?.business?.id ?? '');
  readonly availableBusinesses = computed(() => this.sessionSignal()?.availableBusinesses ?? []);
  readonly canSwitchBusiness = computed(() => this.availableBusinesses().length > 1);

  constructor() {
    // Limpia sesiones antiguas con tokens en localStorage (migración D5).
    try {
      localStorage.removeItem(LEGACY_STORAGE_KEY);
    } catch {
      /* ignore */
    }
  }

  registerBusiness(payload: RegisterBusinessPayload): Observable<AuthSession> {
    return this.authRepo.registerBusiness(payload).pipe(tap((session) => this.setSession(session)));
  }

  fetchOnboardingStatus() {
    return this.authRepo.getOnboardingStatus();
  }

  readonly hasOnboarding = computed(
    () => this.sessionSignal()?.onboarding?.registrationStatus === 'PENDING',
  );

  login(request: LoginRequest): Observable<AuthSession> {
    return this.authRepo.login(request).pipe(tap((session) => this.setSession(session)));
  }

  /** GIS → ID token → backend `/auth/google`. */
  loginWithGoogle(businessId?: string, invitationToken?: string): Observable<AuthSession> {
    return from(this.googleIdentity.requestIdToken()).pipe(
      switchMap((idToken) => this.loginWithGoogleIdToken(idToken, businessId, invitationToken)),
    );
  }

  /** Misma ruta que `loginWithGoogle` cuando ya tenemos el ID token (p. ej. reintento). */
  loginWithGoogleIdToken(
    idToken: string,
    businessId?: string,
    invitationToken?: string,
  ): Observable<AuthSession> {
    const request: GoogleLoginRequest = { idToken, businessId, invitationToken };
    return this.authRepo.loginWithGoogle(request).pipe(tap((session) => this.setSession(session)));
  }

  requestGoogleIdToken(): Observable<string> {
    return from(this.googleIdentity.requestIdToken());
  }

  linkGoogle(): Observable<{ linked: true }> {
    return from(this.googleIdentity.requestIdToken()).pipe(
      switchMap((idToken) => this.authRepo.linkGoogle(idToken)),
    );
  }

  /** Vincula un ID token ya obtenido (tras login password en flujo ACCOUNT_EXISTS). */
  linkGoogleWithToken(idToken: string): Observable<{ linked: true }> {
    return this.authRepo.linkGoogle(idToken);
  }

  validateInvitation(token: string) {
    return this.authRepo.validateInvitation(token);
  }

  acceptInvitation(token: string) {
    return this.authRepo
      .acceptInvitation(token)
      .pipe(tap((result) => this.setSession(result.session)));
  }

  /**
   * Password + vincular Google en un solo flujo (D3 con prueba de posesión).
   */
  loginAndLinkGoogle(request: LoginRequest, idToken: string): Observable<AuthSession> {
    return this.login(request).pipe(
      switchMap((session) => this.linkGoogleWithToken(idToken).pipe(switchMap(() => of(session)))),
    );
  }

  /**
   * Bootstrap tras F5: A3 restore (access + CSRF) sin rotar refresh.
   * Deduplica llamadas concurrentes de arranque. No redirige si falla.
   */
  restoreSession(): Observable<boolean> {
    if (!environment.useHttpBackend) {
      return of(false);
    }
    if (!this.restoreInFlight) {
      this.restoreInFlight = this.authRepo.restore().pipe(
        tap((session) => this.setSession(session)),
        map(() => true),
        catchError(() => of(false)),
        finalize(() => {
          this.restoreInFlight = null;
        }),
        shareReplay(1),
      );
    }
    return this.restoreInFlight;
  }

  refreshSession(): Observable<AuthSession> {
    const refreshToken = this.sessionSignal()?.refreshToken;
    if (!environment.useHttpBackend && !refreshToken) {
      return throwError(() => new Error('No hay refresh token en la sesión.'));
    }
    if (!this.refreshInFlight) {
      this.refreshInFlight = this.authRepo.refresh(refreshToken).pipe(
        tap((session) => this.setSession(session)),
        finalize(() => {
          this.refreshInFlight = null;
        }),
        shareReplay(1),
      );
    }
    return this.refreshInFlight;
  }

  switchBusiness(businessId: string): Observable<AuthSession> {
    const userId = this.user()?.id;
    if (!userId) {
      throw new Error('Usuario no autenticado');
    }
    return this.authRepo
      .switchBusiness(userId, businessId)
      .pipe(tap((session) => this.setSession(session)));
  }

  logout(returnUrl?: string): void {
    const refreshToken = this.sessionSignal()?.refreshToken;
    const finish = () => this.clearSession(returnUrl);

    if (environment.useHttpBackend) {
      this.authRepo.logout(refreshToken).subscribe({
        next: () => finish(),
        error: () => finish(),
      });
      return;
    }
    finish();
  }

  /** Limpia sesión local sin llamar al API (p. ej. tras refresh fallido). */
  clearSession(returnUrl?: string): void {
    this.sessionSignal.set(null);
    clearCsrfToken();
    if (!this.onPortal()) {
      this.brandTheme.reset();
    }
    try {
      localStorage.removeItem(LEGACY_STORAGE_KEY);
    } catch {
      /* ignore */
    }
    // El portal cliente es independiente de la cabina: un 401 de taller
    // no debe mandar al dueño del vehículo al login de administrador.
    const current = this.router.url.split('?')[0] ?? '';
    if (current === '/portal' || current.startsWith('/portal/')) {
      if (current !== '/portal') {
        void this.router.navigateByUrl('/portal');
      }
      return;
    }
    if (returnUrl?.startsWith('/') && !returnUrl.startsWith('//')) {
      // Tampoco reescribir un returnUrl del portal hacia auth/login.
      if (returnUrl === '/portal' || returnUrl.startsWith('/portal/')) {
        void this.router.navigateByUrl('/portal');
        return;
      }
      void this.router.navigateByUrl(`/auth/login?returnUrl=${encodeURIComponent(returnUrl)}`);
      return;
    }
    void this.router.navigate(['/auth/login']);
  }

  /** Si se edita el usuario de la sesión, actualiza el shell. */
  replaceSessionUser(user: User): void {
    const session = this.sessionSignal();
    if (!session || session.user.id !== user.id) {
      return;
    }
    const next = { ...session, user: { ...user, roleCodes: [...user.roleCodes] } };
    this.setSession(next);
  }

  /** Tras guardar o restaurar la marca en Configuración. */
  replaceBusinessBranding(branding: BusinessBranding): void {
    const session = this.sessionSignal();
    if (!session) {
      return;
    }
    this.setSession({ ...session, business: { ...session.business, branding } });
  }

  hasRole(...roles: RoleCode[]): boolean {
    const user = this.user();
    if (!user) {
      return false;
    }
    return roles.some((r) => user.roleCodes.includes(r));
  }

  requireUser(): User {
    const user = this.user();
    if (!user) {
      throw new Error('Usuario no autenticado');
    }
    return user;
  }

  private setSession(session: AuthSession): void {
    persistCsrfToken(session.csrfToken);
    this.sessionSignal.set(session);
    if (!this.onPortal()) {
      this.brandTheme.applyBranding(session.business?.branding, session.business?.name);
    }
  }

  /** `location` y no el router: en el arranque el router aún no navegó. */
  private onPortal(): boolean {
    const path = this.document.location?.pathname ?? '';
    return path === '/portal' || path.startsWith('/portal/');
  }
}
