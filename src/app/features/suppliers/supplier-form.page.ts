/**
 * Alta (`/app/suppliers/new`) y edición (`/app/suppliers/:id/edit`) de proveedores.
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
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Observable } from 'rxjs';
import { finalize, map, shareReplay } from 'rxjs/operators';
import { AuthService } from '../../core/auth/auth.service';
import { UnsavedChangesAware } from '../../core/guards/unsaved-changes.guard';
import { BreadcrumbService } from '../../core/navigation/breadcrumb.service';
import { APP_ROUTES } from '../../core/navigation/routes';
import { Supplier } from '../../data-access/models';
import { SUPPLIER_REPOSITORY } from '../../data-access/tokens/repositories.tokens';
import { FleetDialogService } from '../../shared/dialogs/fleet-dialog.service';
import { FleetErrorStateComponent } from '../../shared/error-state/fleet-error-state';
import { FleetPageHeaderComponent } from '../../shared/page-header/fleet-page-header';
import { FleetSkeletonComponent } from '../../shared/skeleton/fleet-skeleton';
import { SUPPLIER_PAGE_COPY } from './constants/supplier-form.constants';
import {
  SupplierFormValue,
  buildSupplierFieldsPayload,
  buildSupplierUpdatePayload,
  hasSupplierFormChanges,
  supplierFormInitialValue,
} from './utils/supplier-form-payload';

@Component({
  selector: 'app-supplier-form-page',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressSpinnerModule,
    FleetPageHeaderComponent,
    FleetSkeletonComponent,
    FleetErrorStateComponent,
  ],
  templateUrl: './supplier-form.page.html',
  styleUrl: './supplier-form.page.scss',
})
export class SupplierFormPage implements OnInit, UnsavedChangesAware {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly auth = inject(AuthService);
  private readonly repo = inject(SUPPLIER_REPOSITORY);
  private readonly dialogs = inject(FleetDialogService);
  private readonly breadcrumbs = inject(BreadcrumbService);
  private readonly documentTitle = inject(Title);
  private readonly destroyRef = inject(DestroyRef);

  private readonly supplierId = this.route.snapshot.paramMap.get('id');
  private leaveAllowed = false;
  private leavePrompt$: Observable<boolean> | null = null;
  private initialValue = supplierFormInitialValue(null);

  readonly editing = this.supplierId !== null;
  readonly copy = SUPPLIER_PAGE_COPY;
  readonly listPath = APP_ROUTES.suppliers;

  readonly supplier = signal<Supplier | null>(null);
  readonly loading = signal(this.editing);
  readonly loadError = signal<string | null>(null);
  readonly saving = signal(false);
  readonly serverError = signal<string | null>(null);

  readonly title = computed(() => (this.editing ? this.copy.editTitle : this.copy.createTitle));
  readonly description = computed(() =>
    this.editing ? this.copy.editDescription : this.copy.createDescription,
  );
  readonly submitLabel = computed(() =>
    this.editing ? this.copy.submitEdit : this.copy.submitCreate,
  );

  readonly form = this.fb.nonNullable.group({
    name: ['', Validators.required],
    nit: [''],
    contactName: [''],
    phone: [''],
    email: ['', Validators.email],
    address: [''],
    notes: [''],
  });

  ngOnInit(): void {
    this.breadcrumbs.setCurrentLabel(this.title());
    this.documentTitle.setTitle(`${this.title()} · Proveedores · KONTI`);
    if (this.supplierId) {
      this.load(this.supplierId);
    }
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

  retry(): void {
    if (this.supplierId) {
      this.load(this.supplierId);
    }
  }

  cancel(): void {
    void this.router.navigateByUrl(this.listPath);
  }

  submit(): void {
    if (this.saving()) {
      return;
    }
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      return;
    }
    const raw = this.form.getRawValue() as SupplierFormValue;
    if (this.editing && !hasSupplierFormChanges(this.initialValue, raw)) {
      this.leaveAllowed = true;
      void this.router.navigateByUrl(this.listPath);
      return;
    }

    this.saving.set(true);
    this.serverError.set(null);
    const businessId = this.auth.businessId();
    const req$ =
      this.editing && this.supplierId
        ? this.repo.update(businessId, this.supplierId, buildSupplierUpdatePayload(raw))
        : this.repo.create(businessId, buildSupplierFieldsPayload(raw));

    req$
      .pipe(
        finalize(() => this.saving.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          this.leaveAllowed = true;
          this.initialValue = raw;
          this.dialogs
            .result({
              title: this.editing ? this.copy.successEdit : this.copy.successCreate,
              message: this.editing
                ? 'Los cambios quedaron guardados.'
                : 'Ya puedes usarlo en recepciones de compra.',
              confirmLabel: 'Ir al listado',
            })
            .subscribe(() => {
              void this.router.navigateByUrl(this.listPath);
            });
        },
        error: (err: Error) => {
          this.serverError.set(err.message || 'No se pudo guardar el proveedor.');
        },
      });
  }

  private hasUnsavedChanges(): boolean {
    if (this.loading() || this.loadError()) {
      return false;
    }
    return hasSupplierFormChanges(this.initialValue, this.form.getRawValue() as SupplierFormValue);
  }

  private load(id: string): void {
    this.loading.set(true);
    this.loadError.set(null);
    this.repo
      .getById(this.auth.businessId(), id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (supplier) => {
          this.supplier.set(supplier);
          this.initialValue = supplierFormInitialValue(supplier);
          this.form.reset(this.initialValue);
          this.loading.set(false);
          this.breadcrumbs.setCurrentLabel(supplier.name);
        },
        error: (err: Error) => {
          this.loadError.set(err.message || this.copy.loadError);
          this.loading.set(false);
        },
      });
  }
}
