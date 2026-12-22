/**
 * Pestaña Diseño: editor + vista previa + barra Guardar borrador / Publicar.
 *
 * "Guardar borrador" solo persiste el borrador (las tarjetas emitidas siguen
 * con la versión publicada). "Publicar cambios" guarda primero si hay algo
 * pendiente y luego pide a la página el flujo de confirmación y publicación;
 * nunca se publica al guardar.
 *
 * La foto de fondo se sube al elegirla y también queda como borrador.
 */
import {
  Component,
  DestroyRef,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Observable, catchError, finalize, map, of, pairwise, startWith, tap } from 'rxjs';
import { AuthService } from '../../../../core/auth/auth.service';
import { LoyaltyPassDesign } from '../../../../data-access/models';
import { LOYALTY_REPOSITORY } from '../../../../data-access/tokens/repositories.tokens';
import { LOYALTY_STAMP_BACKGROUND } from '../../constants/loyalty-form.constants';
import { LoyaltyProgramDetailStore } from '../../services/loyalty-program-detail.store';
import {
  LoyaltyCardDesignFormValue,
  buildLoyaltyCardDesignPayload,
  derivePendingColor,
  hasLoyaltyCardDesignChanges,
  loyaltyCardDesignInitialValue,
  loyaltyDesignContrastIssues,
} from '../../utils/loyalty-card-design-payload';
import {
  LoyaltyCardDesignEditorComponent,
  createLoyaltyCardDesignForm,
} from '../loyalty-card-design-editor/loyalty-card-design-editor';
import { LoyaltyCardPreviewComponent } from '../loyalty-card-preview/loyalty-card-preview';

const DATE_TIME = new Intl.DateTimeFormat('es-CO', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});

@Component({
  selector: 'app-loyalty-program-design',
  imports: [
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    LoyaltyCardDesignEditorComponent,
    LoyaltyCardPreviewComponent,
  ],
  templateUrl: './loyalty-program-design.html',
  styleUrl: './loyalty-program-design.scss',
})
export class LoyaltyProgramDesignComponent {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly auth = inject(AuthService);
  private readonly repo = inject(LOYALTY_REPOSITORY);
  private readonly destroyRef = inject(DestroyRef);
  readonly store = inject(LoyaltyProgramDetailStore);

  readonly canWrite = input(true);
  readonly publishRequested = output<void>();

  readonly branding = computed(() => this.auth.business()?.branding ?? null);
  readonly businessName = computed(
    () => this.branding()?.displayName || this.auth.business()?.name || '',
  );

  private initialValue = loyaltyCardDesignInitialValue(
    this.store.design(),
    this.auth.business()?.branding,
  );
  readonly form = createLoyaltyCardDesignForm(this.fb, this.initialValue);
  readonly value = toSignal(this.form.valueChanges.pipe(map(() => this.form.getRawValue())), {
    initialValue: this.form.getRawValue(),
  });
  private readonly baseline = signal<LoyaltyCardDesignFormValue>(this.initialValue);

  readonly dirty = computed(() => hasLoyaltyCardDesignChanges(this.baseline(), this.value()));
  readonly contrastIssues = computed(() => loyaltyDesignContrastIssues(this.value()));

  readonly saving = signal(false);
  readonly saveError = signal<string | null>(null);
  readonly backgroundBusy = signal(false);
  readonly backgroundError = signal<string | null>(null);

  /** «Publicar» tocado: guarda el borrador antes de pedir la confirmación. */
  private readonly publishIntent = signal(false);
  private readonly saveAlert = viewChild<ElementRef<HTMLElement>>('saveAlert');

  readonly photoUrl = computed(() => this.store.design()?.stripUrl ?? null);
  readonly busy = computed(
    () =>
      this.saving() || this.backgroundBusy() || this.publishIntent() || this.store.publishBusy(),
  );
  readonly publishPending = computed(() => this.publishIntent() || this.store.publishBusy());
  readonly savingDraft = computed(() => this.saving() && !this.publishIntent());

  readonly status = computed(() => {
    const design = this.store.design();
    if (this.dirty()) {
      return { tone: 'warning', icon: 'edit', text: 'Cambios sin guardar' } as const;
    }
    if (design?.hasUnpublishedChanges) {
      return {
        tone: 'info',
        icon: 'check_circle',
        text: `Borrador guardado el ${DATE_TIME.format(new Date(design.updatedAt))} · aún no publicado`,
      } as const;
    }
    if (design?.publishedAt) {
      return {
        tone: 'success',
        icon: 'cloud_done',
        text: `Publicado el ${DATE_TIME.format(new Date(design.publishedAt))}`,
      } as const;
    }
    return { tone: 'info', icon: 'info', text: 'Este diseño aún no se ha publicado.' } as const;
  });

