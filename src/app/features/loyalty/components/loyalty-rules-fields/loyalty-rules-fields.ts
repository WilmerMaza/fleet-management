/**
 * Campos de reglas de un programa: nombre, descripción, visitas y ciclo.
 *
 * Presentacional: recibe el `FormGroup` del dueño (alta o pestaña Reglas) y
 * muestra los errores en línea con texto, no solo con borde rojo. Las
 * visitas usan `fleetInteger`: el control guarda `number | null`.
 */
import { Component, input } from '@angular/core';
import {
  FormControl,
  FormGroup,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { FleetIntegerDirective } from '../../../../shared/forms/fleet-integer.directive';
import { LOYALTY_FIELD_LIMITS } from '../../constants/loyalty-form.constants';
import { LoyaltyRulesFormValue } from '../../utils/loyalty-program-form-payload';

export type LoyaltyRulesFormGroup = FormGroup<{
  name: FormControl<string>;
  description: FormControl<string>;
  visitsRequired: FormControl<number | null>;
  repeatable: FormControl<boolean>;
}>;

export function createLoyaltyRulesForm(
  fb: NonNullableFormBuilder,
  value: LoyaltyRulesFormValue,
): LoyaltyRulesFormGroup {
  return fb.group({
    name: [value.name, [Validators.required, Validators.maxLength(LOYALTY_FIELD_LIMITS.name)]],
    description: [value.description, Validators.maxLength(LOYALTY_FIELD_LIMITS.description)],
    visitsRequired: fb.control<number | null>(value.visitsRequired, [
      Validators.required,
      Validators.min(LOYALTY_FIELD_LIMITS.minVisits),
    ]),
    repeatable: [value.repeatable],
  });
}

@Component({
  selector: 'app-loyalty-rules-fields',
  imports: [
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    FleetIntegerDirective,
  ],
  templateUrl: './loyalty-rules-fields.html',
  styleUrl: '../loyalty-fields.scss',
})
export class LoyaltyRulesFieldsComponent {
  readonly form = input.required<LoyaltyRulesFormGroup>();
  /** Hay tarjetas emitidas: cambiar las visitas afecta su progreso visible. */
  readonly hasIssuedCards = input(false);
  readonly limits = LOYALTY_FIELD_LIMITS;
}
