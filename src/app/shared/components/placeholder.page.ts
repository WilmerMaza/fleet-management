/**
 * Página placeholder de módulo aún no implementado.
 *
 * Muestra título, descripción y lista de pendientes de planificación. Los
 * datos llegan por inputs de señal (`input()`), el patrón vigente del repo;
 * sin `@Input` clásico para mantener una sola forma de declarar entradas.
 */
import { Component, input } from '@angular/core';

@Component({
  selector: 'app-placeholder-page',
  template: `
    <div class="page-header">
      <div>
        <h1>{{ title() }}</h1>
        <p>{{ description() }}</p>
      </div>
    </div>
    <div class="card">
      <p>
        Módulo planificado para fases posteriores. El contrato backend está documentado en
        <code>docs/api-contracts/</code>.
      </p>
      <ul>
        @for (item of checklist(); track item) {
          <li>{{ item }}</li>
        }
      </ul>
    </div>
  `,
})
export class PlaceholderPage {
  readonly title = input.required<string>();
  readonly description = input.required<string>();
  readonly checklist = input<string[]>([]);
}
