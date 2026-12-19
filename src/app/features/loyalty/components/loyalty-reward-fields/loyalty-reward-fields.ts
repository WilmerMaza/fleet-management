/**
 * Campos de la recompensa: nombre y descripción.
 *
 * El modelo no tiene tipo ni vigencia de recompensa, así que no se piden.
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
import { LOYALTY_FIELD_LIMITS } from '../../constants/loyalty-form.constants';
import { LoyaltyRewardFormValue } from '../../utils/loyalty-program-form-payload';

export type LoyaltyRewardFormGroup = FormGroup<{
  rewardTitle: FormControl<string>;
  rewardDescription: FormControl<string>;
}>;

export function createLoyaltyRewardForm(
  fb: NonNullableFormBuilder,
  value: LoyaltyRewardFormValue,
): LoyaltyRewardFormGroup {
  return fb.group({
    rewardTitle: [
      value.rewardTitle,
      [Validators.required, Validators.maxLength(LOYALTY_FIELD_LIMITS.rewardTitle)],
    ],
    rewardDescription: [
      value.rewardDescription,
      Validators.maxLength(LOYALTY_FIELD_LIMITS.rewardDescription),
    ],
  });
}

@Component({
  selector: 'app-loyalty-reward-fields',
  imports: [ReactiveFormsModule, MatFormFieldModule, MatInputModule],
  template: `
    <div class="form-fields" [formGroup]="form()">
      <div class="form-field form-field--wide">
        <label class="fleet-field-label" for="loyalty-reward-title">
          Recompensa
          <span class="required-mark" aria-hidden="true"> *</span>
        </label>
        <mat-form-field appearance="outline" class="fleet-field" subscriptSizing="dynamic">
          <input
            matInput
            id="loyalty-reward-title"
            formControlName="rewardTitle"
            placeholder="Ej. Cambio de aceite gratis"
            autocomplete="off"
            required
            [maxlength]="limits.rewardTitle"
          />
          @if (form().controls.rewardTitle.hasError('required')) {
            <mat-error>Escribe qué recibe el cliente.</mat-error>
          } @else {
            <mat-hint>Aparece en la tarjeta como premio.</mat-hint>
          }
        </mat-form-field>
      </div>

      <div class="form-field form-field--wide">
        <label class="fleet-field-label" for="loyalty-reward-desc">Detalle de la recompensa</label>
        <mat-form-field appearance="outline" class="fleet-field" subscriptSizing="dynamic">
          <textarea
            matInput
            id="loyalty-reward-desc"
            formControlName="rewardDescription"
            rows="3"
            [maxlength]="limits.rewardDescription"
          ></textarea>
          <mat-hint>Condiciones o aclaraciones (opcional).</mat-hint>
        </mat-form-field>
      </div>
    </div>
  `,
  styleUrl: '../loyalty-fields.scss',
})
export class LoyaltyRewardFieldsComponent {
  readonly form = input.required<LoyaltyRewardFormGroup>();
  readonly limits = LOYALTY_FIELD_LIMITS;
}
