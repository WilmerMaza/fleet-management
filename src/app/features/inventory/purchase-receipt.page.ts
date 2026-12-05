/**
 * Recepción de compra multi-línea (`/app/inventory/purchase-receipt`).
 * Operación de inventario; no factura ni CxP.
 */
import {
  Component,
  DestroyRef,
  HostListener,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormArray, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Title } from '@angular/platform-browser';
import { Router, RouterLink } from '@angular/router';
import { Observable, forkJoin } from 'rxjs';
import { finalize, map, shareReplay } from 'rxjs/operators';
import { AuthService } from '../../core/auth/auth.service';
import { UnsavedChangesAware } from '../../core/guards/unsaved-changes.guard';
import { BreadcrumbService } from '../../core/navigation/breadcrumb.service';
import { APP_ROUTES } from '../../core/navigation/routes';
import { Product, Supplier } from '../../data-access/models';
import {
  INVENTORY_REPOSITORY,
  SUPPLIER_REPOSITORY,
} from '../../data-access/tokens/repositories.tokens';
import { FleetDialogService } from '../../shared/dialogs/fleet-dialog.service';
import { FleetErrorStateComponent } from '../../shared/error-state/fleet-error-state';
import { FleetSearchSelectComponent } from '../../shared/forms/fleet-search-select';
import { FleetPageHelpComponent } from '../../shared/page-help/fleet-page-help';
import { FleetPageHeaderComponent } from '../../shared/page-header/fleet-page-header';
import { FleetSkeletonComponent } from '../../shared/skeleton/fleet-skeleton';
import {
  PURCHASE_RECEIPT_PAGE_COPY,
  STOCK_OPS_DISCARD,
  STOCK_OPS_LOAD_ERROR,
  STOCK_OPS_SAVE_ERROR,
} from './constants/stock-ops.constants';
import { InventoryOpsService } from './services/inventory-ops.service';
import {
  buildPurchaseReceiptPayload,
  newOperationKey,
  normalizePositiveQty,
  todayLocalDateInput,
} from './utils/stock-ops-payload';

@Component({
  selector: 'app-purchase-receipt-page',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatIconModule,
    MatProgressSpinnerModule,
    FleetPageHeaderComponent,
    FleetPageHelpComponent,
    FleetSearchSelectComponent,
    FleetSkeletonComponent,
    FleetErrorStateComponent,
  ],
  templateUrl: './purchase-receipt.page.html',
  styleUrl: './purchase-receipt.page.scss',
})
export class PurchaseReceiptPage implements OnInit, UnsavedChangesAware {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  private readonly repo = inject(INVENTORY_REPOSITORY);
  private readonly suppliersRepo = inject(SUPPLIER_REPOSITORY);
  private readonly ops = inject(InventoryOpsService);
  private readonly dialogs = inject(FleetDialogService);
  private readonly breadcrumbs = inject(BreadcrumbService);
  private readonly documentTitle = inject(Title);
  private readonly destroyRef = inject(DestroyRef);

  private leaveAllowed = false;
  private leavePrompt$: Observable<boolean> | null = null;
  private pristineSnapshot = '';
  private operationKey = '';

  readonly inventoryPath = APP_ROUTES.inventory;
  readonly suppliersPath = APP_ROUTES.suppliers;
  readonly copy = PURCHASE_RECEIPT_PAGE_COPY;

  readonly products = signal<Product[]>([]);
  readonly suppliers = signal<Supplier[]>([]);
  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly saving = signal(false);
  readonly serverError = signal<string | null>(null);

  readonly form = this.fb.nonNullable.group({
    supplierId: ['', Validators.required],
    documentRef: [''],
    receivedAt: [todayLocalDateInput(), Validators.required],
    notes: [''],
    lines: this.fb.array([this.createLineGroup()]),
  });

  readonly productOptions = computed(() =>
    this.products().map((p) => ({
      value: p.id,
      label: `${p.sku} · ${p.name}`,
    })),
  );

  readonly supplierOptions = computed(() =>
    this.suppliers().map((s) => ({
      value: s.id,
      label: s.nit ? `${s.name} · ${s.nit}` : s.name,
    })),
  );

  get lines(): FormArray {
    return this.form.controls.lines;
  }

  ngOnInit(): void {
    this.operationKey = newOperationKey('purchase');
    this.breadcrumbs.setCurrentLabel(this.copy.title);
    this.documentTitle.setTitle(`${this.copy.title} · Inventario · KONTI`);
    this.wireLineUnit(this.lines.at(0) as ReturnType<PurchaseReceiptPage['createLineGroup']>);
    this.loadCatalog();
  }

