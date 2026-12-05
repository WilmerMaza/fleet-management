/**
 * Asistente de alta de una orden de servicio (`/app/orders/new`).
 *
 * Cuatro pasos: cliente y vehículo, servicios (bloque por ítem con productos
 * anidados), observaciones y confirmación. Crea la orden en OPEN; la ejecución,
 * evidencias y cierre viven en la ficha. Sin `unsavedChangesGuard`.
 */
import { DecimalPipe } from '@angular/common';
import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { provideNativeDateAdapter } from '@angular/material/core';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import {
  CUSTOMER_REPOSITORY,
  INVENTORY_REPOSITORY,
  SERVICE_CATALOG_REPOSITORY,
  SERVICE_ORDER_REPOSITORY,
  SERVICE_SUGGESTION_REPOSITORY,
  VEHICLE_REPOSITORY,
} from '../../data-access/tokens/repositories.tokens';
import {
  Customer,
  Product,
  ResolvedServiceProduct,
  ServiceOrderItem,
  ServiceOrderProductUsage,
  ServiceType,
  Vehicle,
  customerDisplayName,
  plannedQuantityOf,
} from '../../data-access/models';
import { formatCatalogPrice } from '../../shared/format/catalog-price';
import { formatFleetDateDisplay, toIsoDateLocal } from '../../shared/format/fleet-date-format';
import {
  FleetSearchSelectComponent,
  FleetSearchSelectOption,
} from '../../shared/forms/fleet-search-select';
import { OrderProductLinesComponent } from './components/order-product-lines/order-product-lines';
import { FleetPageHeaderComponent } from '../../shared/page-header/fleet-page-header';
import { FleetSkeletonComponent } from '../../shared/skeleton/fleet-skeleton';
import { FleetToastService } from '../../shared/toast/fleet-toast.service';

