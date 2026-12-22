/**
 * Listado de empresas registradas (consola SUPER_ADMIN).
 *
 * Filas clicables al detalle; CTA para crear empresa + invitación ADMIN.
 * El nombre es shared element con el H1 del detalle (KMDS-006).
 */
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { adminBusinessDetailPath, APP_ROUTES } from '../../../core/navigation/routes';
import { PermissionService } from '../../../core/permissions/permission.service';
import { FleetPermission } from '../../../core/permissions/permissions';
import { PLATFORM_BUSINESS_REPOSITORY } from '../../../data-access/tokens/repositories.tokens';
import { PlatformBusiness } from '../../../data-access/models';
import {
  entityPreviewState,
  entityTransitionName,
} from '../../../shared/motion/fleet-entity-preview';
import { FleetPageHeaderComponent } from '../../../shared/page-header/fleet-page-header';
import { FleetEmptyStateComponent } from '../../../shared/empty-state/fleet-empty-state';
import { FleetErrorStateComponent } from '../../../shared/error-state/fleet-error-state';
import { FleetSkeletonComponent } from '../../../shared/skeleton/fleet-skeleton';
import { FleetTableComponent } from '../../../shared/table/fleet-table';
import { FleetTableColumn } from '../../../shared/table/fleet-table.models';

const STATUS_LABEL: Record<PlatformBusiness['status'], string> = {
  ACTIVE: 'Activa',
  PENDING: 'Pendiente',
  SUSPENDED: 'Suspendida',
  REJECTED: 'Rechazada',
};

@Component({
  selector: 'app-platform-businesses-page',
  imports: [
    RouterLink,
    MatButtonModule,
    MatIconModule,
    FleetPageHeaderComponent,
    FleetTableComponent,
    FleetSkeletonComponent,
    FleetEmptyStateComponent,
    FleetErrorStateComponent,
    MatProgressBarModule,
  ],
  templateUrl: './platform-businesses.page.html',
  styleUrl: './platform-businesses.page.scss',
})
export class PlatformBusinessesPage implements OnInit {
  private readonly repo = inject(PLATFORM_BUSINESS_REPOSITORY);
  private readonly destroyRef = inject(DestroyRef);
  private readonly router = inject(Router);
  private readonly permissions = inject(PermissionService);

  readonly loading = signal(true);
  readonly reloading = signal(false);
  readonly loadError = signal<string | null>(null);
  readonly items = signal<PlatformBusiness[]>([]);
  readonly canWrite = computed(() => this.permissions.can(FleetPermission.PlatformBusinessesWrite));
  readonly createPath = APP_ROUTES.adminBusinessesNew;

  readonly description =
    'Empresas que usan KONTI. Abre una fila para ver usuarios, invitaciones y estado.';

  readonly columns: FleetTableColumn<PlatformBusiness>[] = [
    {
      key: 'name',
      card: 'title',
      header: 'Nombre comercial',
      value: (row) => row.name,
      link: (row) => adminBusinessDetailPath(row.id),
      linkState: (row) => entityPreviewState('business', row.id, row.name),
      viewTransitionName: (row) => entityTransitionName('business', row.id),
    },
    { key: 'legalName', header: 'Razón social', value: (row) => row.legalName || '—' },
    { key: 'taxId', header: 'NIT', value: (row) => row.taxId || '—' },
    {
      key: 'status',
      card: 'meta',
      header: 'Estado',
      value: (row) => STATUS_LABEL[row.status] ?? row.status,
    },
    {
      key: 'planName',
      card: 'meta',
      header: 'Plan',
      value: (row) => row.planName || '—',
    },
    {
      key: 'activeMembers',
      header: 'Miembros activos',
      type: 'number',
      value: (row) => row.activeMembers,
    },
    { key: 'email', header: 'Correo', value: (row) => row.email || '—' },
  ];

  readonly isEmpty = computed(
    () => !this.loading() && !this.loadError() && this.items().length === 0,
  );

  readonly businessRowLabel = (row: PlatformBusiness): string => row.name;

  ngOnInit(): void {
    this.load();
  }

  retry(): void {
    this.load(true);
  }

  openBusiness(row: PlatformBusiness): void {
    void this.router.navigateByUrl(adminBusinessDetailPath(row.id), {
      state: entityPreviewState('business', row.id, row.name),
    });
  }

  goCreate(): void {
    void this.router.navigateByUrl(this.createPath);
  }

  private load(isRetry = false): void {
    if (isRetry) {
      this.reloading.set(true);
    } else {
      this.loading.set(true);
    }
    this.loadError.set(null);
    this.repo
      .list()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (rows) => {
          this.items.set(rows);
          this.loading.set(false);
          this.reloading.set(false);
        },
        error: (err: Error) => {
          this.loadError.set(err.message || 'No se pudieron cargar las empresas.');
          this.loading.set(false);
          this.reloading.set(false);
        },
      });
  }
}
