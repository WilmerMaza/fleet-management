/**
 * Breadcrumbs accesibles de KONTI.
 *
 * Presentacional: recibe el rastro ya resuelto (`BreadcrumbService.items`) y
 * lo pinta como `<nav aria-label>` con lista ordenada; el paso actual lleva
 * `aria-current="page"` y los separadores son decorativos. Con menos de 2
 * pasos no se renderiza.
 *
 * Por debajo de 640 px solo queda el paso padre como enlace de retroceso
 * ("‹ Clientes"), y solo si el rastro tiene más de un nivel bajo Inicio: en
 * una pantalla de primer nivel el título de la página ya orienta.
 *
 * Relacionados: core/navigation/breadcrumb.service.ts, layout/admin-shell.html.
 */
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { FleetBreadcrumb } from '../../core/navigation/breadcrumb.service';

@Component({
  selector: 'fleet-breadcrumbs',
  imports: [RouterLink, MatIconModule],
  templateUrl: './fleet-breadcrumbs.html',
  styleUrl: './fleet-breadcrumbs.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FleetBreadcrumbsComponent {
  readonly items = input<readonly FleetBreadcrumb[]>([]);

  /** Índice del paso padre (el que queda visible en móvil). */
  readonly parentIndex = computed(() => this.items().length - 2);
  /** Rastro de primer nivel (Inicio › Página): en móvil no se muestra. */
  readonly shallow = computed(() => this.items().length <= 2);
}