@Component({
  selector: 'app-order-wizard-page',
  imports: [
    MatButtonModule,
    MatDatepickerModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSelectModule,
    ReactiveFormsModule,
    DecimalPipe,
    FleetPageHeaderComponent,
    FleetSearchSelectComponent,
    FleetSkeletonComponent,
    OrderProductLinesComponent,
  ],
  providers: [provideNativeDateAdapter()],
  templateUrl: './order-wizard.page.html',
  styleUrl: './order-wizard.page.scss',
})
export class OrderWizardPage implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly toast = inject(FleetToastService);
  private readonly customersRepo = inject(CUSTOMER_REPOSITORY);
  private readonly vehiclesRepo = inject(VEHICLE_REPOSITORY);
  private readonly catalogRepo = inject(SERVICE_CATALOG_REPOSITORY);
  private readonly productsRepo = inject(INVENTORY_REPOSITORY);
  private readonly suggestionsRepo = inject(SERVICE_SUGGESTION_REPOSITORY);
  private readonly ordersRepo = inject(SERVICE_ORDER_REPOSITORY);

  readonly step = signal(1);
  readonly customers = signal<Customer[]>([]);
  readonly vehicles = signal<Vehicle[]>([]);
  readonly serviceTypes = signal<ServiceType[]>([]);
  readonly products = signal<Product[]>([]);
  readonly error = signal<string | null>(null);
  readonly hint = signal<string | null>(null);
  readonly saving = signal(false);
  readonly price = formatCatalogPrice;
  readonly customerName = customerDisplayName;

  /** Tracks form selection so vehicle filter re-renders (form values alone are not signals). */
  readonly selectedCustomerId = signal('');
  readonly selectedVehicleId = signal('');

  readonly form = this.fb.nonNullable.group({
    customerId: ['', Validators.required],
    vehicleId: ['', Validators.required],
    mileage: [0, [Validators.required, Validators.min(1)]],
    serviceTypeId: [''],
    productId: [''],
    productQty: [1],
    observations: [''],
    /** Opt-in: la programación nace al completar la orden, no al crear. */
    scheduleMaintenance: [true],
    nextMaintenanceMileage: [0],
    nextMaintenanceDate: this.fb.control<Date | null>(null),
    maintenanceRule: ['WHICHEVER_FIRST' as 'MILEAGE' | 'TIME' | 'WHICHEVER_FIRST'],
  });

  readonly selectedItems = signal<ServiceOrderItem[]>([]);
  /** Servicio cuyo formulario de productos está abierto. */
  readonly activeItemId = signal('');
  readonly estimate = computed(() => {
    let total = 0;
    let unpriced = 0;
    for (const item of this.selectedItems()) {
      for (const usage of item.productUsages) {
        if (usage.unitPrice == null) {
          unpriced += 1;
          continue;
        }
        total += plannedQuantityOf(usage) * usage.unitPrice;
      }
    }
    return { total, unpriced };
  });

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

  readonly availableServiceTypes = computed(() => {
    const taken = new Set(this.selectedItems().map((item) => item.serviceTypeId));
    return this.serviceTypes().filter((type) => type.status === 'ACTIVE' && !taken.has(type.id));
  });

  readonly customerSelectOptions = computed<FleetSearchSelectOption[]>(() =>
    this.customers().map((c) => ({ value: c.id, label: this.customerName(c) })),
  );
  readonly vehicleSelectOptions = computed<FleetSearchSelectOption[]>(() =>
    this.filteredVehicles().map((v) => ({
      value: v.id,
      label: `${v.plate} — ${v.brand} ${v.line}`,
    })),
  );
  readonly serviceSelectOptions = computed<FleetSearchSelectOption[]>(() =>
    this.availableServiceTypes().map((s) => ({
      value: s.id,
      label: `${s.name} (${s.code}) · ${this.price(s.price)}`,
    })),
  );
  readonly productSelectOptions = computed<FleetSearchSelectOption[]>(() =>
    this.products()
      .filter((p) => p.status === 'ACTIVE')
      .map((p) => ({
        value: p.id,
        label: `${p.name} · ${this.price(p.price)} · stock ${p.stock} ${p.unit}`,
      })),
  );

  readonly confirmationSummary = computed(() => {
    void this.step();
    const customer = this.selectedCustomer();
    const vehicle = this.selectedVehicle();
    const items = this.selectedItems();
    const v = this.form.getRawValue();
    const schedule = v.scheduleMaintenance;
    const rule = v.maintenanceRule as 'MILEAGE' | 'TIME' | 'WHICHEVER_FIRST';
    const ruleLabel =
      rule === 'MILEAGE'
        ? 'Solo kilometraje'
        : rule === 'TIME'
          ? 'Solo tiempo'
          : 'Lo que ocurra primero';
    return {
      customerLabel: customer ? this.customerName(customer) : '—',
      vehicleLabel: vehicle ? `${vehicle.plate} — ${vehicle.brand} ${vehicle.line}` : '—',
      mileage: v.mileage,
      items,
      observations: (v.observations || '').trim(),
      scheduleMaintenance: schedule,
      nextKm: schedule ? v.nextMaintenanceMileage : null,
      nextDate: schedule ? formatFleetDateDisplay(v.nextMaintenanceDate) : null,
      ruleLabel: schedule ? ruleLabel : null,
      estimateTotal: this.estimate().total,
      estimateUnpriced: this.estimate().unpriced,
    };
  });

  readonly loadingCatalog = signal(true);
  readonly steps = ['Cliente y vehículo', 'Servicios', 'Mantenimiento', 'Confirmar'] as const;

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
    this.form.controls.customerId.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.onCustomerChange());
    this.form.controls.vehicleId.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.onVehicleChange());
  }

  onCustomerChange(): void {
    const customerId = this.form.controls.customerId.value;
    this.selectedCustomerId.set(customerId);
    this.form.patchValue({ vehicleId: '', mileage: 0 }, { emitEvent: false });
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
      this.form.patchValue({ mileage: vehicle.currentMileage }, { emitEvent: false });
    }
  }

  /** Precio de mano de obra del catálogo (no snapshot de orden aún). */
  servicePrice(serviceTypeId: string): number | undefined {
    return this.serviceTypes().find((s) => s.id === serviceTypeId)?.price;
  }

  addService(): void {
    const id = this.form.controls.serviceTypeId.value;
    const type = this.serviceTypes().find((s) => s.id === id);
    if (!type) {
      this.error.set('Selecciona un tipo de servicio');
      return;
    }
    if (this.selectedItems().some((item) => item.serviceTypeId === type.id)) {
      this.error.set('Ese servicio ya está en la orden');
      return;
    }
    this.error.set(null);
    this.hint.set(null);
    const vehicle = this.selectedVehicle();
    this.suggestionsRepo
      .resolve(this.auth.businessId(), type.id, {
        brand: vehicle?.brand,
        line: vehicle?.line,
        year: vehicle?.year,
        engineCapacity: vehicle?.engineCapacity,
        version: vehicle?.version,
      })
      .subscribe({
        next: (lines) =>
          this.pushService(
            type,
            lines.map((line) => this.usageFromSuggestion(line)),
          ),
        error: () => {
          this.hint.set(
            'No se pudieron consultar las sugerencias. Puedes agregar productos a mano.',
          );
          this.pushService(type, []);
        },
      });
  }

  private pushService(type: ServiceType, productUsages: ServiceOrderProductUsage[]): void {
    const item: ServiceOrderItem = {
      id: `item-${type.id}`,
      serviceTypeId: type.id,
      serviceTypeCode: type.code,
      serviceTypeName: type.name,
      origin: 'INITIAL',
      executionStatus: 'PLANNED',
      productUsages,
    };
    this.selectedItems.update((items) => [...items, item]);
    this.activeItemId.set(item.id);
    this.form.patchValue({ serviceTypeId: '' });
    if (!productUsages.length) {
      this.hint.set(
        'Este servicio no tiene sugerencias para el vehículo. Puedes continuar y agregar productos a mano.',
      );
    }
    this.applyMaintenanceDefaults();
  }

  private usageFromSuggestion(line: ResolvedServiceProduct): ServiceOrderProductUsage {
    return {
      productId: line.productId,
      productName: line.productName,
      sku: line.sku,
      quantity: line.quantity,
      plannedQuantity: line.quantity,
      suggestedQuantity: line.quantity,
      reservedQuantity: 0,
      unit: line.unit,
      unitPrice: line.unitPrice,
      source: line.source === 'VEHICLE' ? 'SUGGESTED_VEHICLE' : 'SUGGESTED_GENERAL',
      suggestionId: line.suggestionId,
      ruleId: line.ruleId,
    };
  }

  selectService(id: string): void {
    this.activeItemId.set(id);
    this.hint.set(null);
    this.error.set(null);
  }

  removeService(id: string): void {
    this.selectedItems.update((items) => items.filter((item) => item.id !== id));
    if (this.activeItemId() === id) {
      this.activeItemId.set(this.selectedItems()[0]?.id ?? '');
      this.hint.set(null);
    }
  }

  addProduct(): void {
    const productId = this.form.controls.productId.value;
    const qty = Number(this.form.controls.productQty.value || 0);
    const product = this.products().find((p) => p.id === productId);
    const itemId = this.activeItemId();
    if (!itemId) {
      this.error.set('Selecciona un servicio para asignarle productos');
      return;
    }
    if (!product || product.status !== 'ACTIVE' || qty <= 0) {
      this.error.set('Selecciona un producto activo y una cantidad válida');
      return;
    }
    this.error.set(null);
    this.selectedItems.update((items) =>
      items.map((item) => {
        if (item.id !== itemId) {
          return item;
        }
        const existing = item.productUsages.find((p) => p.productId === productId);
        const productUsages = existing
          ? item.productUsages.map((p) =>
              p.productId === productId
                ? {
                    ...p,
                    quantity: plannedQuantityOf(p) + qty,
                    plannedQuantity: plannedQuantityOf(p) + qty,
                  }
                : p,
            )
          : [
              ...item.productUsages,
              {
                productId: product.id,
                productName: product.name,
                sku: product.sku,
                quantity: qty,
                plannedQuantity: qty,
                reservedQuantity: 0,
                unit: product.unit,
                unitPrice: product.price,
                source: 'MANUAL' as const,
              },
            ];
        return { ...item, productUsages };
      }),
    );
  }

  onPlanned(itemId: string, productId: string, quantity: number): void {
    this.patchItem(itemId, (item) => ({
      ...item,
      productUsages: item.productUsages.map((usage) =>
        usage.productId === productId ? { ...usage, quantity, plannedQuantity: quantity } : usage,
      ),
    }));
  }

  onRemoveUsage(itemId: string, productId: string): void {
    this.patchItem(itemId, (item) => ({
      ...item,
      productUsages: item.productUsages.filter((usage) => usage.productId !== productId),
    }));
  }

  onReplaceUsage(itemId: string, productId: string, nextProductId: string): void {
    const product = this.products().find((item) => item.id === nextProductId);
    if (!product || product.status !== 'ACTIVE') {
      this.error.set('Elige un producto activo.');
      return;
    }
    this.error.set(null);
    this.patchItem(itemId, (item) => ({
      ...item,
      productUsages: item.productUsages.map((usage) =>
        usage.productId === productId
          ? {
              ...usage,
              productId: product.id,
              productName: product.name,
              sku: product.sku,
              unit: product.unit,
              unitPrice: product.price,
              source: 'MANUAL',
              suggestionId: undefined,
              ruleId: undefined,
            }
          : usage,
      ),
    }));
  }

  private patchItem(itemId: string, mapItem: (item: ServiceOrderItem) => ServiceOrderItem): void {
    this.selectedItems.update((items) =>
      items.map((item) => (item.id === itemId ? mapItem(item) : item)),
    );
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
    if (this.step() === 2 && this.selectedItems().length === 0) {
      this.error.set('Selecciona al menos un tipo de servicio');
      return;
    }
    if (this.step() === 2 && this.form.controls.scheduleMaintenance.value) {
      this.applyMaintenanceDefaults();
    }
    this.step.update((s) => Math.min(s + 1, 4));
  }

  onScheduleMaintenanceToggle(checked: boolean): void {
    this.form.controls.scheduleMaintenance.setValue(checked);
    if (checked) {
      this.applyMaintenanceDefaults();
      this.form.controls.nextMaintenanceMileage.enable({ emitEvent: false });
      this.form.controls.nextMaintenanceDate.enable({ emitEvent: false });
      this.form.controls.maintenanceRule.enable({ emitEvent: false });
      return;
    }
    this.form.patchValue(
      {
        nextMaintenanceMileage: 0,
        nextMaintenanceDate: null,
      },
      { emitEvent: false },
    );
    this.form.controls.nextMaintenanceMileage.disable({ emitEvent: false });
    this.form.controls.nextMaintenanceDate.disable({ emitEvent: false });
    this.form.controls.maintenanceRule.disable({ emitEvent: false });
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
    const items = this.selectedItems();
    if (!items.length) {
      this.error.set('Selecciona al menos un tipo de servicio');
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
        status: 'OPEN',
        openedAt: new Date().toISOString(),
        mileage,
        // Sin técnico en el alta: cualquiera crea; el técnico se asigna al tomar la orden del listado.
        operatorUserId: user.id,
        createdBy: user.id,
        observations: v.observations || undefined,
        nextMaintenanceMileage: v.scheduleMaintenance
          ? Number(v.nextMaintenanceMileage) || undefined
          : undefined,
        nextMaintenanceDate: v.scheduleMaintenance
          ? toIsoDateLocal(v.nextMaintenanceDate) || undefined
          : undefined,
        maintenanceRule: v.scheduleMaintenance ? v.maintenanceRule : undefined,
        items,
      })
      .subscribe({
        next: (created) => {
          this.saving.set(false);
          this.toast.success(`Orden #${created.orderNumber} creada`);
          void this.router.navigate(['/app/orders', created.id]);
        },
        error: (err: Error) => {
          this.saving.set(false);
          this.error.set(err.message || 'No se pudo crear la orden');
        },
      });
  }

  private applyMaintenanceDefaults(): void {
    const vehicle = this.selectedVehicle();
    const first = this.selectedItems()[0];
    const type = this.serviceTypes().find((s) => s.id === first?.serviceTypeId);
    const everyKm = (type?.parameters?.['defaultEveryKm'] as number) || 10000;
    const everyMonths = (type?.parameters?.['defaultEveryMonths'] as number) || 6;
    if (!vehicle) {
      return;
    }
    const d = new Date();
    d.setMonth(d.getMonth() + everyMonths);
    this.form.patchValue({
      nextMaintenanceMileage: vehicle.currentMileage + everyKm,
      nextMaintenanceDate: d,
    });
  }
}
