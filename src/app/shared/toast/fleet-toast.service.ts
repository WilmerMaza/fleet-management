/**
 * Toast/snackbar liviano para feedback global (éxito / error / info).
 */
import { Injectable, signal } from '@angular/core';

export type FleetToastTone = 'info' | 'success' | 'danger';

export interface FleetToast {
  id: number;
  message: string;
  tone: FleetToastTone;
}

@Injectable({ providedIn: 'root' })
export class FleetToastService {
  private seq = 0;
  readonly toasts = signal<FleetToast[]>([]);

  show(message: string, tone: FleetToastTone = 'info', durationMs = 3500): void {
    const id = ++this.seq;
    this.toasts.update((list) => [...list, { id, message, tone }]);
    window.setTimeout(() => this.dismiss(id), durationMs);
  }

  success(message: string): void {
    this.show(message, 'success');
  }

  error(message: string): void {
    this.show(message, 'danger', 5000);
  }

  dismiss(id: number): void {
    this.toasts.update((list) => list.filter((t) => t.id !== id));
  }
}
