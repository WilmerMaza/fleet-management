/**
 * Barra de filtros densa Fleet.
 *
 * Controles nativos estilizados (identidad Fleet). Material no impone
 * floating labels ni outline stock en la barra de listados.
 */
import { Component, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { FleetFilterControl, FleetFilterValues } from './fleet-filters.models';

@Component({
  selector: 'fleet-filters',
  imports: [FormsModule],
  templateUrl: './fleet-filters.html',
  styleUrl: './fleet-filters.scss',
})
export class FleetFiltersComponent {
  readonly controls = input.required<FleetFilterControl[]>();
  readonly values = input<FleetFilterValues>({});

  readonly valuesChange = output<FleetFilterValues>();
  readonly cleared = output<void>();

  patch(key: string, value: string): void {
    this.valuesChange.emit({ ...this.values(), [key]: value });
  }

  clear(): void {
    const empty: FleetFilterValues = {};
    for (const c of this.controls()) {
      empty[c.key] = '';
    }
    this.valuesChange.emit(empty);
    this.cleared.emit();
  }

  hasActive(): boolean {
    return Object.values(this.values()).some((v) => !!v);
  }
}
