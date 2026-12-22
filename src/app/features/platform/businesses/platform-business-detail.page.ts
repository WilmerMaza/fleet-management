/**
 * Detalle de empresa en consola plataforma: datos, miembros, invitaciones.
 * El H1 es shared element con el nombre del listado (KMDS-006).
 */
import { DatePipe } from '@angular/common';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { forkJoin, of } from 'rxjs';
import { catchError, finalize, switchMap } from 'rxjs/operators';
import { BreadcrumbService } from '../../../core/navigation/breadcrumb.service';
import { APP_ROUTES } from '../../../core/navigation/routes';
import { PermissionService } from '../../../core/permissions/permission.service';
import { FleetPermission } from '../../../core/permissions/permissions';
import {
  BusinessLineId,
  PlatformBusinessDetail,
  PlatformBusinessMember,
  PlatformInvitation,
  PlatformModuleCatalogItem,
  PlatformPlan,
} from '../../../data-access/models';
import { PLATFORM_BUSINESS_REPOSITORY } from '../../../data-access/tokens/repositories.tokens';
import { FleetBadgeComponent } from '../../../shared/badge/fleet-badge';
import { FleetEmptyStateComponent } from '../../../shared/empty-state/fleet-empty-state';
import { FleetErrorStateComponent } from '../../../shared/error-state/fleet-error-state';
import {
  entityTransitionName,
  injectEntityPreview,
} from '../../../shared/motion/fleet-entity-preview';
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

const LINE_LABEL: Record<BusinessLineId, string> = {
  gestion: 'KONTI Gestión',
  comercio: 'KONTI Comercio',
  conecta: 'KONTI Conecta',
  inteligencia: 'KONTI Inteligencia',
};

interface ModuleRowView {
  code: string;
  name: string;
  description: string;
  lineId: BusinessLineId;
  isCore: boolean;
  enabled: boolean;
  sourceLabel: string;
  sourceTone: 'ok' | 'info' | 'warn' | 'danger' | 'neutral';
  hasOverride: boolean;
}

interface ModuleLineGroupView {
  lineId: BusinessLineId;
  lineLabel: string;
  modules: ModuleRowView[];
}

