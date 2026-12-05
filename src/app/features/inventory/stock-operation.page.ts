/**
 * Entrada, salida o ajuste de inventario (`/app/inventory/entry|exit|adjust`).
 *
 * Query `productId` precarga el producto. Diferencia de ajuste = cálculo local
 * solo informativo; el backend fija el saldo con `targetStock`.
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
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Observable } from 'rxjs';
import { finalize, map, shareReplay } from 'rxjs/operators';
import { AuthService } from '../../core/auth/auth.service';
import { UnsavedChangesAware } from '../../core/guards/unsaved-changes.guard';
import { BreadcrumbService } from '../../core/navigation/breadcrumb.service';
import { APP_ROUTES } from '../../core/navigation/routes';
import { Product } from '../../data-access/models';
import { INVENTORY_REPOSITORY } from '../../data-access/tokens/repositories.tokens';
import { FleetDialogService } from '../../shared/dialogs/fleet-dialog.service';
import { FleetSearchSelectComponent } from '../../shared/forms/fleet-search-select';
import { FleetErrorStateComponent } from '../../shared/error-state/fleet-error-state';
import { FleetPageHelpComponent } from '../../shared/page-help/fleet-page-help';
import { FleetPageHeaderComponent } from '../../shared/page-header/fleet-page-header';
import { FleetSkeletonComponent } from '../../shared/skeleton/fleet-skeleton';
import {
  STOCK_OPS_DISCARD,
  STOCK_OPS_LOAD_ERROR,
  STOCK_OPS_SAVE_ERROR,
  STOCK_OP_PAGE_COPY,
  StockOpKind,
} from './constants/stock-ops.constants';
import { InventoryOpsService } from './services/inventory-ops.service';
import {
  buildAdjustPayload,
  buildEntryPayload,
  buildExitPayload,
  newOperationKey,
  normalizePositiveQty,
  normalizeTargetStock,
  todayLocalDateInput,
} from './utils/stock-ops-payload';

@Component({
  selector: 'app-stock-operation-page',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressSpinnerModule,
    FleetPageHeaderComponent,
    FleetPageHelpComponent,
    FleetSearchSelectComponent,
    FleetSkeletonComponent,
    FleetErrorStateComponent,
  ],
  templateUrl: './stock-operation.page.html',
  styleUrl: './stock-operation.page.scss',
})
export class StockOperationPage implements OnInit, UnsavedChangesAware {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  private readonly repo = inject(INVENTORY_REPOSITORY);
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
  readonly kind = (this.route.snapshot.data['stockOp'] ?? 'entry') as StockOpKind;
  readonly copy = STOCK_OP_PAGE_COPY[this.kind];

  readonly products = signal<Product[]>([]);
  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly saving = signal(false);
  readonly serverError = signal<string | null>(null);
  readonly formTick = signal(0);

  readonly form = this.fb.nonNullable.group({
    productId: ['', Validators.required],
    quantity: [null as number | null, Validators.required],
    targetStock: [null as number | null],
    reason: [''],
    operatedAt: [todayLocalDateInput(), Validators.required],
  });

  readonly productOptions = computed(() =>
    this.products().map((p) => ({
      value: p.id,
      label: `${p.sku} · ${p.name} (${p.stock.toLocaleString('es-CO')} ${p.unit})`,
    })),
  );

  readonly selectedProduct = computed(() => {
    this.formTick();
    const id = this.form.controls.productId.value;
    return this.products().find((p) => p.id === id) ?? null;
  });

  readonly difference = computed(() => {
    this.formTick();
    if (this.kind !== 'adjust') {
      return null;
    }
    const product = this.selectedProduct();
    const target = normalizeTargetStock(this.form.controls.targetStock.value);
    if (!product || target == null) {
      return null;
    }
    return Math.round((target - product.stock) * 1000) / 1000;
  });

  ngOnInit(): void {
    this.operationKey = newOperationKey(this.kind);
    this.breadcrumbs.setCurrentLabel(this.copy.title);
    this.documentTitle.setTitle(`${this.copy.title} · Inventario · KONTI`);

    if (this.kind === 'exit' || this.kind === 'adjust') {
      this.form.controls.reason.setValidators([Validators.required, Validators.minLength(1)]);
    }
    if (this.kind === 'adjust') {
      this.form.controls.quantity.clearValidators();
      this.form.controls.targetStock.setValidators([Validators.required]);
      this.form.controls.operatedAt.clearValidators();
    } else {
      this.form.controls.targetStock.clearValidators();
    }
    this.form.controls.reason.updateValueAndValidity({ emitEvent: false });
    this.form.controls.quantity.updateValueAndValidity({ emitEvent: false });
    this.form.controls.targetStock.updateValueAndValidity({ emitEvent: false });

    this.form.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      this.formTick.update((n) => n + 1);
    });

    this.loadProducts();
  }

  @HostListener('window:beforeunload', ['$event'])
  onBeforeUnload(event: BeforeUnloadEvent): void {
    if (this.hasUnsavedChanges()) {
      event.preventDefault();
      event.returnValue = '';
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

  retry(): void {
    this.loadProducts();
  }

  submit(): void {
    this.serverError.set(null);
    this.form.markAllAsTouched();
    if (this.form.invalid || this.saving()) {
      return;
    }

    const productId = this.form.controls.productId.value;
    const product = this.products().find((p) => p.id === productId);
    if (!product || product.status === 'INACTIVE') {
      this.serverError.set('Seleccione un producto activo del negocio actual.');
      return;
    }

    this.saving.set(true);
    const request$ =
      this.kind === 'entry'
        ? this.submitEntry()
        : this.kind === 'exit'
          ? this.submitExit()
          : this.submitAdjust();

    if (!request$) {
      this.saving.set(false);
      return;
    }

    request$
      .pipe(
        finalize(() => this.saving.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          this.leaveAllowed = true;
          void this.dialogs
            .result({
              title: this.copy.successTitle,
              message: 'El movimiento quedó registrado en el historial.',
              confirmLabel: 'Ver inventario',
              tone: 'success',
            })
            .subscribe(() => {
              void this.router.navigateByUrl(APP_ROUTES.inventory);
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

  private submitEntry() {
    const quantity = normalizePositiveQty(this.form.controls.quantity.value);
    if (quantity == null) {
      this.serverError.set('La cantidad debe ser mayor que cero.');
      return null;
    }
    return this.ops.registerEntry(
      buildEntryPayload({
        productId: this.form.controls.productId.value,
        quantity,
        reason: this.form.controls.reason.value,
        operatedAt: this.form.controls.operatedAt.value,
        operationKey: this.operationKey,
      }),
    );
  }

  private submitExit() {
    const quantity = normalizePositiveQty(this.form.controls.quantity.value);
    if (quantity == null) {
      this.serverError.set('La cantidad debe ser mayor que cero.');
      return null;
    }
    const product = this.selectedProduct();
    if (product && quantity > product.stock) {
      this.serverError.set(
        `Stock insuficiente. Disponible: ${product.stock.toLocaleString('es-CO')} ${product.unit}.`,
      );
      return null;
    }
    return this.ops.registerExit(
      buildExitPayload({
        productId: this.form.controls.productId.value,
        quantity,
        reason: this.form.controls.reason.value,
        operatedAt: this.form.controls.operatedAt.value,
        operationKey: this.operationKey,
      }),
    );
  }

  private submitAdjust() {
    const targetStock = normalizeTargetStock(this.form.controls.targetStock.value);
    if (targetStock == null) {
      this.serverError.set('Indique una existencia física válida (≥ 0).');
      return null;
    }
    return this.ops.adjustStock(
      buildAdjustPayload({
        productId: this.form.controls.productId.value,
        targetStock,
        reason: this.form.controls.reason.value,
        operationKey: this.operationKey,
      }),
    );
  }

  private loadProducts(): void {
    this.loading.set(true);
    this.loadError.set(null);
    this.repo.listProducts(this.auth.businessId(), { pageSize: 200 }).subscribe({
      next: (page) => {
        const active = page.items.filter((p) => p.status !== 'INACTIVE');
        this.products.set(active);
        const preset = this.route.snapshot.queryParamMap.get('productId');
        if (preset && active.some((p) => p.id === preset)) {
          this.form.controls.productId.setValue(preset);
        }
        this.pristineSnapshot = this.formSnapshot();
        this.loading.set(false);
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
