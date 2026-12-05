/**
 * Mi perfil: datos personales editables sin tocar credenciales ni empresa.
 */
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { AuthService } from '../../../core/auth/auth.service';
import { AUTH_REPOSITORY } from '../../../data-access/tokens/repositories.tokens';
import { FleetErrorStateComponent } from '../../../shared/error-state/fleet-error-state';
import { FleetPageHeaderComponent } from '../../../shared/page-header/fleet-page-header';
import { FleetSkeletonComponent } from '../../../shared/skeleton/fleet-skeleton';
import { FleetToastService } from '../../../shared/toast/fleet-toast.service';

@Component({
  selector: 'app-account-profile-page',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    FleetPageHeaderComponent,
    FleetSkeletonComponent,
    FleetErrorStateComponent,
  ],
  templateUrl: './profile.page.html',
  styleUrl: './profile.page.scss',
})
export class AccountProfilePage implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly repo = inject(AUTH_REPOSITORY);
  private readonly toast = inject(FleetToastService);

  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly saving = signal(false);
  readonly userId = signal('');

  readonly form = new FormGroup({
    fullName: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(2)],
    }),
    email: new FormControl({ value: '', disabled: true }, { nonNullable: true }),
    userName: new FormControl({ value: '', disabled: true }, { nonNullable: true }),
  });

  ngOnInit(): void {
    this.reload();
  }

  reload(): void {
    this.loading.set(true);
    this.loadError.set(null);
    this.repo.getAccountProfile().subscribe({
      next: (profile) => {
        this.userId.set(profile.user.id);
        this.form.patchValue({
          fullName: profile.user.fullName,
          email: profile.user.email,
          userName: profile.user.email.split('@')[0] ?? profile.user.id.slice(0, 8),
        });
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
    this.saving.set(true);
    const fullName = this.form.controls.fullName.value.trim();
    this.repo.updateProfile(fullName).subscribe({
      next: () => {
        const sessionUser = this.auth.user();
        if (sessionUser) {
          this.auth.replaceSessionUser({ ...sessionUser, fullName });
        }
        this.toast.success('Perfil actualizado.');
        this.saving.set(false);
      },
      error: (err: Error) => {
        this.toast.error(err.message || 'No se pudo guardar el perfil.');
        this.saving.set(false);
      },
    });
  }
}
