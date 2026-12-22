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

  it('mantiene dos regiones vivas persistentes y sin anidar', () => {
    const { host } = render();
    expect(host.querySelector('[role="status"][aria-live="polite"]')).not.toBeNull();
    expect(host.querySelector('[role="alert"]')).not.toBeNull();
    expect(host.querySelectorAll('[role="status"] [role], [role="alert"] [role]').length).toBe(0);
    expect(host.querySelectorAll('[aria-live]').length).toBe(1);
  });

  it('anuncia éxito e información en la región polite', () => {
    const { fixture, host } = render();
    toasts.success('Vehículo guardado');
    toasts.show('Sincronizado');
    fixture.detectChanges();

    const polite = host.querySelectorAll('[role="status"] .fleet-toast');
    expect(polite.length).toBe(2);
    expect(polite[0].textContent).toContain('Vehículo guardado');
    expect(polite[0].classList).toContain('tone-success');
    expect(host.querySelector('[role="alert"] .fleet-toast')).toBeNull();
  });

  it('anuncia errores en la región alert con prefijo textual, una sola vez', () => {
    const { fixture, host } = render();
    toasts.error('No se pudo guardar');
    fixture.detectChanges();

    const urgent = host.querySelectorAll('[role="alert"] .fleet-toast');
    expect(urgent.length).toBe(1);
    expect(urgent[0].classList).toContain('tone-danger');
    expect(urgent[0].querySelector('.cdk-visually-hidden')?.textContent).toBe('Error: ');
    expect(urgent[0].textContent).toContain('No se pudo guardar');
    expect(host.querySelector('[role="status"] .fleet-toast')).toBeNull();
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
    toasts.show('Temporal', 'info', { durationMs: 1000 });
    fixture.detectChanges();
    expect(host.querySelector('.fleet-toast')).not.toBeNull();

    vi.advanceTimersByTime(1000);
    fixture.detectChanges();
    await fixture.whenStable();

    expect(host.querySelector('.fleet-toast')).toBeNull();
  });
});