  readonly canPublish = computed(
    () => this.dirty() || (this.store.design()?.hasUnpublishedChanges ?? true),
  );

  constructor() {
    this.form.controls.backgroundColor.valueChanges
      .pipe(startWith(this.form.controls.backgroundColor.value), pairwise(), takeUntilDestroyed())
      .subscribe(([previous, next]) => {
        const pending = this.form.controls.stampPendingColor;
        if (pending.value.toUpperCase() === derivePendingColor(previous)) {
          pending.setValue(derivePendingColor(next));
        }
      });

    effect(() => {
      const disabled = !this.canWrite();
      untracked(() => (disabled ? this.form.disable() : this.form.enable()));
    });

    // El error queda arriba del editor y la acción en la barra inferior: en el
    // teléfono se lleva a la vista para que el toque no parezca ignorado.
    effect(() => {
      const el = this.saveAlert()?.nativeElement;
      if (el && this.saveError()) {
        el.focus({ preventScroll: true });
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'nearest' });
      }
    });
  }

  hasUnsavedChanges(): boolean {
    return this.dirty();
  }

  resetPending(): void {
    const control = this.form.controls.stampPendingColor;
    control.setValue(derivePendingColor(this.form.controls.backgroundColor.value));
    control.markAsDirty();
  }

  saveDraft(): void {
    this.persist().subscribe();
  }

  publish(): void {
    if (this.busy()) {
      return;
    }
    const saved$ = this.persist();
    this.publishIntent.set(true);
    saved$.pipe(finalize(() => this.publishIntent.set(false))).subscribe((ok) => {
      if (ok) {
        this.publishRequested.emit();
      }
    });
  }

  uploadBackground(file: File): void {
    const program = this.store.program();
    const rules = LOYALTY_STAMP_BACKGROUND;
    if (!program) {
      return;
    }
    if (!(rules.types as readonly string[]).includes(file.type)) {
      this.backgroundError.set(rules.invalidType);
      return;
    }
    if (file.size > rules.maxBytes) {
      this.backgroundError.set(rules.tooLarge);
      return;
    }
    this.backgroundError.set(null);
    this.backgroundBusy.set(true);
    this.repo
      .uploadStampBackground(this.auth.businessId(), program.id, file)
      .pipe(
        finalize(() => this.backgroundBusy.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (design) => this.acceptServerDesign(design),
        error: (err: Error) =>
          this.backgroundError.set(err.message || 'No se pudo subir la imagen.'),
      });
  }

  removeBackground(): void {
    const program = this.store.program();
    if (!program) {
      return;
    }
    this.backgroundError.set(null);
    this.backgroundBusy.set(true);
    this.repo
      .removeStampBackground(this.auth.businessId(), program.id)
      .pipe(
        finalize(() => this.backgroundBusy.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (design) => this.acceptServerDesign(design),
        error: (err: Error) =>
          this.backgroundError.set(err.message || 'No se pudo quitar la imagen.'),
      });
  }

  /** Guarda el borrador si hay cambios; emite `true` si quedó persistido. */
  private persist(): Observable<boolean> {
    const program = this.store.program();
    if (!program || this.busy()) {
      return of(false);
    }
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      this.saveError.set('Revisa los campos marcados antes de guardar.');
      return of(false);
    }
    if (!this.dirty()) {
      this.saveError.set(null);
      return of(true);
    }
    const value = this.form.getRawValue();
    this.saving.set(true);
    this.saveError.set(null);
    return this.repo
      .savePassDesign(this.auth.businessId(), program.id, buildLoyaltyCardDesignPayload(value))
      .pipe(
        tap((design) => {
          this.store.setDesign(design);
          this.baseline.set(value);
        }),
        map(() => true),
        catchError((err: Error) => {
          this.saveError.set(err.message || 'No se pudo guardar el borrador.');
          return of(false);
        }),
        finalize(() => this.saving.set(false)),
        takeUntilDestroyed(this.destroyRef),
      );
  }

  /** La foto devuelve el diseño guardado; el resto del formulario sigue igual. */
  private acceptServerDesign(design: LoyaltyPassDesign): void {
    this.store.setDesign(design);
  }
}
