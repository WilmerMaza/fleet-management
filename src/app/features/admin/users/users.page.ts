/**
 * Directorio de usuarios: listado, alta, edición e (in)activación.
 *
 * Los roles se muestran con el nombre del catálogo cuando existe. El filtro
 * sigue en cliente. Escritura exige `UsersAdmin`.
 */
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../../../core/auth/auth.service';
import { APP_ROUTES, userEditPath } from '../../../core/navigation/routes';
import { PermissionService } from '../../../core/permissions/permission.service';
import { FleetPermission } from '../../../core/permissions/permissions';
import { Role, User } from '../../../data-access/models';
import { AUTH_REPOSITORY, ROLE_REPOSITORY } from '../../../data-access/tokens/repositories.tokens';
import { FleetDialogService } from '../../../shared/dialogs/fleet-dialog.service';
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
import { FleetTableAction, FleetTableColumn } from '../../../shared/table/fleet-table.models';
import { FleetTableComponent } from '../../../shared/table/fleet-table';
import { FleetToastService } from '../../../shared/toast/fleet-toast.service';

@Component({
  selector: 'app-users-page',
  imports: [
    RouterLink,
    MatButtonModule,
    MatIconModule,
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
  private readonly rolesRepo = inject(ROLE_REPOSITORY);
  private readonly permissions = inject(PermissionService);
  private readonly router = inject(Router);
  private readonly dialogs = inject(FleetDialogService);
  private readonly toast = inject(FleetToastService);

  readonly newUserPath = APP_ROUTES.usersNew;
  readonly canWrite = () => this.permissions.can(FleetPermission.UsersAdmin);

  readonly users = signal<User[]>([]);
  readonly roles = signal<Role[]>([]);
  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly filterValues = signal<FleetFilterValues>({ search: '', status: '' });

  readonly roleNames = computed(() => {
    const map = new Map<string, string>();
    for (const role of this.roles()) {
      map.set(role.code, role.name);
    }
    return map;
  });

  readonly filtersActive = computed(() => hasActiveFilters(this.filterValues()));
  readonly filteredUsers = computed(() => {
    const f = this.filterValues();
    const names = this.roleNames();
    let list = this.users();
    const q = (f['search'] || '').toLowerCase();
    if (q) {
      list = list.filter((user) => {
        const roleHaystack = user.roleCodes
          .flatMap((code) => [code, names.get(code) ?? ''])
          .join(' ')
          .toLowerCase();
        return (
          user.fullName.toLowerCase().includes(q) ||
          user.email.toLowerCase().includes(q) ||
          roleHaystack.includes(q)
        );
      });
    }
    if (f['status']) {
      list = list.filter((user) => user.status === f['status']);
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
      value: (user) => user.fullName,
      className: 'col-name',
      link: (user) => (this.canWrite() ? userEditPath(user.id) : null),
    },
    { key: 'email', header: 'Email', value: (user) => user.email },
    {
      key: 'roles',
      header: 'Roles',
      value: (user) => user.roleCodes.map((code) => this.roleNames().get(code) ?? code).join(', '),
    },
    {
      key: 'status',
      header: 'Estado',
      type: 'badge',
      value: (user) => (user.status === 'ACTIVE' ? 'Activo' : 'Inactivo'),
      cellClass: (user) => (user.status === 'ACTIVE' ? 'tone-ok' : 'tone-muted'),
    },
  ];

  readonly rowActions = computed<FleetTableAction<User>[]>(() => {
    if (!this.canWrite()) {
      return [];
    }
    const selfId = this.auth.user()?.id;
    return [
      { id: 'edit', label: 'Editar', icon: 'edit' },
      {
        id: 'deactivate',
        label: 'Inactivar',
        icon: 'block',
        danger: true,
        visible: (user) => user.status === 'ACTIVE' && user.id !== selfId,
      },
      {
        id: 'activate',
        label: 'Activar',
        icon: 'check_circle',
        visible: (user) => user.status === 'INACTIVE',
      },
    ];
  });

  ngOnInit(): void {
    this.reload();
  }

  goNew(): void {
    void this.router.navigateByUrl(this.newUserPath);
  }

  onFiltersChange(values: FleetFilterValues): void {
    this.filterValues.set(values);
  }

  onRowAction(event: { action: FleetTableAction<User>; row: User }): void {
    if (event.action.id === 'edit') {
      void this.router.navigateByUrl(userEditPath(event.row.id));
      return;
    }
    if (event.action.id === 'deactivate' || event.action.id === 'activate') {
      this.confirmStatus(event.row);
    }
  }

  reload(): void {
    this.loading.set(true);
    this.loadError.set(null);
    const businessId = this.auth.businessId();
    this.rolesRepo.list(businessId).subscribe({
      next: (roles) => this.roles.set(roles),
      error: () => this.roles.set([]),
    });
    this.repo.listUsers(businessId).subscribe({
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

  private confirmStatus(user: User): void {
    const inactivate = user.status === 'ACTIVE';
    this.dialogs
      .confirm({
        title: inactivate ? `¿Inactivar a ${user.fullName}?` : `¿Activar a ${user.fullName}?`,
        message: inactivate
          ? 'No podrá iniciar sesión hasta que lo actives de nuevo.'
          : 'Volverá a poder iniciar sesión con su contraseña.',
        confirmLabel: inactivate ? 'Inactivar' : 'Activar',
        danger: inactivate,
      })
      .subscribe((ok) => {
        if (ok !== true) {
          return;
        }
        this.repo
          .updateUser(this.auth.businessId(), user.id, {
            status: inactivate ? 'INACTIVE' : 'ACTIVE',
          })
          .subscribe({
            next: (updated) => {
              this.toast.success(
                inactivate
                  ? `${updated.fullName} quedó inactivo.`
                  : `${updated.fullName} quedó activo.`,
              );
              this.reload();
            },
            error: (err: Error) => this.toast.error(err.message || 'No se pudo cambiar el estado.'),
          });
      });
  }
}
