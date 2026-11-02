/**
 * Tooltip de celda recortada.
 *
 * Activa `MatTooltip` solo cuando el texto desborda. El `mouseenter` se
 * captura en fase capture y se llama `show(0)`: si no, Material ignora el
 * hover porque el tooltip arranca `disabled`.
 *
 * Relacionados: fleet-table.html, styles.scss (`.fleet-cell-tooltip`).
 */
import { DestroyRef, Directive, ElementRef, inject } from '@angular/core';
import { MatTooltip } from '@angular/material/tooltip';

@Directive({
  selector: '[fleetOverflowTooltip]',
  hostDirectives: [{ directive: MatTooltip, inputs: ['matTooltip: fleetOverflowTooltip'] }],
})
export class FleetOverflowTooltipDirective {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly tooltip = inject(MatTooltip);

  constructor() {
    this.tooltip.disabled = true;
    this.tooltip.tooltipClass = 'fleet-cell-tooltip';
    this.tooltip.position = 'below';
    this.tooltip.showDelay = 0;
    this.tooltip.hideDelay = 0;

    const el = this.host.nativeElement;
    const enter = (): void => this.syncAndShow();
    const leave = (): void => this.tooltip.hide(0);
    el.addEventListener('mouseenter', enter, true);
    el.addEventListener('focusin', enter, true);
    el.addEventListener('mouseleave', leave, true);
    el.addEventListener('focusout', leave, true);
    inject(DestroyRef).onDestroy(() => {
      el.removeEventListener('mouseenter', enter, true);
      el.removeEventListener('focusin', enter, true);
      el.removeEventListener('mouseleave', leave, true);
      el.removeEventListener('focusout', leave, true);
    });
  }

  private syncAndShow(): void {
    const el = this.host.nativeElement;
    const text = String(this.tooltip.message ?? '').trim();
    const clipped = !!text && this.isClipped(el);
    this.tooltip.disabled = !clipped;
    if (clipped) {
      this.tooltip.show(0);
    }
  }

  /**
   * El recorte suele estar en `.cell-text` (elipsis), no en el `td`.
   * También se miden chips, números y cualquier hijo con `text-overflow`.
   */
  private isClipped(root: HTMLElement): boolean {
    const nodes = [root, ...root.querySelectorAll<HTMLElement>('*')];
    return nodes.some((node) => node.scrollWidth > node.clientWidth + 1);
  }
}
