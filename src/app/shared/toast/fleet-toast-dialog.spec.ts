/**
 * Toasts con diálogos abiertos (O-06, WCAG 4.1.3 / 2.4.3).
 *
 * Con un `MatDialog` real, CDK marca con `aria-hidden` los hijos de `body`
 * fuera de `.cdk-overlay-container`. Estas pruebas comprueban que el host vive
 * en ese contenedor, que sus avisos no quedan bajo ningún ancestro oculto, que
 * no roban el foco del diálogo y que la semántica `alert` / `status` se
 * conserva al abrir, apilar y cerrar diálogos.
 */
import { InteractivityChecker } from '@angular/cdk/a11y';
import { OverlayContainer } from '@angular/cdk/overlay';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MATERIAL_ANIMATIONS } from '@angular/material/core';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { FleetToastHostComponent } from './fleet-toast-host';
import { FleetToastService } from './fleet-toast.service';

@Component({
  imports: [MatDialogModule],
  template: `
    <h2 mat-dialog-title>Completar orden</h2>
    <mat-dialog-content>
      <label for="km">Kilometraje</label>
      <input id="km" class="km" />
      <p class="inline-error" role="alert">El kilometraje es obligatorio</p>
    </mat-dialog-content>
  `,
})
class FormDialog {}

@Component({
  imports: [FleetToastHostComponent],
  template: `<main class="app-content"><button class="trigger">Abrir</button></main>
    <fleet-toast-host />`,
})
class Root {}

