/**
 * Pestañas Reglas y Recompensa del detalle de programa.
 *
 * Un componente para ambas (`section`): cada una edita y guarda solo sus
 * campos con PATCH (`build*Payload`), así guardar la recompensa no reenvía
 * las visitas. Las validaciones son las mismas que en el alta.
 *
 * Cómo se acumula (una visita por registro en cabina, escaneando el QR o
 * escribiendo la cédula) es
 * lógica existente y se describe, no se edita.
 */
import {
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { finalize, map } from 'rxjs';
import { AuthService } from '../../../../core/auth/auth.service';
import { LOYALTY_REPOSITORY } from '../../../../data-access/tokens/repositories.tokens';
import { FleetDialogService } from '../../../../shared/dialogs/fleet-dialog.service';
import { LoyaltyProgramDetailStore } from '../../services/loyalty-program-detail.store';
import {
  buildLoyaltyRewardPayload,
  buildLoyaltyRulesPayload,
  hasLoyaltyRewardChanges,
  hasLoyaltyRulesChanges,
  loyaltyRewardFormInitialValue,
  loyaltyRulesFormInitialValue,
} from '../../utils/loyalty-program-form-payload';
import {
  LoyaltyRewardFieldsComponent,
  createLoyaltyRewardForm,
} from '../loyalty-reward-fields/loyalty-reward-fields';
import {
  LoyaltyRulesFieldsComponent,
  createLoyaltyRulesForm,
} from '../loyalty-rules-fields/loyalty-rules-fields';

@Component({
  selector: 'app-loyalty-program-rules',
  imports: [
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    LoyaltyRulesFieldsComponent,
    LoyaltyRewardFieldsComponent,
  ],
  templateUrl: './loyalty-program-rules.html',
  styleUrl: './loyalty-program-rules.scss',
})
export class LoyaltyProgramRulesComponent {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly auth = inject(AuthService);
  private readonly repo = inject(LOYALTY_REPOSITORY);
  private readonly dialogs = inject(FleetDialogService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly store = inject(LoyaltyProgramDetailStore);

  readonly section = input.required<'rules' | 'reward'>();
  readonly canWrite = input(true);

  private rulesBaseline = loyaltyRulesFormInitialValue(this.store.program());
  private rewardBaseline = loyaltyRewardFormInitialValue(this.store.program());
  readonly rulesForm = createLoyaltyRulesForm(this.fb, this.rulesBaseline);
  readonly rewardForm = createLoyaltyRewardForm(this.fb, this.rewardBaseline);

  private readonly rulesValue = toSignal(
    this.rulesForm.valueChanges.pipe(map(() => this.rulesForm.getRawValue())),
    { initialValue: this.rulesForm.getRawValue() },
  );
  private readonly rewardValue = toSignal(
    this.rewardForm.valueChanges.pipe(map(() => this.rewardForm.getRawValue())),
    { initialValue: this.rewardForm.getRawValue() },
  );
  private readonly savedTick = signal(0);

  readonly dirty = computed(() => {
    this.savedTick();
    return this.section() === 'rules'
      ? hasLoyaltyRulesChanges(this.rulesBaseline, this.rulesValue())
      : hasLoyaltyRewardChanges(this.rewardBaseline, this.rewardValue());
  });
  readonly hasIssuedCards = computed(() => (this.store.publication()?.activeCards ?? 0) > 0);

  readonly saving = signal(false);
  readonly serverError = signal<string | null>(null);

  constructor() {
    effect(() => {
      const disabled = !this.canWrite();
      untracked(() => {
        for (const form of [this.rulesForm, this.rewardForm]) {
          if (disabled) {
            form.disable();
          } else {
            form.enable();
          }
        }
      });
    });
  }

  hasUnsavedChanges(): boolean {
    return this.dirty();
  }

  discard(): void {
    if (this.section() === 'rules') {
      this.rulesForm.reset(this.rulesBaseline);
    } else {
      this.rewardForm.reset(this.rewardBaseline);
    }
    this.serverError.set(null);
  }

  save(): void {
    const program = this.store.program();
    if (!program || this.saving()) {
      return;
    }
    const rules = this.section() === 'rules';
    const form = rules ? this.rulesForm : this.rewardForm;
    form.markAllAsTouched();
    if (form.invalid) {
      this.serverError.set('Revisa los campos marcados.');
      return;
    }
    const rulesValue = this.rulesForm.getRawValue();
    const rewardValue = this.rewardForm.getRawValue();
    const payload = rules
      ? buildLoyaltyRulesPayload(rulesValue)
      : buildLoyaltyRewardPayload(rewardValue);

    this.saving.set(true);
    this.serverError.set(null);
    this.repo
      .updateProgram(this.auth.businessId(), program.id, payload)
      .pipe(
        finalize(() => this.saving.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (updated) => {
          this.store.setProgram({
            ...updated,
            passDesign: updated.passDesign ?? program.passDesign,
          });
          if (rules) {
            this.rulesBaseline = rulesValue;
          } else {
            this.rewardBaseline = rewardValue;
          }
          this.savedTick.update((n) => n + 1);
          this.dialogs
            .result({
              title: rules ? 'Reglas guardadas' : 'Recompensa guardada',
              message: 'Los cambios del programa quedaron guardados.',
              confirmLabel: 'Entendido',
            })
            .subscribe();
        },
        error: (err: Error) => {
          this.serverError.set(err.message || 'No se pudieron guardar los cambios.');
        },
      });
  }
}
