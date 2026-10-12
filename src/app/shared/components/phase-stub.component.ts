import { Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-phase-stub',
  imports: [RouterLink],
  template: `
    <div class="page-header">
      <div>
        <h1>{{ title }}</h1>
        <p>{{ description }}</p>
      </div>
      <a class="btn ghost" routerLink="/app/plan">Ver en el plan</a>
    </div>
    <div class="card">
      <p>
        Módulo planificado. El contrato backend está documentado en
        <code>{{ contractDoc }}</code>.
      </p>
      <ul>
        @for (item of checklist; track item) {
          <li>{{ item }}</li>
        }
      </ul>
    </div>
  `,
})
export class PhaseStubComponent {
  @Input({ required: true }) title!: string;
  @Input({ required: true }) description!: string;
  @Input() contractDoc = 'docs/api-contracts/';
  @Input() checklist: string[] = [];
}
