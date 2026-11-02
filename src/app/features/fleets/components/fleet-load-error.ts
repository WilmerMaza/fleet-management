/**
 * Estado de página "Flota no disponible".
 *
 * Relacionados: fleet-detail.page.ts, fleet-form.page.ts.
 */
import { Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { APP_ROUTES } from '../../../core/navigation/routes';
import { FleetErrorStateComponent } from '../../../shared/error-state/fleet-error-state';
import { FleetPageHeaderComponent } from '../../../shared/page-header/fleet-page-header';
import { FLEET_LOAD_RETRY_LABEL } from '../constants/fleet-form.constants';

@Component({
  selector: 'app-fleet-load-error',
  imports: [RouterLink, MatButtonModule, FleetPageHeaderComponent, FleetErrorStateComponent],
  template: `
    <fleet-page-header title="Flota no disponible">
      <a mat-flat-button [routerLink]="listPath">Volver a flotas</a>
    </fleet-page-header>
    <fleet-error-state
      title="No se pudo cargar la flota"
      [message]="message()"
      [retryLabel]="retryLabel"
      (retry)="retry.emit()"
    />
  `,
})
export class FleetLoadErrorComponent {
  readonly message = input.required<string>();
  readonly retry = output<void>();

  readonly listPath = APP_ROUTES.fleets;
  readonly retryLabel = FLEET_LOAD_RETRY_LABEL;
}
