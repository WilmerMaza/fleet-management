/**
 * Skeleton de lista/detalle — preferido frente a spinner global.
 *
 * Revela el markup tras un umbral corto para no parpadear en cargas
 * rápidas (Motion 3/10). Tonos neutros; sin shimmer agresivo en loop.
 * En listados, `rows` debe acercarse al pageSize (IT-9), sin exagerar.
 */
import { Component, DestroyRef, computed, inject, input, signal } from '@angular/core';

/** Si la data llega antes, el host se destruye y el usuario no ve skeleton. */
export const FLEET_SKELETON_REVEAL_MS = 140;

@Component({
  selector: 'fleet-skeleton',
  templateUrl: './fleet-skeleton.html',
  styleUrl: './fleet-skeleton.scss',
})
export class FleetSkeletonComponent {
  private readonly destroyRef = inject(DestroyRef);

  /** list | detail | table */
  readonly variant = input<'list' | 'detail' | 'table'>('table');
  /** Filas para variantes de lista/tabla. Default bajo para no saturar el viewport. */
  readonly rows = input(6);

  readonly revealed = signal(false);
  readonly rowIndexes = computed(() => Array.from({ length: this.rows() }, (_, i) => i));

  constructor() {
    const timer = setTimeout(() => this.revealed.set(true), FLEET_SKELETON_REVEAL_MS);
    this.destroyRef.onDestroy(() => clearTimeout(timer));
  }
}
