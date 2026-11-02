/**
 * Host de toasts — montar una vez en el shell.
 *
 * Texto siempre en `$color-text-primary` (AA sobre cualquier fondo *-soft);
 * el tono se comunica con fondo y borde semánticos (D3) además del mensaje.
 * El botón de cerrar no usa opacidad para mantener su contraste.
 */
import { Component, inject } from '@angular/core';
import { FleetToastService } from './fleet-toast.service';

@Component({
  selector: 'fleet-toast-host',
  template: `
    <div class="fleet-toast-host" aria-live="polite" aria-relevant="additions">
      @for (t of toast.toasts(); track t.id) {
        <div class="fleet-toast" [class]="'tone-' + t.tone" role="status">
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

    .fleet-toast-host {
      position: fixed;
      right: $spacing-md;
      bottom: $spacing-md;
      z-index: $z-toast;
      display: grid;
      gap: $spacing-sm;
      width: min(22rem, calc(100vw - 2rem));
      pointer-events: none;
    }

    .fleet-toast {
      pointer-events: auto;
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
      animation: toast-in $motion-base $easing-standard;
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
    }

    @keyframes toast-in {
      from {
        opacity: 0;
        transform: translateY(0.5rem);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .fleet-toast {
        animation: none;
      }
    }
  `,
})
export class FleetToastHostComponent {
  readonly toast = inject(FleetToastService);
}
