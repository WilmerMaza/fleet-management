/**
 * Skeleton de lista/detalle — preferido frente a spinner global.
 */
import { Component, computed, input } from '@angular/core';

@Component({
  selector: 'fleet-skeleton',
  templateUrl: './fleet-skeleton.html',
  styleUrl: './fleet-skeleton.scss',
})
export class FleetSkeletonComponent {
  /** list | detail | table */
  readonly variant = input<'list' | 'detail' | 'table'>('table');
  readonly rows = input(5);

  readonly rowIndexes = computed(() => Array.from({ length: this.rows() }, (_, i) => i));
}
