/**
 * Alta de empresa desde plataforma: crea tenant + invitación ADMIN por correo.
 *
 * Obligatorios (API): nombre comercial y correo del administrador.
 * El payload se normaliza en `buildPlatformBusinessFieldsPayload` (no raw form).
 *
 * Protección de datos: `unsavedChangesGuard` → `canLeave()` + confirmación
 * `PLATFORM_BUSINESS_DISCARD_CONFIRM`; `beforeunload` cubre cierre de pestaña.
 */
import { Component, DestroyRef, HostListener, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { Observable } from 'rxjs';
import { finalize, map, shareReplay } from 'rxjs/operators';
import { AuthService } from '../../../core/auth/auth.service';
import { UnsavedChangesAware } from '../../../core/guards/unsaved-changes.guard';
import { adminBusinessDetailPath, APP_ROUTES } from '../../../core/navigation/routes';
import { PLATFORM_BUSINESS_REPOSITORY } from '../../../data-access/tokens/repositories.tokens';
import { CreatePlatformBusinessResult, PlatformPlan } from '../../../data-access/models';
import { FleetDialogService } from '../../../shared/dialogs/fleet-dialog.service';
import { FleetPageHeaderComponent } from '../../../shared/page-header/fleet-page-header';
import { PLATFORM_BUSINESS_DISCARD_CONFIRM } from './constants/platform-business-form.constants';
import {
  buildPlatformBusinessFieldsPayload,
  hasPlatformBusinessFormChanges,
  PLATFORM_BUSINESS_FORM_EMPTY,
} from './utils/platform-business-form-payload';

type BusinessCreateField =
  'name' | 'legalName' | 'taxId' | 'email' | 'phone' | 'address' | 'planCode' | 'adminEmail';

@Component({
  selector: 'app-platform-business-create-page',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressSpinnerModule,
    MatSelectModule,
    FleetPageHeaderComponent,
  ],
  templateUrl: './platform-business-create.page.html',
  styleUrl: './platform-business-create.page.scss',
})
export class PlatformBusinessCreatePage implements OnInit, UnsavedChangesAware {
  private readonly repo = inject(PLATFORM_BUSINESS_REPOSITORY);
  private readonly destroyRef = inject(DestroyRef);
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  private readonly dialogs = inject(FleetDialogService);

  private leavePrompt$: Observable<boolean> | null = null;
  private leaveAllowed = false;
  private initialFormValue = { ...PLATFORM_BUSINESS_FORM_EMPTY };

  readonly saving = signal(false);
  readonly serverError = signal<string | null>(null);
  readonly created = signal<CreatePlatformBusinessResult | null>(null);
  readonly plans = signal<PlatformPlan[]>([]);
  readonly listPath = APP_ROUTES.adminBusinesses;

  readonly form = new FormGroup({
    name: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(2), Validators.maxLength(180)],
    }),
    legalName: new FormControl('', {
      nonNullable: true,
      validators: [Validators.maxLength(180)],
    }),
    taxId: new FormControl('', {
      nonNullable: true,
      validators: [Validators.maxLength(32)],
    }),
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.email, Validators.maxLength(255)],
    }),
    phone: new FormControl('', {
      nonNullable: true,
      validators: [Validators.maxLength(40)],
    }),
    address: new FormControl('', {
      nonNullable: true,
      validators: [Validators.maxLength(255)],
    }),
    planCode: new FormControl('', {
      nonNullable: true,
      validators: [Validators.maxLength(40)],
    }),
    adminEmail: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email, Validators.maxLength(255)],
    }),
  });

  ngOnInit(): void {
    this.repo
      .listPlans()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.plans.set(res.data);
          const defaultPlan = res.data.find((p) => p.isDefault) ?? res.data[0];
          if (defaultPlan && !this.form.controls.planCode.value) {
            this.form.controls.planCode.setValue(defaultPlan.code, { emitEvent: false });
            this.initialFormValue = { ...this.initialFormValue, planCode: defaultPlan.code };
          }
        },
        error: () => undefined,
      });
  }

  @HostListener('window:beforeunload', ['$event'])
  onBeforeUnload(event: BeforeUnloadEvent): void {
    if (this.hasUnsavedChanges()) {
      event.preventDefault();
      event.returnValue = '';
    }
  }

  canLeave(): boolean | Observable<boolean> {
    if (!this.hasUnsavedChanges() || !this.auth.user()) {
      return true;
    }
    this.leavePrompt$ ??= this.dialogs.confirm(PLATFORM_BUSINESS_DISCARD_CONFIRM).pipe(
      map((discard) => discard === true),
      finalize(() => (this.leavePrompt$ = null)),
      shareReplay({ bufferSize: 1, refCount: false }),
    );
    return this.leavePrompt$;
  }

  cancel(): void {
    void this.router.navigateByUrl(this.listPath);
  }

  showError(field: BusinessCreateField): boolean {
    const control = this.form.controls[field];
    return control.invalid && (control.dirty || control.touched);
  }

  errorText(field: BusinessCreateField): string {
    const control = this.form.controls[field];
    if (control.hasError('required')) {
      return field === 'adminEmail'
        ? 'El correo del administrador es obligatorio.'
        : 'El nombre comercial es obligatorio.';
    }
    if (control.hasError('minlength')) {
      return 'Mínimo 2 caracteres.';
    }
    if (control.hasError('maxlength')) {
      return 'Texto demasiado largo.';
    }
    if (control.hasError('email')) {
      return 'Ingresa un correo válido.';
    }
    return 'Revisa este campo.';
  }

  submit(): void {
    if (this.form.invalid || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }
    const payload = buildPlatformBusinessFieldsPayload(this.form.getRawValue());
    this.saving.set(true);
    this.serverError.set(null);
    this.repo
      .create(payload)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: (result) => {
          this.leaveAllowed = true;
          this.created.set(result);
        },
        error: (err: Error) => {
          this.serverError.set(err.message || 'No se pudo crear la empresa.');
        },
      });
  }

  goToDetail(): void {
    const id = this.created()?.id;
    if (id) {
      void this.router.navigateByUrl(adminBusinessDetailPath(id));
    }
  }

  private hasUnsavedChanges(): boolean {
    if (this.leaveAllowed || this.created()) {
      return false;
    }
    return hasPlatformBusinessFormChanges(this.initialFormValue, this.form.getRawValue());
  }
}
