/**
 * Alta de un programa de fidelización (reglas + recompensa).
 *
 * El diseño de la tarjeta se edita después, en la pestaña Diseño del
 * detalle: allí hay vista previa real y publicación explícita. El API crea
 * el borrador del diseño con los colores de la marca del negocio, así que
 * el programa nunca nace con la identidad de otro tenant.
 *
 * Relacionados: loyalty-program-detail.page.ts, utils/loyalty-program-form-payload.ts.
 */
import {
  Component,
  DestroyRef,
  ElementRef,
  HostListener,
  Injector,
  OnInit,
  afterNextRender,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Router } from '@angular/router';
import { Observable } from 'rxjs';
import { finalize, map, shareReplay } from 'rxjs/operators';
import { AuthService } from '../../core/auth/auth.service';
import { UnsavedChangesAware } from '../../core/guards/unsaved-changes.guard';
import { APP_ROUTES, loyaltyProgramDetailPath } from '../../core/navigation/routes';
import { LOYALTY_REPOSITORY } from '../../data-access/tokens/repositories.tokens';
import { FleetDialogService } from '../../shared/dialogs/fleet-dialog.service';
import { FleetPageHeaderComponent } from '../../shared/page-header/fleet-page-header';
import {
  LoyaltyRewardFieldsComponent,
  createLoyaltyRewardForm,
} from './components/loyalty-reward-fields/loyalty-reward-fields';
import {
  LoyaltyRulesFieldsComponent,
  createLoyaltyRulesForm,
} from './components/loyalty-rules-fields/loyalty-rules-fields';
import { LOYALTY_PAGE_COPY } from './constants/loyalty-form.constants';
import {
  LoyaltyProgramFormValue,
  buildLoyaltyProgramFieldsPayload,
  hasLoyaltyProgramFormChanges,
  loyaltyProgramFormInitialValue,
} from './utils/loyalty-program-form-payload';

@Component({
  selector: 'app-loyalty-program-form-page',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatProgressSpinnerModule,
    FleetPageHeaderComponent,
    LoyaltyRulesFieldsComponent,
    LoyaltyRewardFieldsComponent,
  ],
  templateUrl: './loyalty-program-form.page.html',
  styleUrl: './loyalty-program-form.page.scss',
})
export class LoyaltyProgramFormPage implements OnInit, UnsavedChangesAware {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  private readonly repo = inject(LOYALTY_REPOSITORY);
  private readonly dialogs = inject(FleetDialogService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly injector = inject(Injector);

  private readonly initialValue = loyaltyProgramFormInitialValue();
  private leaveAllowed = false;
  private leavePrompt$: Observable<boolean> | null = null;

  readonly copy = LOYALTY_PAGE_COPY;
  readonly saving = signal(false);
  readonly serverError = signal<string | null>(null);

  readonly rulesForm = createLoyaltyRulesForm(this.fb, this.initialValue);
  readonly rewardForm = createLoyaltyRewardForm(this.fb, this.initialValue);

  ngOnInit(): void {
    this.rulesForm.reset(this.initialValue);
    this.rewardForm.reset(this.initialValue);
  }

  @HostListener('window:beforeunload', ['$event'])
  onBeforeUnload(event: BeforeUnloadEvent): void {
    if (this.hasUnsavedChanges()) {
      event.preventDefault();
      event.returnValue = '';
    }
  }

  canLeave(): boolean | Observable<boolean> {
    if (this.leaveAllowed || !this.hasUnsavedChanges()) {
      return true;
    }
    if (!this.leavePrompt$) {
      this.leavePrompt$ = this.dialogs
        .confirm({
          title: this.copy.discard.title,
          message: this.copy.discard.message,
          confirmLabel: this.copy.discard.confirmLabel,
          cancelLabel: this.copy.discard.cancelLabel,
          tone: 'danger',
        })
        .pipe(
          map((ok) => !!ok),
          shareReplay(1),
        );
      this.leavePrompt$.subscribe({
        complete: () => {
          this.leavePrompt$ = null;
        },
      });
    }
    return this.leavePrompt$;
  }

  cancel(): void {
    void this.router.navigateByUrl(APP_ROUTES.loyalty);
  }

  submit(): void {
    if (this.saving()) {
      return;
    }
    this.rulesForm.markAllAsTouched();
    this.rewardForm.markAllAsTouched();
    if (this.rulesForm.invalid || this.rewardForm.invalid) {
      this.serverError.set('Revisa los campos marcados antes de crear el programa.');
      this.focusFirstInvalid();
      return;
    }
    const payload = buildLoyaltyProgramFieldsPayload(this.currentValue());
    this.saving.set(true);
    this.serverError.set(null);
    this.repo
      .createProgram(this.auth.businessId(), payload)
      .pipe(
        finalize(() => this.saving.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (program) => {
          this.leaveAllowed = true;
          this.dialogs
            .result({
              title: this.copy.successCreate,
              message: this.copy.successCreateMessage,
              confirmLabel: 'Personalizar tarjeta',
            })
            .subscribe(() => {
              void this.router.navigateByUrl(loyaltyProgramDetailPath(program.id, 'design'));
            });
        },
        error: (err: Error) => {
          this.serverError.set(err.message || 'No se pudo crear el programa.');
        },
      });
  }

  // En teléfono el botón queda muy por debajo de los campos; sin mover el foco
  // el error no se ve y el toque parece ignorado.
  private focusFirstInvalid(): void {
    afterNextRender(
      () => {
        const hostEl = this.host.nativeElement as HTMLElement;
        const invalid =
          (hostEl.querySelector(
            '.mat-mdc-form-field.ng-invalid input, .mat-mdc-form-field.ng-invalid textarea',
          ) as HTMLElement | null) ??
          (hostEl.querySelector(
            '.mat-mdc-form-field.ng-invalid .mat-mdc-select',
          ) as HTMLElement | null);
        invalid?.focus();
      },
      { injector: this.injector },
    );
  }

  private currentValue(): LoyaltyProgramFormValue {
    return { ...this.rulesForm.getRawValue(), ...this.rewardForm.getRawValue() };
  }

  private hasUnsavedChanges(): boolean {
    return hasLoyaltyProgramFormChanges(this.initialValue, this.currentValue());
  }
}
