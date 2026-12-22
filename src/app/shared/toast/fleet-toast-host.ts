/**
 * Host de toasts — montar una sola vez, en la raíz de la app (`app.html`),
 * para que también cubra rutas fuera del shell (auth, invitaciones).
 *
 * Diálogos (WCAG 4.1.3): al abrir un diálogo, CDK marca con `aria-hidden`
 * todos los hijos de `body` salvo `.cdk-overlay-container`. Por eso el host
 * mueve su elemento a ese contenedor al crearse: los avisos siguen expuestos y
 * anunciados con un diálogo abierto, sin robar el foco (el foco no se toca).
 * Apilamiento: CDK pinta cada overlay como `popover="manual"` en la top layer,
 * donde `z-index` no compite. El host es también un popover manual siempre
 * abierto y vuelve a la cima de la top layer cada vez que se abre un diálogo
 * (`Dialog.afterOpened`). Sin soporte de popover queda `$z-overlay-toast`
 * dentro del contenedor. Si algún diálogo llegara a usar `ariaModal: true`,
 * habría que exponer las regiones con `aria-owns` como hace `MatSnackBar`;
 * hoy ninguno lo usa.
 *
 * Texto siempre en `$color-text-primary` (AA sobre cualquier fondo *-soft);
 * el tono se comunica con fondo y borde semánticos (D3) además del mensaje.
 * El botón de cerrar no usa opacidad para mantener su contraste.
 *
 * Movimiento (KMDS, patrón Toast): entra con `fleet-motion-enter-fade-up` y
 * sale con `fleet-motion-leave-fade` vía `animate.enter` / `animate.leave`;
 * con reduced motion ambas quedan en un fundido breve (tokens). Tiene su
 * propio `view-transition-name` para no fundirse con el contenido al navegar.
 *
 * Posición: abajo a la derecha en escritorio; en móvil arriba, bajo el topbar,
 * para no tapar la barra de acciones ni el CTA flotante. El cuerpo del aviso
 * deja pasar los toques; solo «Cerrar» los recibe (48 px en táctil).
 * Con un diálogo abierto en móvil el topbar queda bajo el backdrop: los avisos
 * suben al borde superior (franja libre sobre el panel), se apilan en una sola
 * celda (el último encima; el error sobre el éxito) y muestran como máximo dos
 * líneas, para no tapar el título del diálogo. El texto completo sigue en la
 * región viva. El diálogo no se desplaza. En esa pila solo se ve el aviso de
 * arriba, con su propia altura (los tapados quedan transparentes pero siguen
 * en el árbol de accesibilidad): un contador «+N» (fuera de las regiones vivas y `aria-hidden`, para
 * no provocar re-anuncios) indica cuántos esperan debajo, y los tapados pausan
 * su vencimiento hasta quedar visibles (cerrar el de arriba o el diálogo).
 *
 * Anuncios (WCAG 4.1.3): dos regiones vivas persistentes y sin anidar. Los
 * errores (`danger`) van a `role="alert"` (assertive) con el prefijo oculto
 * «Error:», para que el tono no dependa del color; éxito e información van a
 * `role="status"` (polite). Cada aviso se anuncia una sola vez, al insertarse.
 *
 * Cerrar con el puntero no mueve el foco (`mousedown` sin foco): con un
 * diálogo abierto el foco sigue en él en vez de caer en `body` al retirarse
 * el botón.
 *
 * Duración (WCAG 2.2.1): el vencimiento se pausa mientras el puntero (fino) o
 * el foco están sobre el aviso; la política por tono vive en el servicio.
 */
