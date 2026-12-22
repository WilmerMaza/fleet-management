/**
 * Preferencias personales de notificación (solo opciones soportadas por el API).
 *
 * Controla cambios reales antes de habilitar el guardado y entrega feedback
 * estándar con error en línea y diálogo de resultado.
 */
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { startWith } from 'rxjs/operators';
import { AUTH_REPOSITORY } from '../../../data-access/tokens/repositories.tokens';
import { FleetDialogService } from '../../../shared/dialogs/fleet-dialog.service';
import { FleetErrorStateComponent } from '../../../shared/error-state/fleet-error-state';
import { FleetPageHeaderComponent } from '../../../shared/page-header/fleet-page-header';
import { FleetSkeletonComponent } from '../../../shared/skeleton/fleet-skeleton';

interface NotificationPrefsState {
  inAppOperational: boolean;
  emailOperational: boolean;
}

@Component({
  selector: 'app-account-notifications-page',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatSlideToggleModule,
    FleetPageHeaderComponent,
    FleetSkeletonComponent,
    FleetErrorStateComponent,
  ],
  templateUrl: './account-notifications.page.html',
  styleUrl: '../../../shared/forms/fleet-form-card.scss',
})
export class AccountNotificationsPage implements OnInit {
  private readonly repo = inject(AUTH_REPOSITORY);
  private readonly dialogs = inject(FleetDialogService);

  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly saving = signal(false);
  readonly serverError = signal<string | null>(null);
  private readonly savedPrefs = signal<NotificationPrefsState>({
    inAppOperational: true,
    emailOperational: true,
  });

  readonly form = new FormGroup({
    inAppOperational: new FormControl(true, { nonNullable: true }),
    emailOperational: new FormControl(true, { nonNullable: true }),
  });

  private readonly formValue = toSignal(
    this.form.valueChanges.pipe(startWith(this.form.getRawValue())),
    { initialValue: this.form.getRawValue() },
  );

  readonly hasChanges = computed(() => {
    const current = this.formValue();
    const saved = this.savedPrefs();
    return (
      Boolean(current.inAppOperational) !== saved.inAppOperational ||
      Boolean(current.emailOperational) !== saved.emailOperational
    );
  });

  ngOnInit(): void {
    this.reload();
  }

  reload(): void {
    this.loading.set(true);
    this.loadError.set(null);
    this.serverError.set(null);
    this.repo.getAccountProfile().subscribe({
      next: (profile) => {
        const prefs: NotificationPrefsState = {
          inAppOperational: Boolean(profile.user.notificationPreferences.inAppOperational),
          emailOperational: Boolean(profile.user.notificationPreferences.emailOperational),
        };
        this.savedPrefs.set(prefs);
        this.form.patchValue(prefs);
        this.form.markAsPristine();
        this.loading.set(false);
      },
      error: (err: Error) => {
        this.loadError.set(err.message || 'No se pudieron cargar tus preferencias.');
        this.loading.set(false);
      },
    });
  }

  save(): void {
    if (!this.hasChanges()) {
      return;
    }
    const payload: NotificationPrefsState = this.form.getRawValue();
    this.saving.set(true);
    this.serverError.set(null);
    this.repo.updateNotificationPreferences(payload).subscribe({
      next: () => {
        this.savedPrefs.set(payload);
        this.form.markAsPristine();
        this.saving.set(false);
        this.dialogs
          .result({
            tone: 'success',
            title: 'Preferencias guardadas',
            message: 'Tus preferencias de notificación se actualizaron correctamente.',
            confirmLabel: 'Entendido',
          })
          .subscribe();
      },
      error: (err: Error) => {
        this.serverError.set(err.message || 'No se pudieron guardar las preferencias.');
        this.saving.set(false);
      },
    });
  }
}