describe('Toasts con diálogos abiertos', () => {
  let toasts: FleetToastService;
  let dialog: MatDialog;
  let container: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        { provide: MATERIAL_ANIMATIONS, useValue: { animationsDisabled: true } },
        {
          provide: InteractivityChecker,
          useValue: {
            isFocusable: () => true,
            isTabbable: (el: HTMLElement) => el.tabIndex >= 0,
            isVisible: () => true,
            isDisabled: () => false,
          },
        },
      ],
    });
    toasts = TestBed.inject(FleetToastService);
    dialog = TestBed.inject(MatDialog);
    container = TestBed.inject(OverlayContainer).getContainerElement();
  });

  afterEach(() => dialog.closeAll());

  async function settle(): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve));
    TestBed.tick();
    await new Promise((resolve) => setTimeout(resolve));
  }

  async function setup() {
    const fixture = TestBed.createComponent(Root);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const host = container.querySelector('fleet-toast-host') as HTMLElement;
    return { fixture, root, host };
  }

  async function openForm() {
    const ref = dialog.open(FormDialog, { autoFocus: 'first-tabbable' });
    await settle();
    return ref;
  }

  /** Un aviso es accesible si ningún ancestro (incluido él) está oculto. */
  const exposed = (el: Element) => el.closest('[aria-hidden="true"], [inert]') === null;
  const focusInDialog = () =>
    !!document.activeElement?.closest('mat-dialog-container') &&
    document.activeElement?.classList.contains('km');

  it('el host vive en el contenedor de overlays, fuera del árbol de la app', async () => {
    const { root, host } = await setup();
    expect(host).not.toBeNull();
    expect(root.contains(host)).toBe(false);
    expect(host.parentElement).toBe(container);
  });

  it('éxito con un diálogo abierto: visible en la región polite, no oculto', async () => {
    const { fixture, root, host } = await setup();
    await openForm();
    toasts.success('Orden completada');
    fixture.detectChanges();

    expect(root.closest('[aria-hidden="true"]')).not.toBeNull();
    const toast = host.querySelector('[role="status"][aria-live="polite"] .fleet-toast')!;
    expect(toast.textContent).toContain('Orden completada');
    expect(exposed(toast)).toBe(true);
    expect(focusInDialog()).toBe(true);
  });

  it('error de servidor con un diálogo abierto: región alert expuesta y con prefijo', async () => {
    const { fixture, host } = await setup();
    await openForm();
    toasts.error('Error del servidor. Inténtalo de nuevo.');
    fixture.detectChanges();

    const toast = host.querySelector('[role="alert"] .fleet-toast')!;
    expect(toast.textContent).toContain('Error: ');
    expect(exposed(toast)).toBe(true);
    expect(host.querySelector('[role="status"] .fleet-toast')).toBeNull();
    expect(focusInDialog()).toBe(true);
  });

  it('error de validación: el error en línea del diálogo y el toast coexisten sin mover el foco', async () => {
    const { fixture, host } = await setup();
    await openForm();
    toasts.error('Revisa los campos marcados');
    fixture.detectChanges();

    const inline = document.querySelector('mat-dialog-container .inline-error')!;
    expect(exposed(inline)).toBe(true);
    expect(exposed(host.querySelector('[role="alert"] .fleet-toast')!)).toBe(true);
    expect(focusInDialog()).toBe(true);
  });

  it('cerrar el diálogo con un toast visible: el toast sigue y la app vuelve a exponerse', async () => {
    const { fixture, root, host } = await setup();
    const ref = await openForm();
    toasts.success('Guardado');
    fixture.detectChanges();

    ref.close();
    await settle();
    fixture.detectChanges();

    expect(root.closest('[aria-hidden="true"]')).toBeNull();
    const toast = host.querySelector('[role="status"] .fleet-toast')!;
    expect(toast.textContent).toContain('Guardado');
    expect(exposed(toast)).toBe(true);
  });

  it('abrir otro diálogo encima no oculta los avisos', async () => {
    const { fixture, host } = await setup();
    await openForm();
    toasts.success('Primer paso listo');
    fixture.detectChanges();
    await openForm();
    toasts.error('Falló el segundo paso');
    fixture.detectChanges();

    expect(document.querySelectorAll('mat-dialog-container').length).toBe(2);
    const all = host.querySelectorAll('.fleet-toast');
    expect(all.length).toBe(2);
    all.forEach((t) => expect(exposed(t)).toBe(true));
    expect(host.parentElement).toBe(container);
  });

  it('varios avisos: cada tono en su región, sin regiones anidadas ni duplicadas', async () => {
    const { fixture, host } = await setup();
    await openForm();
    toasts.success('Uno');
    toasts.show('Dos');
    toasts.error('Tres');
    fixture.detectChanges();

    expect(host.querySelectorAll('[role="status"] .fleet-toast').length).toBe(2);
    expect(host.querySelectorAll('[role="alert"] .fleet-toast').length).toBe(1);
    expect(host.querySelectorAll('[aria-live]').length).toBe(1);
    expect(host.querySelectorAll('[role="status"] [role], [role="alert"] [role]').length).toBe(0);
    expect(focusInDialog()).toBe(true);
  });

  it('el foco permanece en el diálogo mientras llegan y se cierran avisos', async () => {
    const { fixture, host } = await setup();
    await openForm();
    const id = toasts.error('No se pudo subir la foto');
    fixture.detectChanges();
    expect(focusInDialog()).toBe(true);

    toasts.dismiss(id);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(host.querySelector('.fleet-toast')).toBeNull();
    expect(focusInDialog()).toBe(true);
  });

  it('marca el modo «sobre diálogo» mientras haya alguno abierto, incluso apilados', async () => {
    const { fixture, host } = await setup();
    const box = () => host.querySelector('.fleet-toast-host')!;
    expect(box().classList).not.toContain('is-over-dialog');

    const first = await openForm();
    const second = await openForm();
    fixture.detectChanges();
    expect(box().classList).toContain('is-over-dialog');

    second.close();
    await settle();
    fixture.detectChanges();
    expect(box().classList).toContain('is-over-dialog');

    first.close();
    await settle();
    fixture.detectChanges();
    expect(box().classList).not.toContain('is-over-dialog');
  });

  describe('pila sobre diálogo en el teléfono (< 640)', () => {
    const originalMatchMedia = window.matchMedia;
    let narrow = true;

    beforeEach(() => {
      narrow = true;
      window.matchMedia = ((query: string) => ({
        matches: narrow,
        media: query,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
        addListener: () => undefined,
        removeListener: () => undefined,
      })) as unknown as typeof window.matchMedia;
    });

    afterEach(() => {
      window.matchMedia = originalMatchMedia;
    });

    const pill = (host: HTMLElement) => host.querySelector('.fleet-toast-pending');

    it('muestra «+N» fuera de las regiones vivas y oculto a lectores', async () => {
      const { fixture, host } = await setup();
      await openForm();
      toasts.error('No se pudo sincronizar', { persistent: true });
      toasts.success('Evidencia guardada');
      toasts.show('Sincronizando');
      fixture.detectChanges();

      expect(pill(host)?.textContent?.trim()).toBe('+2');
      expect(pill(host)?.getAttribute('aria-hidden')).toBe('true');
      expect(pill(host)?.closest('[role="alert"], [role="status"], [aria-live]')).toBeNull();
      expect(host.querySelectorAll('.fleet-toast').length).toBe(3);
    });

    it('los tapados pausan su vencimiento; el de arriba (error) no', async () => {
      const hold = vi.spyOn(toasts, 'hold');
      const { fixture, host } = await setup();
      await openForm();
      const err = toasts.error('Falló el inventario');
      const ok = toasts.success('Guardado');
      const info = toasts.show('Sincronizando');
      fixture.detectChanges();
      TestBed.tick();

      const held = hold.mock.calls.map(([id]) => id);
      expect(held).toContain(ok);
      expect(held).toContain(info);
      expect(held).not.toContain(err);

      fixture.detectChanges();
      const covered = [...host.querySelectorAll('.fleet-toast.is-covered')];
      expect(covered.map((t) => t.textContent?.trim())).toEqual([
        expect.stringContaining('Guardado'),
        expect.stringContaining('Sincronizando'),
      ]);
      expect(host.querySelector('.fleet-toast.tone-danger')?.classList).not.toContain('is-covered');
      expect(host.querySelector('[role="status"]')?.textContent).toContain('Sincronizando');
    });

    it('cerrar el de arriba muestra el siguiente y reanuda su vencimiento', async () => {
      const release = vi.spyOn(toasts, 'release');
      const { fixture, host } = await setup();
      await openForm();
      const err = toasts.error('Falló el inventario', { persistent: true });
      const ok = toasts.success('Guardado');
      fixture.detectChanges();
      TestBed.tick();
      expect(pill(host)?.textContent?.trim()).toBe('+1');

      toasts.dismiss(err);
      fixture.detectChanges();
      TestBed.tick();
      expect(release).toHaveBeenCalledWith(ok);
      expect(pill(host)).toBeNull();
    });

    it('al cerrar el diálogo todos reanudan y desaparece el contador', async () => {
      const release = vi.spyOn(toasts, 'release');
      const { fixture, host } = await setup();
      const ref = await openForm();
      toasts.error('Falló');
      const ok = toasts.success('Guardado');
      fixture.detectChanges();
      TestBed.tick();

      ref.close();
      await settle();
      fixture.detectChanges();
      expect(release).toHaveBeenCalledWith(ok);
      expect(pill(host)).toBeNull();
    });

    it('en tablet y escritorio no apila: sin contador ni pausas', async () => {
      narrow = false;
      const hold = vi.spyOn(toasts, 'hold');
      const { fixture, host } = await setup();
      await openForm();
      toasts.error('Falló');
      toasts.success('Guardado');
      fixture.detectChanges();
      TestBed.tick();
      expect(pill(host)).toBeNull();
      expect(hold).not.toHaveBeenCalled();
    });
  });

  it('pausa el vencimiento con hover y foco sobre el aviso', async () => {
    const { fixture, host } = await setup();
    const hold = vi.spyOn(toasts, 'hold');
    const release = vi.spyOn(toasts, 'release');
    const id = toasts.error('Falló');
    fixture.detectChanges();

    const toast = host.querySelector('.fleet-toast')!;
    toast.dispatchEvent(new MouseEvent('mouseenter'));
    toast.querySelector('button')!.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    expect(hold).toHaveBeenCalledTimes(2);
    expect(hold).toHaveBeenCalledWith(id);

    toast.dispatchEvent(new MouseEvent('mouseleave'));
    toast.querySelector('button')!.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    expect(release).toHaveBeenCalledTimes(2);
  });
});
