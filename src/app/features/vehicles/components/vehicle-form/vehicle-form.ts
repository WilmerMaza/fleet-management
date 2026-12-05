/**
 * Formulario reutilizable de alta y edición de vehículos.
 *
 * Presentacional: no llama al repositorio ni navega. Recibe el vehículo (o
 * `null` en el alta), los clientes del select, el estado de guardado y el
 * error del servidor, y emite `submitted` con el payload recortado o
 * `cancelled`. Alta y edición usan la misma plantilla.
 *
 * Validación: `markAllAsTouched` + errores por campo (borde rojo / `mat-error`);
 * el alert superior solo muestra errores de servidor.
 *
 * Estándar de campos KONTI (Angular Material):
 * - Texto / número: `mat-form-field.fleet-field` + `matInput`
 * - Select: `mat-form-field` + `mat-select`
 * - Select con búsqueda: `fleet-search-select` (autocomplete typeahead)
 * - Placa: `matInput` + directiva `fleetPlate` (máscara ABC-123)
 * - Kilometraje: `matInput` + directiva `fleetInteger` (miles es-CO)
 *
 * Relacionados: vehicle-form.page.ts, constants/vehicle-form.constants.ts,
 * utils/vehicle-form-payload.ts, shared/forms/fleet-search-select.ts.
 */
import {
  afterNextRender,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  input,
  OnInit,
  output,
  signal,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { Customer, customerDisplayName, Vehicle } from '../../../../data-access/models';
import { FleetIntegerDirective } from '../../../../shared/forms/fleet-integer.directive';
import { vehiclePlateValidator } from '../../../../shared/forms/fleet-plate';
import { FleetPlateDirective } from '../../../../shared/forms/fleet-plate.directive';
import {
  FleetSearchSelectComponent,
  FleetSearchSelectOption,
} from '../../../../shared/forms/fleet-search-select';
import {
  VEHICLE_BRANDS,
  VEHICLE_FIELD_REQUIRED_ERRORS,
  VEHICLE_FORM_DEFAULTS,
  VEHICLE_FORM_FIELDS,
  VEHICLE_FORM_SECTIONS,
  VEHICLE_FUEL_TYPES,
  VEHICLE_PLATE_ERROR,
  VehicleFormField,
  VehicleFormFieldName,
  VehicleFormSectionId,
} from '../../constants/vehicle-form.constants';
import {
  buildVehicleFieldsPayload,
  hasVehicleFormChanges,
  VehicleFormSubmit,
  VehicleFormValue,
  vehicleFormInitialValue,
} from '../../utils/vehicle-form-payload';

@Component({
  selector: 'app-vehicle-form',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressSpinnerModule,
    MatSelectModule,
    FleetSearchSelectComponent,
    FleetPlateDirective,
    FleetIntegerDirective,
  ],
  templateUrl: './vehicle-form.html',
  styleUrl: './vehicle-form.scss',
})
export class VehicleFormComponent implements OnInit {
  private readonly host = inject(ElementRef);
  private readonly injector = inject(Injector);
  private readonly initial = signal<VehicleFormValue>(vehicleFormInitialValue(null));

  /** Vehículo a editar; `null` = alta. */
  readonly vehicle = input<Vehicle | null>(null);
  /** Cliente precargado en el alta (p. ej. desde la ficha del cliente). */
  readonly presetCustomerId = input<string | null>(null);
  readonly customers = input<readonly Customer[]>([]);
  readonly saving = input(false);
  readonly serverError = input<string | null>(null);
  readonly submitLabel = input.required<string>();

  readonly submitted = output<VehicleFormSubmit>();
  readonly cancelled = output<void>();

  readonly sections = VEHICLE_FORM_SECTIONS;
  readonly customerName = customerDisplayName;
  readonly fieldRequiredErrors = VEHICLE_FIELD_REQUIRED_ERRORS;

