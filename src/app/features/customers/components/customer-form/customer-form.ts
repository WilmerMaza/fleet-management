/**
 * Formulario reutilizable de alta y edición de clientes.
 *
 * Presentacional: no llama al repositorio ni navega. Recibe el cliente (o
 * `null` en el alta), el estado de guardado y el error del servidor, y emite
 * `submitted` con el payload ya recortado o `cancelled`. Así lo usan la página
 * de alta y la de edición sin duplicar campos, validaciones ni estilos.
 *
 * Conserva la lógica del diálogo anterior: campos por tipo (DC-6/DC-7),
 * correo con formato (DC-8), tipo editable solo en el alta (DC-9), foco al
 * primer inválido al enviar y bloqueo de doble envío mientras `saving`. Los
 * campos se agrupan en dos secciones (Identificación y Contacto).
 *
 * `hasChanges` compara los valores recortados con los iniciales: lo usa la
 * página para el guard de salida, el aviso de recarga y para no llamar a
 * `update` si nada cambió. El cliente se lee una sola vez en `ngOnInit`.
 *
 * Controles Material (`mat-form-field.fleet-field` + `matInput` / `mat-select`)
 * alineados al patrón de Vehículos y a `formularios-fleet.mdc`. Tipo de
 * documento: catálogo cerrado (`PERSON_DOCUMENT_TYPES`).
 *
 * Relacionados: customer-form.page.ts, constants/customer-form.constants.ts,
 * utils/customer-form-payload.ts, shared/forms/document-types.ts.
 */
import {
  afterNextRender,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  OnInit,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { map } from 'rxjs/operators';
import { Customer, CustomerType } from '../../../../data-access/models';
import { PERSON_DOCUMENT_TYPES } from '../../../../shared/forms/document-types';
import {
  CUSTOMER_EMAIL_ERROR,
  CUSTOMER_FIELD_REQUIRED_ERRORS,
  CUSTOMER_FORM_FIELDS,
  CUSTOMER_FORM_SECTIONS,
  CUSTOMER_TYPE_OPTIONS,
  CustomerFormField,
  CustomerFormFieldName,
  CustomerFormSectionId,
} from '../../constants/customer-form.constants';
import { customerTypeLabel } from '../../utils/customer-format';
import {
  buildCustomerFieldsPayload,
  customerFormInitialValue,
  CustomerFormRawValue,
  CustomerFormSubmit,
  hasCustomerFormChanges,
  optionalEmail,
  trimmedRequired,
} from '../../utils/customer-form-payload';

@Component({
  selector: 'app-customer-form',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatIconModule,
    MatProgressSpinnerModule,
  ],
  templateUrl: './customer-form.html',
  styleUrl: './customer-form.scss',
})
export class CustomerFormComponent implements OnInit {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  private readonly alert = viewChild<ElementRef<HTMLElement>>('serverAlert');

  /** Cliente a editar; `null` = alta. */
  readonly customer = input<Customer | null>(null);
  readonly saving = input(false);
  readonly serverError = input<string | null>(null);
  readonly submitLabel = input.required<string>();

  readonly submitted = output<CustomerFormSubmit>();
  readonly cancelled = output<void>();

  readonly sections = CUSTOMER_FORM_SECTIONS;
  readonly typeOptions = CUSTOMER_TYPE_OPTIONS;
  readonly documentTypeOptions = PERSON_DOCUMENT_TYPES;
  readonly editing = computed(() => this.customer() !== null);

  readonly form = inject(FormBuilder).nonNullable.group({
    type: ['PERSON' as CustomerType],
    firstName: [''],
    lastName: [''],
    documentType: [''],
    documentNumber: [''],
    legalName: [''],
    tradeName: [''],
    nit: [''],
    contactName: [''],
    phone: [''],
    email: ['', optionalEmail],
    address: [''],
  });

  private readonly initial = signal<CustomerFormRawValue>(customerFormInitialValue(null));
  private readonly value = toSignal(
    this.form.valueChanges.pipe(map(() => this.form.getRawValue() as CustomerFormRawValue)),
    { initialValue: this.form.getRawValue() as CustomerFormRawValue },
  );

  readonly type = toSignal(this.form.controls.type.valueChanges, {
    initialValue: this.form.controls.type.value,
  });
  readonly typeLabel = computed(() => customerTypeLabel({ type: this.type() }));
  readonly fieldsBySection = computed(() => {
    const fields = CUSTOMER_FORM_FIELDS[this.type()];
    const grouped = {} as Record<CustomerFormSectionId, CustomerFormField[]>;
    for (const section of this.sections) {
      grouped[section.id] = fields.filter((field) => field.section === section.id);
    }
    return grouped;
  });
  readonly hasChanges = computed(() => hasCustomerFormChanges(this.initial(), this.value()));

  constructor() {
    this.form.controls.type.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((type) => this.applyTypeValidators(type));

    // La alerta aparece arriba del formulario: en móvil puede quedar fuera de la vista.
    effect(() => {
      this.alert()?.nativeElement.scrollIntoView?.({ block: 'nearest' });
    });
  }

  ngOnInit(): void {
    const initial = customerFormInitialValue(this.customer());
    this.initial.set(initial);
    this.form.reset(initial);
    this.applyTypeValidators(initial.type);
  }

  fieldId(name: CustomerFormFieldName): string {
    return `cf-${name}`;
  }

  sectionTitleId(id: CustomerFormSectionId): string {
    return `cf-section-${id}`;
  }

  showError(name: CustomerFormFieldName): boolean {
    const control = this.form.controls[name];
    return control.invalid && control.touched;
  }

  errorText(name: CustomerFormFieldName): string {
    const errors = this.form.controls[name].errors;
    if (errors?.['required']) {
      return CUSTOMER_FIELD_REQUIRED_ERRORS[name] ?? '';
    }
    return errors?.['email'] ? CUSTOMER_EMAIL_ERROR : '';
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
    const raw = this.form.getRawValue() as CustomerFormRawValue;
    this.submitted.emit({
      type: raw.type,
      fields: buildCustomerFieldsPayload(raw.type, raw),
      changed: this.hasChanges(),
    });
  }

  cancel(): void {
    if (!this.saving()) {
      this.cancelled.emit();
    }
  }

  private applyTypeValidators(type: CustomerType): void {
    const required = new Set(
      CUSTOMER_FORM_FIELDS[type].filter((field) => field.required).map((field) => field.name),
    );
    for (const name of Object.keys(CUSTOMER_FIELD_REQUIRED_ERRORS) as CustomerFormFieldName[]) {
      const control = this.form.controls[name];
      control.setValidators(required.has(name) ? trimmedRequired : null);
      control.updateValueAndValidity({ emitEvent: false });
    }
  }

  private focusFirstInvalid(): void {
    afterNextRender(
      () => {
        const hostEl = this.host.nativeElement;
        const invalid =
          hostEl.querySelector<HTMLElement>('.mat-mdc-form-field.ng-invalid input') ??
          hostEl.querySelector<HTMLElement>('.mat-mdc-form-field.ng-invalid .mat-mdc-select') ??
          hostEl.querySelector<HTMLElement>('input.ng-invalid') ??
          hostEl.querySelector<HTMLElement>('mat-select.ng-invalid');
        invalid?.focus();
      },
      { injector: this.injector },
    );
  }
}
