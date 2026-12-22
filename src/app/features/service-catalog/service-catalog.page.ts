/**
 * Catálogo de tipos de servicio — listado + formulario contextual crear/editar.
 *
 * El panel se abre en la página (excepción del playbook). Código inmutable en
 * edición (contrato 05). Filtro en cliente (búsqueda, categoría, estado).
 * Acciones de fila vía fleet-table.
 */
import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Observable } from 'rxjs';
import { finalize } from 'rxjs/operators';
import { AuthService } from '../../core/auth/auth.service';
import { PermissionService } from '../../core/permissions/permission.service';
import { FleetPermission } from '../../core/permissions/permissions';
import { ServiceType } from '../../data-access/models';
import { SERVICE_CATALOG_REPOSITORY } from '../../data-access/tokens/repositories.tokens';
import { CUSTOMER_DISCARD_CONFIRM } from '../customers/constants/customer-form.constants';
import { FleetDialogService } from '../../shared/dialogs/fleet-dialog.service';
import { FleetEmptyStateComponent } from '../../shared/empty-state/fleet-empty-state';
import { FleetErrorStateComponent } from '../../shared/error-state/fleet-error-state';
import {
  FleetFilterControl,
  FleetFilterOption,
  FleetFilterValues,
  hasActiveFilters,
} from '../../shared/filters/fleet-filters.models';
import { FleetFiltersComponent } from '../../shared/filters/fleet-filters';
import { FleetPageHeaderComponent } from '../../shared/page-header/fleet-page-header';
import { FleetSkeletonComponent } from '../../shared/skeleton/fleet-skeleton';
import {
  FleetTableAction,
  FleetTableColumn,
  FleetTableSortDir,
  FleetTableSortEvent,
} from '../../shared/table/fleet-table.models';
import { FleetTableComponent } from '../../shared/table/fleet-table';
import { FleetMoneyDirective } from '../../shared/forms/fleet-money.directive';
import { formatCatalogPrice } from '../../shared/format/catalog-price';
import { FleetToastService } from '../../shared/toast/fleet-toast.service';
import {
  SERVICE_CATALOG_ACTIVATE_ACTION,
  SERVICE_CATALOG_DEACTIVATE_ACTION,
  SERVICE_CATALOG_EDIT_ACTION,
  SERVICE_CATALOG_FORM_COPY,
  SERVICE_CATALOG_FORM_DEFAULTS,
  SERVICE_CATALOG_PAGE_COPY,
  SERVICE_CATALOG_ROW_ACTIONS,
} from './constants/service-catalog-form.constants';
import {
  buildServiceCatalogFieldsPayload,
  buildServiceCatalogUpdatePayload,
  hasServiceCatalogFormChanges,
  serviceCatalogFormInitialValue,
  serviceCatalogFormValueFromType,
  ServiceCatalogFormValue,
} from './utils/service-catalog-form-payload';

type FormMode = 'create' | 'edit';

const SERVICE_CATALOG_SORT_FIELDS = ['code', 'name', 'category', 'price', 'status'] as const;
type ServiceCatalogSortBy = (typeof SERVICE_CATALOG_SORT_FIELDS)[number];

function compareServiceTypes(a: ServiceType, b: ServiceType, field: ServiceCatalogSortBy): number {
  if (field === 'price') {
    return (a.price ?? -1) - (b.price ?? -1);
  }
  const left =
    field === 'name'
      ? a.name
      : field === 'category'
        ? (a.category ?? '')
        : field === 'status'
          ? a.status
          : a.code;
  const right =
    field === 'name'
      ? b.name
      : field === 'category'
        ? (b.category ?? '')
        : field === 'status'
          ? b.status
          : b.code;
  return left.localeCompare(right, 'es', { numeric: true, sensitivity: 'base' });
}

