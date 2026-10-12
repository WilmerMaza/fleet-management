import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { switchMap } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import {
  ATTACHMENT_REPOSITORY,
  CUSTOMER_REPOSITORY,
  INVENTORY_REPOSITORY,
  SERVICE_CATALOG_REPOSITORY,
  SERVICE_ORDER_REPOSITORY,
  VEHICLE_REPOSITORY,
} from '../../data-access/tokens/repositories.tokens';
import {
  Customer,
  Product,
  ServiceType,
  Vehicle,
  customerDisplayName,
} from '../../data-access/models';
import { FleetSkeletonComponent } from '../../shared/skeleton/fleet-skeleton';
import { FleetToastService } from '../../shared/toast/fleet-toast.service';

@Component({
  selector: 'app-order-wizard-page',
  imports: [ReactiveFormsModule, DecimalPipe, RouterLink, FleetSkeletonComponent],
  templateUrl: './order-wizard.page.html',
  styleUrl: './order-wizard.page.scss',
})
export class OrderWizardPage implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly toast = inject(FleetToastService);
  private readonly customersRepo = inject(CUSTOMER_REPOSITORY);
  private readonly vehiclesRepo = inject(VEHICLE_REPOSITORY);
  private readonly catalogRepo = inject(SERVICE_CATALOG_REPOSITORY);
  private readonly productsRepo = inject(INVENTORY_REPOSITORY);
  private readonly ordersRepo = inject(SERVICE_ORDER_REPOSITORY);
  private readonly attachmentsRepo = inject(ATTACHMENT_REPOSITORY);

  readonly step = signal(1);
  readonly customers = signal<Customer[]>([]);
  readonly vehicles = signal<Vehicle[]>([]);
  readonly serviceTypes = signal<ServiceType[]>([]);
  readonly products = signal<Product[]>([]);
  readonly error = signal<string | null>(null);
  readonly saving = signal(false);
  readonly customerName = customerDisplayName;

  /** Tracks form selection so vehicle filter re-renders (form values alone are not signals). */
  readonly selectedCustomerId = signal('');
  readonly selectedVehicleId = signal('');

  readonly form = this.fb.nonNullable.group({
    customerId: ['', Validators.required],
    vehicleId: ['', Validators.required],
    mileage: [0, [Validators.required, Validators.min(1)]],
    serviceTypeId: ['', Validators.required],
    productId: [''],
    productQty: [1],
    observations: [''],
    nextMaintenanceMileage: [0],
    nextMaintenanceDate: [''],
    maintenanceRule: ['WHICHEVER_FIRST' as 'MILEAGE' | 'TIME' | 'WHICHEVER_FIRST'],
    evidenceLabel: ['kilometraje'],
  });

  readonly selectedProducts = signal<
    { productId: string; productName: string; sku?: string; quantity: number; unit: string }[]
  >([]);

  readonly filteredVehicles = computed(() => {
    const customerId = this.selectedCustomerId();
    if (!customerId) {
      return [];
    }
    return this.vehicles().filter((v) => v.customerId === customerId);
  });

  readonly selectedCustomer = computed(() => {
    const id = this.selectedCustomerId();
    return this.customers().find((c) => c.id === id) ?? null;
  });

  readonly selectedVehicle = computed(() => {
    const id = this.selectedVehicleId();
    return this.vehicles().find((v) => v.id === id) ?? null;
  });

  readonly selectedServiceType = computed(() => {
    void this.step();
    const id = this.form.controls.serviceTypeId.value;
    return this.serviceTypes().find((s) => s.id === id) ?? null;
  });

  readonly confirmationSummary = computed(() => {
    // Depend on step so values refresh when entering confirm step.
    void this.step();
    const customer = this.selectedCustomer();
    const vehicle = this.selectedVehicle();
    const service = this.selectedServiceType();
    const products = this.selectedProducts();
    const v = this.form.getRawValue();
    const rule = v.maintenanceRule as 'MILEAGE' | 'TIME' | 'WHICHEVER_FIRST';
    const ruleLabel =
      rule === 'MILEAGE'
        ? 'Solo kilometraje'
        : rule === 'TIME'
          ? 'Solo tiempo'
          : 'Lo que ocurra primero';
    return {
      customerLabel: customer ? this.customerName(customer) : '—',
      vehicleLabel: vehicle
        ? `${vehicle.plate} — ${vehicle.brand} ${vehicle.line}`
        : '—',
      serviceLabel: service ? `${service.name} (${service.code})` : '—',
      mileage: v.mileage,
      products,
      nextKm: v.nextMaintenanceMileage,
      nextDate: v.nextMaintenanceDate,
      ruleLabel,
      evidenceLabel: v.evidenceLabel || 'evidencia',
    };
  });

  readonly loadingCatalog = signal(true);
  readonly steps = ['Cliente y vehículo', 'Servicio', 'Mantenimiento', 'Confirmar'] as const;

  ngOnInit(): void {
    const businessId = this.auth.businessId();
    let pending = 4;
    const done = () => {
      pending -= 1;
      if (pending <= 0) {
        this.loadingCatalog.set(false);
      }
    };
    this.customersRepo.list(businessId).subscribe({
      next: (r) => {
        this.customers.set(r.items);
        done();
      },
      error: () => done(),
    });
    this.vehiclesRepo.list(businessId).subscribe({
      next: (r) => {
        this.vehicles.set(r.items);
        done();
      },
      error: () => done(),
    });
    this.catalogRepo.list(businessId).subscribe({
      next: (items) => {
        this.serviceTypes.set(items);
        const oil = items.find((s) => s.code === 'CAMBIO_ACEITE');
        if (oil) {
          this.form.patchValue({ serviceTypeId: oil.id });
        }
        done();
      },
      error: () => done(),
    });
    this.productsRepo.listProducts(businessId).subscribe({
      next: (r) => {
        this.products.set(r.items);
        done();
      },
      error: () => done(),
    });
    this.form.controls.vehicleId.disable({ emitEvent: false });
  }

  onCustomerChange(): void {
    const customerId = this.form.controls.customerId.value;
    this.selectedCustomerId.set(customerId);
    this.form.patchValue({ vehicleId: '', mileage: 0 });
    this.selectedVehicleId.set('');
    if (customerId) {
      this.form.controls.vehicleId.enable({ emitEvent: false });
    } else {
      this.form.controls.vehicleId.disable({ emitEvent: false });
    }
  }

  onVehicleChange(): void {
    const vehicleId = this.form.controls.vehicleId.value;
    this.selectedVehicleId.set(vehicleId);
    const vehicle = this.vehicles().find((v) => v.id === vehicleId);
    if (vehicle) {
      const nextKm = vehicle.currentMileage + 10000;
      const d = new Date();
      d.setMonth(d.getMonth() + 6);
      this.form.patchValue({
        mileage: vehicle.currentMileage,
        nextMaintenanceMileage: nextKm,
        nextMaintenanceDate: d.toISOString().slice(0, 10),
      });
    }
  }

  addProduct(): void {
    const productId = this.form.controls.productId.value;
    const qty = Number(this.form.controls.productQty.value || 0);
    const product = this.products().find((p) => p.id === productId);
    if (!product || qty <= 0) {
      this.error.set('Selecciona un producto y una cantidad válida');
      return;
    }
    this.error.set(null);
    const existing = this.selectedProducts().find((p) => p.productId === productId);
    if (existing) {
      this.selectedProducts.set(
        this.selectedProducts().map((p) =>
          p.productId === productId ? { ...p, quantity: p.quantity + qty } : p,
        ),
      );
    } else {
      this.selectedProducts.set([
        ...this.selectedProducts(),
        {
          productId: product.id,
          productName: product.name,
          sku: product.sku,
          quantity: qty,
          unit: product.unit,
        },
      ]);
    }
  }

  next(): void {
    this.error.set(null);
    if (this.step() === 1) {
      if (!this.form.controls.customerId.value || !this.form.controls.vehicleId.value) {
        this.error.set('Selecciona cliente y vehículo');
        return;
      }
      if (!this.form.controls.mileage.value || this.form.controls.mileage.value < 1) {
        this.error.set('Indica el kilometraje del vehículo');
        return;
      }
    }
    if (this.step() === 2 && !this.form.controls.serviceTypeId.value) {
      this.error.set('Selecciona al menos un tipo de servicio');
      return;
    }
    this.step.update((s) => Math.min(s + 1, 4));
  }

  back(): void {
    this.error.set(null);
    this.step.update((s) => Math.max(s - 1, 1));
  }

  complete(): void {
    this.error.set(null);
    this.saving.set(true);
    const businessId = this.auth.businessId();
    const user = this.auth.requireUser();
    const v = this.form.getRawValue();
    const serviceType = this.serviceTypes().find((s) => s.id === v.serviceTypeId);
    if (!serviceType) {
      this.error.set('Tipo de servicio inválido');
      this.saving.set(false);
      return;
    }
    if (!v.customerId || !v.vehicleId) {
      this.error.set('Falta cliente o vehículo');
      this.saving.set(false);
      return;
    }

    const mileage = Number(v.mileage);
    const vehicle = this.vehicles().find((x) => x.id === v.vehicleId);
    if (vehicle && mileage < vehicle.currentMileage) {
      this.error.set(
        `El kilometraje (${mileage}) no puede ser menor al actual del vehículo (${vehicle.currentMileage})`,
      );
      this.saving.set(false);
      return;
    }

    this.ordersRepo
      .create(businessId, {
        customerId: v.customerId,
        vehicleId: v.vehicleId,
        status: 'IN_PROGRESS',
        openedAt: new Date().toISOString(),
        mileage,
        technicianUserId: 'user-tech',
        operatorUserId: user.id,
        observations: v.observations || undefined,
        nextMaintenanceMileage: Number(v.nextMaintenanceMileage) || null,
        nextMaintenanceDate: v.nextMaintenanceDate || null,
        maintenanceRule: v.maintenanceRule,
        items: [
          {
            id: `item-${Date.now()}`,
            serviceTypeId: serviceType.id,
            serviceTypeCode: serviceType.code,
            serviceTypeName: serviceType.name,
            productUsages: this.selectedProducts(),
          },
        ],
      })
      .pipe(
        switchMap((order) => {
          const label = v.evidenceLabel || 'evidencia';
          return this.attachmentsRepo
            .upload(businessId, {
              entityType: 'SERVICE_ORDER',
              entityId: order.id,
              fileName: `${label}.jpg`,
              mimeType: 'image/jpeg',
              sizeBytes: 120000,
              uploadedBy: user.id,
              label,
              dataUrl: `https://placehold.co/800x500/0F5B5B/19C3B1?text=${encodeURIComponent(label)}`,
            })
            .pipe(switchMap(() => this.ordersRepo.complete(businessId, order.id)));
        }),
      )
      .subscribe({
        next: (completed) => {
          this.saving.set(false);
          this.toast.success(`Orden #${completed.orderNumber} completada`);
          void this.router.navigate(['/app/orders', completed.id], {
            queryParams: { vehicleId: completed.vehicleId },
          });
        },
        error: (err: Error) => {
          this.saving.set(false);
          this.error.set(err.message || 'No se pudo completar la orden');
        },
      });
  }
}
