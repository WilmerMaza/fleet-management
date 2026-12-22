/**
 * Mantenimientos programados — shared UI Fleet.
 *
 * La placa enlaza a la hoja de vida del vehículo (vía accesible, shared
 * element con su H1, KMDS-006); el clic en
 * la fila es un atajo de ratón (DECISIONS.md n.º 22 A). No hay alta: las
 * programaciones salen de evaluar órdenes. La próxima fecha usa
 * `FLEET_DATE_FORMAT` y `LOCALE_ID`. El filtro es en cliente y no recarga.
 */
import { formatDate } from '@angular/common';
import { Component, computed, inject, LOCALE_ID, OnInit, signal } from '@angular/core';
import { Router } from '@angular/router';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { catchError, of } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { vehicleLifePath } from '../../core/navigation/routes';
import {
  MAINTENANCE_REPOSITORY,
  SERVICE_CATALOG_REPOSITORY,
  VEHICLE_REPOSITORY,
} from '../../data-access/tokens/repositories.tokens';
import { MaintenanceSchedule, Vehicle } from '../../data-access/models';
import { serviceTypeDisplayName } from '../../shared/catalog/service-type-display-name';
import { FleetEmptyStateComponent } from '../../shared/empty-state/fleet-empty-state';
import { FleetErrorStateComponent } from '../../shared/error-state/fleet-error-state';
import {
  FleetFilterControl,
  FleetFilterValues,
  hasActiveFilters,
} from '../../shared/filters/fleet-filters.models';
import { FleetFiltersComponent } from '../../shared/filters/fleet-filters';
import { FLEET_DATE_FORMAT } from '../../shared/format/fleet-date-format';
import { vehicleTransitionName } from '../../shared/motion/fleet-view-transition-name.directive';
import { FleetPageHeaderComponent } from '../../shared/page-header/fleet-page-header';
import { vehicleLifePreviewState } from '../vehicles/utils/vehicle-life-preview';
import { FleetSkeletonComponent } from '../../shared/skeleton/fleet-skeleton';
import { FleetTableAction, FleetTableColumn } from '../../shared/table/fleet-table.models';
import { FleetTableComponent } from '../../shared/table/fleet-table';
import {
  MAINTENANCE_RULE_LABEL,
  MAINTENANCE_STATUS_LABEL,
  maintenanceStatusTone,
} from '../../shared/status/fleet-status-labels';

