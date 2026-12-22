/**
 * Política de duración de toasts (WCAG 2.2.1): vencimiento por tono, tiempo
 * de lectura acotado, errores persistentes opcionales y pausa reentrante que
 * conserva el tiempo restante.
 */
import { TestBed } from '@angular/core/testing';
import {
  FleetToastService,
  TOAST_ERROR_MS,
  TOAST_MAX_MS,
  TOAST_MIN_MS,
  toastDurationMs,
} from './fleet-toast.service';

describe('FleetToastService', () => {
  let toasts: FleetToastService;

  beforeEach(() => {
    vi.useFakeTimers();
    toasts = TestBed.inject(FleetToastService);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const ids = () => toasts.toasts().map((t) => t.id);

  it('da 4 s mínimo a info/éxito y suma lectura a mensajes largos, con tope de 7 s', () => {
    expect(toastDurationMs('Guardado', 'success')).toBe(TOAST_MIN_MS);
    expect(toastDurationMs('x'.repeat(60), 'info')).toBe(TOAST_MIN_MS + 20 * 50);
    expect(toastDurationMs('x'.repeat(500), 'info')).toBe(TOAST_MAX_MS);
    expect(toastDurationMs('No se pudo guardar', 'danger')).toBe(TOAST_ERROR_MS);
  });

  it('el éxito vence a los 4 s y el error recuperable a los 10 s', () => {
    toasts.success('Guardado');
    const error = toasts.error('No se pudo guardar');

    vi.advanceTimersByTime(TOAST_MIN_MS);
    expect(ids()).toEqual([error]);

    vi.advanceTimersByTime(TOAST_ERROR_MS - TOAST_MIN_MS);
    expect(ids()).toEqual([]);
  });

  it('un error persistente no vence y solo se cierra manualmente', () => {
    const id = toasts.error('Sesión del taller suspendida', { persistent: true });
    vi.advanceTimersByTime(60 * 60 * 1000);
    expect(ids()).toEqual([id]);

    toasts.dismiss(id);
    expect(ids()).toEqual([]);
  });

  it('no vence mientras está retenido y reanuda con el tiempo restante', () => {
    const id = toasts.error('Falló la sincronización');
    vi.advanceTimersByTime(6000);
    toasts.hold(id);
    vi.advanceTimersByTime(60_000);
    expect(ids()).toEqual([id]);

    toasts.release(id);
    vi.advanceTimersByTime(3999);
    expect(ids()).toEqual([id]);
    vi.advanceTimersByTime(1);
    expect(ids()).toEqual([]);
  });

  it('la retención es reentrante (hover + foco): reanuda solo al soltar ambas', () => {
    const id = toasts.success('Listo', { durationMs: 1000 });
    toasts.hold(id);
    toasts.hold(id);
    toasts.release(id);
    vi.advanceTimersByTime(5000);
    expect(ids()).toEqual([id]);

    toasts.release(id);
    vi.advanceTimersByTime(1000);
    expect(ids()).toEqual([]);
  });

  it('cerrar un aviso retenido no deja temporizadores colgando', () => {
    const id = toasts.show('Info');
    toasts.hold(id);
    toasts.dismiss(id);
    toasts.release(id);
    expect(vi.getTimerCount()).toBe(0);
  });
});
