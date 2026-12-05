/**
 * Formulario presentacional de alta y edición de flota.
 *
 * Controles Material (`.fleet-field` / `fleet-search-select`). No llama al
 * repositorio. El cliente es de solo lectura en edición. `hasChanges` alimenta
 * el guard de salida.
 *
 * Relacionados: fleet-form.page.ts, utils/fleet-form-payload.ts.
 */
import { Component, computed, inject, input, OnInit, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Customer, customerDisplayName, Fleet } from '../../../../data-access/models';
import {
  FleetSearchSelectComponent,
  FleetSearchSelectOption,
} from '../../../../shared/forms/fleet-search-select';
import { FLEET_FORM_INVALID_MESSAGE } from '../../constants/fleet-form.constants';
import {
  buildFleetFieldsPayload,
  FleetFormSubmit,
  FleetFormValue,
  fleetFormInitialValue,
  hasFleetFormChanges,
} from '../../utils/fleet-form-payload';

@Component({
  selector: 'app-fleet-form',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressSpinnerModule,
    FleetSearchSelectComponent,
  ],
  templateUrl: './fleet-form.html',
  styleUrl: './fleet-form.scss',
})
export class FleetFormComponent implements OnInit {
  private readonly clientError = signal<string | null>(null);
  private readonly initial = signal<FleetFormValue>(fleetFormInitialValue(null));

  readonly fleet = input<Fleet | null>(null);
  readonly companies = input<readonly Customer[]>([]);
  readonly saving = input(false);
  readonly serverError = input<string | null>(null);
  readonly submitLabel = input.required<string>();

  readonly submitted = output<FleetFormSubmit>();
  readonly cancelled = output<void>();

  readonly editing = computed(() => this.fleet() !== null);
  readonly alertMessage = computed(() => this.clientError() ?? this.serverError());
  readonly companySelectOptions = computed<FleetSearchSelectOption[]>(() =>
    this.companies().map((company) => ({
      value: company.id,
      label: customerDisplayName(company),
    })),
  );
  readonly selectedCompanyName = computed(() => {
    const fleet = this.fleet();
    if (!fleet) {
      return '';
    }
    return (
      fleet.customerName ??
      this.companies().find((c) => c.id === fleet.customerId)?.legalName ??
      fleet.customerId
    );
  });

  readonly form = inject(FormBuilder).nonNullable.group({
    customerId: ['', Validators.required],
    name: ['', Validators.required],
    description: [''],
  });

  ngOnInit(): void {
    const initial = fleetFormInitialValue(this.fleet());
    this.initial.set(initial);
    this.form.reset(initial);
    if (this.fleet()) {
      this.form.controls.customerId.disable();
    }
  }

  hasChanges(): boolean {
    return hasFleetFormChanges(this.initial(), this.currentValue());
  }

  submit(): void {
    if (this.saving()) {
      return;
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.clientError.set(FLEET_FORM_INVALID_MESSAGE);
      return;
    }
    this.clientError.set(null);
    const value = this.currentValue();
    this.submitted.emit({
      fields: buildFleetFieldsPayload(value),
      changed: hasFleetFormChanges(this.initial(), value),
    });
  }

  cancel(): void {
    if (!this.saving()) {
      this.cancelled.emit();
    }
  }

  private currentValue(): FleetFormValue {
    const raw = this.form.getRawValue();
    return {
      customerId: raw.customerId,
      name: raw.name,
      description: raw.description,
    };
  }
}
