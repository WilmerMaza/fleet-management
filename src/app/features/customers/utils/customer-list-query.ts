/**
 * Funciones puras para construir, comparar y reflejar en la URL las consultas
 * del listado de clientes.
 *
 * Traducen los valores de `fleet-filters` (que emite todos los campos en cada
 * cambio) a la query del repositorio: trim de la búsqueda, `undefined` para
 * los campos vacíos y página base 1. La misma query se refleja en la URL
 * (`?q=&type=&status=&page=&sort=&dir=`, sin claves vacías ni `page=1`) para conservar
 * el contexto al volver de la consulta o al recargar (AU-N2). Los parámetros
 * desconocidos o inválidos se ignoran.
 *
 * Relacionados: customers.page.ts, guards/customer-list-context.guard.ts,
 * models/customer-list.models.ts.
 */
import { Params, ParamMap } from '@angular/router';
import { Customer, ListSortDir } from '../../../data-access/models';
import { FleetFilterValues } from '../../../shared/filters/fleet-filters.models';
import { CustomerListQuery } from '../models/customer-list.models';
import {
  CUSTOMER_FILTER_KEYS,
  CUSTOMER_LIST_URL_PARAMS,
  CUSTOMER_SORT_FIELDS,
  CustomerListSortBy,
} from '../constants/customers-list.constants';

const CUSTOMER_TYPES: readonly Customer['type'][] = ['PERSON', 'COMPANY'];
const CUSTOMER_STATUSES: readonly Customer['status'][] = ['ACTIVE', 'INACTIVE'];
const DIRS: readonly ListSortDir[] = ['asc', 'desc'];

/** Query del repositorio sin claves vacías, para que la serialización sea estable. */
export function buildCustomerListQuery(
  values: FleetFilterValues,
  page: number,
  sortBy: string = '',
  sortDir: ListSortDir = 'asc',
): CustomerListQuery {
  const search = (values[CUSTOMER_FILTER_KEYS.search] ?? '').trim();
  const type = values[CUSTOMER_FILTER_KEYS.type] as Customer['type'] | '' | undefined;
  const status = values[CUSTOMER_FILTER_KEYS.status] as Customer['status'] | '' | undefined;
  const field = parseCustomerSortBy(sortBy);
  return {
    page,
    ...(search ? { search } : {}),
    ...(type ? { type } : {}),
    ...(status ? { status } : {}),
    ...(field ? { sortBy: field } : {}),
    ...(sortDir !== 'asc' ? { sortDir } : {}),
  };
}

export function serializeCustomerListQuery(query: CustomerListQuery): string {
  return JSON.stringify([
    query.page ?? 1,
    query.search ?? '',
    query.type ?? '',
    query.status ?? '',
    query.sortBy ?? '',
    query.sortDir ?? 'asc',
  ]);
}

export function sameCustomerListQuery(a: CustomerListQuery, b: CustomerListQuery): boolean {
  return serializeCustomerListQuery(a) === serializeCustomerListQuery(b);
}

export function hasCustomerListFilters(query: CustomerListQuery | null): boolean {
  return !!query && !!(query.search || query.type || query.status);
}

/** True si entre dos emisiones de `fleet-filters` solo cambió el texto de búsqueda. */
export function onlySearchChanged(previous: FleetFilterValues, next: FleetFilterValues): boolean {
  const keys = new Set([...Object.keys(previous), ...Object.keys(next)]);
  return [...keys].every(
    (key) => key === CUSTOMER_FILTER_KEYS.search || (previous[key] ?? '') === (next[key] ?? ''),
  );
}

/** Valores de `fleet-filters` que corresponden a una query (para pintar los controles). */
export function customerListFilterValues(query: CustomerListQuery): FleetFilterValues {
  return {
    [CUSTOMER_FILTER_KEYS.search]: query.search ?? '',
    [CUSTOMER_FILTER_KEYS.type]: query.type ?? '',
    [CUSTOMER_FILTER_KEYS.status]: query.status ?? '',
  };
}

export function customerListQueryToParams(query: CustomerListQuery): Params {
  const page = query.page ?? 1;
  const sortDir = query.sortDir ?? 'asc';
  return {
    ...(query.search ? { [CUSTOMER_LIST_URL_PARAMS.search]: query.search } : {}),
    ...(query.type ? { [CUSTOMER_LIST_URL_PARAMS.type]: query.type } : {}),
    ...(query.status ? { [CUSTOMER_LIST_URL_PARAMS.status]: query.status } : {}),
    ...(page > 1 ? { [CUSTOMER_LIST_URL_PARAMS.page]: String(page) } : {}),
    ...(query.sortBy ? { [CUSTOMER_LIST_URL_PARAMS.sortBy]: query.sortBy } : {}),
    ...(sortDir !== 'asc' ? { [CUSTOMER_LIST_URL_PARAMS.sortDir]: sortDir } : {}),
  };
}

export function customerListQueryFromParams(params: ParamMap): CustomerListQuery {
  const search = (params.get(CUSTOMER_LIST_URL_PARAMS.search) ?? '').trim();
  const type = params.get(CUSTOMER_LIST_URL_PARAMS.type) as Customer['type'] | null;
  const status = params.get(CUSTOMER_LIST_URL_PARAMS.status) as Customer['status'] | null;
  const page = Number(params.get(CUSTOMER_LIST_URL_PARAMS.page));
  const sortBy = parseCustomerSortBy(params.get(CUSTOMER_LIST_URL_PARAMS.sortBy));
  const sortDir = parseCustomerSortDir(params.get(CUSTOMER_LIST_URL_PARAMS.sortDir));
  return {
    page: Number.isInteger(page) && page > 1 ? page : 1,
    ...(search ? { search } : {}),
    ...(type && CUSTOMER_TYPES.includes(type) ? { type } : {}),
    ...(status && CUSTOMER_STATUSES.includes(status) ? { status } : {}),
    ...(sortBy ? { sortBy } : {}),
    ...(sortDir !== 'asc' ? { sortDir } : {}),
  };
}

function parseCustomerSortBy(value: string | null | undefined): CustomerListSortBy | '' {
  return CUSTOMER_SORT_FIELDS.includes(value as CustomerListSortBy)
    ? (value as CustomerListSortBy)
    : '';
}

function parseCustomerSortDir(value: string | null | undefined): ListSortDir {
  return DIRS.includes(value as ListSortDir) ? (value as ListSortDir) : 'asc';
}

/** True si la URL trae algún parámetro propio del listado. */
export function hasCustomerListParams(params: ParamMap): boolean {
  return Object.values(CUSTOMER_LIST_URL_PARAMS).some((key) => params.has(key));
}
