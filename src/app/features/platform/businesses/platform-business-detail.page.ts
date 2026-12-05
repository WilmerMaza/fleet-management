/**
 * Detalle de empresa en consola plataforma: datos, miembros, invitaciones.
 */
import { DatePipe } from '@angular/common';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { forkJoin, of } from 'rxjs';
import { catchError, finalize, switchMap } from 'rxjs/operators';
import { BreadcrumbService } from '../../../core/navigation/breadcrumb.service';
import { APP_ROUTES } from '../../../core/navigation/routes';
import { PermissionService } from '../../../core/permissions/permission.service';
import { FleetPermission } from '../../../core/permissions/permissions';
import {
  PlatformBusinessDetail,
  PlatformBusinessMember,
  PlatformInvitation,
} from '../../../data-access/models';
import { PLATFORM_BUSINESS_REPOSITORY } from '../../../data-access/tokens/repositories.tokens';
import { FleetBadgeComponent } from '../../../shared/badge/fleet-badge';
import { FleetEmptyStateComponent } from '../../../shared/empty-state/fleet-empty-state';
import { FleetErrorStateComponent } from '../../../shared/error-state/fleet-error-state';
import { FleetPageHeaderComponent } from '../../../shared/page-header/fleet-page-header';
import { FleetSkeletonComponent } from '../../../shared/skeleton/fleet-skeleton';
import { FleetTableComponent } from '../../../shared/table/fleet-table';
import { FleetTableColumn } from '../../../shared/table/fleet-table.models';
import { FleetToastService } from '../../../shared/toast/fleet-toast.service';
import { Title } from '@angular/platform-browser';

const STATUS_LABEL: Record<string, string> = {
  ACTIVE: 'Activa',
  PENDING: 'Pendiente',
  SUSPENDED: 'Suspendida',
  REJECTED: 'Rechazada',
};

const INVITE_STATUS: Record<string, string> = {
  PENDING: 'Pendiente',
  ACCEPTED: 'Aceptada',
  EXPIRED: 'Expirada',
  REVOKED: 'Revocada',
};

@Component({
  selector: 'app-platform-business-detail-page',
  imports: [
    DatePipe,
    RouterLink,
    ReactiveFormsModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    FleetPageHeaderComponent,
    FleetBadgeComponent,
    FleetSkeletonComponent,
    FleetErrorStateComponent,
    FleetEmptyStateComponent,
    FleetTableComponent,
  ],
  templateUrl: './platform-business-detail.page.html',
  styleUrl: './platform-business-detail.page.scss',
})
export class PlatformBusinessDetailPage {
  private readonly repo = inject(PLATFORM_BUSINESS_REPOSITORY);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  private readonly permissions = inject(PermissionService);
  private readonly toast = inject(FleetToastService);
  private readonly breadcrumbs = inject(BreadcrumbService);
  private readonly documentTitle = inject(Title);

  readonly listPath = APP_ROUTES.adminBusinesses;
  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly statusPending = signal(false);
  readonly invitePending = signal(false);
  readonly business = signal<PlatformBusinessDetail | null>(null);
  readonly members = signal<PlatformBusinessMember[]>([]);
  readonly invitations = signal<PlatformInvitation[]>([]);

  readonly canWrite = computed(() => this.permissions.can(FleetPermission.PlatformBusinessesWrite));
  readonly statusLabel = computed(() => {
    const status = this.business()?.status;
    return status ? (STATUS_LABEL[status] ?? status) : '';
  });
  readonly statusTone = computed(() => {
    const status = this.business()?.status;
    if (status === 'ACTIVE') return 'ok' as const;
    if (status === 'SUSPENDED') return 'danger' as const;
    return 'neutral' as const;
  });
  readonly statusActionLabel = computed(() =>
    this.business()?.status === 'SUSPENDED' ? 'Activar' : 'Suspender',
  );

  readonly inviteForm = new FormGroup({
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
    roleCode: new FormControl('ADMIN', { nonNullable: true, validators: [Validators.required] }),
  });

  readonly memberColumns: FleetTableColumn<PlatformBusinessMember>[] = [
    { key: 'fullName', header: 'Nombre', value: (row) => row.fullName },
    { key: 'email', header: 'Correo', value: (row) => row.email },
    {
      key: 'roleCodes',
      header: 'Roles',
      value: (row) => row.roleCodes.join(', ') || '—',
    },
    {
      key: 'status',
      header: 'Estado',
      value: (row) => (row.status === 'ACTIVE' ? 'Activo' : 'Inactivo'),
    },
  ];