  @HostListener('window:beforeunload', ['$event'])
  onBeforeUnload(event: BeforeUnloadEvent): void {
    if (this.hasUnsavedChanges()) {
      event.preventDefault();
      event.returnValue = true;
    }
  }

  canLeave(): boolean | Observable<boolean> {
    if (!this.hasUnsavedChanges() || !this.auth.user()) {
      return true;
    }
    this.leavePrompt$ ??= this.dialogs.confirm(STOCK_OPS_DISCARD).pipe(
      map((discard) => discard === true),
      finalize(() => (this.leavePrompt$ = null)),
      shareReplay({ bufferSize: 1, refCount: false }),
    );
    return this.leavePrompt$;
  }

  private hasUnsavedChanges(): boolean {
    if (this.leaveAllowed || this.saving()) {
      return false;
    }
    return this.formSnapshot() !== this.pristineSnapshot;
  }

  addLine(): void {
    const group = this.createLineGroup();
    this.wireLineUnit(group);
    this.lines.push(group);
  }

  removeLine(index: number): void {
    if (this.lines.length <= 1) {
      return;
    }
    this.lines.removeAt(index);
  }

  unitFor(productId: string): string {
    return this.products().find((p) => p.id === productId)?.unit ?? '';
  }

  retry(): void {
    this.loadCatalog();
  }

  submit(): void {
    this.serverError.set(null);
    this.form.markAllAsTouched();
    if (this.form.invalid || this.saving()) {
      return;
    }

    const rawLines = this.lines.getRawValue() as {
      productId: string;
      quantity: number | null;
      unit: string;
    }[];
    const lines = [];
    for (const line of rawLines) {
      const quantity = normalizePositiveQty(line.quantity);
      if (!line.productId || quantity == null) {
        this.serverError.set('Cada línea debe tener producto y cantidad mayor que cero.');
        return;
      }
      const product = this.products().find((p) => p.id === line.productId);
      if (!product || product.status === 'INACTIVE') {
        this.serverError.set('Hay un producto inválido o inactivo en las líneas.');
        return;
      }
      lines.push({
        productId: line.productId,
        quantity,
        unit: line.unit || product.unit,
      });
    }

    const receivedAtLocal = this.form.controls.receivedAt.value;
    const receivedAt = new Date(`${receivedAtLocal}T12:00:00`).toISOString();

    this.saving.set(true);
    this.ops
      .createPurchaseReceipt(
        buildPurchaseReceiptPayload({
          supplierId: this.form.controls.supplierId.value,
          documentRef: this.form.controls.documentRef.value,
          receivedAt,
          notes: this.form.controls.notes.value,
          operationKey: this.operationKey,
          lines,
        }),
      )
      .pipe(
        finalize(() => this.saving.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (receipt) => {
          this.leaveAllowed = true;
          void this.dialogs
            .result({
              title: this.copy.successTitle,
              message: `Se registraron ${receipt.lines.length} producto(s) en inventario.`,
              confirmLabel: 'Ver inventario',
              tone: 'success',
            })
            .subscribe(() => {
              void this.router.navigateByUrl(`${APP_ROUTES.inventory}?tab=movements`);
            });
        },
        error: (err: Error) => {
          this.serverError.set(err.message || STOCK_OPS_SAVE_ERROR);
        },
      });
  }

  cancel(): void {
    void this.router.navigateByUrl(APP_ROUTES.inventory);
  }

  private createLineGroup() {
    return this.fb.nonNullable.group({
      productId: ['', Validators.required],
      quantity: [null as number | null, Validators.required],
      unit: ['', Validators.required],
    });
  }

  private wireLineUnit(group: ReturnType<PurchaseReceiptPage['createLineGroup']>): void {
    group.controls.productId.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((productId) => {
        group.controls.unit.setValue(this.unitFor(productId));
      });
  }

  private loadCatalog(): void {
    this.loading.set(true);
    this.loadError.set(null);
    const businessId = this.auth.businessId();
    forkJoin({
      products: this.repo.listProducts(businessId, { pageSize: 200 }),
      suppliers: this.suppliersRepo.list(businessId, { activeOnly: true }),
    }).subscribe({
      next: ({ products, suppliers }) => {
        this.products.set(products.items.filter((p) => p.status !== 'INACTIVE'));
        this.suppliers.set(suppliers);
        this.loading.set(false);
        this.pristineSnapshot = this.formSnapshot();
      },
      error: (err: Error) => {
        this.loadError.set(err.message || STOCK_OPS_LOAD_ERROR);
        this.loading.set(false);
      },
    });
  }

  private formSnapshot(): string {
    return JSON.stringify(this.form.getRawValue());
  }
}
