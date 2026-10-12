/**
 * Estado vacío reutilizable con CTA opcional.
 */
import { Component, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';

@Component({
  selector: 'fleet-empty-state',
  imports: [MatButtonModule],
  templateUrl: './fleet-empty-state.html',
  styleUrl: './fleet-empty-state.scss',
})
export class FleetEmptyStateComponent {
  readonly title = input('Sin resultados');
  readonly description = input('No hay datos para mostrar con los criterios actuales.');
  readonly actionLabel = input<string | null>(null);
  readonly action = output<void>();
}
