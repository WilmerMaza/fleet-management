/**
 * Pruebas del diálogo de confirmación con botones Material (n.º 38).
 *
 * Verifican jerarquía (Cancelar stroked, Confirmar flat), el tono destructivo,
 * el cierre con `mat-dialog-close`, y que el foco inicial va al contenedor y
 * vuelve al disparador al cerrar.
 *
 * Relacionados: fleet-confirm-dialog.ts, fleet-dialog.service.ts.
 */
import { InteractivityChecker } from '@angular/cdk/a11y';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MATERIAL_ANIMATIONS } from '@angular/material/core';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { FleetConfirmDialogData } from './fleet-confirm-dialog';
import { FleetDialogService } from './fleet-dialog.service';

const DATA: FleetConfirmDialogData = {
  title: 'Inactivar cliente',
  message: 'El cliente dejará de aparecer en los listados activos.',
  confirmLabel: 'Inactivar',
};

@Component({
  imports: [MatDialogModule],
  template: `
    <button class="btn ghost" type="button" mat-dialog-close>Cancelar</button>
    <button class="btn" type="button" cdkFocusInitial [mat-dialog-close]="true">Confirmar</button>
  `,
})
class FocusInitialDialog {}

describe('FleetConfirmDialogComponent', () => {
  let service: FleetDialogService;
  let trigger: HTMLButtonElement;

  beforeEach(() => {
    // jsdom no emite animationend ni tiene layout: sin animaciones el diálogo
    // abre y cierra en el acto, y el checker trata los botones como visibles
    // (el real los descarta a todos y el foco caería siempre en el contenedor).
    TestBed.configureTestingModule({
      providers: [
        { provide: MATERIAL_ANIMATIONS, useValue: { animationsDisabled: true } },
        {
          provide: InteractivityChecker,
          useValue: {
            isFocusable: (el: HTMLElement) => !(el as HTMLButtonElement).disabled,
            isTabbable: (el: HTMLElement) => el.tabIndex >= 0,
            isVisible: () => true,
            isDisabled: (el: HTMLElement) => !!(el as HTMLButtonElement).disabled,
          },
        },
      ],
    });
    service = TestBed.inject(FleetDialogService);
    trigger = document.createElement('button');
    trigger.textContent = 'Abrir';
    document.body.appendChild(trigger);
  });

  afterEach(() => {
    TestBed.inject(MatDialog).closeAll();
    trigger.remove();
  });

  async function settle(): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve));
    TestBed.tick();
    await new Promise((resolve) => setTimeout(resolve));
  }

  const actionButtons = () => [
    ...document.querySelectorAll<HTMLButtonElement>('mat-dialog-actions button'),
  ];

  async function open(data: FleetConfirmDialogData = DATA) {
    trigger.focus();
    const results: (boolean | undefined)[] = [];
    service.confirm(data).subscribe((value) => results.push(value));
    await settle();
    return results;
  }

  it('usa mat-stroked-button para cancelar y mat-flat-button para confirmar', async () => {
    await open();
    const [cancel, confirm] = actionButtons();

    expect(cancel.classList.contains('mat-mdc-outlined-button')).toBe(true);
    expect(cancel.textContent!.trim()).toBe('Cancelar');
    expect(confirm.classList.contains('mat-mdc-unelevated-button')).toBe(true);
    expect(confirm.classList.contains('is-danger')).toBe(false);
    expect(confirm.textContent!.trim()).toBe('Inactivar');
  });

  it('danger legado añade .is-danger al botón de confirmar', async () => {
    await open({ ...DATA, danger: true });
    expect(actionButtons()[1].classList.contains('is-danger')).toBe(true);
  });

  it('tone warning añade .is-warning y icono semántico', async () => {
    await open({ ...DATA, tone: 'warning' });
    const confirm = actionButtons()[1];
    expect(confirm.classList.contains('is-warning')).toBe(true);
    expect(confirm.classList.contains('is-danger')).toBe(false);
    expect(document.querySelector('.fleet-confirm')?.getAttribute('data-tone')).toBe('warning');
    expect(document.querySelector('.fleet-confirm-icon mat-icon')?.textContent?.trim()).toBe(
      'warning',
    );
  });

  it('tone danger añade .is-danger y icono error', async () => {
    await open({ ...DATA, tone: 'danger' });
    expect(actionButtons()[1].classList.contains('is-danger')).toBe(true);
    expect(document.querySelector('.fleet-confirm-icon mat-icon')?.textContent?.trim()).toBe(
      'error',
    );
  });

  it('tone primary no muestra icono de tono', async () => {
    await open({ ...DATA, tone: 'primary' });
    expect(document.querySelector('.fleet-confirm-icon')).toBeNull();
  });

  it('Cancelar cierra con false', async () => {
    const results = await open();
    actionButtons()[0].click();
    await settle();
    expect(results).toEqual([false]);
  });

  it('Confirmar cierra con true', async () => {
    const results = await open();
    actionButtons()[1].click();
    await settle();
    expect(results).toEqual([true]);
  });

  it('el foco va al contenedor al abrir y vuelve al disparador al cerrar', async () => {
    await open();
    expect(document.activeElement?.tagName.toLowerCase()).toBe('mat-dialog-container');

    actionButtons()[0].click();
    await settle();
    expect(document.activeElement).toBe(trigger);
  });

  it('cdkFocusInitial funciona sobre un <button> nativo', async () => {
    TestBed.inject(MatDialog).open(FocusInitialDialog, { autoFocus: 'first-tabbable' });
    await settle();

    expect(document.activeElement?.textContent?.trim()).toBe('Confirmar');
  });
});
