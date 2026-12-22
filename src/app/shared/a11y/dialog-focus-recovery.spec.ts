/**
 * Recuperación de foco al cerrar diálogos (WCAG 2.4.3).
 *
 * Simula el cambio de viewport con el diálogo abierto: el disparador deja de
 * estar disponible y CDK no puede devolverle el foco. Se comprueba que el foco
 * no termina en `body` y que va al gemelo visible o, sin él, al H1.
 */
import { InteractivityChecker } from '@angular/cdk/a11y';
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MATERIAL_ANIMATIONS } from '@angular/material/core';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { DialogFocusRecovery } from './dialog-focus-recovery';

@Component({
  imports: [MatDialogModule],
  template: `<mat-dialog-content><button class="in-dialog">Aceptar</button></mat-dialog-content>`,
})
class SimpleDialog {}

@Component({
  template: `
    <main>
      <h1>Orden #1</h1>
      @if (headerVisible()) {
        <button class="header-cta" [attr.data-fleet-focus-twin]="twin()">Completar</button>
      }
      <button class="hidden-twin" [attr.data-fleet-focus-twin]="twin()">Completar</button>
      <button class="dock-cta" [attr.data-fleet-focus-twin]="twin()">Completar</button>
      <button class="plain">Otra acción</button>
    </main>
  `,
})
class Page {
  readonly headerVisible = signal(true);
  readonly twin = signal<string | null>('order-primary');
}

describe('DialogFocusRecovery', () => {
  let dialog: MatDialog;
  const original = HTMLElement.prototype.checkVisibility;

  beforeEach(() => {
    // jsdom no calcula estilos: `.hidden-twin` hace de gemelo oculto por CSS.
    HTMLElement.prototype.checkVisibility = function (this: HTMLElement) {
      return !this.classList.contains('hidden-twin');
    };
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
    TestBed.inject(DialogFocusRecovery);
    dialog = TestBed.inject(MatDialog);
  });

  afterEach(() => {
    dialog.closeAll();
    HTMLElement.prototype.checkVisibility = original;
  });

  async function settle(): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve));
    TestBed.tick();
    await new Promise((resolve) => setTimeout(resolve));
  }

  async function openFrom(selector: string) {
    const fixture = TestBed.createComponent(Page);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const trigger = root.querySelector<HTMLElement>(selector)!;
    trigger.focus();
    const ref = dialog.open(SimpleDialog, { autoFocus: 'first-tabbable', restoreFocus: true });
    await settle();
    return { fixture, root, trigger, ref };
  }

  it('sin cambios de viewport no interviene: CDK devuelve el foco al disparador', async () => {
    const { trigger, ref } = await openFrom('.header-cta');
    expect(document.activeElement?.classList).toContain('in-dialog');
    ref.close();
    await settle();
    expect(document.activeElement).toBe(trigger);
  });

  it('disparador no disponible al cerrar: el foco va al gemelo visible, nunca a body', async () => {
    const { fixture, root, ref } = await openFrom('.header-cta');
    fixture.componentInstance.headerVisible.set(false);
    fixture.detectChanges();
    ref.close();
    await settle();
    expect(document.activeElement).not.toBe(document.body);
    expect(document.activeElement).toBe(root.querySelector('.dock-cta'));
  });

  it('sin gemelo: el foco va al H1 del contenido con foco programático', async () => {
    const { fixture, root, ref } = await openFrom('.header-cta');
    fixture.componentInstance.twin.set(null);
    fixture.componentInstance.headerVisible.set(false);
    fixture.detectChanges();
    ref.close();
    await settle();
    const h1 = root.querySelector<HTMLElement>('h1')!;
    expect(document.activeElement).toBe(h1);
    expect(h1.getAttribute('tabindex')).toBe('-1');
  });

  it('si el foco ya está en un control válido no lo mueve', async () => {
    const { root, ref } = await openFrom('.header-cta');
    ref.close();
    const plain = root.querySelector<HTMLElement>('.plain')!;
    plain.focus();
    await settle();
    expect(document.activeElement).toBe(plain);
  });
});
