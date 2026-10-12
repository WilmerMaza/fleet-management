/**
 * Loading acotado (overlay local o inline) — no pantalla completa para listas.
 */
import { Component, input } from '@angular/core';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

@Component({
  selector: 'fleet-loading',
  imports: [MatProgressSpinnerModule],
  templateUrl: './fleet-loading.html',
  styleUrl: './fleet-loading.scss',
})
export class FleetLoadingComponent {
  readonly label = input('Cargando…');
  readonly overlay = input(false);
}