@Component({
  selector: 'app-platform-business-detail-page',
  imports: [
    DatePipe,
    RouterLink,
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatProgressBarModule,
    MatSelectModule,
    MatSlideToggleModule,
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
  /** Encabezado provisional enviado por el listado; solo mientras carga (KMDS-006). */
  readonly preview = signal(
    injectEntityPreview('business', this.route.snapshot.paramMap.get('id')),
  );
  readonly transitionName = (id: string) => entityTransitionName('business', id);
  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly statusPending = signal(false);
  readonly invitePending = signal(false);
  readonly planPending = signal(false);
  readonly modulePending = signal<string | null>(null);
  readonly business = signal<PlatformBusinessDetail | null>(null);
  readonly members = signal<PlatformBusinessMember[]>([]);
  readonly invitations = signal<PlatformInvitation[]>([]);
  readonly plans = signal<PlatformPlan[]>([]);
  readonly moduleCatalog = signal<PlatformModuleCatalogItem[]>([]);
  readonly selectedPlanCode = signal('');

  readonly canWrite = computed(() => this.permissions.can(FleetPermission.PlatformBusinessesWrite));
  readonly planChanged = computed(() => {
    const currentCode = this.business()?.plan?.code ?? '';
    return Boolean(this.selectedPlanCode()) && this.selectedPlanCode() !== currentCode;
  });
  readonly moduleGroups = computed<ModuleLineGroupView[]>(() => {
    const detail = this.business();
    const catalog = this.moduleCatalog();
    if (!detail || catalog.length === 0) return [];
    const effective = new Set(detail.effectiveModules ?? []);
    const overrides = new Map(
      (detail.moduleOverrides ?? []).map((ov) => [ov.moduleCode, ov.enabled]),
    );
    const groups = new Map<BusinessLineId, ModuleRowView[]>();
    for (const item of catalog) {
      const enabled = effective.has(item.code);
      const override = overrides.get(item.code);
      let sourceLabel = 'No incluido';
      let sourceTone: ModuleRowView['sourceTone'] = 'neutral';
      if (override === true) {
        sourceLabel = 'Override activo';
        sourceTone = 'ok';
      } else if (override === false) {
        sourceLabel = 'Override inactivo';
        sourceTone = 'warn';
      } else if (item.isCore) {
        sourceLabel = 'Core';
        sourceTone = 'info';
      } else if (enabled) {
        sourceLabel = 'Plan';
        sourceTone = 'ok';
      }
      const list = groups.get(item.lineId) ?? [];
      list.push({
        code: item.code,
        name: item.name,
        description: item.description,
        lineId: item.lineId,
        isCore: item.isCore,
        enabled,
        sourceLabel,
        sourceTone,
        hasOverride: override !== undefined,
      });
      groups.set(item.lineId, list);
    }
    return [...groups.entries()].map(([lineId, modules]) => ({
      lineId,
      lineLabel: LINE_LABEL[lineId] ?? lineId,
      modules,
    }));
  });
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
    { key: 'fullName', header: 'Nombre', value: (row) => row.fullName, card: 'title' },
    { key: 'email', header: 'Correo', value: (row) => row.email, card: 'meta' },
    {
      key: 'roleCodes',
      header: 'Roles',
      value: (row) => row.roleCodes.join(', ') || '—',
    },
    {
      key: 'status',
      card: 'meta',
      header: 'Estado',
      value: (row) => (row.status === 'ACTIVE' ? 'Activo' : 'Inactivo'),
    },
  ];

  readonly invitationColumns: FleetTableColumn<PlatformInvitation>[] = [
    { key: 'email', header: 'Correo', value: (row) => row.email, card: 'title' },
    { key: 'roleCode', header: 'Rol', value: (row) => row.roleCode, card: 'meta' },
    {
      key: 'status',
      card: 'meta',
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
          if (this.preview()?.id !== id) {
            this.preview.set(null);
          }
          this.loading.set(true);
          this.loadError.set(null);
          return forkJoin({
            business: this.repo.getById(id),
            members: this.repo.listMembers(id).pipe(catchError(() => of([]))),
            invitations: this.repo.listInvitations(id).pipe(catchError(() => of([]))),
            plansCatalog: this.repo
              .listPlans()
              .pipe(catchError(() => of({ data: [], catalog: [] }))),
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
        this.plans.set(bundle.plansCatalog.data);
        this.moduleCatalog.set(bundle.plansCatalog.catalog);
        this.selectedPlanCode.set(bundle.business.plan?.code ?? '');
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

  savePlan(): void {
    const current = this.business();
    const planCode = this.selectedPlanCode();
    if (!current || !planCode || this.planPending()) return;
    this.planPending.set(true);
    this.repo
      .updatePlan(current.id, planCode)
      .pipe(finalize(() => this.planPending.set(false)))
      .subscribe({
        next: (updated) => {
          this.business.set(updated);
          this.selectedPlanCode.set(updated.plan?.code ?? '');
          this.toast.success(`Plan actualizado a ${updated.plan?.name ?? planCode}.`);
        },
        error: (err: Error) => this.toast.error(err.message || 'No se pudo actualizar el plan'),
      });
  }

  toggleModule(moduleCode: string, enabled: boolean): void {
    const current = this.business();
    if (!current || this.modulePending()) return;
    const isCore = this.moduleCatalog().some((m) => m.code === moduleCode && m.isCore);
    const defaultEnabled = isCore || (current.plan?.modules ?? []).includes(moduleCode);
    const matchesPlan = defaultEnabled === enabled;
    this.modulePending.set(moduleCode);
    this.repo
      .updateModules(current.id, [{ moduleCode, enabled: matchesPlan ? null : enabled }])
      .pipe(finalize(() => this.modulePending.set(null)))
      .subscribe({
        next: (updated) => {
          this.business.set(updated);
          this.toast.success(enabled ? 'Módulo habilitado.' : 'Módulo deshabilitado.');
        },
        error: (err: Error) => this.toast.error(err.message || 'No se pudo actualizar el módulo'),
      });
  }

  resetModuleOverride(moduleCode: string): void {
    const current = this.business();
    if (!current || this.modulePending()) return;
    this.modulePending.set(moduleCode);
    this.repo
      .updateModules(current.id, [{ moduleCode, enabled: null }])
      .pipe(finalize(() => this.modulePending.set(null)))
      .subscribe({
        next: (updated) => {
          this.business.set(updated);
          this.toast.success('Módulo restablecido al plan.');
        },
        error: (err: Error) => this.toast.error(err.message || 'No se pudo restablecer el módulo'),
      });
  }

  memberRowLabel = (row: PlatformBusinessMember) => row.fullName;
  invitationRowLabel = (row: PlatformInvitation) => row.email;
}
