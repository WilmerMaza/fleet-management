/**
 * Formulario presentacional de alta/edición de producto.
 *
 * No llama al repositorio de inventario ni navega. Carga catálogo de
 * categorías/marcas para la sección Clasificación. Emite `submitted` con el
 * payload normalizado o `cancelled`. Controles Material KONTI (`fleet-field`).
 *
 * Relacionados: product-form.page.ts, utils/product-form-payload.ts.
 */
import {
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  OnInit,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../../core/auth/auth.service';
import { APP_ROUTES } from '../../../../core/navigation/routes';
import { Product, ProductBrand, ProductCategory } from '../../../../data-access/models';
import { PRODUCT_CATALOG_REPOSITORY } from '../../../../data-access/tokens/repositories.tokens';
import { FleetMoneyDirective } from '../../../../shared/forms/fleet-money.directive';
import {
  PRODUCT_CLASSIFICATION_EMPTY_HINT,
  PRODUCT_CLASSIFICATION_REQUIRED_MESSAGE,
  PRODUCT_FORM_DEFAULTS,
  PRODUCT_FORM_FIELDS,
  PRODUCT_FORM_INVALID_MESSAGE,
  PRODUCT_FORM_SECTIONS,
  PRODUCT_UNITS,
  ProductFormField,
  ProductFormSectionId,
} from '../../constants/product-form.constants';
import {
  buildProductFieldsPayload,
  hasProductFormChanges,
  ProductFormSubmit,
  ProductFormValue,
  productFormInitialValue,
  resolveLeafCategoryId,
} from '../../utils/product-form-payload';

@Component({
  selector: 'app-product-form',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressSpinnerModule,
    MatSelectModule,
    RouterLink,
    FleetMoneyDirective,
  ],
  templateUrl: './product-form.html',
  styleUrl: './product-form.scss',
})
export class ProductFormComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly catalog = inject(PRODUCT_CATALOG_REPOSITORY);
  private readonly clientError = signal<string | null>(null);
  private readonly initial = signal<ProductFormValue>(productFormInitialValue(null));

  /** Producto a editar; `null` = alta. */
  readonly product = input<Product | null>(null);
  readonly saving = input(false);
  readonly serverError = input<string | null>(null);
  readonly submitLabel = input.required<string>();

  readonly submitted = output<ProductFormSubmit>();
  readonly cancelled = output<void>();

  readonly sections = PRODUCT_FORM_SECTIONS;
  readonly units = PRODUCT_UNITS;
  readonly alertMessage = computed(() => this.clientError() ?? this.serverError());
  readonly editing = computed(() => this.product() != null);
  readonly catalogLoading = signal(true);
  readonly rootCategories = signal<ProductCategory[]>([]);
  readonly brands = signal<ProductBrand[]>([]);
  /** Espejo signal del FormControl: `computed` no rastrea `.value` del control. */
  readonly selectedRootCategoryId = signal<string | null>(null);
  readonly settingsCategoriesPath = APP_ROUTES.inventoryCategories;
  readonly settingsBrandsPath = APP_ROUTES.inventoryBrands;

  readonly subcategoryOptions = computed(() => {
    const rootId = this.selectedRootCategoryId();
    if (!rootId) return [];
    const root = this.rootCategories().find((c) => c.id === rootId);
    return (root?.children ?? []).filter((c) => c.isActive);
  });

  readonly hasConfiguredCategories = computed(() => this.rootCategories().length > 0);
  readonly emptyCatalogHint = PRODUCT_CLASSIFICATION_EMPTY_HINT;

  readonly form = this.fb.group({
    sku: this.fb.nonNullable.control('', Validators.required),
    name: this.fb.nonNullable.control('', Validators.required),
    description: this.fb.nonNullable.control(''),
    unit: this.fb.nonNullable.control<string>(PRODUCT_FORM_DEFAULTS.unit, Validators.required),
    stock: this.fb.nonNullable.control(0 as number, [Validators.required, Validators.min(0)]),
    minStock: this.fb.nonNullable.control(0 as number, [Validators.required, Validators.min(0)]),
    /** Opcional; null = sin precio comercial. */
    price: this.fb.control<number | null>(null, Validators.min(0)),
    rootCategoryId: this.fb.control<string | null>(null),
    subcategoryId: this.fb.control<string | null>(null),
    brandId: this.fb.control<string | null>(null),
  });

  ngOnInit(): void {
    const initial = productFormInitialValue(this.product());
    this.initial.set(initial);
    this.form.patchValue({
      sku: initial.sku,
      name: initial.name,
      description: initial.description,
      unit: initial.unit,
      stock: initial.stock,
      minStock: initial.minStock,
      price: initial.price,
      rootCategoryId: initial.rootCategoryId,
      subcategoryId: initial.subcategoryId,
      brandId: initial.brandId,
    });
    if (this.editing()) {
      this.form.controls.stock.disable({ emitEvent: false });
    }
    this.selectedRootCategoryId.set(initial.rootCategoryId);
    this.syncSubcategoryControl(initial.rootCategoryId);
    this.form.controls.rootCategoryId.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((rootId) => {
        this.selectedRootCategoryId.set(rootId);
        this.syncSubcategoryControl(rootId);
      });
    this.loadCatalog();
  }

  private syncSubcategoryControl(rootId: string | null): void {
    const subCtrl = this.form.controls.subcategoryId;
    if (!rootId) {
      subCtrl.setValue(null, { emitEvent: false });
      subCtrl.disable({ emitEvent: false });
      return;
    }
    subCtrl.enable({ emitEvent: false });
    const sub = subCtrl.value;
    if (!sub) return;
    const root = this.rootCategories().find((c) => c.id === rootId);
    const stillValid = (root?.children ?? []).some((c) => c.id === sub);
    if (!stillValid) {
      subCtrl.setValue(null, { emitEvent: false });
    }
  }

  fieldsOf(sectionId: ProductFormSectionId): ProductFormField[] {
    return PRODUCT_FORM_FIELDS.filter((field) => {
      if (field.section !== sectionId) {
        return false;
      }
      if (field.createOnly && this.editing()) {
        return false;
      }
      return true;
    });
  }

  sectionTitleId(id: ProductFormSectionId): string {
    return `product-section-${id}`;
  }

  hasChanges(): boolean {
    return hasProductFormChanges(this.initial(), this.currentValue());
  }

  submit(): void {
    if (this.saving()) {
      return;
    }
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.clientError.set(PRODUCT_FORM_INVALID_MESSAGE);
      return;
    }
    const value = this.currentValue();
    const leaf = resolveLeafCategoryId(value.rootCategoryId, value.subcategoryId);
    if (this.hasConfiguredCategories() && !leaf) {
      this.form.controls.rootCategoryId.markAsTouched();
      this.clientError.set(PRODUCT_CLASSIFICATION_REQUIRED_MESSAGE);
      return;
    }
    this.clientError.set(null);
    this.submitted.emit({
      fields: buildProductFieldsPayload(value),
      changed: hasProductFormChanges(this.initial(), value),
    });
  }

  cancel(): void {
    if (!this.saving()) {
      this.cancelled.emit();
    }
  }

  private loadCatalog(): void {
    const businessId = this.auth.businessId();
    this.catalogLoading.set(true);
    this.catalog
      .listCategories(businessId, { activeOnly: true, tree: true })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (rows) => {
          this.rootCategories.set(rows.filter((c) => c.isActive && !c.parentId));
          this.catalogLoading.set(false);
        },
        error: () => this.catalogLoading.set(false),
      });
    this.catalog
      .listBrands(businessId, { activeOnly: true })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (rows) => this.brands.set(rows.filter((b) => b.isActive)),
      });
  }

  private currentValue(): ProductFormValue {
    const raw = this.form.getRawValue();
    return {
      sku: raw.sku,
      name: raw.name,
      description: raw.description,
      unit: raw.unit,
      stock: Number(raw.stock),
      minStock: Number(raw.minStock),
      price: raw.price == null || Number.isNaN(Number(raw.price)) ? null : Number(raw.price),
      rootCategoryId: raw.rootCategoryId || null,
      subcategoryId: raw.subcategoryId || null,
      brandId: raw.brandId || null,
    };
  }
}
