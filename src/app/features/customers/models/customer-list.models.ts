/**
 * Contratos de vista del listado de clientes.
 *
 * `CustomerListQuery` es la misma forma que acepta `CustomerRepository.list`
 * (no se amplía el contrato); `CustomerListRequest` describe cada petición
 * que entra en la tubería de la página: si debe esperar el debounce de la
 * búsqueda y si debe saltarse la deduplicación (reintento, recarga tras alta).
 *
 * Relacionados: customers.page.ts, utils/customer-list-query.ts.
 */
import { Customer, ListQuery, Paginated } from '../../../data-access/models';

export type CustomerListQuery = ListQuery & { type?: Customer['type'] };

export interface CustomerListRequest {
  readonly query: CustomerListQuery;
  /** Esperar `CUSTOMER_SEARCH_DEBOUNCE_MS` antes de consultar (solo texto de búsqueda). */
  readonly debounce: boolean;
  /** Consultar aunque la query sea idéntica a la anterior. */
  readonly force: boolean;
}

/** Resultado de una petición ya resuelta; el error se normaliza a texto visible. */
export type CustomerListOutcome =
  | { readonly ok: true; readonly query: CustomerListQuery; readonly page: Paginated<Customer> }
  | { readonly ok: false; readonly message: string };
