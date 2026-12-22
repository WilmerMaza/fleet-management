/**
 * Hoja de vida digital del vehículo en el portal cliente.
 *
 * Navegación por pestañas (Resumen / Servicios / Documentos / Kilometraje /
 * Mantenimientos). Compone lecturas del token portal sin inventar datos.
 */
import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { forkJoin } from 'rxjs';
import { BrandThemeService } from '../../core/branding/brand-theme.service';
import { PortalSessionService } from '../../core/portal/portal-session.service';
import {
  PortalCompletedService,
  PortalDocumentsResponse,
  PortalMaintenanceRow,
  PortalMileageRow,
  PortalServiceDetail,
  PortalVehicleView,
} from '../../data-access/models/portal.model';
import { PORTAL_REPOSITORY } from '../../data-access/tokens/repositories.tokens';
import { tablistKeyTarget } from '../../shared/a11y/tablist-keyboard';
import { FleetBadgeComponent } from '../../shared/badge/fleet-badge';
import { FleetSkeletonComponent } from '../../shared/skeleton/fleet-skeleton';
import {
  PORTAL_LIFE_EMPTY,
  PORTAL_LIFE_TABS,
  type PortalLifeTab,
} from './constants/portal-life.constants';
import {
  doneMaintenanceRows,
  formatPortalDate,
  lastCompletedService,
  maintenanceStatusLabel,
  nextMaintenanceHint,
  openMaintenanceRows,
} from './utils/portal-life-summary';

@Component({
  selector: 'app-portal-home-page',
  imports: [
    DatePipe,
    DecimalPipe,
    RouterLink,
    MatButtonModule,
    MatIconModule,
    FleetBadgeComponent,
    FleetSkeletonComponent,
  ],
  templateUrl: './portal-home.page.html',
  styleUrl: './portal-home.page.scss',
})
export class PortalHomePage implements OnInit {
  private readonly portal = inject(PortalSessionService);
  private readonly repo = inject(PORTAL_REPOSITORY);
  private readonly router = inject(Router);

  /** Marca del taller del vehículo (`null` = KONTI). */
  readonly brand = inject(BrandThemeService).identity;
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly vehicle = signal<PortalVehicleView | null>(null);
  readonly services = signal<PortalCompletedService[]>([]);
  readonly maintenance = signal<PortalMaintenanceRow[]>([]);
  readonly mileage = signal<PortalMileageRow[]>([]);
  readonly documents = signal<PortalDocumentsResponse>({ available: false, data: [] });

  readonly activeTab = signal<PortalLifeTab>('resumen');
  readonly tabs = PORTAL_LIFE_TABS;
  readonly emptyCopy = PORTAL_LIFE_EMPTY;

  readonly detailLoading = signal(false);
  readonly detailError = signal<string | null>(null);
  readonly serviceDetail = signal<PortalServiceDetail | null>(null);

  readonly openMaintenance = computed(() => openMaintenanceRows(this.maintenance()));
  readonly doneSchedules = computed(() => doneMaintenanceRows(this.maintenance()));
  readonly nextDueHint = computed(() => nextMaintenanceHint(this.maintenance()));
  readonly lastService = computed(() => lastCompletedService(this.services()));
  readonly recentServices = computed(() => this.services().slice(0, 5));

  readonly maintenanceStatusLabel = maintenanceStatusLabel;
  readonly formatPortalDate = formatPortalDate;

  ngOnInit(): void {
    const token = this.portal.accessToken();
    if (!token) {
      void this.router.navigateByUrl('/portal');
      return;
    }
    forkJoin({
      vehicle: this.repo.getVehicle(token),
      services: this.repo.listServices(token),
      maintenance: this.repo.listMaintenance(token),
      mileage: this.repo.listMileage(token),
      documents: this.repo.listDocuments(token),
    }).subscribe({
      next: ({ vehicle, services, maintenance, mileage, documents }) => {
        this.vehicle.set(vehicle);
        this.services.set(services);
        this.maintenance.set(maintenance);
        this.mileage.set(mileage);
        this.documents.set(documents);
        this.loading.set(false);
      },
      error: (err: Error) => {
        this.loading.set(false);
        this.error.set(err.message || 'No se pudo cargar la información.');
        if (/sesión|no válida|expirad/i.test(err.message ?? '')) {
          this.portal.logout();
        }
      },
    });
  }

  setTab(tab: PortalLifeTab): void {
    this.activeTab.set(tab);
    this.closeDetail();
  }

  /** Activación automática: la hoja de vida ya está cargada al mostrar las pestañas. */
  onTabKeydown(event: KeyboardEvent, index: number): void {
    const target = tablistKeyTarget(event.key, index, this.tabs.length);
    if (target === null) {
      return;
    }
    event.preventDefault();
    const next = this.tabs[target].id;
    this.setTab(next);
    queueMicrotask(() => document.getElementById(`tab-${next}`)?.focus());
  }

  openServiceDetail(serviceId: string): void {
    const token = this.portal.accessToken();
    if (!token) {
      return;
    }
    this.activeTab.set('servicios');
    this.detailLoading.set(true);
    this.detailError.set(null);
    this.serviceDetail.set(null);
    this.repo.getServiceDetail(token, serviceId).subscribe({
      next: (detail) => {
        this.serviceDetail.set(detail);
        this.detailLoading.set(false);
      },
      error: (err: Error) => {
        this.detailLoading.set(false);
        this.detailError.set(err.message || this.emptyCopy.serviceDetailError);
      },
    });
  }

  closeDetail(): void {
    this.serviceDetail.set(null);
    this.detailError.set(null);
    this.detailLoading.set(false);
  }

  maintenanceTone(status: string): 'danger' | 'warn' | 'info' | 'muted' {
    if (status === 'OVERDUE') {
      return 'danger';
    }
    if (status === 'UPCOMING' || status === 'DUE_SOON') {
      return 'warn';
    }
    if (status === 'DONE') {
      return 'muted';
    }
    return 'info';
  }

  logout(): void {
    this.portal.logout();
    void this.router.navigateByUrl('/portal');
  }
}
