import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import {
  ATTACHMENT_REPOSITORY,
  SERVICE_ORDER_REPOSITORY,
} from '../../data-access/tokens/repositories.tokens';
import { Attachment, ServiceOrder } from '../../data-access/models';
import { FleetBadgeComponent } from '../../shared/badge/fleet-badge';
import { FleetErrorStateComponent } from '../../shared/error-state/fleet-error-state';
import { FleetPageHeaderComponent } from '../../shared/page-header/fleet-page-header';
import { FleetSkeletonComponent } from '../../shared/skeleton/fleet-skeleton';
import {
  MAINTENANCE_RULE_LABEL,
  SERVICE_ORDER_STATUS_LABEL,
  serviceOrderStatusTone,
} from '../../shared/status/fleet-status-labels';

@Component({
  selector: 'app-order-detail-page',
  imports: [
    RouterLink,
    DatePipe,
    DecimalPipe,
    FleetPageHeaderComponent,
    FleetSkeletonComponent,
    FleetErrorStateComponent,
    FleetBadgeComponent,
  ],
  templateUrl: './order-detail.page.html',
  styleUrl: './order-detail.page.scss',
})
export class OrderDetailPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly auth = inject(AuthService);
  private readonly orders = inject(SERVICE_ORDER_REPOSITORY);
  private readonly attachments = inject(ATTACHMENT_REPOSITORY);

  readonly order = signal<ServiceOrder | null>(null);
  readonly evidences = signal<Attachment[]>([]);
  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);

  readonly statusLabel = SERVICE_ORDER_STATUS_LABEL;
  readonly statusTone = serviceOrderStatusTone;
  readonly ruleLabel = MAINTENANCE_RULE_LABEL;

  ngOnInit(): void {
    this.reload();
  }

  reload(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.loadError.set('Identificador de orden no válido.');
      this.loading.set(false);
      return;
    }
    this.loading.set(true);
    this.loadError.set(null);
    const businessId = this.auth.businessId();
    this.orders.getById(businessId, id).subscribe({
      next: (o) => {
        this.order.set(o);
        this.attachments.list(businessId, 'SERVICE_ORDER', id).subscribe({
          next: (a) => {
            this.evidences.set(a);
            this.loading.set(false);
          },
          error: () => {
            this.evidences.set([]);
            this.loading.set(false);
          },
        });
      },
      error: () => {
        this.loadError.set('No se pudo cargar la orden. Intenta de nuevo.');
        this.loading.set(false);
      },
    });
  }
}
