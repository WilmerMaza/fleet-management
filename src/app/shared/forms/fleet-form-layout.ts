/**
 * Layout de formulario denso Fleet (contenedor + acciones).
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
