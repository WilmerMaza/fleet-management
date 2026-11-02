/**
 * Layout de formulario denso Fleet (contenedor + acciones).
 *
 * Los controles proyectados usan la especificación única global (40 px, borde
 * ≥ 3:1, anillo de foco) y las acciones del slot `[fleetActions]` son `.btn`.
 * Dos columnas solo desde 1024 px (D5).
 */
import { Component, input } from '@angular/core';

@Component({
  selector: 'fleet-form-layout',
  templateUrl: './fleet-form-layout.html',
  styleUrl: './fleet-form-layout.scss',
})
export class FleetFormLayoutComponent {
  readonly title = input<string | null>(null);
  readonly description = input<string | null>(null);
  readonly columns = input<1 | 2>(2);
}
