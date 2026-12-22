/**
 * Host de toasts con `animate.enter` / `animate.leave` (KMDS): el resultado
 * funcional (aparece, se anuncia, sale del DOM) no depende de la animación.
 */
import { TestBed } from '@angular/core/testing';
import { FleetToastHostComponent } from './fleet-toast-host';
import { FleetToastService } from './fleet-toast.service';

describe('FleetToastHostComponent', () => {
  let toasts: FleetToastService;

  beforeEach(() => {
    vi.useFakeTimers();
    toasts = TestBed.inject(FleetToastService);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  function render() {
    const fixture = TestBed.createComponent(FleetToastHostComponent);
    fixture.detectChanges();
    return { fixture, host: fixture.nativeElement as HTMLElement };
  }

  it('inserta el toast en la región aria-live con su tono', () => {
    const { fixture, host } = render();
    toasts.success('Vehículo guardado');
    fixture.detectChanges();

    const region = host.querySelector('[aria-live="polite"]');
    const toast = region?.querySelector('.fleet-toast');
    expect(toast?.textContent).toContain('Vehículo guardado');
    expect(toast?.classList).toContain('tone-success');
    expect(toast?.getAttribute('role')).toBe('status');
  });

  it('sale del DOM al cerrarlo, sin esperar a la animación', async () => {
    const { fixture, host } = render();
    toasts.show('Hola');
    fixture.detectChanges();

    host.querySelector<HTMLButtonElement>('.dismiss')!.click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(host.querySelector('.fleet-toast')).toBeNull();
  });

  it('se descarta solo al vencer su duración', async () => {
    const { fixture, host } = render();
    toasts.show('Temporal', 'info', 1000);
    fixture.detectChanges();
    expect(host.querySelector('.fleet-toast')).not.toBeNull();

    vi.advanceTimersByTime(1000);
    fixture.detectChanges();
    await fixture.whenStable();

    expect(host.querySelector('.fleet-toast')).toBeNull();
  });
});
