/**
 * Seguimiento mientras la empresa espera aprobación de plataforma.
 */
import { DatePipe } from '@angular/common';
import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { AuthService } from '../../../../core/auth/auth.service';
import { APP_ROUTES } from '../../../../core/navigation/routes';
import { FleetErrorStateComponent } from '../../../../shared/error-state/fleet-error-state';
import { FleetSkeletonComponent } from '../../../../shared/skeleton/fleet-skeleton';

@Component({
  selector: 'app-onboarding-pending-page',
  imports: [DatePipe, MatButtonModule, FleetSkeletonComponent, FleetErrorStateComponent],
  templateUrl: './onboarding-pending.page.html',
  styleUrl: './onboarding-pending.page.scss',
})
export class OnboardingPendingPage implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly status = signal<{
    businessName: string;
    status: string;
    submittedAt: string;
    rejectionReason: string | null;
  } | null>(null);

  ngOnInit(): void {
    this.reload();
  }

  reload(): void {
    this.load();
  }

  refresh(): void {
    this.auth
      .refreshSession()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (session) => {
          if (!session.onboarding) {
            void this.router.navigateByUrl(APP_ROUTES.dashboard);
            return;
          }
          this.load();
        },
        error: () => this.load(),
      });
  }

  logout(): void {
    this.auth.logout();
  }

  private load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.auth
      .fetchOnboardingStatus()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data) => {
          if (data.status === 'APPROVED') {
            this.auth.clearSession();
            void this.router.navigate([APP_ROUTES.login], {
              queryParams: { approved: '1' },
            });
            return;
          }
          this.loading.set(false);
          this.status.set({
            businessName: data.business.name,
            status: data.status,
            submittedAt: data.submittedAt,
            rejectionReason: data.rejectionReason,
          });
        },
        error: (err: Error) => {
          this.loading.set(false);
          this.error.set(err.message);
        },
      });
  }
}
