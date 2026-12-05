/**
 * Construye, compara y serializa la consulta del listado de flotas en la URL.
 *
 * Relacionados: fleets.page.ts, guards/fleet-list-context.guard.ts.
 */
import { ParamMap, Params } from '@angular/router';
import { EntityStatus, FleetListSortBy, ListSortDir } from '../../../data-access/models';
import { FleetFilterValues } from '../../../shared/filters/fleet-filters.models';
import {
  FLEET_FILTER_KEYS,
  FLEET_LIST_DEFAULT_PAGE_SIZE,
  FLEET_LIST_PAGE_SIZES,
  FLEET_LIST_URL_PARAMS,
  FLEET_SORT_FIELDS,
} from '../constants/fleets-list.constants';
import { FleetListQuery } from '../models/fleet-list.models';

const STATUSES: readonly EntityStatus[] = ['ACTIVE', 'INACTIVE'];
const DIRS: readonly ListSortDir[] = ['asc', 'desc'];

export function buildFleetListQuery(
  values: FleetFilterValues,
  page: number,
  pageSize: number,
  sortBy: FleetListSortBy = 'name',
  sortDir: ListSortDir = 'asc',
): FleetListQuery {
  const search = (values[FLEET_FILTER_KEYS.search] ?? '').trim();
  const customerId = (values[FLEET_FILTER_KEYS.customerId] ?? '').trim();
  const status = values[FLEET_FILTER_KEYS.status] as EntityStatus | '' | undefined;
  return {
    page,
    pageSize,
    ...(search ? { search } : {}),
    ...(customerId ? { customerId } : {}),
    ...(status ? { status } : {}),
    ...(sortBy !== 'name' ? { sortBy } : {}),
    ...(sortDir !== 'asc' ? { sortDir } : {}),
  };
}

export function serializeFleetListQuery(query: FleetListQuery): string {
  return JSON.stringify([
    query.page ?? 1,
    query.pageSize ?? FLEET_LIST_DEFAULT_PAGE_SIZE,
    query.search ?? '',
    query.customerId ?? '',
    query.status ?? '',
    query.sortBy ?? 'name',
    query.sortDir ?? 'asc',
  ]);
}

export function sameFleetListQuery(a: FleetListQuery, b: FleetListQuery): boolean {
  return serializeFleetListQuery(a) === serializeFleetListQuery(b);
}

export function hasFleetListFilters(query: FleetListQuery | null): boolean {
  return !!query && !!(query.search || query.customerId || query.status);
}

export function onlySearchChanged(previous: FleetFilterValues, next: FleetFilterValues): boolean {
  const keys = new Set([...Object.keys(previous), ...Object.keys(next)]);
  return [...keys].every(
    (key) => key === FLEET_FILTER_KEYS.search || (previous[key] ?? '') === (next[key] ?? ''),
  );
}

export function queryCriteriaChanged(previous: FleetListQuery, next: FleetListQuery): boolean {
  return (
    (previous.search ?? '') !== (next.search ?? '') ||
    (previous.customerId ?? '') !== (next.customerId ?? '') ||
    (previous.status ?? '') !== (next.status ?? '') ||
    (previous.sortBy ?? 'name') !== (next.sortBy ?? 'name') ||
    (previous.sortDir ?? 'asc') !== (next.sortDir ?? 'asc') ||
    (previous.pageSize ?? FLEET_LIST_DEFAULT_PAGE_SIZE) !==
      (next.pageSize ?? FLEET_LIST_DEFAULT_PAGE_SIZE)
  );
}

export function fleetListFilterValues(query: FleetListQuery): FleetFilterValues {
  return {
    [FLEET_FILTER_KEYS.search]: query.search ?? '',
    [FLEET_FILTER_KEYS.customerId]: query.customerId ?? '',
    [FLEET_FILTER_KEYS.status]: query.status ?? '',
  };
}

export function fleetListQueryToParams(query: FleetListQuery): Params {
  const page = query.page ?? 1;
  const pageSize = query.pageSize ?? FLEET_LIST_DEFAULT_PAGE_SIZE;
  const sortBy = query.sortBy ?? 'name';
  const sortDir = query.sortDir ?? 'asc';
  return {
    ...(query.search ? { [FLEET_LIST_URL_PARAMS.search]: query.search } : {}),
    ...(query.customerId ? { [FLEET_LIST_URL_PARAMS.customerId]: query.customerId } : {}),
    ...(query.status ? { [FLEET_LIST_URL_PARAMS.status]: query.status } : {}),
    ...(page > 1 ? { [FLEET_LIST_URL_PARAMS.page]: String(page) } : {}),
    ...(pageSize !== FLEET_LIST_DEFAULT_PAGE_SIZE
      ? { [FLEET_LIST_URL_PARAMS.pageSize]: String(pageSize) }
      : {}),
    ...(sortBy !== 'name' ? { [FLEET_LIST_URL_PARAMS.sortBy]: sortBy } : {}),
    ...(sortDir !== 'asc' ? { [FLEET_LIST_URL_PARAMS.sortDir]: sortDir } : {}),
  };
}

export function fleetListQueryFromParams(params: ParamMap): FleetListQuery {
  const search = (params.get(FLEET_LIST_URL_PARAMS.search) ?? '').trim();
  const customerId = (params.get(FLEET_LIST_URL_PARAMS.customerId) ?? '').trim();
  const status = params.get(FLEET_LIST_URL_PARAMS.status) as EntityStatus | null;
  const page = Number(params.get(FLEET_LIST_URL_PARAMS.page));
  const size = Number(params.get(FLEET_LIST_URL_PARAMS.pageSize));
  return {
    page: Number.isInteger(page) && page > 1 ? page : 1,
    pageSize: parsePageSize(size),
    ...(search ? { search } : {}),
    ...(customerId ? { customerId } : {}),
    ...(status && STATUSES.includes(status) ? { status } : {}),
    ...(parseSortBy(params.get(FLEET_LIST_URL_PARAMS.sortBy)) !== 'name'
      ? { sortBy: parseSortBy(params.get(FLEET_LIST_URL_PARAMS.sortBy)) }
      : {}),
    ...(parseSortDir(params.get(FLEET_LIST_URL_PARAMS.sortDir)) !== 'asc'
      ? { sortDir: parseSortDir(params.get(FLEET_LIST_URL_PARAMS.sortDir)) }
      : {}),
  };
}

export function hasFleetListParams(params: ParamMap): boolean {
  return Object.values(FLEET_LIST_URL_PARAMS).some((key) => params.has(key));
}

function parsePageSize(size: number): number {
  return (FLEET_LIST_PAGE_SIZES as readonly number[]).includes(size)
    ? size
    : FLEET_LIST_DEFAULT_PAGE_SIZE;
}

function parseSortBy(value: string | null | undefined): FleetListSortBy {
  return FLEET_SORT_FIELDS.includes(value as FleetListSortBy) ? (value as FleetListSortBy) : 'name';
}

function parseSortDir(value: string | null | undefined): ListSortDir {
  return DIRS.includes(value as ListSortDir) ? (value as ListSortDir) : 'asc';
}