@Component({
  selector: 'app-service-catalog-page',
  imports: [
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressBarModule,
    MatProgressSpinnerModule,
    ReactiveFormsModule,
    FleetMoneyDirective,
    FleetPageHeaderComponent,
    FleetFiltersComponent,
    FleetTableComponent,
    FleetSkeletonComponent,
    FleetEmptyStateComponent,
    FleetErrorStateComponent,
  ],
  templateUrl: './service-catalog.page.html',
  styleUrl: './service-catalog.page.scss',
})
export class ServiceCatalogPage implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly repo = inject(SERVICE_CATALOG_REPOSITORY);
  private readonly fb = inject(FormBuilder);
  private readonly permissions = inject(PermissionService);
  private readonly toast = inject(FleetToastService);
  private readonly dialogs = inject(FleetDialogService);
  private readonly destroyRef = inject(DestroyRef);
  private openedForm: ServiceCatalogFormValue | null = null;
  private discardOpen = false;

  readonly pageCopy = SERVICE_CATALOG_PAGE_COPY;
  readonly formCopy = SERVICE_CATALOG_FORM_COPY;
  readonly items = signal<ServiceType[]>([]);
  readonly loading = signal(true);
  readonly loaded = signal(false);
  readonly loadError = signal<string | null>(null);
  readonly showForm = signal(false);
  readonly formMode = signal<FormMode>('create');
  readonly editingId = signal<string | null>(null);
  readonly saving = signal(false);
  readonly formError = signal<string | null>(null);
  readonly filterValues = signal<FleetFilterValues>({
    search: '',
    category: '',
    status: '',
  });
  /** Orden del listado en cliente (por defecto código ascendente). */
  readonly sortBy = signal<ServiceCatalogSortBy>('code');
  readonly sortDir = signal<FleetTableSortDir>('asc');

  readonly canWrite = computed(() => this.permissions.can(FleetPermission.ServiceCatalogWrite));
  readonly filtersActive = computed(() => hasActiveFilters(this.filterValues()));
  readonly formTitle = computed(() =>
    this.formMode() === 'edit'
      ? SERVICE_CATALOG_FORM_COPY.editTitle
      : SERVICE_CATALOG_FORM_COPY.createTitle,
  );
  readonly formHint = computed(() =>
    this.formMode() === 'edit'
      ? SERVICE_CATALOG_FORM_COPY.editHint
      : SERVICE_CATALOG_FORM_COPY.createHint,
  );
  readonly formIcon = computed(() => (this.formMode() === 'edit' ? 'edit' : 'add_circle'));

  /** Categorías distintas del catálogo cargado (texto libre en el tipo). */
  readonly categoryOptions = computed((): FleetFilterOption[] => {
    const seen = new Set<string>();
    for (const item of this.items()) {
      const category = item.category?.trim();
      if (category) {
        seen.add(category);
      }
    }
    return [...seen]
      .sort((a, b) => a.localeCompare(b, 'es'))
      .map((value) => ({ value, label: value }));
  });

  readonly filterControls = computed((): FleetFilterControl[] => [
    {
      key: 'search',
      label: 'Buscar',
      type: 'text',
      placeholder: 'Código, nombre…',
    },
    {
      key: 'category',
      label: 'Categoría',
      type: 'select',
      options: this.categoryOptions(),
    },
    {
      key: 'status',
      label: 'Estado',
      type: 'select',
      options: [
        { value: 'ACTIVE', label: 'Activo' },
        { value: 'INACTIVE', label: 'Inactivo' },
      ],
    },
  ]);

  readonly filteredItems = computed(() => {
    const f = this.filterValues();
    let list = [...this.items()];
    const q = (f['search'] || '').toLowerCase();
    if (q) {
      list = list.filter(
        (s) =>
          s.code.toLowerCase().includes(q) ||
          s.name.toLowerCase().includes(q) ||
          (s.category ?? '').toLowerCase().includes(q),
      );
    }
    const category = (f['category'] || '').trim();
    if (category) {
      list = list.filter((s) => (s.category ?? '').trim() === category);
    }
    if (f['status']) {
      list = list.filter((s) => s.status === f['status']);
    }
    const field = this.sortBy();
    const dir = this.sortDir() === 'desc' ? -1 : 1;
    return list.sort((a, b) => compareServiceTypes(a, b, field) * dir);
  });

  readonly isEmpty = computed(
    () => this.loaded() && !this.loadError() && this.filteredItems().length === 0,
  );
  readonly reloading = computed(() => this.loading() && this.loaded());
  readonly resultSummary = computed(() => {
    if (!this.loaded() || this.loadError()) {
      return null;
    }
    const total = this.filteredItems().length;
    return `${total.toLocaleString('es-CO')} ${total === 1 ? 'tipo' : 'tipos'}`;
  });

  readonly rowActions = computed((): FleetTableAction<ServiceType>[] => {
    if (!this.canWrite()) {
      return [];
    }
    return [
      SERVICE_CATALOG_EDIT_ACTION,
      SERVICE_CATALOG_ACTIVATE_ACTION,
      SERVICE_CATALOG_DEACTIVATE_ACTION,
    ];
  });

  readonly columns: FleetTableColumn<ServiceType>[] = [
    {
      key: 'code',
      header: 'Código',
      value: (s) => s.code,
      className: 'col-code',
      minWidth: '8rem',
      ord: true,
    },
    {
      key: 'name',
      header: 'Nombre',
      value: (s) => s.name,
      minWidth: '12rem',
      ord: true,
      card: 'title',
    },
    {
      key: 'category',
      header: 'Categoría',
      value: (s) => s.category || '—',
      minWidth: '9rem',
      ord: true,
    },
    {
      key: 'price',
      header: 'Precio',
      value: (s) => formatCatalogPrice(s.price),
      className: 'col-money',
      minWidth: '8rem',
      ord: true,
      card: 'meta',
    },
    {
      key: 'status',
      header: 'Estado',
      type: 'badge',
      value: (s) => (s.status === 'ACTIVE' ? 'Activo' : 'Inactivo'),
      cellClass: (s) => (s.status === 'ACTIVE' ? 'tone-ok' : 'tone-muted'),
      minWidth: '7rem',
      ord: true,
      card: 'badge',
    },
    {
      key: 'suggestions',
      header: 'Sugerencias',
      value: () => 'Productos',
      link: (service) => ['/app/service-catalog', service.id],
      minWidth: '8rem',
    },
  ];

  readonly form = this.fb.nonNullable.group({
    code: [SERVICE_CATALOG_FORM_DEFAULTS.code, Validators.required],
    name: [SERVICE_CATALOG_FORM_DEFAULTS.name, Validators.required],
    category: [SERVICE_CATALOG_FORM_DEFAULTS.category],
    description: [SERVICE_CATALOG_FORM_DEFAULTS.description],
    price: this.fb.control<number | null>(SERVICE_CATALOG_FORM_DEFAULTS.price, Validators.min(0)),
    status: this.fb.nonNullable.control<'ACTIVE' | 'INACTIVE'>(
      SERVICE_CATALOG_FORM_DEFAULTS.status,
    ),
  });

  readonly rowLabel = (row: ServiceType): string => row.name || row.code;

  ngOnInit(): void {
    this.reload();
  }

  onFiltersChange(values: FleetFilterValues): void {
    this.filterValues.set(values);
  }

  onSortChange(event: FleetTableSortEvent): void {
    const field = SERVICE_CATALOG_SORT_FIELDS.includes(event.sortBy as ServiceCatalogSortBy)
      ? (event.sortBy as ServiceCatalogSortBy)
      : 'code';
    this.sortBy.set(field);
    this.sortDir.set(event.sortDir);
  }

  openCreate(): void {
    this.openForm('create');
  }

  openEdit(item: ServiceType): void {
    this.openForm('edit', item);
  }

  closeForm(): void {
    if (this.saving() || this.discardOpen) {
      return;
    }
    if (!this.formHasChanges()) {
      this.hideForm();
      return;
    }
    this.discardOpen = true;
    this.dialogs
      .confirm(CUSTOMER_DISCARD_CONFIRM)
      .pipe(
        finalize(() => (this.discardOpen = false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((discard) => {
        if (discard && this.openedForm) {
          this.form.reset(this.openedForm);
          this.hideForm();
        }
      });
  }

  onFormEscape(event: Event): void {
    event.stopPropagation();
    this.closeForm();
  }

  onRowAction(event: { action: FleetTableAction<ServiceType>; row: ServiceType }): void {
    const { action, row } = event;
    switch (action.id) {
      case SERVICE_CATALOG_ROW_ACTIONS.edit:
        this.openEdit(row);
        break;
      case SERVICE_CATALOG_ROW_ACTIONS.activate:
        this.setStatus(row, 'ACTIVE');
        break;
      case SERVICE_CATALOG_ROW_ACTIONS.deactivate:
        this.setStatus(row, 'INACTIVE');
        break;
    }
  }

  reload(): void {
    this.loading.set(true);
    this.loadError.set(null);
    this.repo.list(this.auth.businessId()).subscribe({
      next: (items) => {
        this.items.set(items);
        this.loaded.set(true);
        this.loading.set(false);
      },
      error: (err: Error) => {
        this.loadError.set(err.message || 'No se pudo cargar el catálogo.');
        this.loading.set(false);
      },
    });
  }

  save(): void {
    if (this.saving()) {
      return;
    }
    this.formError.set(null);
    const raw = this.form.getRawValue();
    const createPayload = buildServiceCatalogFieldsPayload(raw);
    if (!createPayload.code || !createPayload.name) {
      this.form.markAllAsTouched();
      this.formError.set(SERVICE_CATALOG_FORM_COPY.requiredError);
      return;
    }

    const businessId = this.auth.businessId();
    const mode = this.formMode();
    const editingId = this.editingId();

    this.saving.set(true);
    const request$: Observable<ServiceType> =
      mode === 'edit' && editingId
        ? this.repo.update(
            businessId,
            editingId,
            // UpdatePayload permite `price: null` (limpiar); Partial<ServiceType> tipa `number | undefined`.
            buildServiceCatalogUpdatePayload(raw) as Partial<ServiceType>,
          )
        : this.repo.create(businessId, createPayload);

    request$.pipe(finalize(() => this.saving.set(false))).subscribe({
      next: () => {
        this.hideForm();
        this.form.reset(serviceCatalogFormInitialValue());
        this.toast.success(
          mode === 'edit'
            ? SERVICE_CATALOG_FORM_COPY.editSuccess
            : SERVICE_CATALOG_FORM_COPY.createSuccess,
        );
        this.reload();
      },
      error: (err: Error) =>
        this.formError.set(
          err.message ||
            (mode === 'edit'
              ? SERVICE_CATALOG_FORM_COPY.editError
              : SERVICE_CATALOG_FORM_COPY.createError),
        ),
    });
  }

  private openForm(mode: FormMode, item?: ServiceType): void {
    if (this.saving()) {
      return;
    }
    const apply = (): void => {
      this.formError.set(null);
      this.formMode.set(mode);
      if (mode === 'edit' && item) {
        const value = serviceCatalogFormValueFromType(item);
        this.editingId.set(item.id);
        this.form.reset(value);
        this.openedForm = value;
        this.form.controls.code.disable({ emitEvent: false });
        this.focusField('service-name');
      } else {
        const value = serviceCatalogFormInitialValue();
        this.editingId.set(null);
        this.form.controls.code.enable({ emitEvent: false });
        this.form.reset(value);
        this.openedForm = value;
        this.focusField('service-code');
      }
      this.showForm.set(true);
    };

    if (this.showForm() && this.formHasChanges()) {
      if (this.discardOpen) {
        return;
      }
      this.discardOpen = true;
      this.dialogs
        .confirm(CUSTOMER_DISCARD_CONFIRM)
        .pipe(
          finalize(() => (this.discardOpen = false)),
          takeUntilDestroyed(this.destroyRef),
        )
        .subscribe((discard) => {
          if (discard) {
            apply();
          }
        });
      return;
    }
    apply();
  }

  private setStatus(row: ServiceType, status: 'ACTIVE' | 'INACTIVE'): void {
    if (this.saving()) {
      return;
    }
    this.repo.update(this.auth.businessId(), row.id, { status }).subscribe({
      next: () => {
        this.toast.success(status === 'ACTIVE' ? 'Tipo activado' : 'Tipo desactivado');
        if (this.editingId() === row.id) {
          this.form.controls.status.setValue(status);
          if (this.openedForm) {
            this.openedForm = { ...this.openedForm, status };
          }
        }
        this.reload();
      },
      error: (err: Error) => this.toast.error(err.message || 'No se pudo cambiar el estado'),
    });
  }

  private formHasChanges(): boolean {
    return (
      this.openedForm != null &&
      hasServiceCatalogFormChanges(this.form.getRawValue(), this.openedForm)
    );
  }

  private hideForm(): void {
    this.showForm.set(false);
    this.formError.set(null);
    this.openedForm = null;
    this.editingId.set(null);
    this.formMode.set('create');
    this.form.controls.code.enable({ emitEvent: false });
  }

  private focusField(id: string): void {
    queueMicrotask(() => document.getElementById(id)?.focus());
  }
}
