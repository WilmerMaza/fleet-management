/**
 * Última consulta del listado de clientes durante la sesión.
 *
 * El listado la actualiza en cada consulta y `customerListContextGuard` la
 * usa para restaurar búsqueda, filtros y página al volver al listado desde la
 * consulta, la edición o el menú (AU-N2). Vive solo en memoria: la búsqueda
 * puede contener nombres o documentos, así que no se persiste en
 * `localStorage`/`sessionStorage` y se pierde al recargar (la URL conserva
 * entonces el contexto).
 *
 * Relacionados: customers.page.ts, guards/customer-list-context.guard.ts.
 */
import { Injectable } from '@angular/core';
import { CustomerListQuery } from '../models/customer-list.models';

@Injectable({ providedIn: 'root' })
export class CustomerListStateService {
  private lastQuery: CustomerListQuery | null = null;

  get query(): CustomerListQuery | null {
    return this.lastQuery;
  }

  save(query: CustomerListQuery): void {
    this.lastQuery = query;
  }
}
