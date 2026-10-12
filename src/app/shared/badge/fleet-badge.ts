/**
 * Badge/chip unificado KONTI (label + tone, nunca solo color).
 */
import { Component, input } from '@angular/core';
import { FleetBadgeTone } from '../status/fleet-status-labels';

@Component({
  selector: 'fleet-badge',
  template: `<span class="fleet-badge" [class]="'tone-' + tone()">{{ label() }}</span>`,
  styles: `
    @use 'styles/colors' as *;
    @use 'styles/radius' as *;
    @use 'styles/typography' as *;

    .fleet-badge {
      display: inline-flex;
      align-items: center;
      max-width: 100%;
      padding: 0.2rem 0.6rem;
      border-radius: $radius-sm;
      font-size: $font-size-xs;
      font-weight: $font-weight-medium;
      line-height: 1.35;
      background: $color-primary-soft;
      color: $color-primary;
      border: 1px solid transparent;
    }

    .tone-ok {
      background: $color-success-soft;
      color: $color-success;
      border-color: color-mix(in srgb, $color-success 22%, transparent);
    }

    .tone-warn {
      background: $color-warning-soft;
      color: $color-warning;
      border-color: color-mix(in srgb, $color-warning 28%, transparent);
    }

    .tone-danger {
      background: $color-danger-soft;
      color: $color-danger;
      border-color: color-mix(in srgb, $color-danger 22%, transparent);
    }

    .tone-muted,
    .tone-neutral {
      background: $color-surface-muted;
      color: $color-text-primary;
      border-color: $color-border;
    }
  `,
})
export class FleetBadgeComponent {
  readonly label = input.required<string>();
  readonly tone = input<FleetBadgeTone>('neutral');
}
