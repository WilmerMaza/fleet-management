/**
 * Formulario reutilizable de alta y edición de vehículos.
 *
 * Presentacional: no llama al repositorio ni navega. Recibe el vehículo (o
 * `null` en el alta), los clientes del select, el estado de guardado y el
 * error del servidor, y emite `submitted` con el payload recortado o
 * `cancelled`. Alta y edición usan la misma plantilla.
 *
 * `hasChanges` compara con los valores iniciales: lo usa la página para el
 * guard de salida y para no llamar a `update` si nada cambió. El vehículo se
 * lee una sola vez en `ngOnInit`.
 *
 * Relacionados: vehicle-form.page.ts, constants/vehicle-form.constants.ts,
 * utils/vehicle-form-payload.ts.
 */
import { Component, computed, inject, input, OnInit, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Customer, customerDisplayName, Vehicle } from '../../../../data-access/models';
import {
  VEHICLE_FORM_DEFAULTS,
  VEHICLE_FORM_FIELDS,
  VEHICLE_FORM_INVALID_MESSAGE,
  VEHICLE_FORM_SECTIONS,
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
  imports: [ReactiveFormsModule, MatButtonModule, MatProgressSpinnerModule],
  templateUrl: './vehicle-form.html',
  styleUrl: './vehicle-form.scss',
})
export class VehicleFormComponent implements OnInit {
  private readonly clientError = signal<string | null>(null);
  private readonly initial = signal<VehicleFormValue>(vehicleFormInitialValue(null));

  /** Vehículo a editar; `null` = alta. */
  readonly vehicle = input<Vehicle | null>(null);
  readonly customers = input<readonly Customer[]>([]);
  readonly saving = input(false);
  readonly serverError = input<string | null>(null);
  readonly submitLabel = input.required<string>();

  readonly submitted = output<VehicleFormSubmit>();
  readonly cancelled = output<void>();

  readonly sections = VEHICLE_FORM_SECTIONS;
  readonly customerName = customerDisplayName;
  readonly alertMessage = computed(() => this.clientError() ?? this.serverError());

  readonly form = inject(FormBuilder).nonNullable.group({
    customerId: ['', Validators.required],
    plate: ['', Validators.required],
    brand: ['', Validators.required],
    line: ['', Validators.required],
    year: [VEHICLE_FORM_DEFAULTS.year as number],
    color: [''],
    fuelType: [VEHICLE_FORM_DEFAULTS.fuelType as string],
    currentMileage: [VEHICLE_FORM_DEFAULTS.currentMileage as number, Validators.required],
  });

  ngOnInit(): void {
    const initial = vehicleFormInitialValue(this.vehicle());
    this.initial.set(initial);
    this.form.reset(initial);
  }

  fieldsOf(sectionId: VehicleFormSectionId) {
    return VEHICLE_FORM_FIELDS.filter((field) => field.section === sectionId);
  }

  sectionTitleId(id: VehicleFormSectionId): string {
    return `vehicle-section-${id}`;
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
      this.clientError.set(VEHICLE_FORM_INVALID_MESSAGE);
      return;
    }
    this.clientError.set(null);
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
}
