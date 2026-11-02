/**
 * Construye, compara y serializa la consulta del listado de órdenes en la URL.
 *
 * Relacionados: orders.page.ts, guards/order-list-context.guard.ts.
 */
import { ParamMap, Params } from '@angular/router';
import {
  ListSortDir,
  ServiceOrderListSortBy,
  ServiceOrderStatus,
} from '../../../data-access/models';
import { FleetFilterValues } from '../../../shared/filters/fleet-filters.models';
import {
  ORDER_FILTER_KEYS,
  ORDER_LIST_DEFAULT_PAGE_SIZE,
  ORDER_LIST_PAGE_SIZES,
  ORDER_LIST_URL_PARAMS,
  ORDER_SORT_FIELDS,
} from '../constants/orders-list.constants';
import { ServiceOrderListQuery } from '../models/order-list.models';

const STATUSES: readonly ServiceOrderStatus[] = [
  'DRAFT',
  'OPEN',
  'IN_PROGRESS',
  'COMPLETED',
  'CANCELLED',
];
const DIRS: readonly ListSortDir[] = ['asc', 'desc'];

export function buildOrderListQuery(
  values: FleetFilterValues,
  page: number,
  pageSize: number,
  sortBy: ServiceOrderListSortBy = 'openedAt',
  sortDir: ListSortDir = 'desc',
): ServiceOrderListQuery {
  const search = (values[ORDER_FILTER_KEYS.search] ?? '').trim();
  const status = values[ORDER_FILTER_KEYS.status] as ServiceOrderStatus | '' | undefined;
  return {
    page,
    pageSize,
    ...(search ? { search } : {}),
    ...(status ? { status } : {}),
    ...(sortBy !== 'openedAt' ? { sortBy } : {}),
    ...(sortDir !== 'desc' ? { sortDir } : {}),
  };
}

export function serializeOrderListQuery(query: ServiceOrderListQuery): string {
  return JSON.stringify([
    query.page ?? 1,
    query.pageSize ?? ORDER_LIST_DEFAULT_PAGE_SIZE,
    query.search ?? '',
    query.status ?? '',
    query.sortBy ?? 'openedAt',
    query.sortDir ?? 'desc',
  ]);
}

export function sameOrderListQuery(a: ServiceOrderListQuery, b: ServiceOrderListQuery): boolean {
  return serializeOrderListQuery(a) === serializeOrderListQuery(b);
}

export function hasOrderListFilters(query: ServiceOrderListQuery | null): boolean {
  return !!query && !!(query.search || query.status);
}

export function onlySearchChanged(previous: FleetFilterValues, next: FleetFilterValues): boolean {
  const keys = new Set([...Object.keys(previous), ...Object.keys(next)]);
  return [...keys].every(
    (key) => key === ORDER_FILTER_KEYS.search || (previous[key] ?? '') === (next[key] ?? ''),
  );
}

export function queryCriteriaChanged(
  previous: ServiceOrderListQuery,
  next: ServiceOrderListQuery,
): boolean {
  return (
    (previous.search ?? '') !== (next.search ?? '') ||
    (previous.status ?? '') !== (next.status ?? '') ||
    (previous.sortBy ?? 'openedAt') !== (next.sortBy ?? 'openedAt') ||
    (previous.sortDir ?? 'desc') !== (next.sortDir ?? 'desc') ||
    (previous.pageSize ?? ORDER_LIST_DEFAULT_PAGE_SIZE) !==
      (next.pageSize ?? ORDER_LIST_DEFAULT_PAGE_SIZE)
  );
}

export function orderListFilterValues(query: ServiceOrderListQuery): FleetFilterValues {
  return {
    [ORDER_FILTER_KEYS.search]: query.search ?? '',
    [ORDER_FILTER_KEYS.status]: query.status ?? '',
  };
}

export function orderListQueryToParams(query: ServiceOrderListQuery): Params {
  const page = query.page ?? 1;
  const pageSize = query.pageSize ?? ORDER_LIST_DEFAULT_PAGE_SIZE;
  const sortBy = query.sortBy ?? 'openedAt';
  const sortDir = query.sortDir ?? 'desc';
  return {
    ...(query.search ? { [ORDER_LIST_URL_PARAMS.search]: query.search } : {}),
    ...(query.status ? { [ORDER_LIST_URL_PARAMS.status]: query.status } : {}),
    ...(page > 1 ? { [ORDER_LIST_URL_PARAMS.page]: String(page) } : {}),
    ...(pageSize !== ORDER_LIST_DEFAULT_PAGE_SIZE
      ? { [ORDER_LIST_URL_PARAMS.pageSize]: String(pageSize) }
      : {}),
    ...(sortBy !== 'openedAt' ? { [ORDER_LIST_URL_PARAMS.sortBy]: sortBy } : {}),
    ...(sortDir !== 'desc' ? { [ORDER_LIST_URL_PARAMS.sortDir]: sortDir } : {}),
  };
}

export function orderListQueryFromParams(params: ParamMap): ServiceOrderListQuery {
  const search = (params.get(ORDER_LIST_URL_PARAMS.search) ?? '').trim();
  const status = params.get(ORDER_LIST_URL_PARAMS.status) as ServiceOrderStatus | null;
  const page = Number(params.get(ORDER_LIST_URL_PARAMS.page));
  const size = Number(params.get(ORDER_LIST_URL_PARAMS.pageSize));
  return {
    page: Number.isInteger(page) && page > 1 ? page : 1,
    pageSize: parsePageSize(size),
    ...(search ? { search } : {}),
    ...(status && STATUSES.includes(status) ? { status } : {}),
    ...(parseSortBy(params.get(ORDER_LIST_URL_PARAMS.sortBy)) !== 'openedAt'
      ? { sortBy: parseSortBy(params.get(ORDER_LIST_URL_PARAMS.sortBy)) }
      : {}),
    ...(parseSortDir(params.get(ORDER_LIST_URL_PARAMS.sortDir)) !== 'desc'
      ? { sortDir: parseSortDir(params.get(ORDER_LIST_URL_PARAMS.sortDir)) }
      : {}),
  };
}

export function hasOrderListParams(params: ParamMap): boolean {
  return Object.values(ORDER_LIST_URL_PARAMS).some((key) => params.has(key));
}

function parsePageSize(size: number): number {
  return (ORDER_LIST_PAGE_SIZES as readonly number[]).includes(size)
    ? size
    : ORDER_LIST_DEFAULT_PAGE_SIZE;
}

function parseSortBy(value: string | null | undefined): ServiceOrderListSortBy {
  return ORDER_SORT_FIELDS.includes(value as ServiceOrderListSortBy)
    ? (value as ServiceOrderListSortBy)
    : 'openedAt';
}

function parseSortDir(value: string | null | undefined): ListSortDir {
  return DIRS.includes(value as ListSortDir) ? (value as ListSortDir) : 'desc';
}
