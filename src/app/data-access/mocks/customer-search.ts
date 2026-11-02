/**
 * Coincidencia de búsqueda de clientes en el mock.
 *
 * El parámetro `q`/`search` del listado no cambia de firma: esta función
 * define qué campos del registro se indexan en memoria. Backend deberá
 * documentar e implementar el mismo alcance (o uno explícitamente distinto)
 * en `GET .../customers?search=`.
 *
 * Relacionados: customer-mock.repository.ts, docs/api-contracts/02-customers.md.
 */
import { Customer } from '../models';

/** Campos consultables por `search` en el mock (trim + minúsculas, `includes`). */
export const CUSTOMER_MOCK_SEARCH_FIELDS = [
  'legalName',
  'tradeName',
  'firstName',
  'lastName',
  'contactName',
  'documentNumber',
  'nit',
  'email',
  'phone',
] as const satisfies readonly (keyof Customer)[];

export function customerMatchesSearch(customer: Customer, search: string): boolean {
  const q = search.trim().toLowerCase();
  if (!q) {
    return true;
  }
  return CUSTOMER_MOCK_SEARCH_FIELDS.some((field) =>
    String(customer[field] ?? '')
      .toLowerCase()
      .includes(q),
  );
}
