import { Component } from '@angular/core';
import { PhaseStubComponent } from '../../shared/components/phase-stub.component';

@Component({
  selector: 'app-portal-customer-stub',
  imports: [PhaseStubComponent],
  template: `
    <app-phase-stub
      title="Portal cliente particular"
      description="Fase 13 · MVP 2 — experiencia separada del panel de operación."
      contractDoc="docs/api-contracts/13-portal-customer.md"
      [checklist]="items"
    />
  `,
})
export class PortalCustomerStubPage {
  readonly items = [
    'Mis vehículos / historial / mantenimientos / documentos',
    'Scope de lectura por ownership del customer',
  ];
}
