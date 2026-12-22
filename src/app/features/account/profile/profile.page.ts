/**
 * Mi perfil: datos personales editables sin tocar credenciales ni empresa.
 *
 * Normaliza el nombre completo con `normalizeRequiredText`, evita envíos sin
 * cambios reales y presenta feedback estándar (error en línea y diálogo de
 * resultado tras guardar).
 */
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { startWith } from 'rxjs/operators';
import { AuthService } from '../../../core/auth/auth.service';
import { AUTH_REPOSITORY } from '../../../data-access/tokens/repositories.tokens';
import { FleetDialogService } from '../../../shared/dialogs/fleet-dialog.service';
import { FleetErrorStateComponent } from '../../../shared/error-state/fleet-error-state';
import { normalizeRequiredText } from '../../../shared/forms/fleet-form-normalize';
import { requiredTrimmed } from '../../../shared/forms/fleet-form-validators';
import { FleetPageHeaderComponent } from '../../../shared/page-header/fleet-page-header';
import { FleetSkeletonComponent } from '../../../shared/skeleton/fleet-skeleton';

@Component({
  selector: 'app-account-profile-page',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
    FleetPageHeaderComponent,
    FleetSkeletonComponent,
    FleetErrorStateComponent,
  ],
  templateUrl: './profile.page.html',
  styleUrl: '../../../shared/forms/fleet-form-card.scss',
})
export class AccountProfilePage implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly repo = inject(AUTH_REPOSITORY);
  private readonly dialogs = inject(FleetDialogService);

  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly saving = signal(false);
  readonly serverError = signal<string | null>(null);
  readonly userId = signal('');
  private readonly savedFullName = signal('');

  readonly form = new FormGroup({
    fullName: new FormControl('', {
      nonNullable: true,
      validators: [requiredTrimmed(2), Validators.maxLength(120)],
    }),
    email: new FormControl({ value: '', disabled: true }, { nonNullable: true }),
    userName: new FormControl({ value: '', disabled: true }, { nonNullable: true }),
  });

  private readonly fullNameValue = toSignal(
    this.form.controls.fullName.valueChanges.pipe(startWith(this.form.controls.fullName.value)),
    { initialValue: '' },
  );

  readonly hasChanges = computed(
    () => normalizeRequiredText(this.fullNameValue()) !== this.savedFullName(),
  );

  ngOnInit(): void {
    this.reload();
  }

  reload(): void {
    this.loading.set(true);
    this.loadError.set(null);
    this.serverError.set(null);
    this.repo.getAccountProfile().subscribe({
      next: (profile) => {
        const normalizedName = normalizeRequiredText(profile.user.fullName);
        this.userId.set(profile.user.id);
        this.savedFullName.set(normalizedName);
        this.form.patchValue({
          fullName: normalizedName,
          email: profile.user.email,
          userName: profile.user.email.split('@')[0] ?? profile.user.id.slice(0, 8),
        });
        this.form.markAsPristine();
        this.form.markAsUntouched();
        this.loading.set(false);
      },
      error: (err: Error) => {
        this.loadError.set(err.message || 'No se pudo cargar tu perfil.');
        this.loading.set(false);
      },
    });
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const fullName = normalizeRequiredText(this.form.controls.fullName.value);
    if (fullName === this.savedFullName()) {
      return;
    }
    this.saving.set(true);
    this.serverError.set(null);
    this.repo.updateProfile(fullName).subscribe({
      next: () => {
        this.savedFullName.set(fullName);
        this.form.controls.fullName.setValue(fullName);
        this.form.markAsPristine();
        const sessionUser = this.auth.user();
        if (sessionUser) {
          this.auth.replaceSessionUser({ ...sessionUser, fullName });
        }
        this.saving.set(false);
        this.dialogs
          .result({
            tone: 'success',
            title: 'Perfil actualizado',
            message: 'Tus datos personales se guardaron correctamente.',
            confirmLabel: 'Entendido',
          })
          .subscribe();
      },
      error: (err: Error) => {
        this.serverError.set(err.message || 'No se pudo guardar el perfil.');
        this.saving.set(false);
      },
    });
  }
}
