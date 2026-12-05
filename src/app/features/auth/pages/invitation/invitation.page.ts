/**
 * Aceptación de invitación a un negocio.
 *
 * Si no hay sesión, pide login/Google con el correo invitado y vuelve aquí.
 */
import { DatePipe } from '@angular/common';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { AuthService } from '../../../../core/auth/auth.service';
import { APP_ROUTES } from '../../../../core/navigation/routes';
import { InvitationPreview } from '../../../../data-access/models';
import { FleetErrorStateComponent } from '../../../../shared/error-state/fleet-error-state';
import { FleetSkeletonComponent } from '../../../../shared/skeleton/fleet-skeleton';
import { FleetToastService } from '../../../../shared/toast/fleet-toast.service';
import { environment } from '../../../../../environments/environment';

@Component({
  selector: 'app-invitation-page',
  imports: [
    DatePipe,
    RouterLink,
    MatButtonModule,
    FleetSkeletonComponent,
    FleetErrorStateComponent,
  ],
  templateUrl: './invitation.page.html',
  styleUrl: './invitation.page.scss',
})
export class InvitationPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(FleetToastService);
  private readonly destroyRef = inject(DestroyRef);

  readonly googleLoading = signal(false);

  readonly loading = signal(true);
  readonly accepting = signal(false);
  readonly loadError = signal<string | null>(null);
  readonly preview = signal<InvitationPreview | null>(null);
  readonly token = signal('');

  readonly isAuthenticated = computed(() => this.auth.isAuthenticated());
  readonly sessionEmail = computed(() => this.auth.user()?.email ?? '');
  readonly emailMismatch = computed(() => {
    const invite = this.preview();
    const user = this.auth.user();
    if (!invite || !user) return false;
    return user.email.toLowerCase() !== invite.email.toLowerCase();
  });
  readonly loginPath = computed(() => {
    const token = this.token();
    const returnUrl = `/auth/invitation/${encodeURIComponent(token)}`;
    return `${APP_ROUTES.login}?returnUrl=${encodeURIComponent(returnUrl)}`;
  });

  ngOnInit(): void {
    const token = this.route.snapshot.paramMap.get('token') ?? '';
    this.token.set(token);
    this.load();
  }

  retry(): void {
    this.load();
  }

  continueWithGoogle(): void {
    if (!environment.googleClientId?.trim()) {
      this.toast.error('Google no está configurado en este entorno.');
      return;
    }
    const token = this.token();
    if (!token || this.googleLoading()) return;
    this.googleLoading.set(true);
    this.auth
      .loginWithGoogle(undefined, token)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.googleLoading.set(false);
          const preview = this.preview();
          this.toast.success(
            preview ? `Te uniste a ${preview.businessName}` : 'Invitación aceptada',
          );
          void this.router.navigateByUrl(APP_ROUTES.dashboard);
        },
        error: (err: Error) => {
          this.googleLoading.set(false);
          this.toast.error(err.message || 'No se pudo continuar con Google');
        },
      });
  }

  accept(): void {
    const token = this.token();
    if (!token || this.accepting() || this.emailMismatch()) return;
    this.accepting.set(true);
    this.auth
      .acceptInvitation(token)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (result) => {
          this.accepting.set(false);
          this.toast.success(`Te uniste a ${result.businessName}`);
          void this.router.navigateByUrl(APP_ROUTES.dashboard);
        },
        error: (err: Error) => {
          this.accepting.set(false);
          this.toast.error(err.message || 'No se pudo aceptar la invitación');
        },
      });
  }

  logout(): void {
    this.auth.logout(`/auth/invitation/${encodeURIComponent(this.token())}`);
  }

  private load(): void {
    const token = this.token();
    if (!token) {
      this.loadError.set('Enlace de invitación inválido.');
      this.loading.set(false);
      return;
    }
    this.loading.set(true);
    this.loadError.set(null);
    this.auth
      .validateInvitation(token)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (preview) => {
          this.preview.set(preview);
          this.loading.set(false);
        },
        error: (err: Error) => {
          this.loadError.set(err.message || 'Invitación no válida.');
          this.loading.set(false);
        },
      });
  }
}
