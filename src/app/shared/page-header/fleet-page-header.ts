/**
 * Page header canónico: título, descripción y slot de acciones.
 *
 * H1 operativo responsive (22 / 24 / 28) vía `fleet-page-title` — cabina SaaS,
 * no display de marca. Las acciones se proyectan como contenido
 * (`<button mat-flat-button>`, `<a mat-stroked-button>`); el CTA principal es
 * `mat-flat-button` petrol con tokens KONTI (D2, n.º 38). Por debajo de 640 px
 * título y acciones se apilan (IT-10, CL-2).
 *
 * Slot opcional `[fleetHeaderMeta]`: atributos del registro junto al H1 (p. ej.
 * el badge de estado), separados de las acciones (AU-D1). Sin contenido no
 * ocupa espacio, así que las pantallas que no lo usan no cambian.
 *
 * El H1 parte palabras muy largas (`overflow-wrap: anywhere`) para que una
 * razón social sin espacios no desborde la página ni pise las acciones
 * (AU-D4); no se trunca porque el nombre completo es la identidad del registro.
 *
 * `titleTransitionName` convierte el H1 en shared element (KMDS): continúa
 * visualmente el enlace del listado desde el que se navegó.
 */
import { Component, input } from '@angular/core';
import { FleetViewTransitionNameDirective } from '../motion/fleet-view-transition-name.directive';

@Component({
  selector: 'fleet-page-header',
  imports: [FleetViewTransitionNameDirective],
  template: `
    <header class="fleet-page-header">
      <div class="fleet-page-header-copy">
        <div class="fleet-page-header-title">
          <h1 [fleetViewTransitionName]="titleTransitionName()">{{ title() }}</h1>
          <div class="fleet-page-header-meta">
            <ng-content select="[fleetHeaderMeta]" />
          </div>
        </div>
        @if (description()) {
          <p>{{ description() }}</p>
        }
      </div>
      <div class="fleet-page-header-actions">
        <ng-content />
      </div>
    </header>
  `,
  styles: `
    @use 'styles/colors' as *;
    @use 'styles/spacing' as *;
    @use 'styles/typography' as *;
    @use 'styles/breakpoints' as bp;

    .fleet-page-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: $spacing-md;
      margin-bottom: $spacing-lg;
    }

    .fleet-page-header-copy {
      min-width: 0;
    }

    .fleet-page-header-title {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      column-gap: $spacing-sm;
      row-gap: $spacing-2xs;
      margin-bottom: $spacing-2xs;
    }

    h1 {
      @include fleet-page-title;
      min-width: 0;
      margin: 0;
      color: $color-text-primary;
      overflow-wrap: anywhere;
      text-wrap: balance;
    }

    .fleet-page-header-meta {
      display: flex;
      align-items: center;
      gap: $spacing-xs;
    }

    .fleet-page-header-meta:empty {
      display: none;
    }

    p {
      margin: 0;
      color: $color-text-secondary;
      overflow-wrap: anywhere;
    }

    .fleet-page-header-actions {
      display: flex;
      flex-shrink: 0;
      flex-wrap: wrap;
      align-items: center;
      gap: $spacing-sm;
    }

    .fleet-page-header-actions:empty {
      display: none;
    }

    @include bp.down(bp.$bp-tablet) {
      .fleet-page-header {
        flex-direction: column;
        align-items: stretch;
      }

      .fleet-page-header-actions {
        flex-shrink: 1;
      }
    }
  `,
})
export class FleetPageHeaderComponent {
  readonly title = input.required<string>();
  readonly description = input<string | null>(null);
  /** Shared element del H1 con el origen de la navegación (KMDS-006). Opcional. */
  readonly titleTransitionName = input<string | null>(null);
}
