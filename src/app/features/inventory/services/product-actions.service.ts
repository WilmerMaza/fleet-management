/**
 * Escritura de productos e ingresos rápidos de inventario.
 *
 * `save` crea con estado ACTIVE. `update` parchea ficha (precio → salePrice).
 * El formulario usa `{ notify: false }` y `dialogs.result`.
 *
 * Relacionados: product-form.page.ts, inventory.page.ts.
 */
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { AuthService } from '../../../core/auth/auth.service';
import { InventoryMovement, Product } from '../../../data-access/models';
import { INVENTORY_REPOSITORY } from '../../../data-access/tokens/repositories.tokens';
import { FleetToastService } from '../../../shared/toast/fleet-toast.service';
import { PRODUCT_TOASTS } from '../constants/product-form.constants';
import {
  buildProductCreatePayload,
  buildProductUpdatePayload,
  ProductFormSubmit,
} from '../utils/product-form-payload';

export interface ProductEntryInput {
  productId: string;
  quantity: number;
  reason?: string;
}

@Injectable({ providedIn: 'root' })
export class ProductActionsService {
  private readonly repo = inject(INVENTORY_REPOSITORY);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(FleetToastService);

  /**
   * Alta de producto. Emite el producto guardado.
   * @param options.notify `false` cuando la página muestra diálogo de resultado.
   */
  save(submit: ProductFormSubmit, options: { notify?: boolean } = {}): Observable<Product> {
    const notify = options.notify !== false;
    return this.repo
      .createProduct(this.auth.businessId(), buildProductCreatePayload(submit.fields))
      .pipe(
        tap(() => {
          if (notify) {
            this.toast.success(PRODUCT_TOASTS.created);
          }
        }),
      );
  }

  update(
    id: string,
    submit: ProductFormSubmit,
    options: { notify?: boolean } = {},
  ): Observable<Product> {
    const notify = options.notify !== false;
    return this.repo
      .updateProduct(this.auth.businessId(), id, buildProductUpdatePayload(submit.fields))
      .pipe(
        tap(() => {
          if (notify) {
            this.toast.success(PRODUCT_TOASTS.updated);
          }
        }),
      );
  }

  registerEntry(
    input: ProductEntryInput,
    options: { notify?: boolean } = {},
  ): Observable<InventoryMovement> {
    const notify = options.notify !== false;
    return this.repo
      .registerMovement(this.auth.businessId(), {
        productId: input.productId,
        type: 'ENTRY',
        quantity: input.quantity,
        reason: input.reason ?? 'Compra / ingreso',
        createdBy: this.auth.user()?.id,
      })
      .pipe(
        tap(() => {
          if (notify) {
            this.toast.success(PRODUCT_TOASTS.entryRegistered);
          }
        }),
      );
  }
}
