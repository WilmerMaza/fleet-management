/**
 * Página de autenticación (Login).
 *
 * Orquesta hero + card. Flujo en dos pasos dentro del mismo layout:
 * 1) credenciales; 2) selección de negocio (si el API lo exige).
 * Sin modal: el picker reemplaza el formulario en la card.
 *
 * Si Google responde ACCOUNT_EXISTS, guarda el ID token, pide la contraseña
 * y vincula Google en el mismo paso (prueba de posesión, D3).
 *
 * Spec: design-system/screens/login/LOGIN_SPEC.md.
 */
import { Component, DestroyRef, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../../core/auth/auth.service';
import { APP_ROUTES } from '../../../../core/navigation/routes';
import { isAccountExistsError, isBusinessSelectionRequired } from '../../../../data-access/models';
import { environment } from '../../../../../environments/environment';
import {
  LoginBusinessDialogComponent,
  LoginBusinessOption,
} from '../../components/login-business-dialog/login-business-dialog';
import { LoginBrandLockupComponent } from '../../components/login-brand-lockup/login-brand-lockup';
import { LoginFormComponent } from '../../components/login-form/login-form';
import { LoginHeroComponent } from '../../components/login-hero/login-hero';
import { LoginLanguageSelectorComponent } from '../../components/login-language-selector/login-language-selector';
import { LoginSocialProvidersComponent } from '../../components/login-social-providers/login-social-providers';
import {
  LOGIN_DEFAULT_LANGUAGE,
  LOGIN_NOTICE_DURATION_MS,
  LOGIN_PAGE_MESSAGES,
  LOGIN_PENDING_ACTIONS,
  LOGIN_SOCIAL_PROVIDERS,
} from '../../constants/login.constants';
import { LoginFormValue, LoginSocialProvider } from '../../models/login.models';

type LoginStep = 'credentials' | 'business';

@Component({
  selector: 'app-login-page',
  imports: [
    LoginHeroComponent,
    LoginLanguageSelectorComponent,
    LoginBrandLockupComponent,
    LoginFormComponent,
    LoginBusinessDialogComponent,
    LoginSocialProvidersComponent,
    RouterLink,
  ],
  templateUrl: './login.page.html',
  styleUrl: './login.page.scss',
})
export class LoginPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  private readonly loginForm = viewChild(LoginFormComponent);

  protected readonly pendingActions = LOGIN_PENDING_ACTIONS;
  protected readonly language = LOGIN_DEFAULT_LANGUAGE;
  protected readonly socialProviders = LOGIN_SOCIAL_PROVIDERS;

  readonly step = signal<LoginStep>('credentials');
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly notice = signal<string | null>(null);
  readonly businesses = signal<readonly LoginBusinessOption[]>([]);

  /** Credenciales validadas pendientes de `businessId`. */
  private pendingCredentials: LoginFormValue | null = null;
  /** ID token Google pendiente de vincular tras ACCOUNT_EXISTS. */
  private pendingGoogleIdToken: string | null = null;
  /** Token Google cuando el picker se abre desde login social. */
  private pendingGoogleLoginToken: string | null = null;
  private noticeTimer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    this.destroyRef.onDestroy(() => clearTimeout(this.noticeTimer));
  }

  submit(credentials: LoginFormValue): void {
    this.loading.set(true);
    this.error.set(null);
    this.notice.set(null);
    this.pendingCredentials = credentials;
    this.pendingGoogleLoginToken = null;

    const pendingToken = this.pendingGoogleIdToken;
    const request$ = pendingToken
      ? this.auth.loginAndLinkGoogle(
          { email: credentials.email, password: credentials.password },
          pendingToken,
        )
      : this.auth.login({
          email: credentials.email,
          password: credentials.password,
        });

    request$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => this.onAuthenticated(),
      error: (err: Error) => {
        this.loading.set(false);
        if (isBusinessSelectionRequired(err)) {
          this.openBusinessStep(err.businesses);
          return;
        }
        this.error.set(err.message || LOGIN_PAGE_MESSAGES.authFallback);
      },
    });
  }

  confirmBusiness(businessId: string): void {
    const credentials = this.pendingCredentials;
    const googleToken = this.pendingGoogleLoginToken;
    this.loading.set(true);
    this.error.set(null);

    if (googleToken) {
      this.auth
        .loginWithGoogleIdToken(googleToken, businessId, this.invitationTokenFromReturnUrl())
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: () => this.onAuthenticated(),
          error: (err: Error) => {
            this.loading.set(false);
            this.error.set(err.message || LOGIN_PAGE_MESSAGES.authFallback);
          },
        });
      return;
    }

    if (!credentials) {
      this.loading.set(false);
      this.useOtherAccount();
      return;
    }

    const pendingToken = this.pendingGoogleIdToken;
    const payload = {
      email: credentials.email,
      password: credentials.password,
      businessId,
    };
    const request$ = pendingToken
      ? this.auth.loginAndLinkGoogle(payload, pendingToken)
      : this.auth.login(payload);

    request$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => this.onAuthenticated(),
      error: (err: Error) => {
        this.loading.set(false);
        this.error.set(err.message || LOGIN_PAGE_MESSAGES.authFallback);
      },
    });
  }

  useOtherAccount(): void {
    this.step.set('credentials');
    this.businesses.set([]);
    this.pendingCredentials = null;
    this.pendingGoogleLoginToken = null;
    this.loading.set(false);
    this.error.set(null);
  }

  onSocialSelected(provider: LoginSocialProvider): void {
    if (provider.id === 'google') {
      this.submitGoogle();
      return;
    }
    this.showPending(provider.label);
  }

  submitGoogle(): void {
    if (!environment.googleClientId?.trim()) {
      this.error.set(
        'Configura environment.googleClientId (Client ID de Google Cloud) para Continuar con Google.',
      );
      return;
    }
    this.loading.set(true);
    this.error.set(null);
    this.notice.set(null);

    this.auth
      .requestGoogleIdToken()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (idToken) => {
          this.auth
            .loginWithGoogleIdToken(idToken, undefined, this.invitationTokenFromReturnUrl())
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({
              next: () => this.onAuthenticated(),
              error: (err: Error) => {
                this.loading.set(false);
                if (isAccountExistsError(err)) {
                  this.pendingGoogleIdToken = idToken;
                  const email = emailFromGoogleIdToken(idToken);
                  if (email) {
                    this.loginForm()?.prefillEmail(email);
                  }
                  this.error.set(null);
                  this.notice.set(err.message);
                  return;
                }
                if (isBusinessSelectionRequired(err)) {
                  this.pendingGoogleLoginToken = idToken;
                  this.pendingCredentials = null;
                  this.openBusinessStep(err.businesses);
                  return;
                }
                this.error.set(err.message || LOGIN_PAGE_MESSAGES.authFallback);
              },
            });
        },
        error: (err: Error) => {
          this.loading.set(false);
          this.error.set(err.message || LOGIN_PAGE_MESSAGES.authFallback);
        },
      });
  }

  showPending(action: string): void {
    clearTimeout(this.noticeTimer);
    this.notice.set(`${action}: ${LOGIN_PAGE_MESSAGES.pendingSuffix}`);
    this.noticeTimer = setTimeout(() => this.notice.set(null), LOGIN_NOTICE_DURATION_MS);
  }

  private openBusinessStep(businesses: readonly LoginBusinessOption[]): void {
    this.businesses.set(businesses);
    this.step.set('business');
    this.error.set(null);
    this.notice.set(null);
  }

  private invitationTokenFromReturnUrl(): string | undefined {
    const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
    if (!returnUrl) {
      return undefined;
    }
    const match = returnUrl.match(/^\/auth\/invitation\/([^/?#]+)/);
    if (!match?.[1]) {
      return undefined;
    }
    try {
      return decodeURIComponent(match[1]);
    } catch {
      return match[1];
    }
  }

  private onAuthenticated(): void {
    this.pendingGoogleIdToken = null;
    this.pendingGoogleLoginToken = null;
    this.pendingCredentials = null;
    this.businesses.set([]);
    this.step.set('credentials');
    this.loading.set(false);
    if (this.auth.session()?.onboarding) {
      void this.router.navigateByUrl(APP_ROUTES.onboardingPending);
      return;
    }
    const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
    if (returnUrl?.startsWith('/') && !returnUrl.startsWith('//')) {
      void this.router.navigateByUrl(returnUrl);
      return;
    }
    const landing =
      this.auth.user()?.platformRole === 'SUPER_ADMIN'
        ? APP_ROUTES.adminBusinesses
        : APP_ROUTES.dashboard;
    void this.router.navigateByUrl(landing);
  }
}

/** Solo UX: lee el claim email del JWT de Google (la validación real es en backend). */
function emailFromGoogleIdToken(idToken: string): string | undefined {
  try {
    const payloadPart = idToken.split('.')[1];
    if (!payloadPart) {
      return undefined;
    }
    const json = atob(payloadPart.replace(/-/g, '+').replace(/_/g, '/'));
    const payload = JSON.parse(json) as { email?: string };
    return payload.email?.trim().toLowerCase() || undefined;
  } catch {
    return undefined;
  }
}
