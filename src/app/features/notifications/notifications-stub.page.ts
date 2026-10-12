import { Component } from '@angular/core';
import { PhaseStubComponent } from '../../shared/components/phase-stub.component';

@Component({
  selector: 'app-notifications-stub',
  imports: [PhaseStubComponent],
  template: `
    <app-phase-stub
      title="Notificaciones"
      description="Fase 12 · MVP 2 — motor central de eventos y canales."
      contractDoc="docs/api-contracts/12-notifications.md"
      [checklist]="items"
    />
  `,
})
export class NotificationsStubPage {
  readonly items = [
    'Canal inicial: IN_APP',
    'Eventos: mantenimiento próximo/vencido, stock bajo, orden completada',
    'Backend: cola de eventos + workers por canal',
  ];
}
