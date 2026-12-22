/**
 * Directorio de usuarios: miembros activos e invitaciones pendientes.
 *
 * Las invitaciones no crean usuario hasta aceptarse; por eso viven en una
 * sección aparte con reenvío y cancelación. Filtro de miembros en cliente.
 */
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { AuthService } from '../../../core/auth/auth.service';
import { APP_ROUTES, userEditPath } from '../../../core/navigation/routes';
import { PermissionService } from '../../../core/permissions/permission.service';
import { FleetPermission } from '../../../core/permissions/permissions';
import { BusinessInvitation, Role, User } from '../../../data-access/models';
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

const INVITE_STATUS_LABEL: Record<string, string> = {
  PENDING: 'Pendiente',
  ACCEPTED: 'Aceptada',
  EXPIRED: 'Expirada',
  REVOKED: 'Cancelada',
};

@Component({
  selector: 'app-users-page',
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
  readonly invitations = signal<BusinessInvitation[]>([]);
  readonly roles = signal<Role[]>([]);
  readonly loading = signal(true);
  readonly loaded = signal(false);
  readonly loadError = signal<string | null>(null);
  readonly filterValues = signal<FleetFilterValues>({ search: '', status: '' });
  readonly reloading = computed(() => this.loading() && this.loaded());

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

  readonly pendingInvitations = computed(() =>
    this.invitations().filter((row) => row.status === 'PENDING'),
  );

  readonly isEmpty = computed(
    () =>
      !this.loading() &&
      !this.loadError() &&
      this.filteredUsers().length === 0 &&
      this.pendingInvitations().length === 0,
  );
  readonly resultSummary = computed(() => {
    if (this.loading() || this.loadError()) {
      return null;
    }
    const members = this.filteredUsers().length;
    const pending = this.pendingInvitations().length;
    const memberLabel = `${members.toLocaleString('es-CO')} ${members === 1 ? 'usuario' : 'usuarios'}`;
    if (!pending) {
      return memberLabel;
    }
    return `${memberLabel} · ${pending.toLocaleString('es-CO')} ${pending === 1 ? 'invitación' : 'invitaciones'}`;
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
      card: 'title',
      header: 'Nombre',
      value: (user) => user.fullName,
      className: 'col-name',
      link: (user) => (this.canWrite() ? userEditPath(user.id) : null),
    },
    { key: 'email', header: 'Email', value: (user) => user.email },
    {
      key: 'roles',
      card: 'meta',
      header: 'Roles',
      value: (user) => user.roleCodes.map((code) => this.roleNames().get(code) ?? code).join(', '),
    },
    {
      key: 'status',
      card: 'badge',
      header: 'Estado',
      type: 'badge',
      value: (user) => (user.status === 'ACTIVE' ? 'Activo' : 'Inactivo'),
      cellClass: (user) => (user.status === 'ACTIVE' ? 'tone-ok' : 'tone-muted'),
    },
  ];

  readonly invitationColumns: FleetTableColumn<BusinessInvitation>[] = [
    {
      key: 'email',
      header: 'Email',
      value: (row) => row.email,
      className: 'col-name',
      card: 'title',
    },
    {
      key: 'role',
      card: 'meta',
      header: 'Rol',
      value: (row) => this.roleNames().get(row.roleCode) ?? row.roleCode,
    },
    {
      key: 'status',
      card: 'badge',
      header: 'Estado',
      type: 'badge',
      value: (row) => INVITE_STATUS_LABEL[row.status] ?? row.status,
      cellClass: (row) =>
        row.status === 'PENDING'
          ? 'tone-warn'
          : row.status === 'ACCEPTED'
            ? 'tone-ok'
            : 'tone-muted',
    },
    {
      key: 'expiresAt',
      card: 'meta',
      header: 'Expira',
      type: 'date',
      value: (row) => row.expiresAt,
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

  readonly invitationActions = computed<FleetTableAction<BusinessInvitation>[]>(() => {
    if (!this.canWrite()) {
      return [];
    }
    return [
      {
        id: 'resend',
        label: 'Reenviar',
        icon: 'send',
        visible: (row) => row.status === 'PENDING',
      },
      {
        id: 'revoke',
        label: 'Cancelar invitación',
        icon: 'cancel',
        danger: true,
        visible: (row) => row.status === 'PENDING',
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

  onInvitationAction(event: {
    action: FleetTableAction<BusinessInvitation>;
    row: BusinessInvitation;
  }): void {
    if (event.action.id === 'resend') {
      this.resendInvitation(event.row);
      return;
    }
    if (event.action.id === 'revoke') {
      this.confirmRevoke(event.row);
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
    forkJoin({
      users: this.repo.listUsers(businessId),
      invitations: this.repo.listInvitations(businessId).pipe(catchError(() => of([]))),
    }).subscribe({
      next: ({ users, invitations }) => {
        this.users.set(users);
        this.invitations.set(invitations);
        this.loaded.set(true);
        this.loading.set(false);
      },
      error: (err: Error) => {
        this.loadError.set(err.message || 'No se pudieron cargar los usuarios.');
        this.loading.set(false);
      },
    });
  }

  private resendInvitation(row: BusinessInvitation): void {
    this.repo.resendInvitation(this.auth.businessId(), row.id).subscribe({
      next: (result) => {
        if (result.emailSent) {
          this.toast.success(`Invitación reenviada a ${row.email}.`);
        } else {
          this.toast.error(
            'No se pudo enviar el correo. Revisa la configuración de notificaciones e inténtalo de nuevo.',
          );
        }
        this.reload();
      },
      error: (err: Error) => this.toast.error(err.message || 'No se pudo reenviar la invitación.'),
    });
  }

  private confirmRevoke(row: BusinessInvitation): void {
    this.dialogs
      .confirm({
        title: `¿Cancelar invitación a ${row.email}?`,
        message: 'El enlace dejará de servir. Después podrás invitar de nuevo el mismo correo.',
        confirmLabel: 'Cancelar invitación',
        tone: 'danger',
      })
      .subscribe((ok) => {
        if (ok !== true) {
          return;
        }
        this.repo.revokeInvitation(this.auth.businessId(), row.id).subscribe({
          next: () => {
            this.toast.success(`Invitación a ${row.email} cancelada.`);
            this.reload();
          },
          error: (err: Error) =>
            this.toast.error(err.message || 'No se pudo cancelar la invitación.'),
        });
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
        ...(inactivate ? { tone: 'warning' as const } : {}),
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
