/**
 * Select con búsqueda — estándar de formularios KONTI (Angular Material).
 *
 * Solo Material: `mat-form-field.fleet-field` + `matInput` + `mat-autocomplete`.
 * Sin flechas ni estilos propios del campo; tipas en el input y el panel filtra.
 * El CVA guarda el `value` de la opción (id/código), no el texto libre.
 * Selección: `mousedown.preventDefault` en opciones + flag anti-blur para que
 * filtrar y hacer clic no pierda la opción. Texto libre se descarta al blur.
 * Si el `FormControl` está inválido y tocado, pinta borde de error.
 *
 * Relacionados: styles.scss (`.fleet-field`, `.fleet-select-panel`).
 */
import {
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ControlValueAccessor, NgControl } from '@angular/forms';
import {
  MatAutocompleteModule,
  MatAutocompleteSelectedEvent,
} from '@angular/material/autocomplete';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';

export interface FleetSearchSelectOption {
  value: string;
  label: string;
}

let nextSearchSelectId = 0;

@Component({
  selector: 'fleet-search-select',
  imports: [MatAutocompleteModule, MatFormFieldModule, MatInputModule],
  templateUrl: './fleet-search-select.html',
  styleUrl: './fleet-search-select.scss',
})
export class FleetSearchSelectComponent implements ControlValueAccessor {
  /**
   * Sin `NG_VALUE_ACCESSOR` en providers: se asigna aquí para poder leer
   * validez/touched sin dependencia circular.
   */
  private readonly ngControl = inject(NgControl, { optional: true, self: true });
  private readonly destroyRef = inject(DestroyRef);

  readonly label = input<string | null>(null);
  /** Id del input (accesibilidad / tests); si falta, se genera uno estable. */
  readonly inputId = input<string | null>(null);
  readonly placeholder = input('Seleccione…');
  readonly searchPlaceholder = input('Buscar…');
  readonly required = input(false);
  readonly options = input<readonly FleetSearchSelectOption[]>([]);
  /** Texto bajo el campo cuando el control está inválido y tocado. */
  readonly errorMessage = input('Completa este campo.');

  private readonly generatedId = `fleet-search-select-${++nextSearchSelectId}`;
  readonly fieldId = computed(() => this.inputId()?.trim() || this.generatedId);
  readonly errorId = computed(() => `${this.fieldId()}-error`);
  readonly disabled = signal(false);
  readonly value = signal('');
  readonly filterText = signal('');
  /** Inválido + touched/dirty del FormControl (reactivo a markAllAsTouched). */
  readonly showError = signal(false);
  private readonly filtering = signal(false);
  /** Evita que el blur revierta el valor entre mousedown y optionSelected. */
  private selecting = false;

  private readonly inputEl = viewChild<ElementRef<HTMLInputElement>>('inputEl');

  private onChange: (value: string) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  readonly inputPlaceholder = computed(() => {
    const search = this.searchPlaceholder().trim();
    return search || this.placeholder();
  });

  readonly filteredOptions = computed(() => {
    const opts = this.options();
    if (!this.filtering()) {
      return opts;
    }
    const q = this.filterText().trim().toLocaleLowerCase('es');
    if (!q) {
      return opts;
    }
    return opts.filter(
      (opt) =>
        opt.label.toLocaleLowerCase('es').includes(q) ||
        opt.value.toLocaleLowerCase('es').includes(q),
    );
  });

  readonly displayOption = (opt: FleetSearchSelectOption | string | null): string => {
    if (opt == null || opt === '') {
      return '';
    }
    if (typeof opt === 'string') {
      return this.labelFor(opt);
    }
    return opt.label;
  };

  constructor() {
    const ngControl = this.ngControl;
    if (ngControl) {
      ngControl.valueAccessor = this;
    }
    effect(() => {
      const opts = this.options();
      const current = this.value();
      if (!current || this.filtering()) {
        return;
      }
      const match = opts.find((opt) => opt.value === current);
      if (match) {
        this.syncInput(match.label);
      }
    });
    queueMicrotask(() => this.bindErrorState());
  }

  private bindErrorState(): void {
    const control = this.ngControl?.control;
    if (!control) {
      return;
    }
    const sync = (): void => {
      this.showError.set(control.invalid && (control.touched || control.dirty));
    };
    sync();
    control.events.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => sync());
  }

  writeValue(value: string | null): void {
    const next = value ?? '';
    this.value.set(next);
    this.filtering.set(false);
    const label = this.labelFor(next);
    this.filterText.set(label);
    queueMicrotask(() => this.syncInput(label));
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled.set(isDisabled);
  }

  onInput(event: Event): void {
    const text = (event.target as HTMLInputElement).value;
    this.filtering.set(true);
    this.filterText.set(text);
    if (!text.trim()) {
      this.commit('');
    }
  }

  onOptionSelected(event: MatAutocompleteSelectedEvent): void {
    const opt = event.option.value as FleetSearchSelectOption;
    this.selecting = true;
    this.filtering.set(false);
    this.syncInput(opt.label);
    this.commit(opt.value);
    // Más tarde que el blur (mismo turno de setTimeout) para no revertir.
    setTimeout(() => {
      this.selecting = false;
    });
  }

  onBlur(): void {
    this.onTouched();
    // Tras click en opción: blur puede ir antes que optionSelected.
    setTimeout(() => {
      if (!this.selecting) {
        this.reconcileAfterBlur();
      }
    });
  }

  private reconcileAfterBlur(): void {
    if (this.selecting) {
      return;
    }
    const text = (this.inputEl()?.nativeElement.value ?? this.filterText()).trim();
    if (!text) {
      this.filtering.set(false);
      this.commit('');
      this.syncInput('');
      return;
    }
    const exact = this.options().find(
      (opt) => opt.label.toLocaleLowerCase('es') === text.toLocaleLowerCase('es'),
    );
    if (exact) {
      this.filtering.set(false);
      this.syncInput(exact.label);
      this.commit(exact.value);
      return;
    }
    this.filtering.set(false);
    this.syncInput(this.labelFor(this.value()));
  }

  private syncInput(text: string): void {
    this.filterText.set(text);
    const el = this.inputEl()?.nativeElement;
    if (el && el.value !== text) {
      el.value = text;
    }
  }

  private commit(next: string): void {
    if (this.value() === next) {
      return;
    }
    this.value.set(next);
    this.onChange(next);
  }

  private labelFor(value: string | null | undefined): string {
    if (!value) {
      return '';
    }
    return this.options().find((opt) => opt.value === value)?.label ?? value;
  }
}
