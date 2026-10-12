import { Component } from '@angular/core';
import { PhaseStubComponent } from '../../shared/components/phase-stub.component';

@Component({
  selector: 'app-reports-stub',
  imports: [PhaseStubComponent],
  template: `
    <app-phase-stub
      title="Reportes"
      description="Fase 22 · Expansión — costos, consumo y KPIs de flota."
      contractDoc="docs/api-contracts/22-reports.md"
      [checklist]="items"
    />
  `,
})
export class ReportsStubPage {
  readonly items = [
    'Costos por vehículo / flota / periodo',
    'Mantenimientos por estado',
    'Documentos por vencer y KPIs',
  ];
}
