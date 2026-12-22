/**
 * Seguridad y acceso: contraseña local y vínculo con Google.
 *
 * Aplica validación explícita en línea, confirmación previa para desvincular
 * Google y feedback estándar con `FleetDialogService.result`.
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
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { GoogleIdentityService } from '../../../core/auth/google-identity.service';
import { AUTH_REPOSITORY } from '../../../data-access/tokens/repositories.tokens';
import { FleetDialogService } from '../../../shared/dialogs/fleet-dialog.service';
import { FleetErrorStateComponent } from '../../../shared/error-state/fleet-error-state';
import { FleetPageHeaderComponent } from '../../../shared/page-header/fleet-page-header';
import { FleetSkeletonComponent } from '../../../shared/skeleton/fleet-skeleton';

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
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
    FleetPageHeaderComponent,
    FleetSkeletonComponent,
    FleetErrorStateComponent,
  ],
  templateUrl: './security.page.html',
  styleUrl: '../../../shared/forms/fleet-form-card.scss',
})
export class AccountSecurityPage implements OnInit {
  private readonly repo = inject(AUTH_REPOSITORY);
  private readonly googleIdentity = inject(GoogleIdentityService);
  private readonly dialogs = inject(FleetDialogService);

  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly savingPassword = signal(false);
  readonly linkingGoogle = signal(false);
  readonly unlinkingGoogle = signal(false);
  readonly passwordError = signal<string | null>(null);
  readonly googleError = signal<string | null>(null);

  readonly hasPassword = signal(false);
  readonly googleLinked = signal(false);
  readonly googleLinkedAt = signal<string | null>(null);

  readonly showCurrentPassword = signal(false);
  readonly showNewPassword = signal(false);
  readonly showConfirmPassword = signal(false);
  readonly showUnlinkPassword = signal(false);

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
    this.passwordError.set(null);
    this.googleError.set(null);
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
    const hadPassword = this.hasPassword();
    const value = this.passwordForm.getRawValue();
    this.savingPassword.set(true);
    this.passwordError.set(null);
    this.repo
      .setPassword(value.password, hadPassword ? value.currentPassword : undefined)
      .subscribe({
        next: () => {
          this.hasPassword.set(true);
          this.passwordForm.controls.currentPassword.setValidators([Validators.required]);
          this.passwordForm.controls.currentPassword.updateValueAndValidity();
          this.passwordForm.reset();
          this.savingPassword.set(false);
          this.dialogs
            .result({
              tone: 'success',
              title: hadPassword ? 'Contraseña actualizada' : 'Contraseña establecida',
              message: hadPassword
                ? 'Tu nueva contraseña ya está activa para iniciar sesión.'
                : 'Ya puedes iniciar sesión con tu correo y contraseña local.',
              confirmLabel: 'Entendido',
            })
            .subscribe();
        },
        error: (err: Error) => {
          this.passwordError.set(err.message || 'No se pudo cambiar la contraseña.');
          this.savingPassword.set(false);
        },
      });
  }

  linkGoogle(): void {
    this.linkingGoogle.set(true);
    this.googleError.set(null);
    this.googleIdentity.requestIdToken().then(
      (idToken) => {
        this.repo.linkGoogle(idToken).subscribe({
          next: () => {
            this.googleLinked.set(true);
            this.linkingGoogle.set(false);
            this.dialogs
              .result({
                tone: 'success',
                title: 'Google vinculado',
                message: 'Ahora puedes iniciar sesión en KONTI con tu cuenta de Google.',
                confirmLabel: 'Entendido',
              })
              .subscribe(() => this.reload());
          },
          error: (err: Error) => {
            this.googleError.set(err.message || 'No se pudo vincular Google.');
            this.linkingGoogle.set(false);
          },
        });
      },
      (err: Error) => {
        this.linkingGoogle.set(false);
        this.googleError.set(err?.message || 'No se obtuvo el token de Google.');
      },
    );
  }

  unlinkGoogle(): void {
    if (this.unlinkForm.invalid) {
      this.unlinkForm.markAllAsTouched();
      return;
    }
    this.dialogs
      .confirm({
        title: '¿Desvincular cuenta de Google?',
        message: 'Podrás seguir iniciando sesión con tu correo y contraseña local.',
        confirmLabel: 'Desvincular Google',
        tone: 'warning',
      })
      .subscribe((ok) => {
        if (ok !== true) {
          return;
        }
        this.unlinkingGoogle.set(true);
        this.googleError.set(null);
        this.repo.unlinkGoogle(this.unlinkForm.controls.currentPassword.value).subscribe({
          next: () => {
            this.googleLinked.set(false);
            this.googleLinkedAt.set(null);
            this.unlinkForm.reset();
            this.unlinkingGoogle.set(false);
            this.dialogs
              .result({
                tone: 'success',
                title: 'Google desvinculado',
                message: 'Tu cuenta de Google se desvinculó correctamente.',
                confirmLabel: 'Entendido',
              })
              .subscribe();
          },
          error: (err: Error) => {
            this.googleError.set(
              err.message || 'No se pudo desvincular. Debes tener contraseña local configurada.',
            );
            this.unlinkingGoogle.set(false);
          },
        });
      });
  }
}