@Component({
  selector: 'app-maintenance-page',
  imports: [
    MatProgressBarModule,
    FleetPageHeaderComponent,
    FleetFiltersComponent,
    FleetTableComponent,
    FleetSkeletonComponent,
    FleetEmptyStateComponent,
    FleetErrorStateComponent,
  ],
  templateUrl: './maintenance.page.html',
  styleUrl: './maintenance.page.scss',
})
export class MaintenancePage implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly maintenance = inject(MAINTENANCE_REPOSITORY);
  private readonly vehicles = inject(VEHICLE_REPOSITORY);
  private readonly catalog = inject(SERVICE_CATALOG_REPOSITORY);
  private readonly router = inject(Router);
  private readonly locale = inject(LOCALE_ID);

  readonly items = signal<MaintenanceSchedule[]>([]);
  readonly vehicleMap = signal<Record<string, Vehicle>>({});
  readonly serviceTypeNames = signal<ReadonlyMap<string, string>>(new Map());
  readonly loading = signal(true);
  readonly loaded = signal(false);
  readonly loadError = signal<string | null>(null);
  readonly filterValues = signal<FleetFilterValues>({ search: '', status: '' });
  readonly reloading = computed(() => this.loading() && this.loaded());

  readonly filtersActive = computed(() => hasActiveFilters(this.filterValues()));
  readonly filteredItems = computed(() => {
    const f = this.filterValues();
    let list = this.items();
    const q = (f['search'] || '').toLowerCase();
    if (q) {
      list = list.filter((m) => {
        const plate = this.plate(m.vehicleId).toLowerCase();
        const code = m.serviceTypeCode.toLowerCase();
        const label = this.serviceLabel(m.serviceTypeCode).toLowerCase();
        return plate.includes(q) || code.includes(q) || label.includes(q);
      });
    }
    if (f['status']) {
      list = list.filter((m) => m.status === f['status']);
    }
    return list;
  });

  readonly isEmpty = computed(
    () => !this.loading() && !this.loadError() && this.filteredItems().length === 0,
  );
  readonly resultSummary = computed(() => {
    if (this.loading() || this.loadError()) {
      return null;
    }
    const total = this.filteredItems().length;
    return `${total.toLocaleString('es-CO')} ${total === 1 ? 'mantenimiento' : 'mantenimientos'}`;
  });

  readonly filterControls: FleetFilterControl[] = [
    {
      key: 'search',
      label: 'Buscar',
      type: 'text',
      placeholder: 'Placa o servicio…',
    },
    {
      key: 'status',
      label: 'Estado',
      type: 'select',
      options: [
        { value: 'SCHEDULED', label: 'Programado' },
        { value: 'UPCOMING', label: 'Próximo' },
        { value: 'OVERDUE', label: 'Vencido' },
        { value: 'DONE', label: 'Hecho' },
      ],
    },
  ];

  readonly columns: FleetTableColumn<MaintenanceSchedule>[] = [
    {
      key: 'vehicle',
      card: 'title',
      header: 'Vehículo',
      value: (m) => this.plate(m.vehicleId),
      className: 'col-name',
      link: (m) => vehicleLifePath(m.vehicleId),
      linkState: (m) => {
        const vehicle = this.vehicleMap()[m.vehicleId];
        return vehicle ? vehicleLifePreviewState(vehicle) : undefined;
      },
      viewTransitionName: (m) => vehicleTransitionName(m.vehicleId),
    },
    {
      key: 'service',
      card: 'meta',
      header: 'Servicio',
      value: (m) => this.serviceLabel(m.serviceTypeCode),
    },
    {
      key: 'rule',
      header: 'Regla',
      value: (m) => MAINTENANCE_RULE_LABEL[m.ruleType] ?? m.ruleType,
    },
    {
      key: 'nextKm',
      card: 'meta',
      header: 'Próx. km',
      type: 'number',
      value: (m) => (m.nextDueMileage != null ? m.nextDueMileage.toLocaleString('es-CO') : '—'),
    },
    {
      key: 'nextDate',
      header: 'Próx. fecha',
      value: (m) =>
        m.nextDueDate ? formatDate(m.nextDueDate, FLEET_DATE_FORMAT, this.locale) : '—',
    },
    {
      key: 'status',
      card: 'badge',
      header: 'Estado',
      type: 'badge',
      value: (m) => MAINTENANCE_STATUS_LABEL[m.status] ?? m.status,
      cellClass: (m) => `tone-${maintenanceStatusTone(m.status)}`,
    },
  ];

  readonly actions: FleetTableAction<MaintenanceSchedule>[] = [
    { id: 'life', label: 'Hoja de vida' },
  ];

  ngOnInit(): void {
    const businessId = this.auth.businessId();
    this.vehicles.list(businessId).subscribe((r) => {
      const map: Record<string, Vehicle> = {};
      for (const v of r.items) {
        map[v.id] = v;
      }
      this.vehicleMap.set(map);
    });
    this.catalog
      .list(businessId)
      .pipe(catchError(() => of([])))
      .subscribe((types) => {
        this.serviceTypeNames.set(new Map(types.map((t) => [t.code, t.name])));
      });
    this.reload();
  }

  onFiltersChange(values: FleetFilterValues): void {
    this.filterValues.set(values);
  }

  reload(): void {
    this.loading.set(true);
    this.loadError.set(null);
    this.maintenance.evaluate(this.auth.businessId()).subscribe({
      next: (items) => {
        this.items.set(items);
        this.loaded.set(true);
        this.loading.set(false);
      },
      error: (err: Error) => {
        this.loadError.set(err.message || 'No se pudo evaluar el mantenimiento.');
        this.loading.set(false);
      },
    });
  }

  plate(vehicleId: string): string {
    return this.vehicleMap()[vehicleId]?.plate || vehicleId;
  }

  /** Nombre de catálogo (fallback humanizado) — MA-C1. */
  serviceLabel(code: string): string {
    return serviceTypeDisplayName(code, this.serviceTypeNames());
  }

  onAction(event: {
    action: FleetTableAction<MaintenanceSchedule>;
    row: MaintenanceSchedule;
  }): void {
    if (event.action.id === 'life') {
      void this.router.navigate(['/app/vehicles', event.row.vehicleId]);
    }
  }

  onRowClick(row: MaintenanceSchedule): void {
    const vehicle = this.vehicleMap()[row.vehicleId];
    void this.router.navigate(['/app/vehicles', row.vehicleId], {
      state: vehicle ? vehicleLifePreviewState(vehicle) : undefined,
    });
  }
}
