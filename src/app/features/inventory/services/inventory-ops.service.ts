/**
 * Operaciones de inventario (entrada, salida, ajuste, recepción).
 * No toasts: las páginas muestran diálogo de resultado.
 */
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import {
  AdjustStockPayload,
  CreatePurchaseReceiptPayload,
  InventoryMovement,
  PurchaseReceipt,
} from '../../../data-access/models';
import { INVENTORY_REPOSITORY } from '../../../data-access/tokens/repositories.tokens';

@Injectable({ providedIn: 'root' })
export class InventoryOpsService {
  private readonly repo = inject(INVENTORY_REPOSITORY);
  private readonly auth = inject(AuthService);

  registerEntry(payload: {
    productId: string;
    quantity: number;
    reason?: string;
    operationKey?: string;
    operatedAt?: string;
  }): Observable<InventoryMovement> {
    const baseReason = payload.reason?.trim() || 'Entrada manual';
    const reason = payload.operatedAt
      ? `${baseReason} (operación: ${payload.operatedAt})`
      : baseReason;
    return this.repo.registerMovement(this.auth.businessId(), {
      productId: payload.productId,
      type: 'ENTRY',
      quantity: payload.quantity,
      reason,
      relatedEntityType: 'MANUAL',
      operationKey: payload.operationKey,
      createdBy: this.auth.user()?.id,
    });
  }

  registerExit(payload: {
    productId: string;
    quantity: number;
    reason: string;
    operationKey?: string;
    operatedAt?: string;
  }): Observable<InventoryMovement> {
    return this.repo.registerExit(this.auth.businessId(), payload);
  }

  adjustStock(payload: AdjustStockPayload): Observable<InventoryMovement> {
    return this.repo.adjustStock(this.auth.businessId(), payload);
  }

  createPurchaseReceipt(payload: CreatePurchaseReceiptPayload): Observable<PurchaseReceipt> {
    return this.repo.createPurchaseReceipt(this.auth.businessId(), payload);
  }
}
