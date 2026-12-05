/**
 * Paso de selección de negocio dentro del layout de login (no modal).
 *
 * Sustituye el formulario cuando el API responde BUSINESS_SELECTION_REQUIRED.
 * Emite el `businessId` al confirmar o `cancelled` para volver a credenciales.
 *
 * Relacionados: login.page.ts, AuthService.login.
 */
import { Component, input, output, signal } from '@angular/core';

export interface LoginBusinessOption {
  readonly id: string;
  readonly name: string;
}

@Component({
  selector: 'app-login-business-dialog',
  templateUrl: './login-business-dialog.html',
  styleUrl: './login-business-dialog.scss',
})
export class LoginBusinessDialogComponent {
  readonly businesses = input.required<readonly LoginBusinessOption[]>();
  readonly loading = input(false);

  readonly confirmed = output<string>();
  readonly cancelled = output<void>();

  readonly selectedId = signal<string | null>(null);

  select(id: string): void {
    this.selectedId.set(id);
  }

  confirm(): void {
    const id = this.selectedId();
    if (!id || this.loading()) {
      return;
    }
    this.confirmed.emit(id);
  }

  useOtherAccount(): void {
    if (this.loading()) {
      return;
    }
    this.cancelled.emit();
  }

  /** Inicial visible del avatar (primera letra alfanumérica del nombre). */
  initialOf(name: string): string {
    const match = name.trim().match(/\p{L}|\p{N}/u);
    return (match?.[0] ?? '?').toLocaleUpperCase('es');
  }
}