  readonly invitationColumns: FleetTableColumn<PlatformInvitation>[] = [
    { key: 'email', header: 'Correo', value: (row) => row.email },
    { key: 'roleCode', header: 'Rol', value: (row) => row.roleCode },
    {
      key: 'status',
      header: 'Estado',
      value: (row) => INVITE_STATUS[row.status] ?? row.status,
    },
    {
      key: 'expiresAt',
      header: 'Expira',
      value: (row) => row.expiresAt,
    },
    {
      key: 'invitedByEmail',
      header: 'Invitó',
      value: (row) => row.invitedByEmail,
    },
  ];

  readonly roleOptions = [
    'ADMIN',
    'OPERATOR',
    'INVENTORY',
    'TECHNICIAN',
    'FLEET_MANAGER',
    'CUSTOMER',
  ] as const;

  constructor() {
    this.route.paramMap
      .pipe(
        switchMap((params) => {
          const id = params.get('id');
          if (!id) {
            this.loadError.set('Empresa no encontrada.');
            this.loading.set(false);
            return of(null);
          }
          this.loading.set(true);
          this.loadError.set(null);
          return forkJoin({
            business: this.repo.getById(id),
            members: this.repo.listMembers(id).pipe(catchError(() => of([]))),
            invitations: this.repo.listInvitations(id).pipe(catchError(() => of([]))),
          }).pipe(
            catchError((err: Error) => {
              this.loadError.set(err.message || 'No se pudo cargar la empresa.');
              this.loading.set(false);
              return of(null);
            }),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((bundle) => {
        if (!bundle) return;
        this.business.set(bundle.business);
        this.members.set(bundle.members);
        this.invitations.set(bundle.invitations);
        this.loading.set(false);
        this.documentTitle.setTitle(`${bundle.business.name} · Plataforma KONTI`);
        this.breadcrumbs.setCurrentLabel(bundle.business.name);
      });
  }

  retry(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) return;
    this.loading.set(true);
    this.loadError.set(null);
    forkJoin({
      business: this.repo.getById(id),
      members: this.repo.listMembers(id).pipe(catchError(() => of([]))),
      invitations: this.repo.listInvitations(id).pipe(catchError(() => of([]))),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (bundle) => {
          this.business.set(bundle.business);
          this.members.set(bundle.members);
          this.invitations.set(bundle.invitations);
          this.loading.set(false);
        },
        error: (err: Error) => {
          this.loadError.set(err.message || 'No se pudo cargar la empresa.');
          this.loading.set(false);
        },
      });
  }

  toggleStatus(): void {
    const current = this.business();
    if (!current || this.statusPending()) return;
    const next = current.status === 'SUSPENDED' ? 'ACTIVE' : 'SUSPENDED';
    this.statusPending.set(true);
    this.repo
      .update(current.id, { status: next })
      .pipe(finalize(() => this.statusPending.set(false)))
      .subscribe({
        next: (updated) => {
          this.business.set(updated);
          this.toast.success(next === 'SUSPENDED' ? 'Empresa suspendida' : 'Empresa activada');
        },
        error: (err: Error) => this.toast.error(err.message || 'No se pudo cambiar el estado'),
      });
  }

  sendInvite(): void {
    const current = this.business();
    if (!current || this.inviteForm.invalid || this.invitePending()) {
      this.inviteForm.markAllAsTouched();
      return;
    }
    const { email, roleCode } = this.inviteForm.getRawValue();
    const trimmedEmail = email.trim();
    this.invitePending.set(true);
    this.repo.createInvitation(current.id, trimmedEmail, roleCode).subscribe({
      next: (created) => {
        this.inviteForm.reset({ email: '', roleCode: 'ADMIN' });
        this.invitePending.set(false);
        if (created.emailSent) {
          this.toast.success(`Invitación enviada a ${trimmedEmail}.`);
        } else {
          this.toast.error(
            'La invitación quedó registrada, pero no pudimos enviar el correo. Configura el proveedor de correo e intenta reenviar.',
          );
        }
        this.repo.listInvitations(current.id).subscribe({
          next: (rows) => this.invitations.set(rows),
          error: () => undefined,
        });
        this.repo.getById(current.id).subscribe({
          next: (detail) => this.business.set(detail),
          error: () => undefined,
        });
      },
      error: (err: Error) => {
        this.invitePending.set(false);
        this.toast.error(err.message || 'No se pudo crear la invitación');
      },
    });
  }

  memberRowLabel = (row: PlatformBusinessMember) => row.fullName;
  invitationRowLabel = (row: PlatformInvitation) => row.email;
}
