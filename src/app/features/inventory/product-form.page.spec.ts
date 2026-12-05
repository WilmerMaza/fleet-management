/**
 * Pruebas del alta/edición de producto en página propia.
 */
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter, Router } from '@angular/router';
import { firstValueFrom, Observable, of, throwError } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { AuthService } from '../../core/auth/auth.service';
import { APP_ROUTES } from '../../core/navigation/routes';
import { BreadcrumbService } from '../../core/navigation/breadcrumb.service';
import { Product } from '../../data-access/models';
import {
  INVENTORY_REPOSITORY,
  PRODUCT_CATALOG_REPOSITORY,
} from '../../data-access/tokens/repositories.tokens';
import { FleetDialogService } from '../../shared/dialogs/fleet-dialog.service';
import { FleetToastService } from '../../shared/toast/fleet-toast.service';
import {
  PRODUCT_DISCARD_CONFIRM,
  PRODUCT_FORM_INVALID_MESSAGE,
  PRODUCT_SAVE_RESULT,
} from './constants/product-form.constants';
import { ProductFormComponent } from './components/product-form/product-form';
import { ProductFormPage } from './product-form.page';

const BUSINESS_ID = 'biz-test';

const created: Product = {
  id: 'p-new',
  businessId: BUSINESS_ID,
  sku: 'ABC123',
  name: 'Filtro aceite',
  unit: 'UND',
  stock: 0,
  minStock: 2,
  price: 15000,
  status: 'ACTIVE',
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

describe('ProductFormPage', () => {
  let fixture: ComponentFixture<ProductFormPage>;
  let host: HTMLElement;
  let createProduct: ReturnType<typeof vi.fn>;
  let updateProduct: ReturnType<typeof vi.fn>;
  let confirm: ReturnType<typeof vi.fn>;
  let result: ReturnType<typeof vi.fn>;
  let navigateByUrl: ReturnType<typeof vi.spyOn>;

  async function setup(options: { createFails?: boolean; editId?: string } = {}): Promise<void> {
    createProduct = vi.fn(() =>
      options.createFails ? throwError(() => new Error('SKU duplicado')) : of(created),
    );
    updateProduct = vi.fn(() => of({ ...created, price: 20000 }));
    confirm = vi.fn(() => of(true));
    result = vi.fn(() => of(void 0));

    await TestBed.configureTestingModule({
      imports: [ProductFormPage],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: { get: (key: string) => (key === 'id' ? (options.editId ?? null) : null) },
            },
          },
        },
        {
          provide: INVENTORY_REPOSITORY,
          useValue: {
            createProduct,
            updateProduct,
            getProduct: vi.fn(() => of(created)),
          },
        },
        {
          provide: PRODUCT_CATALOG_REPOSITORY,
          useValue: {
            listCategories: () => of([]),
            listBrands: () => of([]),
          },
        },
        {
          provide: AuthService,
          useValue: { businessId: () => BUSINESS_ID, user: () => ({ id: 'u-1' }) },
        },
        { provide: FleetDialogService, useValue: { confirm, result } },
        { provide: FleetToastService, useValue: { success: vi.fn(), error: vi.fn() } },
        { provide: BreadcrumbService, useValue: { setCurrentLabel: vi.fn() } },
      ],
    }).compileComponents();

    navigateByUrl = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    fixture = TestBed.createComponent(ProductFormPage);
    host = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  const submit = () => {
    host.querySelector('form')!.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
  };

  function fillRequired(extra: Record<string, unknown> = {}): void {
    const form = fixture.debugElement.query(
      (el) => el.componentInstance instanceof ProductFormComponent,
    )!.componentInstance as ProductFormComponent;
    form.form.patchValue({
      sku: 'abc 123',
      name: '  Filtro aceite  ',
      unit: 'UND',
      stock: 0,
      minStock: 2,
      price: 15000,
      ...extra,
    });
    fixture.detectChanges();
  }

  it('alta inválida no crea y muestra el resumen', async () => {
    await setup();
    submit();
    expect(createProduct).not.toHaveBeenCalled();
    expect(host.querySelector('[role="alert"]')?.textContent).toContain(
      PRODUCT_FORM_INVALID_MESSAGE,
    );
  });

  it('cancelar limpio navega; con cambios canLeave confirma', async () => {
    await setup();
    fixture.componentInstance.cancel();
    expect(confirm).not.toHaveBeenCalled();
    expect(navigateByUrl).toHaveBeenCalledWith(APP_ROUTES.inventory);

    fillRequired();
    confirm.mockClear();
    const leave = fixture.componentInstance.canLeave();
    expect(leave).not.toBe(true);
    await firstValueFrom(leave as Observable<boolean>);
    expect(confirm).toHaveBeenCalledWith(PRODUCT_DISCARD_CONFIRM);
  });

  it('alta válida persiste precio y vuelve al listado', async () => {
    await setup();
    fillRequired();
    submit();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(createProduct).toHaveBeenCalled();
    const payload = createProduct.mock.calls[0][1];
    expect(payload.sku).toBe('ABC123');
    expect(payload.name).toBe('FILTRO ACEITE');
    expect(payload.price).toBe(15000);
    expect(payload.status).toBe('ACTIVE');
    expect(result).toHaveBeenCalledWith(PRODUCT_SAVE_RESULT.created);
    expect(navigateByUrl).toHaveBeenCalledWith(APP_ROUTES.inventory, { replaceUrl: true });
  });

  it('edición actualiza precio sin tocar stock en el patch', async () => {
    await setup({ editId: 'p-new' });
    fillRequired({ price: 20000 });
    submit();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(updateProduct).toHaveBeenCalled();
    const patch = updateProduct.mock.calls[0][2];
    expect(patch.price).toBe(20000);
    expect(patch).not.toHaveProperty('stock');
    expect(result).toHaveBeenCalledWith(PRODUCT_SAVE_RESULT.updated);
  });

  it('error de servidor deja el mensaje en línea', async () => {
    await setup({ createFails: true });
    fillRequired();
    submit();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(host.querySelector('[role="alert"]')?.textContent).toContain('SKU duplicado');
    expect(navigateByUrl).not.toHaveBeenCalled();
  });
});
