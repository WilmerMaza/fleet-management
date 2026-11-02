/**
 * Estado de página "Vehículo no disponible" (hoja de vida y edición).
 *
 * Da a la página su H1 y pone "Volver a vehículos" como acción principal.
 * "Reintentar" es secundaria: el repositorio solo lanza `Error(message)`.
 *
 * Relacionados: vehicle-life.page.html, vehicle-form.page.html.
 */
import { Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { APP_ROUTES } from '../../../../core/navigation/routes';
import { FleetErrorStateComponent } from '../../../../shared/error-state/fleet-error-state';
import { FleetPageHeaderComponent } from '../../../../shared/page-header/fleet-page-header';
import { VEHICLE_LOAD_RETRY_LABEL } from '../../constants/vehicle-form.constants';

@Component({
  selector: 'app-vehicle-load-error',
  imports: [RouterLink, MatButtonModule, FleetPageHeaderComponent, FleetErrorStateComponent],
  template: `
    <fleet-page-header title="Vehículo no disponible">
      <a mat-flat-button [routerLink]="listPath">Volver a vehículos</a>
    </fleet-page-header>
    <fleet-error-state
      title="No se pudo cargar el vehículo"
      [message]="message()"
      [retryLabel]="retryLabel"
      (retry)="retry.emit()"
    />
  `,
})
export class VehicleLoadErrorComponent {
  readonly message = input.required<string>();
  readonly retry = output<void>();

  readonly listPath = APP_ROUTES.vehicles;
  readonly retryLabel = VEHICLE_LOAD_RETRY_LABEL;
}
