/**
 * Stub histórico de Fase 13.
 *
 * El portal real vive en `/portal` (login placa+documento). Esta clase se
 * conserva solo como referencia; la ruta `/app/portal-customer` redirige.
 */
import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-portal-customer-stub',
  imports: [RouterLink],
  template: `
    <p>
      El portal del cliente está en
      <a routerLink="/portal">/portal</a>
      (consulta por placa y documento).
    </p>
  `,
})
export class PortalCustomerStubPage {}
