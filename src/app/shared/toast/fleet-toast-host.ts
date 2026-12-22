/**
 * Host de toasts — montar una vez en el shell.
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
 */
import { Component, inject } from '@angular/core';
import { FleetToastService } from './fleet-toast.service';

@Component({
  selector: 'fleet-toast-host',
  template: `
    <div class="fleet-toast-host" aria-live="polite" aria-relevant="additions">
      @for (t of toast.toasts(); track t.id) {
        <div
          class="fleet-toast"
          [class]="'tone-' + t.tone"
          role="status"
          animate.enter="fleet-motion-enter-fade-up"
          animate.leave="fleet-motion-leave-fade"
        >
          <span>{{ t.message }}</span>
          <button type="button" class="dismiss" aria-label="Cerrar" (click)="toast.dismiss(t.id)">
            ×
          </button>
        </div>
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

    .fleet-toast-host {
      position: fixed;
      right: $spacing-md;
      bottom: calc(#{$spacing-md} + env(safe-area-inset-bottom, 0px));
      z-index: $z-toast;
      display: grid;
      gap: $spacing-sm;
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

    /* El aviso no captura toques (solo su botón de cerrar): lo que quede debajo
       sigue respondiendo mientras está visible. */
    .fleet-toast {
      pointer-events: none;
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
}
