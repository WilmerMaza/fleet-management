/**
 * Listado de programas de fidelización / campañas.
 *
 * Con permiso de escritura el nombre enlaza al detalle y es shared element
 * con su H1 (KMDS-006).
 */
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { AuthService } from '../../core/auth/auth.service';
import { APP_ROUTES, loyaltyProgramDetailPath } from '../../core/navigation/routes';
import { PermissionService } from '../../core/permissions/permission.service';
import { FleetPermission } from '../../core/permissions/permissions';
import { LoyaltyProgram, LoyaltyProgramStatus } from '../../data-access/models';
import { LOYALTY_REPOSITORY } from '../../data-access/tokens/repositories.tokens';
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
import { entityPreviewState, entityTransitionName } from '../../shared/motion/fleet-entity-preview';
import { LOYALTY_PAGE_COPY, LOYALTY_STATUS_LABEL } from './constants/loyalty-form.constants';

/** `state` de navegación hacia el detalle: el H1 continúa el nombre (KMDS-006). */
function loyaltyProgramPreviewState(
  program: Pick<LoyaltyProgram, 'id' | 'name'>,
): Record<string, unknown> {
  return entityPreviewState('loyaltyProgram', program.id, program.name);
}

@Component({
  selector: 'app-loyalty-programs-page',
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
  templateUrl: './loyalty-programs.page.html',
  styleUrl: './loyalty-programs.page.scss',
})
export class LoyaltyProgramsPage implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly repo = inject(LOYALTY_REPOSITORY);
  private readonly permissions = inject(PermissionService);
  private readonly router = inject(Router);
  private readonly toast = inject(FleetToastService);
  private readonly dialogs = inject(FleetDialogService);
  private readonly destroyRef = inject(DestroyRef);

  readonly copy = LOYALTY_PAGE_COPY;
  readonly newPath = APP_ROUTES.loyaltyProgramsNew;
  readonly deskPath = APP_ROUTES.loyaltyDesk;

  readonly canWrite = computed(() => this.permissions.can(FleetPermission.LoyaltyWrite));

  readonly items = signal<LoyaltyProgram[]>([]);
  readonly loading = signal(true);
  readonly loaded = signal(false);
  readonly loadError = signal<string | null>(null);
  readonly filterValues = signal<FleetFilterValues>({ search: '', status: '' });

  readonly filterControls: FleetFilterControl[] = [
    { key: 'search', label: 'Buscar', type: 'text', placeholder: 'Nombre del programa…' },
    {
      key: 'status',
      label: 'Estado',
      type: 'select',
      options: [
        { value: 'ACTIVE', label: 'Activo' },
        { value: 'DRAFT', label: 'Borrador' },
        { value: 'PAUSED', label: 'Pausado' },
        { value: 'ARCHIVED', label: 'Archivado' },
      ],
    },
  ];

  readonly filtered = computed(() => {
    const f = this.filterValues();
    let rows = this.items();
    const q = (f['search'] || '').trim().toLowerCase();
    if (q) {
      rows = rows.filter((p) => p.name.toLowerCase().includes(q));
    }
    if (f['status']) {
      rows = rows.filter((p) => p.status === f['status']);
    }
    return rows;
  });

  readonly filtersActive = computed(() => hasActiveFilters(this.filterValues()));
  readonly empty = computed(
    () => this.loaded() && !this.loadError() && this.filtered().length === 0,
  );
  readonly reloading = computed(() => this.loading() && this.loaded());
  readonly rowLabel = (p: LoyaltyProgram) => p.name;

  readonly columns: FleetTableColumn<LoyaltyProgram>[] = [
    {
      key: 'name',
      header: 'Programa',
      value: (p) => p.name,
      minWidth: '12rem',
      card: 'title',
      link: (p) => (this.canWrite() ? loyaltyProgramDetailPath(p.id) : null),
      linkState: (p) => loyaltyProgramPreviewState(p),
      viewTransitionName: (p) => entityTransitionName('loyaltyProgram', p.id),
    },
    {
      key: 'visits',
      card: 'meta',
      header: 'Visitas',
      value: (p) => String(p.visitsRequired),
      minWidth: '6rem',
    },
    {
      key: 'reward',
      card: 'meta',
      header: 'Recompensa',
      value: (p) => p.rewardTitle?.trim() || '—',
      minWidth: '10rem',
    },
    {
      key: 'status',
      card: 'badge',
      header: 'Estado',
      type: 'badge',
      value: (p) => LOYALTY_STATUS_LABEL[p.status] ?? p.status,
      cellClass: (p) =>
        p.status === 'ACTIVE' ? 'tone-ok' : p.status === 'DRAFT' ? 'tone-neutral' : 'tone-warn',
    },
  ];

  readonly actions: FleetTableAction<LoyaltyProgram>[] = [
    {
      id: 'edit',
      label: 'Editar',
      icon: 'edit',
      visible: () => this.canWrite(),
    },
    {
      id: 'activate',
      label: 'Activar',
      icon: 'play_arrow',
      visible: (p) => this.canWrite() && p.status !== 'ACTIVE' && p.status !== 'ARCHIVED',
    },
    {
      id: 'pause',
      label: 'Pausar',
      icon: 'pause',
      visible: (p) => this.canWrite() && p.status === 'ACTIVE',
    },
  ];

  ngOnInit(): void {
    this.reload();
  }

  reload(): void {
    this.loading.set(true);
    this.loadError.set(null);
    this.repo
      .listPrograms(this.auth.businessId())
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

  goDesk(): void {
    void this.router.navigateByUrl(this.deskPath);
  }

  onAction(event: { action: FleetTableAction<LoyaltyProgram>; row: LoyaltyProgram }): void {
    if (event.action.id === 'edit') {
      this.openDetail(event.row);
      return;
    }
    if (event.action.id === 'activate') {
      this.changeStatus(event.row, 'ACTIVE');
      return;
    }
    if (event.action.id === 'pause') {
      this.changeStatus(event.row, 'PAUSED');
    }
  }

  onRowActivate(row: LoyaltyProgram): void {
    if (this.canWrite()) {
      this.openDetail(row);
    }
  }

  private openDetail(row: LoyaltyProgram): void {
    void this.router.navigateByUrl(loyaltyProgramDetailPath(row.id), {
      state: loyaltyProgramPreviewState(row),
    });
  }

  private changeStatus(row: LoyaltyProgram, status: LoyaltyProgramStatus): void {
    const nextLabel = LOYALTY_STATUS_LABEL[status] ?? status;
    this.dialogs
      .confirm({
        title: `¿Marcar como ${nextLabel.toLowerCase()}?`,
        message: `El programa “${row.name}” pasará a estado ${nextLabel}.`,
        confirmLabel: 'Confirmar',
        cancelLabel: 'Cancelar',
        tone: 'primary',
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((ok) => {
        if (!ok) return;
        this.repo.changeProgramStatus(this.auth.businessId(), row.id, status).subscribe({
          next: (updated) => {
            this.items.update((rows) => rows.map((p) => (p.id === updated.id ? updated : p)));
            this.toast.success(`Programa ${nextLabel.toLowerCase()}`);
          },
          error: (err: Error) => {
            this.toast.error(err.message || 'No se pudo cambiar el estado.');
          },
        });
      });
  }
}
