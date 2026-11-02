/**
 * Badge/chip unificado KONTI (label + tone, nunca solo color).
 *
 * Los tonos salen del mapa único `styles/_status-tones.scss` (D3): texto
 * *-text sobre *-soft con contraste AA; `muted`/`neutral` es el estado
 * inactivo o borrador (D11).
 */
import { Component, input } from '@angular/core';
import { FleetBadgeTone } from '../status/fleet-status-labels';

@Component({
  selector: 'fleet-badge',
  template: `<span class="fleet-badge" [class]="'tone-' + tone()">{{ label() }}</span>`,
  styles: `
    @use 'styles/status-tones' as *;

    .fleet-badge {
      @include status-pill;
    }

    .tone-ok {
      @include status-tone(ok);
    }

    .tone-warn {
      @include status-tone(warn);
    }

    .tone-danger {
      @include status-tone(danger);
    }

    .tone-info {
      @include status-tone(info);
    }

    .tone-muted,
    .tone-neutral {
      @include status-tone(neutral);
    }
  `,
})
export class FleetBadgeComponent {
  readonly label = input.required<string>();
  readonly tone = input<FleetBadgeTone>('neutral');
}
