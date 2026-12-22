/**
 * Toast/snackbar liviano para feedback global (éxito / error / info).
 *
 * Política de duración (WCAG 2.2.1, Timing Adjustable):
 * - Info / éxito: se cierran solos; 4 s mínimo, más tiempo de lectura según la
 *   longitud del mensaje, con tope de 7 s.
 * - Error recuperable (`error()` por defecto): 10 s.
 * - Error importante (`error(msg, { persistent: true })`): no vence; solo se
 *   cierra con «Cerrar». Lo que exige una acción dentro de un formulario o
 *   diálogo va en línea allí, no en un toast.
 * Todo aviso que vence se pausa mientras el puntero o el foco están sobre él
 * (`hold` / `release`, reentrante) y conserva el tiempo restante al reanudar.
 * Siempre hay cierre manual.
 */
import { Injectable, signal } from '@angular/core';

export type FleetToastTone = 'info' | 'success' | 'danger';

export interface FleetToast {
  id: number;
  message: string;
  tone: FleetToastTone;
}

export interface FleetToastOptions {
  /** Duración explícita en ms; si se omite se aplica la política por tono. */
  durationMs?: number;
  /** No vence; solo se cierra manualmente. */
  persistent?: boolean;
}

export const TOAST_MIN_MS = 4000;
export const TOAST_MAX_MS = 7000;
export const TOAST_ERROR_MS = 10000;
const READING_MS_PER_CHAR = 50;
const READING_FREE_CHARS = 40;

interface ToastTimer {
  handle: number | null;
  remaining: number;
  startedAt: number;
  holds: number;
}

/** Duración por tono; los mensajes largos de info/éxito ganan tiempo de lectura. */
export function toastDurationMs(message: string, tone: FleetToastTone): number {
  if (tone === 'danger') return TOAST_ERROR_MS;
  const extra = Math.max(0, message.length - READING_FREE_CHARS) * READING_MS_PER_CHAR;
  return Math.min(TOAST_MAX_MS, TOAST_MIN_MS + extra);
}

@Injectable({ providedIn: 'root' })
export class FleetToastService {
  private seq = 0;
  private readonly timers = new Map<number, ToastTimer>();
  readonly toasts = signal<FleetToast[]>([]);

  show(message: string, tone: FleetToastTone = 'info', options: FleetToastOptions = {}): number {
    const id = ++this.seq;
    this.toasts.update((list) => [...list, { id, message, tone }]);
    if (!options.persistent) {
      const remaining = options.durationMs ?? toastDurationMs(message, tone);
      this.timers.set(id, { handle: null, remaining, startedAt: 0, holds: 0 });
      this.start(id);
    }
    return id;
  }

  success(message: string, options?: FleetToastOptions): number {
    return this.show(message, 'success', options);
  }

  error(message: string, options?: FleetToastOptions): number {
    return this.show(message, 'danger', options);
  }

  /** Pausa el vencimiento (hover / foco). Cada `hold` requiere su `release`. */
  hold(id: number): void {
    const timer = this.timers.get(id);
    if (!timer) return;
    timer.holds++;
    if (timer.handle !== null) {
      window.clearTimeout(timer.handle);
      timer.handle = null;
      timer.remaining = Math.max(0, timer.remaining - (Date.now() - timer.startedAt));
    }
  }

  release(id: number): void {
    const timer = this.timers.get(id);
    if (!timer || timer.holds === 0) return;
    timer.holds--;
    if (timer.holds === 0) this.start(id);
  }

  dismiss(id: number): void {
    const timer = this.timers.get(id);
    if (timer?.handle != null) window.clearTimeout(timer.handle);
    this.timers.delete(id);
    this.toasts.update((list) => list.filter((t) => t.id !== id));
  }

  private start(id: number): void {
    const timer = this.timers.get(id);
    if (!timer) return;
    timer.startedAt = Date.now();
    timer.handle = window.setTimeout(() => this.dismiss(id), timer.remaining);
  }
}
