/**
 * Estado de página "Cliente no disponible" (consulta y edición).
 *
 * Da a la página su H1 (AU-N1) y pone "Volver a clientes" como acción
 * principal en la cabecera. "Reintentar" es secundaria: el repositorio solo
 * lanza `Error(message)`, así que no se distingue "no existe" de un fallo de
 * conexión hasta que el contrato exponga un código (B3). El copy del botón
 * aclara cuándo tiene sentido reintentar (AU-N1b).
 *
 * Relacionados: customer-detail.page.html, customer-form.page.html.
 */
import { Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { APP_ROUTES } from '../../../../core/navigation/routes';
import { FleetErrorStateComponent } from '../../../../shared/error-state/fleet-error-state';
import { FleetPageHeaderComponent } from '../../../../shared/page-header/fleet-page-header';
import { CUSTOMER_LOAD_RETRY_LABEL } from '../../constants/customer-form.constants';

@Component({
  selector: 'app-customer-load-error',
  imports: [RouterLink, MatButtonModule, FleetPageHeaderComponent, FleetErrorStateComponent],
  template: `
    <fleet-page-header title="Cliente no disponible">
      <a mat-flat-button [routerLink]="listPath">Volver a clientes</a>
    </fleet-page-header>
    <fleet-error-state
      title="No se pudo cargar el cliente"
      [message]="message()"
      [retryLabel]="retryLabel"
      (retry)="retry.emit()"
    />
  `,
})
export class CustomerLoadErrorComponent {
  readonly message = input.required<string>();
  readonly retry = output<void>();

  readonly listPath = APP_ROUTES.customers;
  readonly retryLabel = CUSTOMER_LOAD_RETRY_LABEL;
}
