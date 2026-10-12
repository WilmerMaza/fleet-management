import { Component } from '@angular/core';
import { PhaseStubComponent } from '../../shared/components/phase-stub.component';

@Component({
  selector: 'app-documents-stub',
  imports: [PhaseStubComponent],
  template: `
    <app-phase-stub
      title="Documentación vehicular"
      description="Fases 15–18 · MVP 3 — SOAT, técnico-mecánica y seguros."
      contractDoc="docs/api-contracts/15-documents.md"
      [checklist]="items"
    />
  `,
})
export class DocumentsStubPage {
  readonly items = [
    'No guardar SOAT como columnas en vehicles',
    'Vigencia + estado + evidencias asociadas',
    'Alertas derivadas del motor de notificaciones',
  ];
}
