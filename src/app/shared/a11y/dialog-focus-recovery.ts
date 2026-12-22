/**
 * Recuperación de foco al cerrar diálogos (WCAG 2.4.3).
 *
 * CDK devuelve el foco al control que abrió el diálogo. Si mientras estaba
 * abierto el viewport cruzó un breakpoint (redimensionar, rotar) ese control
 * puede estar oculto (`display: none`) y el foco cae en `body`. Al cerrar,
 * si el foco quedó en `body` se busca en ese momento: el gemelo visible del
 * disparador (mismo `data-fleet-focus-twin`, p. ej. CTA de cabecera y del
 * dock móvil), si no el H1 visible del contenido y si no `main`.
 *
 * No guarda nodos: del disparador solo recuerda la clave de gemelo (texto),
 * tomada del último foco fuera de los overlays. Se instancia desde `App` con
 * `import()` para no sumar CDK dialog al bundle inicial.
 */
import { Dialog } from '@angular/cdk/dialog';
import { DOCUMENT } from '@angular/common';
import { afterNextRender, DestroyRef, inject, Injectable, Injector } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { take } from 'rxjs';

export const FOCUS_TWIN_ATTR = 'data-fleet-focus-twin';

@Injectable({ providedIn: 'root' })
export class DialogFocusRecovery {
  private readonly doc = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  private lastTwin: string | null = null;

  constructor() {
    const onFocusIn = (event: FocusEvent) => {
      const target = event.target as Element | null;
      if (!target?.closest || target.closest('.cdk-overlay-container')) return;
      this.lastTwin = target.closest(`[${FOCUS_TWIN_ATTR}]`)?.getAttribute(FOCUS_TWIN_ATTR) ?? null;
    };
    this.doc.addEventListener('focusin', onFocusIn, true);
    inject(DestroyRef).onDestroy(() => this.doc.removeEventListener('focusin', onFocusIn, true));

    inject(Dialog)
      .afterOpened.pipe(takeUntilDestroyed())
      .subscribe((ref) => {
        const twin = this.lastTwin;
        ref.closed.pipe(take(1)).subscribe(() => this.recover(twin));
      });
  }

  private recover(twin: string | null): void {
    afterNextRender(
      () => {
        const active = this.doc.activeElement;
        if (active && active !== this.doc.body && active.isConnected) return;
        const visible = (el: HTMLElement) =>
          typeof el.checkVisibility === 'function' ? el.checkVisibility() : true;
        const pick = (selector: string, match: (el: HTMLElement) => boolean = () => true) =>
          [...this.doc.querySelectorAll<HTMLElement>(selector)].find(
            (el) => !el.closest('.cdk-overlay-container') && match(el) && visible(el),
          );
        const twinEl = twin
          ? pick(`[${FOCUS_TWIN_ATTR}]`, (el) => el.getAttribute(FOCUS_TWIN_ATTR) === twin)
          : undefined;
        const target = twinEl ?? pick('main h1') ?? pick('main');
        if (!target) return;
        if (!twinEl && target.tabIndex < 0 && !target.hasAttribute('tabindex')) {
          target.tabIndex = -1;
        }
        target.focus();
      },
      { injector: this.injector },
    );
  }
}
