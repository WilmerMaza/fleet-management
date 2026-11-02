/**
 * Usuarios del negocio — shared UI Fleet.
 *
 * Solo lectura: no hay alta ni acciones de fila. El filtro es en cliente. El
 * resumen cuenta los usuarios ya filtrados tras una carga correcta.
 */
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { AuthService } from '../../../core/auth/auth.service';
import { AUTH_REPOSITORY } from '../../../data-access/tokens/repositories.tokens';
import { User } from '../../../data-access/models';
import { FleetEmptyStateComponent } from '../../../shared/empty-state/fleet-empty-state';
import { FleetErrorStateComponent } from '../../../shared/error-state/fleet-error-state';
import {
  FleetFilterControl,
  FleetFilterValues,
  hasActiveFilters,
} from '../../../shared/filters/fleet-filters.models';
import { FleetFiltersComponent } from '../../../shared/filters/fleet-filters';
import { FleetPageHeaderComponent } from '../../../shared/page-header/fleet-page-header';
import { FleetSkeletonComponent } from '../../../shared/skeleton/fleet-skeleton';
import { FleetTableColumn } from '../../../shared/table/fleet-table.models';
import { FleetTableComponent } from '../../../shared/table/fleet-table';

@Component({
  selector: 'app-users-page',
  imports: [
    FleetPageHeaderComponent,
    FleetFiltersComponent,
    FleetTableComponent,
    FleetSkeletonComponent,
    FleetEmptyStateComponent,
    FleetErrorStateComponent,
  ],
  templateUrl: './users.page.html',
  styleUrl: './users.page.scss',
})
export class UsersPage implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly repo = inject(AUTH_REPOSITORY);

  readonly users = signal<User[]>([]);
  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly filterValues = signal<FleetFilterValues>({ search: '', status: '' });

  readonly filtersActive = computed(() => hasActiveFilters(this.filterValues()));
  readonly filteredUsers = computed(() => {
    const f = this.filterValues();
    let list = this.users();
    const q = (f['search'] || '').toLowerCase();
    if (q) {
      list = list.filter(
        (u) =>
          u.fullName.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          u.roleCodes.some((r) => r.toLowerCase().includes(q)),
      );
    }
    if (f['status']) {
      list = list.filter((u) => u.status === f['status']);
    }
    return list;
  });

  readonly isEmpty = computed(
    () => !this.loading() && !this.loadError() && this.filteredUsers().length === 0,
  );
  readonly resultSummary = computed(() => {
    if (this.loading() || this.loadError()) {
      return null;
    }
    const total = this.filteredUsers().length;
    return `${total.toLocaleString('es-CO')} ${total === 1 ? 'usuario' : 'usuarios'}`;
  });

  readonly filterControls: FleetFilterControl[] = [
    {
      key: 'search',
      label: 'Buscar',
      type: 'text',
      placeholder: 'Nombre, email, rol…',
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

  readonly columns: FleetTableColumn<User>[] = [
    {
      key: 'fullName',
      header: 'Nombre',
      value: (u) => u.fullName,
      className: 'col-name',
    },
    { key: 'email', header: 'Email', value: (u) => u.email },
    {
      key: 'roles',
      header: 'Roles',
      value: (u) => u.roleCodes.join(', '),
    },
    {
      key: 'status',
      header: 'Estado',
      type: 'badge',
      value: (u) => (u.status === 'ACTIVE' ? 'Activo' : 'Inactivo'),
      cellClass: (u) => (u.status === 'ACTIVE' ? 'tone-ok' : 'tone-muted'),
    },
  ];

  ngOnInit(): void {
    this.reload();
  }

  onFiltersChange(values: FleetFilterValues): void {
    this.filterValues.set(values);
  }

  reload(): void {
    this.loading.set(true);
    this.loadError.set(null);
    this.repo.listUsers(this.auth.businessId()).subscribe({
      next: (users) => {
        this.users.set(users);
        this.loading.set(false);
      },
      error: (err: Error) => {
        this.loadError.set(err.message || 'No se pudieron cargar los usuarios.');
        this.loading.set(false);
      },
    });
  }
}
