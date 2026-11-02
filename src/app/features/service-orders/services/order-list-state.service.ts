/**
 * Última consulta del listado de órdenes en la sesión.
 *
 * Relacionados: orders.page.ts, guards/order-list-context.guard.ts.
 */
import { Injectable } from '@angular/core';
import { ServiceOrderListQuery } from '../models/order-list.models';

@Injectable({ providedIn: 'root' })
export class OrderListStateService {
  private lastQuery: ServiceOrderListQuery | null = null;

  get query(): ServiceOrderListQuery | null {
    return this.lastQuery;
  }

  save(query: ServiceOrderListQuery): void {
    this.lastQuery = query;
  }
}
