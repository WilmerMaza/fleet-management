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
 *
 * Bajo 640 px (`$bp-tablet`) la barra queda en la búsqueda + "Filtros (n)": los
 * selects se abren en una `MatBottomSheet` para no empujar los resultados
 * fuera de la primera pantalla. Los cambios se emiten al instante igual que en
 * escritorio; "Ver resultados" solo cierra la hoja.
 */
import { BreakpointObserver } from '@angular/cdk/layout';
import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  computed,
  ElementRef,
  inject,
  input,
  output,
  TemplateRef,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatBottomSheet, MatBottomSheetRef } from '@angular/material/bottom-sheet';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectChange, MatSelectModule } from '@angular/material/select';
import { map } from 'rxjs/operators';
import { FleetFilterControl, FleetFilterValues } from './fleet-filters.models';

let nextFiltersId = 0;

/** Alineado a `$bp-tablet` (640px), igual que `fleet-table`. */
const FLEET_FILTERS_MOBILE_QUERY = '(max-width: 639.98px)';

@Component({
  selector: 'fleet-filters',
  imports: [
    NgTemplateOutlet,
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
  private readonly bottomSheet = inject(MatBottomSheet);
  private readonly sheetTpl = viewChild.required<TemplateRef<unknown>>('sheet');
  private sheetRef: MatBottomSheetRef<unknown> | null = null;

  private readonly isMobile = toSignal(
    inject(BreakpointObserver)
      .observe(FLEET_FILTERS_MOBILE_QUERY)
      .pipe(map((state) => state.matches)),
    { initialValue: false },
  );

  readonly controls = input.required<FleetFilterControl[]>();
  readonly values = input<FleetFilterValues>({});
  /** Resumen de resultados (p. ej. "24 clientes"), alineado al final de la barra. */
  readonly summary = input<string | null>(null);

  readonly valuesChange = output<FleetFilterValues>();
  readonly cleared = output<void>();

  /** Prefijo único por instancia para enlazar etiquetas y campos. */
  readonly idPrefix = `fleet-filters-${nextFiltersId++}`;

  readonly selectControls = computed(() => this.controls().filter((c) => c.type !== 'text'));
  /** Mobile con selects: barra compacta + bottom sheet. */
  readonly compact = computed(() => this.isMobile() && this.selectControls().length > 0);
  readonly activeSelectCount = computed(() => {
    const values = this.values();
    return this.selectControls().filter((c) => !!values[c.key]).length;
  });
  readonly sheetTriggerLabel = computed(() => {
    const n = this.activeSelectCount();
    return n ? `Filtros, ${n} activo${n === 1 ? '' : 's'}` : 'Filtros';
  });

  openSheet(): void {
    this.sheetRef = this.bottomSheet.open(this.sheetTpl(), {
      panelClass: 'fleet-bottom-sheet',
      ariaLabel: 'Filtros',
    });
    this.sheetRef.afterDismissed().subscribe(() => (this.sheetRef = null));
  }

  closeSheet(): void {
    this.sheetRef?.dismiss();
  }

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
