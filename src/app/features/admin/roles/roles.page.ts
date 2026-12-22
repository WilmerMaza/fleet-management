/**
 * Listado de roles del negocio y acceso a la matriz de permisos.
 *
 * Alta y edición van a `/app/roles/new` y `/app/roles/:id`. Eliminar pide
 * confirmación y recarga el catálogo de `PermissionService`.
 */
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { AuthService } from '../../../core/auth/auth.service';
import { APP_ROUTES, roleEditPath } from '../../../core/navigation/routes';
import { grantedModuleCount, matrixFromCodes } from './utils/role-permission-matrix';
import { PermissionService } from '../../../core/permissions/permission.service';
import { FleetPermission } from '../../../core/permissions/permissions';
import { Role } from '../../../data-access/models';
import { ROLE_REPOSITORY } from '../../../data-access/tokens/repositories.tokens';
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
  selector: 'app-roles-page',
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
  templateUrl: './roles.page.html',
  styleUrl: './roles.page.scss',
})
export class RolesPage implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly repo = inject(ROLE_REPOSITORY);
  private readonly permissions = inject(PermissionService);
  private readonly router = inject(Router);
  private readonly dialogs = inject(FleetDialogService);
  private readonly toast = inject(FleetToastService);

  readonly newRolePath = APP_ROUTES.rolesNew;
  readonly canWrite = () => this.permissions.can(FleetPermission.RolesWrite);
  /** El API autoriza el borrado con `roles.write` (no existe `roles.delete`). */
  readonly canDelete = this.canWrite;

  readonly roles = signal<Role[]>([]);
  readonly loading = signal(true);
  readonly loaded = signal(false);
  readonly loadError = signal<string | null>(null);
  readonly filterValues = signal<FleetFilterValues>({ search: '', kind: '' });
  readonly reloading = computed(() => this.loading() && this.loaded());

  readonly filtersActive = computed(() => hasActiveFilters(this.filterValues()));
  readonly filteredRoles = computed(() => {
    const f = this.filterValues();
    let list = this.roles();
    const q = (f['search'] || '').toLowerCase();
    if (q) {
      list = list.filter(
        (role) =>
          role.name.toLowerCase().includes(q) ||
          role.code.toLowerCase().includes(q) ||
          (role.description ?? '').toLowerCase().includes(q),
      );
    }
    if (f['kind'] === 'system') {
      list = list.filter((role) => role.isSystem);
    } else if (f['kind'] === 'custom') {
      list = list.filter((role) => !role.isSystem);
    }
    return list;
  });

  readonly isEmpty = computed(
    () => !this.loading() && !this.loadError() && this.filteredRoles().length === 0,
  );
  readonly resultSummary = computed(() => {
    if (this.loading() || this.loadError()) {
      return null;
    }
    const total = this.filteredRoles().length;
    return `${total.toLocaleString('es-CO')} ${total === 1 ? 'rol' : 'roles'}`;
  });

  readonly filterControls: FleetFilterControl[] = [
    {
      key: 'search',
      label: 'Buscar',
      type: 'text',
      placeholder: 'Nombre o código…',
    },
    {
      key: 'kind',
      label: 'Tipo',
      type: 'select',
      options: [
        { value: 'system', label: 'Sistema' },
        { value: 'custom', label: 'Personalizado' },
      ],
    },
  ];

  readonly columns: FleetTableColumn<Role>[] = [
    {
      key: 'name',
      card: 'title',
      header: 'Rol',
      value: (role) => role.name,
      className: 'col-name',
      link: (role) => (this.canWrite() ? roleEditPath(role.id) : null),
    },
    { key: 'code', header: 'Código', value: (role) => role.code },
    {
      key: 'kind',
      card: 'badge',
      header: 'Tipo',
      type: 'badge',
      value: (role) => (role.isSystem ? 'Sistema' : 'Personalizado'),
      cellClass: (role) => (role.isSystem ? 'tone-info' : 'tone-neutral'),
    },
    {
      key: 'permissions',
      card: 'meta',
      header: 'Acceso',
      value: (role) => {
        const total = grantedModuleCount(matrixFromCodes(role.permissionCodes));
        return total === 1 ? '1 módulo' : `${total} módulos`;
      },
    },
  ];

  readonly rowActions = computed<FleetTableAction<Role>[]>(() => {
    const actions: FleetTableAction<Role>[] = [];
    if (this.canWrite()) {
      actions.push({ id: 'edit', label: 'Editar', icon: 'edit' });
    }
    if (this.canDelete()) {
      actions.push({
        id: 'delete',
        label: 'Eliminar',
        icon: 'delete',
        danger: true,
        visible: (role) => !role.isSystem,
      });
    }
    return actions;
  });

  ngOnInit(): void {
    this.reload();
  }

  goNew(): void {
    void this.router.navigateByUrl(this.newRolePath);
  }

  onFiltersChange(values: FleetFilterValues): void {
    this.filterValues.set(values);
  }

  onRowAction(event: { action: FleetTableAction<Role>; row: Role }): void {
    if (event.action.id === 'edit') {
      void this.router.navigateByUrl(roleEditPath(event.row.id));
      return;
    }
    if (event.action.id === 'delete') {
      this.confirmDelete(event.row);
    }
  }

  reload(): void {
    this.loading.set(true);
    this.loadError.set(null);
    this.repo.list(this.auth.businessId()).subscribe({
      next: (roles) => {
        this.roles.set(roles);
        this.loaded.set(true);
        this.loading.set(false);
      },
      error: (err: Error) => {
        this.loadError.set(err.message || 'No se pudieron cargar los roles.');
        this.loading.set(false);
      },
    });
  }

  private confirmDelete(role: Role): void {
    this.dialogs
      .confirm({
        title: `Eliminar ${role.name}`,
        message:
          'Esta acción no se puede deshacer. Si algún usuario aún tiene este rol, primero debes asignarle otro.',
        confirmLabel: 'Eliminar',
        tone: 'danger',
      })
      .subscribe((ok) => {
        if (ok !== true) {
          return;
        }
        this.repo.delete(this.auth.businessId(), role.id).subscribe({
          next: () => {
            this.toast.success(`Se eliminó el rol ${role.name}.`);
            this.permissions.reload();
            this.reload();
          },
          error: (err: Error) => this.toast.error(err.message || 'No se pudo eliminar el rol.'),
        });
      });
  }
}
