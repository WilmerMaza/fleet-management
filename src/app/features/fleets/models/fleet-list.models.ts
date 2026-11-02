/**
 * Consulta del listado de flotas: la misma forma que `FleetRepository.list`.
 *
 * Relacionados: fleets.page.ts, utils/fleet-list-query.ts.
 */
import {
  Fleet,
  FleetListSortBy,
  ListQuery,
  ListSortDir,
  Paginated,
} from '../../../data-access/models';

export type FleetListQuery = ListQuery & {
  sortBy?: FleetListSortBy;
  sortDir?: ListSortDir;
};

export interface FleetListRequest {
  readonly query: FleetListQuery;
  readonly debounce: boolean;
  readonly force: boolean;
}

export type FleetListOutcome =
  | { readonly ok: true; readonly query: FleetListQuery; readonly page: Paginated<Fleet> }
  | { readonly ok: false; readonly message: string };