  readonly form = inject(FormBuilder).nonNullable.group({
    customerId: ['', Validators.required],
    plate: ['', [Validators.required, vehiclePlateValidator()]],
    brand: ['', Validators.required],
    line: ['', Validators.required],
    year: [VEHICLE_FORM_DEFAULTS.year as number],
    color: [''],
    fuelType: [VEHICLE_FORM_DEFAULTS.fuelType as string],
    currentMileage: [VEHICLE_FORM_DEFAULTS.currentMileage as number, Validators.required],
  });

  /** Opciones de marca para `fleet-search-select` (+ valor actual si no está). */
  readonly brandSelectOptions = computed<FleetSearchSelectOption[]>(() => {
    const current = this.vehicle()?.brand?.trim() || '';
    const brands =
      current && !VEHICLE_BRANDS.includes(current)
        ? [...VEHICLE_BRANDS, current].sort((a, b) => a.localeCompare(b, 'es'))
        : VEHICLE_BRANDS;
    return brands.map((brand) => ({ value: brand, label: brand }));
  });

  /** Clientes → opciones del select Material. */
  readonly customerSelectOptions = computed<FleetSearchSelectOption[]>(() =>
    this.customers().map((customer) => ({
      value: customer.id,
      label: customerDisplayName(customer),
    })),
  );

  /** Combustibles canónicos (+ valor actual si no está catalogado). */
  readonly fuelSelectOptions = computed<FleetSearchSelectOption[]>(() => {
    const current = this.vehicle()?.fuelType?.trim() || '';
    if (current && !VEHICLE_FUEL_TYPES.some((f) => f.value === current)) {
      return [...VEHICLE_FUEL_TYPES, { value: current, label: current }];
    }
    return [...VEHICLE_FUEL_TYPES];
  });

  ngOnInit(): void {
    const initial = vehicleFormInitialValue(this.vehicle(), this.presetCustomerId());
    this.initial.set(initial);
    this.form.reset(initial);
  }

  fieldsOf(sectionId: VehicleFormSectionId): readonly VehicleFormField[] {
    return VEHICLE_FORM_FIELDS.filter((field) => field.section === sectionId);
  }

  sectionTitleId(id: VehicleFormSectionId): string {
    return `vehicle-section-${id}`;
  }

  showError(name: VehicleFormFieldName): boolean {
    const control = this.form.controls[name];
    return control.invalid && control.touched;
  }

  errorText(name: VehicleFormFieldName): string {
    const errors = this.form.controls[name].errors;
    if (!errors) {
      return '';
    }
    if (errors['required']) {
      return VEHICLE_FIELD_REQUIRED_ERRORS[name] ?? '';
    }
    if (errors['vehiclePlate']) {
      return VEHICLE_PLATE_ERROR;
    }
    return '';
  }

  hasChanges(): boolean {
    return hasVehicleFormChanges(this.initial(), this.form.getRawValue());
  }

  submit(): void {
    if (this.saving()) {
      return;
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.focusFirstInvalid();
      return;
    }
    const value = this.form.getRawValue();
    this.submitted.emit({
      fields: buildVehicleFieldsPayload(value),
      changed: hasVehicleFormChanges(this.initial(), value),
    });
  }

  cancel(): void {
    if (!this.saving()) {
      this.cancelled.emit();
    }
  }

  private focusFirstInvalid(): void {
    afterNextRender(
      () => {
        const hostEl = this.host.nativeElement as HTMLElement;
        const invalid =
          (hostEl.querySelector('fleet-search-select.ng-invalid input') as HTMLElement | null) ??
          (hostEl.querySelector('.mat-mdc-form-field.ng-invalid input') as HTMLElement | null) ??
          (hostEl.querySelector(
            '.mat-mdc-form-field.ng-invalid .mat-mdc-select',
          ) as HTMLElement | null) ??
          (hostEl.querySelector('input.ng-invalid') as HTMLElement | null) ??
          (hostEl.querySelector('mat-select.ng-invalid') as HTMLElement | null);
        invalid?.focus();
      },
      { injector: this.injector },
    );
  }
}
