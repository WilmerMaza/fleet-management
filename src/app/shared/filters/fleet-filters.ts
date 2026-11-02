/**
 * Barra de filtros densa Fleet.
 *
 * Búsqueda con `matInput` (icono `search` como prefijo) y desplegables con
 * `mat-select`/`mat-option` dentro de `mat-form-field appearance="outline"`
 * con la clase global `.fleet-field` (40 px, borde, foco y tipografía KONTI).
 * La etiqueta es visible y va encima del campo (sin floating label); el
 * select la referencia con `aria-labelledby` y el input con `for`.
 *
 * El componente es controlado: lo que se ve sale de `values` y cada cambio se
 * emite por `valuesChange`, de modo que la página decide (debounce, query) y
 * "Limpiar filtros" restablece todos los campos. "Limpiar filtros" es un
 * `mat-stroked-button` con icono (secundario: no compite con el CTA). La
 * barra va en una tarjeta alineada con el marco de la tabla.
 */
import { Component, ElementRef, inject, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectChange, MatSelectModule } from '@angular/material/select';
import { FleetFilterControl, FleetFilterValues } from './fleet-filters.models';

let nextFiltersId = 0;

@Component({
  selector: 'fleet-filters',
  imports: [
    FormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSelectModule,
  ],
  templateUrl: './fleet-filters.html',
  styleUrl: './fleet-filters.scss',
})
export class FleetFiltersComponent {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly controls = input.required<FleetFilterControl[]>();
  readonly values = input<FleetFilterValues>({});
  /** Resumen de resultados (p. ej. "24 clientes"), alineado al final de la barra. */
  readonly summary = input<string | null>(null);

  readonly valuesChange = output<FleetFilterValues>();
  readonly cleared = output<void>();

  /** Prefijo único por instancia para enlazar etiquetas y campos. */
  readonly idPrefix = `fleet-filters-${nextFiltersId++}`;

  fieldId(ctrl: FleetFilterControl): string {
    return `${this.idPrefix}-${ctrl.key}`;
  }

  labelId(ctrl: FleetFilterControl): string {
    return `${this.fieldId(ctrl)}-label`;
  }

  patch(key: string, value: string): void {
    this.valuesChange.emit({ ...this.values(), [key]: value });
  }

  onSelect(key: string, event: MatSelectChange): void {
    this.patch(key, (event.value as string | null) ?? '');
  }

  /**
   * "Limpiar filtros" desaparece al quedar todo vacío: el foco pasa al primer
   * campo para no caer en `body` (teclado y lector de pantalla).
   */
  clear(): void {
    const empty: FleetFilterValues = {};
    for (const c of this.controls()) {
      empty[c.key] = '';
    }
    this.valuesChange.emit(empty);
    this.cleared.emit();
    const first = this.controls()[0];
    if (first) {
      this.host.nativeElement
        .querySelector<HTMLElement>(`#${CSS.escape(this.fieldId(first))}`)
        ?.focus();
    }
  }

  hasActive(): boolean {
    return Object.values(this.values()).some((v) => !!v);
  }
}
