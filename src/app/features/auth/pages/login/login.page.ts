/**
 * Página de autenticación (Login).
 *
 * Orquesta la pantalla: compone el hero y el panel de acceso, envía las
 * credenciales a AuthService, navega al dashboard y muestra avisos de las
 * acciones que aún no tienen flujo (idioma, recuperar contraseña, social,
 * contacto). Entrega a sus componentes el idioma activo y los proveedores
 * sociales.
 *
 * La presentación vive en `components/` y la configuración de página en
 * `constants/login.constants.ts`; esta clase no contiene markup ni datos
 * embebidos.
 *
 * Spec: design-system/screens/login/LOGIN_SPEC.md.
 */
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { AuthService } from '../../../../core/auth/auth.service';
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
  LOGIN_REDIRECT_ROUTE,
  LOGIN_SOCIAL_PROVIDERS,
} from '../../constants/login.constants';
import { isBusinessSelectionRequired } from '../../../../data-access/models';
import { LoginFormValue } from '../../models/login.models';

@Component({
  selector: 'app-login-page',
  imports: [
    LoginHeroComponent,
    LoginLanguageSelectorComponent,
    LoginBrandLockupComponent,
    LoginFormComponent,
    LoginSocialProvidersComponent,
  ],
  templateUrl: './login.page.html',
  styleUrl: './login.page.scss',
})
export class LoginPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly pendingActions = LOGIN_PENDING_ACTIONS;
  protected readonly language = LOGIN_DEFAULT_LANGUAGE;
  protected readonly socialProviders = LOGIN_SOCIAL_PROVIDERS;

  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly notice = signal<string | null>(null);
  /** Tenants de la identidad cuando el API pide elegir negocio. */
  readonly businesses = signal<readonly { id: string; name: string }[]>([]);

  private noticeTimer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    this.destroyRef.onDestroy(() => clearTimeout(this.noticeTimer));
  }

  submit({ email, password, businessId }: LoginFormValue): void {
    this.loading.set(true);
    this.error.set(null);
    this.notice.set(null);

    this.auth
      .login({ email, password, businessId })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.loading.set(false);
          this.businesses.set([]);
          void this.router.navigateByUrl(LOGIN_REDIRECT_ROUTE);
        },
        error: (err: Error) => {
          this.loading.set(false);
          if (isBusinessSelectionRequired(err)) {
            this.businesses.set(err.businesses);
            this.notice.set(LOGIN_PAGE_MESSAGES.selectBusiness);
            return;
          }
          this.error.set(err.message || LOGIN_PAGE_MESSAGES.authFallback);
        },
      });
  }

  showPending(action: string): void {
    clearTimeout(this.noticeTimer);
    this.notice.set(`${action}: ${LOGIN_PAGE_MESSAGES.pendingSuffix}`);
    this.noticeTimer = setTimeout(() => this.notice.set(null), LOGIN_NOTICE_DURATION_MS);
  }
}
