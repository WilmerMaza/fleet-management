import { Component } from '@angular/core';
import { PhaseStubComponent } from '../../shared/components/phase-stub.component';

@Component({
  selector: 'app-portal-fleet-stub',
  imports: [PhaseStubComponent],
  template: `
    <app-phase-stub
      title="Portal empresarial"
      description="Fase 14 · MVP 2 — dashboard de flotas, alertas y reportes consolidados."
      contractDoc="docs/api-contracts/14-portal-fleet.md"
      [checklist]="items"
    />
  `,
})
export class PortalFleetStubPage {
  readonly items = [
    'Dashboard flota: al día / próximos / vencidos',
    'Scope por empresa cliente y flotas asignadas',
  ];
}
