/**
 * Página de autenticación (Login).
 *
 * Presenta el split marketing + card de acceso según LOGIN_SPEC y envía
 * correo/contraseña a AuthService sin alterar la arquitectura de auth.
 *
 * Recordarme permanece en `true` (decisión de implementación existente).
 * El mockup muestra desmarcado en desktop y marcado en móvil; no se unifica.
 */

import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'app-login-page',
  imports: [ReactiveFormsModule],
  templateUrl: './login.page.html',
  styleUrl: './login.page.scss',
})
export class LoginPage {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly error = signal<string | null>(null);
  readonly loading = signal(false);
  readonly showPassword = signal(false);
  readonly soonMessage = signal<string | null>(null);

  readonly features = [
    {
      icon: 'directions_car',
      label: 'Historial completo',
      detail: 'Todos tus mantenimientos en un solo lugar.',
    },
    {
      icon: 'description',
      label: 'Documentos al día',
      detail: 'SOAT, RTM, seguros y más.',
    },
    {
      icon: 'fleet',
      label: 'Gestión de flotas',
      detail: 'Control, reportes y costos.',
    },
    {
      icon: 'notifications_none',
      label: 'Recordatorios inteligentes',
      detail: 'Te avisamos antes de cada mantenimiento o vencimiento.',
    },
  ] as const;

  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
    rememberMe: [true],
  });

  togglePassword(): void {
    this.showPassword.update((v) => !v);
  }

  showSoon(feature: string): void {
    this.soonMessage.set(`${feature}: próximamente.`);
    window.setTimeout(() => {
      if (this.soonMessage()?.startsWith(feature)) {
        this.soonMessage.set(null);
      }
    }, 2800);
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error.set('Revisa correo y contraseña.');
      return;
    }
    this.loading.set(true);
    this.error.set(null);
    this.soonMessage.set(null);
    const { email, password } = this.form.getRawValue();
    this.auth.login({ email, password }).subscribe({
      next: () => {
        this.loading.set(false);
        void this.router.navigate(['/app/dashboard']);
      },
      error: (err: Error) => {
        this.loading.set(false);
        this.error.set(err.message || 'Error de autenticación');
      },
    });
  }
}
