/**
 * Page header canónico: título, descripción y slot de acciones.
 */
import { Component, input } from '@angular/core';

@Component({
  selector: 'fleet-page-header',
  template: `
    <header class="fleet-page-header">
      <div class="fleet-page-header-copy">
        <h1>{{ title() }}</h1>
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

    .fleet-page-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: $spacing-md;
      margin-bottom: $spacing-lg;
    }

    h1 {
      margin: 0 0 $spacing-2xs;
      font-size: $font-size-2xl;
      font-weight: $font-weight-bold;
      font-family: $font-family-brand;
    }

    p {
      margin: 0;
      color: $color-text-secondary;
    }

    .fleet-page-header-actions {
      display: flex;
      gap: $spacing-sm;
      flex-wrap: wrap;
      align-items: center;
    }

    @media (max-width: 900px) {
      .fleet-page-header {
        flex-direction: column;
      }
    }
  `,
})
export class FleetPageHeaderComponent {
  readonly title = input.required<string>();
  readonly description = input<string | null>(null);
}
