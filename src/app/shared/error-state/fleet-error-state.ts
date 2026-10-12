/**
 * Estado de error recuperable con acción de reintento.
 */
import { Component, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';

@Component({
  selector: 'fleet-error-state',
  imports: [MatButtonModule],
  templateUrl: './fleet-error-state.html',
  styleUrl: './fleet-error-state.scss',
})
export class FleetErrorStateComponent {
  readonly title = input('No se pudo cargar');
  readonly message = input('Ocurrió un error. Puedes reintentar.');
  readonly retryLabel = input('Reintentar');
  readonly showRetry = input(true);
  readonly retry = output<void>();
}
