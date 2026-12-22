/**
 * Listado de proveedores con alta, edición e (in)activación.
 */
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { AuthService } from '../../core/auth/auth.service';
import { APP_ROUTES, supplierEditPath } from '../../core/navigation/routes';
import { PermissionService } from '../../core/permissions/permission.service';
import { FleetPermission } from '../../core/permissions/permissions';
import { Supplier } from '../../data-access/models';
import { SUPPLIER_REPOSITORY } from '../../data-access/tokens/repositories.tokens';
import { FleetDialogService } from '../../shared/dialogs/fleet-dialog.service';
import { FleetEmptyStateComponent } from '../../shared/empty-state/fleet-empty-state';
import { FleetErrorStateComponent } from '../../shared/error-state/fleet-error-state';
import {
  FleetFilterControl,
  FleetFilterValues,
  hasActiveFilters,
} from '../../shared/filters/fleet-filters.models';
import { FleetFiltersComponent } from '../../shared/filters/fleet-filters';
import { FleetPageHeaderComponent } from '../../shared/page-header/fleet-page-header';
import { FleetSkeletonComponent } from '../../shared/skeleton/fleet-skeleton';
import { FleetTableAction, FleetTableColumn } from '../../shared/table/fleet-table.models';
import { FleetTableComponent } from '../../shared/table/fleet-table';
import { FleetToastService } from '../../shared/toast/fleet-toast.service';
import { SUPPLIER_PAGE_COPY } from './constants/supplier-form.constants';

@Component({
  selector: 'app-suppliers-page',
  imports: [
    RouterLink,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    FleetPageHeaderComponent,
    FleetFiltersComponent,
    FleetTableComponent,
    FleetSkeletonComponent,
    FleetEmptyStateComponent,
    FleetErrorStateComponent,
  ],
  templateUrl: './suppliers.page.html',
  styleUrl: './suppliers.page.scss',
})
export class SuppliersPage implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly repo = inject(SUPPLIER_REPOSITORY);
  private readonly permissions = inject(PermissionService);
  private readonly router = inject(Router);
  private readonly toast = inject(FleetToastService);
  private readonly dialogs = inject(FleetDialogService);
  private readonly destroyRef = inject(DestroyRef);

  readonly copy = SUPPLIER_PAGE_COPY;
  readonly newPath = APP_ROUTES.suppliersNew;

  readonly canWrite = computed(() => this.permissions.can(FleetPermission.SuppliersWrite));

  readonly items = signal<Supplier[]>([]);
  readonly loading = signal(true);
  readonly loaded = signal(false);
  readonly loadError = signal<string | null>(null);
  readonly filterValues = signal<FleetFilterValues>({ search: '', status: '' });

  readonly filterControls: FleetFilterControl[] = [
    { key: 'search', label: 'Buscar', type: 'text', placeholder: 'Nombre, NIT o contacto…' },
    {
      key: 'status',
      label: 'Estado',
      type: 'select',
      options: [
        { value: 'active', label: 'Activos' },
        { value: 'inactive', label: 'Inactivos' },
      ],
    },
  ];

  readonly filtered = computed(() => {
    const f = this.filterValues();
    let rows = this.items();
    const q = (f['search'] || '').trim().toLowerCase();
    if (q) {
      rows = rows.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          (s.nit ?? '').toLowerCase().includes(q) ||
          (s.contactName ?? '').toLowerCase().includes(q),
      );
    }
    if (f['status'] === 'active') rows = rows.filter((s) => s.isActive);
    if (f['status'] === 'inactive') rows = rows.filter((s) => !s.isActive);
    return rows;
  });

  readonly filtersActive = computed(() => hasActiveFilters(this.filterValues()));
  readonly empty = computed(
    () => this.loaded() && !this.loadError() && this.filtered().length === 0,
  );
  readonly reloading = computed(() => this.loading() && this.loaded());
  readonly rowLabel = (s: Supplier) => s.name;

  readonly columns: FleetTableColumn<Supplier>[] = [
    { key: 'name', header: 'Proveedor', value: (s) => s.name, minWidth: '12rem', card: 'title' },
    {
      key: 'nit',
      card: 'meta',
      header: 'NIT',
      value: (s) => s.nit?.trim() || '—',
      minWidth: '8rem',
    },
    {
      key: 'contact',
      header: 'Contacto',
      value: (s) => s.contactName?.trim() || s.phone?.trim() || '—',
      minWidth: '10rem',
    },
    {
      key: 'status',
      card: 'badge',
      header: 'Estado',
      type: 'badge',
      value: (s) => (s.isActive ? 'Activo' : 'Inactivo'),
      cellClass: (s) => (s.isActive ? 'tone-ok' : 'tone-neutral'),
    },
  ];

  readonly actions: FleetTableAction<Supplier>[] = [
    {
      id: 'edit',
      label: 'Editar',
      icon: 'edit',
      visible: () => this.canWrite(),
    },
    {
      id: 'toggle',
      label: 'Activar / desactivar',
      icon: 'toggle_on',
      visible: () => this.canWrite(),
    },
  ];

  ngOnInit(): void {
    this.reload();
  }

  reload(): void {
    this.loading.set(true);
    this.loadError.set(null);
    this.repo
      .list(this.auth.businessId())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (rows) => {
          this.items.set(rows);
          this.loaded.set(true);
          this.loading.set(false);
        },
        error: (err: Error) => {
          this.loadError.set(err.message || this.copy.listLoadError);
          this.loading.set(false);
        },
      });
  }

  onFiltersChange(values: FleetFilterValues): void {
    this.filterValues.set(values);
  }

  goNew(): void {
    void this.router.navigateByUrl(this.newPath);
  }

  onAction(event: { action: FleetTableAction<Supplier>; row: Supplier }): void {
    if (event.action.id === 'edit') {
      void this.router.navigateByUrl(supplierEditPath(event.row.id));
      return;
    }
    if (event.action.id === 'toggle') {
      this.toggleActive(event.row);
    }
  }

  onRowActivate(row: Supplier): void {
    if (this.canWrite()) {
      void this.router.navigateByUrl(supplierEditPath(row.id));
    }
  }

  private toggleActive(row: Supplier): void {
    const next = !row.isActive;
    this.dialogs
      .confirm({
        title: next ? '¿Activar proveedor?' : '¿Desactivar proveedor?',
        message: next
          ? `“${row.name}” podrá usarse en nuevas recepciones.`
          : `“${row.name}” no estará disponible en nuevas recepciones. El historial no cambia.`,
        confirmLabel: next ? 'Activar' : 'Desactivar',
        cancelLabel: 'Cancelar',
        tone: next ? 'primary' : 'warning',
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((ok) => {
        if (!ok) {
          return;
        }
        this.repo.setActive(this.auth.businessId(), row.id, next).subscribe({
          next: (updated) => {
            this.items.update((rows) => rows.map((s) => (s.id === updated.id ? updated : s)));
            this.toast.success(next ? 'Proveedor activado' : 'Proveedor desactivado');
          },
          error: (err: Error) => {
            this.toast.error(err.message || 'No se pudo cambiar el estado.');
          },
        });
      });
  }
}
