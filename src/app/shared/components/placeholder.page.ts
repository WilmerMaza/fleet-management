import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-placeholder-page',
  template: `
    <div class="page-header">
      <div>
        <h1>{{ title }}</h1>
        <p>{{ description }}</p>
      </div>
    </div>
    <div class="card">
      <p>
        Módulo planificado para fases posteriores. El contrato backend está documentado en
        <code>docs/api-contracts/</code>.
      </p>
      <ul>
        @for (item of checklist; track item) {
          <li>{{ item }}</li>
        }
      </ul>
    </div>
  `,
})
export class PlaceholderPage {
  @Input({ required: true }) title!: string;
  @Input({ required: true }) description!: string;
  @Input() checklist: string[] = [];
}
