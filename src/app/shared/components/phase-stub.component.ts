/**
 * Stub de fase para módulos planificados sin CRUD todavía.
 *
 * Presenta título, descripción, contrato de referencia y pendientes, con
 * enlace al plan. Las entradas son inputs de señal (`input()`), el patrón
 * vigente del repo; los consumidores pueden seguir usando atributos
 * estáticos (`title="…"`) o bindings (`[checklist]="items"`).
 */
import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-phase-stub',
  imports: [RouterLink],
  template: `
    <div class="page-header">
      <div>
        <h1>{{ title() }}</h1>
        <p>{{ description() }}</p>
      </div>
      <a class="btn ghost" routerLink="/app/plan">Ver en el plan</a>
    </div>
    <div class="card">
      <p>
        Módulo planificado. El contrato backend está documentado en
        <code>{{ contractDoc() }}</code
        >.
      </p>
      <ul>
        @for (item of checklist(); track item) {
          <li>{{ item }}</li>
        }
      </ul>
    </div>
  `,
})
export class PhaseStubComponent {
  readonly title = input.required<string>();
  readonly description = input.required<string>();
  readonly contractDoc = input('docs/api-contracts/');
  readonly checklist = input<string[]>([]);
}
