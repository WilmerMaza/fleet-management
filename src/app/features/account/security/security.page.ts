/**
 * Seguridad y acceso: contraseña local y vínculo con Google.
 */
import { DatePipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { AuthService } from '../../../core/auth/auth.service';
import { GoogleIdentityService } from '../../../core/auth/google-identity.service';
import { AUTH_REPOSITORY } from '../../../data-access/tokens/repositories.tokens';
import { FleetErrorStateComponent } from '../../../shared/error-state/fleet-error-state';
import { FleetPageHeaderComponent } from '../../../shared/page-header/fleet-page-header';
import { FleetSkeletonComponent } from '../../../shared/skeleton/fleet-skeleton';
import { FleetToastService } from '../../../shared/toast/fleet-toast.service';

function passwordsMatch(control: AbstractControl): ValidationErrors | null {
  const group = control as FormGroup;
  const password = group.get('password')?.value as string;
  const confirm = group.get('confirmPassword')?.value as string;
  if (!password || !confirm) {
    return null;
  }
  return password === confirm ? null : { passwordMismatch: true };
}

@Component({
  selector: 'app-account-security-page',
  imports: [
    DatePipe,
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    FleetPageHeaderComponent,
    FleetSkeletonComponent,
    FleetErrorStateComponent,
  ],
  templateUrl: './security.page.html',
  styleUrl: './security.page.scss',
})
export class AccountSecurityPage implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly repo = inject(AUTH_REPOSITORY);
  private readonly googleIdentity = inject(GoogleIdentityService);
  private readonly toast = inject(FleetToastService);

  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly savingPassword = signal(false);
  readonly linkingGoogle = signal(false);
  readonly unlinkingGoogle = signal(false);
  readonly hasPassword = signal(false);
  readonly googleLinked = signal(false);
  readonly googleLinkedAt = signal<string | null>(null);

  readonly passwordForm = new FormGroup(
    {
      currentPassword: new FormControl('', { nonNullable: true }),
      password: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.minLength(8)],
      }),
      confirmPassword: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required],
      }),
    },
    { validators: passwordsMatch },
  );

  readonly unlinkForm = new FormGroup({
    currentPassword: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
  });

  ngOnInit(): void {
    this.reload();
  }

  reload(): void {
    this.loading.set(true);
    this.loadError.set(null);
    this.repo.getAccountProfile().subscribe({
      next: (profile) => {
        this.hasPassword.set(profile.user.hasPassword);
        this.googleLinked.set(profile.user.googleLinked);
        this.googleLinkedAt.set(profile.user.googleLinkedAt);
        if (!profile.user.hasPassword) {
          this.passwordForm.controls.currentPassword.clearValidators();
        } else {
          this.passwordForm.controls.currentPassword.setValidators([Validators.required]);
        }
        this.passwordForm.controls.currentPassword.updateValueAndValidity();
        this.loading.set(false);
      },
      error: (err: Error) => {
        this.loadError.set(err.message || 'No se pudo cargar la configuración de seguridad.');
        this.loading.set(false);
      },
    });
  }

  savePassword(): void {
    if (this.passwordForm.invalid) {
      this.passwordForm.markAllAsTouched();
      return;
    }
    const value = this.passwordForm.getRawValue();
    this.savingPassword.set(true);
    this.repo
      .setPassword(value.password, this.hasPassword() ? value.currentPassword : undefined)
      .subscribe({
        next: () => {
          this.toast.success(
            this.hasPassword() ? 'Contraseña actualizada.' : 'Contraseña establecida.',
          );
          this.hasPassword.set(true);
          this.passwordForm.reset();
          this.savingPassword.set(false);
        },
        error: (err: Error) => {
          this.toast.error(err.message || 'No se pudo cambiar la contraseña.');
          this.savingPassword.set(false);
        },
      });
  }

  linkGoogle(): void {
    this.linkingGoogle.set(true);
    this.googleIdentity.requestIdToken().then(
      (idToken) => {
        this.repo.linkGoogle(idToken).subscribe({
          next: () => {
            this.toast.success('Google vinculado correctamente.');
            this.googleLinked.set(true);
            this.linkingGoogle.set(false);
            this.reload();
          },
          error: (err: Error) => {
            this.toast.error(err.message || 'No se pudo vincular Google.');
            this.linkingGoogle.set(false);
          },
        });
      },
      (err: Error) => {
        this.linkingGoogle.set(false);
        this.toast.error(err?.message || 'No se obtuvo el token de Google.');
      },
    );
  }

  unlinkGoogle(): void {
    if (this.unlinkForm.invalid) {
      this.unlinkForm.markAllAsTouched();
      return;
    }
    this.unlinkingGoogle.set(true);
    this.repo.unlinkGoogle(this.unlinkForm.controls.currentPassword.value).subscribe({
      next: () => {
        this.toast.success('Google desvinculado.');
        this.googleLinked.set(false);
        this.googleLinkedAt.set(null);
        this.unlinkForm.reset();
        this.unlinkingGoogle.set(false);
      },
      error: (err: Error) => {
        this.toast.error(
          err.message || 'No se pudo desvincular. Debes tener contraseña local configurada.',
        );
        this.unlinkingGoogle.set(false);
      },
    });
  }
}
