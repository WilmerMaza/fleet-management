/**
 * Skeleton de lista/detalle — preferido frente a spinner global.
 *
 * Tonos neutros (sin verde de marca). En listados, `rows` debe coincidir con
 * el tamaño de página para que el alto se parezca al de la tabla (IT-9, CL-12).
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
