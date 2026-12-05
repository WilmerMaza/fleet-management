/**
 * Formulario de acceso del Login (correo, contraseña, recordarme, CTA).
 *
 * Es dueño del FormGroup, de la validación local y del toggle de
 * contraseña. No llama a AuthService: emite `submitted` con el valor válido
 * y la página orquesta la autenticación y la navegación.
 *
 * La elección de negocio multi-tenant vive en un modal de la página, no aquí.
 *
 * `rememberMe` arranca en `true` (decisión existente; el mockup se
 * contradice entre desktop y móvil, REQUIRES_DECISION en LOGIN_SPEC).
 *
 * Relacionados: login-form.constants.ts, models/login.models.ts.
 */
import { Component, computed, inject, input, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { LoginFormValue } from '../../models/login.models';
import { LOGIN_FORM_MESSAGES } from './login-form.constants';

@Component({
  selector: 'app-login-form',
  imports: [ReactiveFormsModule, MatIconModule],
  templateUrl: './login-form.html',
  styleUrl: './login-form.scss',
})
export class LoginFormComponent {
  private readonly fb = inject(FormBuilder);

  readonly loading = input(false);
  /** Error externo (p. ej. credenciales rechazadas por AuthService). */
  readonly error = input<string | null>(null);
  /** Aviso informativo (acciones aún no disponibles). */
  readonly notice = input<string | null>(null);

  readonly submitted = output<LoginFormValue>();
  readonly forgotPassword = output<void>();

  protected readonly messages = LOGIN_FORM_MESSAGES;
  protected readonly showPassword = signal(false);
  private readonly validationError = signal<string | null>(null);
  protected readonly displayError = computed(() => this.validationError() ?? this.error());

  protected readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
    rememberMe: [true],
  });

  /** Prefill tras ACCOUNT_EXISTS (correo del ID token de Google). */
  prefillEmail(email: string): void {
    this.form.controls.email.setValue(email);
    this.form.controls.password.setValue('');
    this.form.controls.password.markAsUntouched();
  }

  protected togglePassword(): void {
    this.showPassword.update((visible) => !visible);
  }

  protected isInvalid(control: 'email' | 'password'): boolean {
    const field = this.form.controls[control];
    return field.touched && field.invalid;
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.validationError.set(LOGIN_FORM_MESSAGES.invalidForm);
      return;
    }
    this.validationError.set(null);
    const value = this.form.getRawValue();
    this.submitted.emit({
      email: value.email,
      password: value.password,
      rememberMe: value.rememberMe,
    });
  }
}