import { Dialog } from '@angular/cdk/dialog';
import { OverlayContainer } from '@angular/cdk/overlay';
import {
  Component,
  DestroyRef,
  ElementRef,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { merge } from 'rxjs';
import { FleetToastService } from './fleet-toast.service';

/** Mismo corte que `bp.down(bp.$bp-tablet)` en los estilos. */
const NARROW_QUERY = '(max-width: 639.98px)';

@Component({
  selector: 'fleet-toast-host',
  template: `
    <div
      class="fleet-toast-host"
      [class.is-over-dialog]="overDialog()"
      [class.has-pending]="pending() > 0"
    >
      @for (r of regions(); track r.role) {
        <div
          class="fleet-toast-region"
          [attr.role]="r.role"
          [attr.aria-live]="r.role === 'status' ? 'polite' : null"
          aria-relevant="additions"
        >
          @for (t of r.items; track t.id) {
            <div
              class="fleet-toast"
              [class]="'tone-' + t.tone"
              [class.is-covered]="coveredIds().has(t.id)"
              animate.enter="fleet-motion-enter-fade-up"
              animate.leave="fleet-motion-leave-fade"
              (mouseenter)="toast.hold(t.id)"
              (mouseleave)="toast.release(t.id)"
              (focusin)="toast.hold(t.id)"
              (focusout)="toast.release(t.id)"
            >
              <span class="message">
                @if (t.tone === 'danger') {
                  <span class="cdk-visually-hidden">Error: </span>
                }
                {{ t.message }}
              </span>
              <button
                type="button"
                class="dismiss"
                aria-label="Cerrar"
                (mousedown)="$event.preventDefault()"
                (click)="toast.dismiss(t.id)"
              >
                ×
              </button>
            </div>
          }
        </div>
      }
      @if (pending() > 0) {
        <span class="fleet-toast-pending" aria-hidden="true">+{{ pending() }}</span>
      }
    </div>
  `,
  styles: `
    @use 'styles/colors' as *;
    @use 'styles/spacing' as *;
    @use 'styles/radius' as *;
    @use 'styles/elevation' as *;
    @use 'styles/z-index' as *;
    @use 'styles/motion' as *;
    @use 'styles/typography' as *;
    @use 'styles/controls' as *;
    @use 'styles/breakpoints' as bp;

    /* Popover de la top layer: lienzo transparente a pantalla completa que no
       captura el puntero (anula los estilos UA de [popover]). */
    :host {
      position: fixed;
      inset: 0;
      width: 100%;
      height: 100%;
      margin: 0;
      padding: 0;
      border: 0;
      background: none;
      color: inherit;
      overflow: visible;
      pointer-events: none;
    }

    :host::backdrop {
      display: none;
    }

    .fleet-toast-host {
      position: fixed;
      right: $spacing-md;
      bottom: calc(#{$spacing-md} + env(safe-area-inset-bottom, 0px));
      z-index: $z-overlay-toast;
      display: grid;
      width: min(22rem, calc(100vw - 2rem));
      pointer-events: none;
      view-transition-name: konti-toast;

      /* En el teléfono la zona del pulgar es de las acciones (barra inferior,
         CTA flotante, pie de diálogos): el aviso baja desde debajo del topbar. */
      @include bp.down(bp.$bp-tablet) {
        top: calc(#{$spacing-5xl} + #{$spacing-sm} + env(safe-area-inset-top, 0px));
        bottom: auto;
        left: $spacing-md;
        width: auto;
      }
    }

    .fleet-toast-region {
      display: grid;
      gap: $spacing-sm;
    }

    /* Las dos regiones siempre existen (las regiones vivas deben estar en el
       DOM antes que el mensaje); solo se separan cuando ambas tienen avisos. */
    .fleet-toast-region:has(.fleet-toast) + .fleet-toast-region:has(.fleet-toast) {
      margin-top: $spacing-sm;
    }

    /* Sobre un diálogo en el teléfono solo hay ~50 px libres sobre el panel:
       la pila ocupa la altura de un aviso de dos líneas como máximo. */
    @include bp.down(bp.$bp-tablet) {
      .fleet-toast-host.is-over-dialog {
        top: calc(#{$spacing-2xs} + env(safe-area-inset-top, 0px));

        .fleet-toast-region,
        .fleet-toast {
          grid-area: 1 / 1;
        }

        .fleet-toast-region,
        .fleet-toast {
          align-self: start;
        }

        /* Opacidad y no visibility: el aviso tapado sigue en el árbol de
           accesibilidad y se anuncia aunque llegue debajo de otro. */
        .fleet-toast.is-covered,
        .fleet-toast.is-covered .dismiss {
          opacity: 0;
          pointer-events: none;
        }

        .fleet-toast-region + .fleet-toast-region {
          margin-top: 0;
        }

        .fleet-toast-region[role='alert'] {
          position: relative;
          z-index: 1;
        }

        .message {
          display: -webkit-box;
          -webkit-box-orient: vertical;
          -webkit-line-clamp: 2;
          line-clamp: 2;
          overflow: hidden;
        }

        &.has-pending .message {
          margin-right: $spacing-2xl;
        }

        /* Junto a «Cerrar», sobre el aviso visible; no recibe toques. */
        .fleet-toast-pending {
          grid-area: 1 / 1;
          justify-self: end;
          align-self: start;
          position: relative;
          z-index: 2;
          min-width: $spacing-xl;
          margin-top: $spacing-sm;
          margin-right: calc(#{$spacing-md} + #{$spacing-xl} + #{$spacing-2xs});
          padding: 0 $spacing-xs;
          border: 1px solid $color-border;
          border-radius: $radius-pill;
          background: $color-surface;
          color: $color-text-primary;
          font-size: $font-size-xs;
          font-weight: $font-weight-semibold;
          font-variant-numeric: tabular-nums;
          line-height: $spacing-lg;
          text-align: center;
          pointer-events: none;

          @media (pointer: coarse) {
            margin-right: calc(#{$control-height-touch} + #{$spacing-2xs});
          }
        }
      }
    }

    /* En táctil el aviso no captura toques (solo su botón de cerrar): lo que
       quede debajo sigue respondiendo. Con puntero fino recibe el hover para
       pausar su vencimiento (WCAG 2.2.1). */
    .fleet-toast {
      pointer-events: none;

      @media (hover: hover) and (pointer: fine) {
        pointer-events: auto;
      }
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: $spacing-sm;
      padding: $spacing-sm $spacing-md;
      border-radius: $radius-md;
      background: $color-surface;
      border: 1px solid $color-border;
      box-shadow: $elevation-2;
      color: $color-text-primary;
      font-size: $font-size-sm;
    }

    .tone-success {
      border-color: color-mix(in srgb, $color-success 35%, $color-border);
      background: $color-success-soft;
    }

    .tone-danger {
      border-color: color-mix(in srgb, $color-danger 35%, $color-border);
      background: $color-danger-soft;
    }

    .tone-info {
      border-color: color-mix(in srgb, $color-info 30%, $color-border);
    }

    .dismiss {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      min-width: $spacing-xl;
      min-height: $spacing-xl;
      border: none;
      border-radius: $radius-sm;
      background: transparent;
      cursor: pointer;
      font-size: 1.1rem;
      line-height: 1;
      color: $color-neutral-text;
      padding: 0;
      pointer-events: auto;

      @media (pointer: coarse) {
        min-width: $control-height-touch;
        min-height: $control-height-touch;
        margin: (-$spacing-sm) (-$spacing-md) (-$spacing-sm) 0;
      }
    }
  `,
})
export class FleetToastHostComponent {
  readonly toast = inject(FleetToastService);
  readonly overDialog = signal(false);
  private readonly narrow = signal(false);
  /** Pila de una sola celda: diálogo abierto en el teléfono. */
  private readonly stacked = computed(() => this.overDialog() && this.narrow());
  /** Arriba de la pila: el último error o, sin errores, el último aviso. */
  private readonly topId = computed(() => {
    const all = this.toast.toasts();
    return (all.filter((t) => t.tone === 'danger').at(-1) ?? all.at(-1))?.id ?? null;
  });
  readonly pending = computed(() =>
    this.stacked() ? Math.max(0, this.toast.toasts().length - 1) : 0,
  );
  /** Avisos bajo el de arriba en la pila; no se ven ni vencen. */
  readonly coveredIds = computed(() => {
    if (!this.stacked()) return new Set<number>();
    const top = this.topId();
    return new Set(
      this.toast
        .toasts()
        .map((t) => t.id)
        .filter((id) => id !== top),
    );
  });
  private readonly covered = new Set<number>();

  constructor() {
    const el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const dialog = inject(Dialog);
    const destroyRef = inject(DestroyRef);
    inject(OverlayContainer).getContainerElement().appendChild(el);
    destroyRef.onDestroy(() => el.remove());

    if (typeof window.matchMedia === 'function') {
      const media = window.matchMedia(NARROW_QUERY);
      const onChange = (event: MediaQueryListEvent) => this.narrow.set(event.matches);
      this.narrow.set(media.matches);
      media.addEventListener('change', onChange);
      destroyRef.onDestroy(() => media.removeEventListener('change', onChange));
    }

    effect(() => {
      const hidden = this.coveredIds();
      untracked(() => this.syncCovered(hidden));
    });
    destroyRef.onDestroy(() => this.syncCovered(new Set()));

    merge(dialog.afterOpened, dialog.afterAllClosed)
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.overDialog.set(dialog.openDialogs.length > 0));

    if (typeof el.showPopover === 'function') {
      el.setAttribute('popover', 'manual');
      el.showPopover();
      dialog.afterOpened.pipe(takeUntilDestroyed()).subscribe(() => {
        el.hidePopover();
        el.showPopover();
      });
    }
  }

  /** Los avisos tapados no vencen sin haberse visto (`hold` / `release` del servicio). */
  private syncCovered(hidden: Set<number>): void {
    for (const id of this.covered) {
      if (!hidden.has(id)) {
        this.covered.delete(id);
        this.toast.release(id);
      }
    }
    for (const id of hidden) {
      if (!this.covered.has(id)) {
        this.covered.add(id);
        this.toast.hold(id);
      }
    }
  }

  /** Siempre dos regiones (track por rol): existen antes de que llegue el mensaje. */
  readonly regions = computed(() => {
    const all = this.toast.toasts();
    return [
      { role: 'alert', items: all.filter((t) => t.tone === 'danger') },
      { role: 'status', items: all.filter((t) => t.tone !== 'danger') },
    ];
  });
}
