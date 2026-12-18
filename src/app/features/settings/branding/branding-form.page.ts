/**
 * Configuración de marca blanca del negocio (`/app/settings/branding`).
 *
 * Carga la marca vigente, edita nombre visible y colores con vista previa en
 * vivo, y guarda con `PUT` (contrato 27). Tras guardar o restaurar, actualiza
 * la sesión con `AuthService.replaceBusinessBranding` para que el tema global
 * cambie sin volver a iniciar sesión.
 *
 * El contraste WCAG se valida en el cliente para bloquear el envío; el API
 * vuelve a validarlo (422 `BRANDING_LOW_CONTRAST`). Logotipo e isotipo se
 * suben al elegirlos (independientes del botón Guardar): el API los
 * normaliza a PNG y los guarda en R2.
 */
import {
  Component,
  DestroyRef,
  HostListener,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Observable } from 'rxjs';
import { finalize, map, shareReplay } from 'rxjs/operators';
import { AuthService } from '../../../core/auth/auth.service';
import { normalizeHexColor } from '../../../core/branding/brand-palette';
import { UnsavedChangesAware } from '../../../core/guards/unsaved-changes.guard';
import { BrandAssetKind, BusinessBranding } from '../../../data-access/models';
import { BRANDING_REPOSITORY } from '../../../data-access/tokens/repositories.tokens';
import { FleetDialogService } from '../../../shared/dialogs/fleet-dialog.service';
import { FleetErrorStateComponent } from '../../../shared/error-state/fleet-error-state';
import { FleetColorFieldComponent } from '../../../shared/forms/fleet-color-field';
import { FleetPageHeaderComponent } from '../../../shared/page-header/fleet-page-header';
import { FleetSkeletonComponent } from '../../../shared/skeleton/fleet-skeleton';
import { BrandAssetFieldComponent } from './components/brand-asset-field/brand-asset-field';
import { BrandPreviewComponent } from './components/brand-preview/brand-preview';
import {
  BRAND_ASSET_COPY,
  BRANDING_CONTRAST_MESSAGES,
  BRANDING_DISPLAY_NAME_MAX,
  BRANDING_INVALID_HEX,
  BRANDING_PAGE_COPY,
} from './constants/branding-form.constants';
import {
  BrandingFormValue,
  brandAssetFileError,
  brandingFormContrastIssues,
  brandingFormInitialValue,
  buildBrandingFieldsPayload,
  hasBrandingFormChanges,
} from './utils/branding-form-payload';

function hexColorValidator(control: AbstractControl<string>): ValidationErrors | null {
  return normalizeHexColor(control.value) ? null : { hexColor: true };
}

@Component({
  selector: 'app-branding-form-page',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
    FleetPageHeaderComponent,
    FleetSkeletonComponent,
    FleetErrorStateComponent,
    FleetColorFieldComponent,
    BrandPreviewComponent,
    BrandAssetFieldComponent,
  ],
  templateUrl: './branding-form.page.html',
  styleUrl: './branding-form.page.scss',
})
export class BrandingFormPage implements OnInit, UnsavedChangesAware {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly repo = inject(BRANDING_REPOSITORY);
  private readonly dialogs = inject(FleetDialogService);
  private readonly destroyRef = inject(DestroyRef);

  private leavePrompt$: Observable<boolean> | null = null;
  private initialValue = brandingFormInitialValue(null);

  readonly copy = BRANDING_PAGE_COPY;
  readonly displayNameMax = BRANDING_DISPLAY_NAME_MAX;
  readonly invalidHexMessage = BRANDING_INVALID_HEX;

  readonly branding = signal<BusinessBranding | null>(null);
  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly saving = signal(false);
  readonly resetting = signal(false);
  readonly serverError = signal<string | null>(null);
  readonly assetKinds: readonly BrandAssetKind[] = ['logo', 'symbol'];
  readonly assetBusy = signal<BrandAssetKind | null>(null);
  readonly assetErrors = signal<Partial<Record<BrandAssetKind, string>>>({});

  readonly form = this.fb.nonNullable.group({
    displayName: ['', Validators.maxLength(BRANDING_DISPLAY_NAME_MAX)],
    primaryColor: ['', [Validators.required, hexColorValidator]],
    accentColor: ['', [Validators.required, hexColorValidator]],
    sidebarColor: ['', [Validators.required, hexColorValidator]],
  });

  private readonly formValue = toSignal(this.form.valueChanges, {
    initialValue: this.form.getRawValue(),
  });

  readonly preview = computed(() => this.formValue() as BrandingFormValue);
  readonly contrastMessages = computed(() =>
    brandingFormContrastIssues(this.preview()).map((issue) => BRANDING_CONTRAST_MESSAGES[issue]),
  );
  readonly businessName = computed(() => this.auth.business()?.name ?? '');
  /** Mismo respaldo que el shell: nombre visible → nombre del negocio. */
  readonly previewName = computed(() => this.preview().displayName.trim() || this.businessName());
  readonly isCustom = computed(() => this.branding()?.isDefault === false);
  readonly busy = computed(() => this.saving() || this.resetting() || this.assetBusy() !== null);

