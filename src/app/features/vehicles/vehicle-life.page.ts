import { DecimalPipe, DatePipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError, map, switchMap } from 'rxjs/operators';
import { AuthService } from '../../core/auth/auth.service';
import {
  ATTACHMENT_REPOSITORY,
  MAINTENANCE_REPOSITORY,
  SERVICE_ORDER_REPOSITORY,
  VEHICLE_REPOSITORY,
} from '../../data-access/tokens/repositories.tokens';
import { Attachment, MaintenanceSchedule, VehicleLifeHistory } from '../../data-access/models';
import { FleetBadgeComponent } from '../../shared/badge/fleet-badge';
import { FleetErrorStateComponent } from '../../shared/error-state/fleet-error-state';
import { FleetPageHeaderComponent } from '../../shared/page-header/fleet-page-header';
import { FleetSkeletonComponent } from '../../shared/skeleton/fleet-skeleton';
import {
  MAINTENANCE_RULE_LABEL,
  MAINTENANCE_STATUS_LABEL,
  maintenanceStatusTone,
} from '../../shared/status/fleet-status-labels';

const LIFE_TYPE_LABEL: Record<string, string> = {
  SERVICE: 'Servicio',
  MAINTENANCE: 'Mantenimiento',
  DOCUMENT: 'Documento',
  ALERT: 'Alerta',
  NOTE: 'Nota',
  MILEAGE: 'Kilometraje',
};

@Component({
  selector: 'app-vehicle-life-page',
  imports: [
    RouterLink,
    DecimalPipe,
    DatePipe,
    FleetPageHeaderComponent,
    FleetSkeletonComponent,
    FleetErrorStateComponent,
    FleetBadgeComponent,
  ],
  templateUrl: './vehicle-life.page.html',
  styleUrl: './vehicle-life.page.scss',
})
export class VehicleLifePage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly auth = inject(AuthService);
  private readonly vehicles = inject(VEHICLE_REPOSITORY);
  private readonly maintenance = inject(MAINTENANCE_REPOSITORY);
  private readonly attachments = inject(ATTACHMENT_REPOSITORY);
  private readonly orders = inject(SERVICE_ORDER_REPOSITORY);

  readonly history = signal<VehicleLifeHistory | null>(null);
  readonly schedules = signal<MaintenanceSchedule[]>([]);
  readonly evidences = signal<Attachment[]>([]);
  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);

  readonly statusLabel = MAINTENANCE_STATUS_LABEL;
  readonly statusTone = maintenanceStatusTone;
  readonly ruleLabel = MAINTENANCE_RULE_LABEL;
  readonly lifeTypeLabel = LIFE_TYPE_LABEL;

  ngOnInit(): void {
    this.reload();
  }

  reload(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.loadError.set('Identificador de vehículo no válido.');
      this.loading.set(false);
      return;
    }
    this.loading.set(true);
    this.loadError.set(null);
    const businessId = this.auth.businessId();

    forkJoin({
      history: this.vehicles.getLifeHistory(businessId, id),
      schedules: this.maintenance.list(businessId, id),
      vehicleAttachments: this.attachments.list(businessId, 'VEHICLE', id),
      orders: this.orders.list(businessId, { vehicleId: id }),
    })
      .pipe(
        switchMap(({ history, schedules, vehicleAttachments, orders }) => {
          if (!orders.items.length) {
            return of({ history, schedules, evidences: vehicleAttachments });
          }
          return forkJoin(
            orders.items.map((order) =>
              this.attachments.list(businessId, 'SERVICE_ORDER', order.id).pipe(
                catchError(() => of([] as Attachment[])),
              ),
            ),
          ).pipe(
            map((lists) => ({
              history,
              schedules,
              evidences: [...vehicleAttachments, ...lists.flat()],
            })),
          );
        }),
        catchError(() => {
          this.loadError.set('No se pudo cargar la hoja de vida. Intenta de nuevo.');
          this.loading.set(false);
          return of(null);
        }),
      )
      .subscribe((result) => {
        if (!result) {
          return;
        }
        this.history.set(result.history);
        this.schedules.set(result.schedules);
        this.evidences.set(result.evidences);
        this.loading.set(false);
      });
  }
}
