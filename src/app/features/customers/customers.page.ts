/**
 * Listado y alta de clientes (piloto Design System: table + filters + states).
 *
 * Usa Repository/Mock sin cambios; solo capa de presentación Fleet.
 */
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../core/auth/auth.service';
import { PermissionService } from '../../core/permissions/permission.service';
import { FleetPermission } from '../../core/permissions/permissions';
import { CUSTOMER_REPOSITORY } from '../../data-access/tokens/repositories.tokens';
import { Customer, customerDisplayName } from '../../data-access/models';
import { FleetEmptyStateComponent } from '../../shared/empty-state/fleet-empty-state';
import { FleetErrorStateComponent } from '../../shared/error-state/fleet-error-state';
import {
  FleetFilterControl,
  FleetFilterValues,
  hasActiveFilters,
} from '../../shared/filters/fleet-filters.models';
import { FleetFiltersComponent } from '../../shared/filters/fleet-filters';
import { FleetSkeletonComponent } from '../../shared/skeleton/fleet-skeleton';
import { FleetTableColumn } from '../../shared/table/fleet-table.models';
import { FleetTableComponent } from '../../shared/table/fleet-table';
import { FleetToastService } from '../../shared/toast/fleet-toast.service';

@Component({
  selector: 'app-customers-page',
  imports: [
    ReactiveFormsModule,
    FleetFiltersComponent,
    FleetTableComponent,
    FleetSkeletonComponent,
    FleetEmptyStateComponent,
    FleetErrorStateComponent,
  ],
  templateUrl: './customers.page.html',
  styleUrl: './customers.page.scss',
})
export class CustomersPage implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly repo = inject(CUSTOMER_REPOSITORY);
  private readonly fb = inject(FormBuilder);
  private readonly permissions = inject(PermissionService);
  private readonly toast = inject(FleetToastService);

  readonly items = signal<Customer[]>([]);
  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly showForm = signal(false);
  readonly error = signal<string | null>(null);
  readonly filterValues = signal<FleetFilterValues>({
    search: '',
    type: '',
    status: '',
  });

  readonly canWrite = computed(() => this.permissions.can(FleetPermission.CustomersWrite));
  readonly filtersActive = computed(() => hasActiveFilters(this.filterValues()));
  readonly isEmpty = computed(() => !this.loading() && !this.loadError() && this.items().length === 0);

  readonly filterControls: FleetFilterControl[] = [
    {
      key: 'search',
      label: 'Buscar',
      type: 'text',
      placeholder: 'Nombre, documento, NIT…',
    },
    {
      key: 'type',
      label: 'Tipo',
      type: 'select',
      options: [
        { value: 'PERSON', label: 'Persona' },
        { value: 'COMPANY', label: 'Empresa' },
      ],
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
  ];

  readonly columns: FleetTableColumn<Customer>[] = [
    {
      key: 'name',
      header: 'Nombre',
      value: (c) => customerDisplayName(c),
      className: 'col-name',
    },
    {
      key: 'type',
      header: 'Tipo',
      type: 'badge',
      value: (c) => (c.type === 'PERSON' ? 'Persona' : 'Empresa'),
      cellClass: () => 'tone-muted',
    },
    {
      key: 'document',
      header: 'Documento',
      value: (c) => (c.type === 'PERSON' ? c.documentNumber : c.nit) || '—',
      className: 'col-doc',
    },
    {
      key: 'contact',
      header: 'Contacto',
      value: (c) => c.phone || c.email || '—',
    },
    {
      key: 'status',
      header: 'Estado',
      type: 'badge',
      value: (c) => (c.status === 'ACTIVE' ? 'Activo' : 'Inactivo'),
      cellClass: (c) => (c.status === 'ACTIVE' ? 'tone-ok' : 'tone-warn'),
    },
  ];

  readonly form = this.fb.nonNullable.group({
    type: ['PERSON' as 'PERSON' | 'COMPANY', Validators.required],
    firstName: [''],
    lastName: [''],
    documentType: ['CC'],
    documentNumber: [''],
    legalName: [''],
    tradeName: [''],
    nit: [''],
    contactName: [''],
    phone: [''],
    email: [''],
    address: [''],
    status: ['ACTIVE' as const],
  });

  ngOnInit(): void {
    this.reload();
  }

  onFiltersChange(values: FleetFilterValues): void {
    this.filterValues.set(values);
    this.reload();
  }

  reload(): void {
    this.loading.set(true);
    this.loadError.set(null);
    const f = this.filterValues();
    this.repo
      .list(this.auth.businessId(), {
        search: f['search'] || undefined,
        type: (f['type'] as Customer['type'] | '') || undefined,
        status: (f['status'] as Customer['status'] | '') || undefined,
      })
      .subscribe({
        next: (res) => {
          this.items.set(res.items);
          this.loading.set(false);
        },
        error: (err: Error) => {
          this.loadError.set(err.message || 'No se pudieron cargar los clientes.');
          this.loading.set(false);
        },
      });
  }

  openForm(): void {
    this.showForm.set(true);
    this.error.set(null);
  }

  save(): void {
    this.error.set(null);
    const value = this.form.getRawValue();
    if (value.type === 'PERSON') {
      if (!value.firstName.trim() || !value.documentNumber.trim()) {
        this.form.markAllAsTouched();
        this.error.set('Para persona indica nombres y número de documento.');
        return;
      }
    } else if (!value.legalName.trim() || !value.nit.trim()) {
      this.form.markAllAsTouched();
      this.error.set('Para empresa indica razón social y NIT.');
      return;
    }
    this.repo
      .create(this.auth.businessId(), {
        type: value.type,
        firstName: value.firstName || undefined,
        lastName: value.lastName || undefined,
        documentType: value.documentType || undefined,
        documentNumber: value.documentNumber || undefined,
        legalName: value.legalName || undefined,
        tradeName: value.tradeName || undefined,
        nit: value.nit || undefined,
        contactName: value.contactName || undefined,
        phone: value.phone || undefined,
        email: value.email || undefined,
        address: value.address || undefined,
        status: value.status,
      })
      .subscribe({
        next: () => {
          this.showForm.set(false);
          this.form.reset({
            type: 'PERSON',
            documentType: 'CC',
            status: 'ACTIVE',
            firstName: '',
            lastName: '',
            documentNumber: '',
            legalName: '',
            tradeName: '',
            nit: '',
            contactName: '',
            phone: '',
            email: '',
            address: '',
          });
          this.toast.success('Cliente creado');
          this.reload();
        },
        error: (err: Error) => this.error.set(err.message),
      });
  }
}
