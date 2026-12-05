/**
 * Preferencias personales de notificación (solo opciones soportadas por el API).
 */
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { AUTH_REPOSITORY } from '../../../data-access/tokens/repositories.tokens';
import { FleetErrorStateComponent } from '../../../shared/error-state/fleet-error-state';
import { FleetPageHeaderComponent } from '../../../shared/page-header/fleet-page-header';
import { FleetSkeletonComponent } from '../../../shared/skeleton/fleet-skeleton';
import { FleetToastService } from '../../../shared/toast/fleet-toast.service';

@Component({
  selector: 'app-account-notifications-page',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatSlideToggleModule,
    FleetPageHeaderComponent,
    FleetSkeletonComponent,
    FleetErrorStateComponent,
  ],
  templateUrl: './account-notifications.page.html',
  styleUrl: './account-notifications.page.scss',
})
export class AccountNotificationsPage implements OnInit {
  private readonly repo = inject(AUTH_REPOSITORY);
  private readonly toast = inject(FleetToastService);

  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly saving = signal(false);

  readonly form = new FormGroup({
    inAppOperational: new FormControl(true, { nonNullable: true }),
    emailOperational: new FormControl(true, { nonNullable: true }),
  });

  ngOnInit(): void {
    this.reload();
  }

  reload(): void {
    this.loading.set(true);
    this.loadError.set(null);
    this.repo.getAccountProfile().subscribe({
      next: (profile) => {
        this.form.patchValue(profile.user.notificationPreferences);
        this.loading.set(false);
      },
      error: (err: Error) => {
        this.loadError.set(err.message || 'No se pudieron cargar tus preferencias.');
        this.loading.set(false);
      },
    });
  }

  save(): void {
    this.saving.set(true);
    this.repo.updateNotificationPreferences(this.form.getRawValue()).subscribe({
      next: () => {
        this.toast.success('Preferencias guardadas.');
        this.saving.set(false);
      },
      error: (err: Error) => {
        this.toast.error(err.message || 'No se pudieron guardar las preferencias.');
        this.saving.set(false);
      },
    });
  }
}