  ngOnInit(): void {
    this.load();
  }

  @HostListener('window:beforeunload', ['$event'])
  onBeforeUnload(event: BeforeUnloadEvent): void {
    if (this.hasUnsavedChanges()) {
      event.preventDefault();
      event.returnValue = '';
    }
  }

  canLeave(): boolean | Observable<boolean> {
    if (!this.hasUnsavedChanges()) {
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

  hasUnsavedChanges(): boolean {
    if (this.loading() || this.loadError()) {
      return false;
    }
    return hasBrandingFormChanges(this.initialValue, this.form.getRawValue());
  }

  discardChanges(): void {
    this.serverError.set(null);
    this.form.reset(this.initialValue);
  }

  submit(): void {
    if (this.busy()) {
      return;
    }
    this.form.markAllAsTouched();
    const raw = this.form.getRawValue();
    if (this.form.invalid || brandingFormContrastIssues(raw).length > 0) {
      return;
    }
    if (!hasBrandingFormChanges(this.initialValue, raw)) {
      return;
    }

    this.saving.set(true);
    this.serverError.set(null);
    this.repo
      .update(this.auth.businessId(), buildBrandingFieldsPayload(raw))
      .pipe(
        finalize(() => this.saving.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (saved) => {
          this.applySaved(saved);
          this.dialogs.result({ ...this.copy.success, tone: 'success', icon: 'palette' });
        },
        error: (err: Error) => {
          this.serverError.set(err.message || this.copy.saveError);
        },
      });
  }

  restoreKonti(): void {
    if (this.busy()) {
      return;
    }
    this.dialogs
      .confirm({ ...this.copy.resetConfirm, tone: 'warning' })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((ok) => {
        if (!ok) {
          return;
        }
        this.resetting.set(true);
        this.serverError.set(null);
        this.repo
          .reset(this.auth.businessId())
          .pipe(
            finalize(() => this.resetting.set(false)),
            takeUntilDestroyed(this.destroyRef),
          )
          .subscribe({
            next: (branding) => {
              this.applySaved(branding);
              this.dialogs.result({ ...this.copy.resetSuccess, tone: 'info', icon: 'restart_alt' });
            },
            error: (err: Error) => {
              this.serverError.set(err.message || this.copy.resetError);
            },
          });
      });
  }

  uploadAsset(kind: BrandAssetKind, file: File): void {
    const invalid = brandAssetFileError(file);
    this.setAssetError(kind, invalid);
    if (invalid || this.busy()) {
      return;
    }
    this.assetBusy.set(kind);
    this.repo
      .uploadAsset(this.auth.businessId(), kind, file)
      .pipe(
        finalize(() => this.assetBusy.set(null)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (branding) => this.applyAsset(branding),
        error: (err: Error) => {
          this.setAssetError(kind, err.message || BRAND_ASSET_COPY[kind].uploadError);
        },
      });
  }

  removeAsset(kind: BrandAssetKind): void {
    if (this.busy()) {
      return;
    }
    const copy = BRAND_ASSET_COPY[kind];
    this.dialogs
      .confirm({
        title: `¿Quitar el ${copy.label.toLowerCase()}?`,
        message: copy.removeConfirm,
        confirmLabel: 'Quitar',
        cancelLabel: 'Cancelar',
        tone: 'danger',
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((ok) => {
        if (!ok) {
          return;
        }
        this.setAssetError(kind, null);
        this.assetBusy.set(kind);
        this.repo
          .removeAsset(this.auth.businessId(), kind)
          .pipe(
            finalize(() => this.assetBusy.set(null)),
            takeUntilDestroyed(this.destroyRef),
          )
          .subscribe({
            next: (branding) => this.applyAsset(branding),
            error: (err: Error) => this.setAssetError(kind, err.message || copy.uploadError),
          });
      });
  }

  retry(): void {
    this.load();
  }

  /** Los archivos no tocan el formulario: se conservan los cambios sin guardar. */
  private applyAsset(branding: BusinessBranding): void {
    this.branding.set(branding);
    this.auth.replaceBusinessBranding(branding);
  }

  private setAssetError(kind: BrandAssetKind, message: string | null): void {
    this.assetErrors.update((errors) => {
      const next = { ...errors };
      if (message) {
        next[kind] = message;
      } else {
        delete next[kind];
      }
      return next;
    });
  }

  private applySaved(branding: BusinessBranding): void {
    this.branding.set(branding);
    this.initialValue = brandingFormInitialValue(branding);
    this.form.reset(this.initialValue);
    this.auth.replaceBusinessBranding(branding);
  }

  private load(): void {
    this.loading.set(true);
    this.loadError.set(null);
    this.repo
      .get(this.auth.businessId())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (branding) => {
          this.branding.set(branding);
          this.initialValue = brandingFormInitialValue(branding);
          this.form.reset(this.initialValue);
          this.loading.set(false);
        },
        error: (err: Error) => {
          this.loadError.set(err.message || this.copy.loadError);
          this.loading.set(false);
        },
      });
  }
}
