/**
 * Serialización de la consulta de flotas (página, tamaño, filtros y orden).
 */
import { convertToParamMap } from '@angular/router';
import {
  buildFleetListQuery,
  fleetListQueryFromParams,
  fleetListQueryToParams,
  queryCriteriaChanged,
  sameFleetListQuery,
} from './fleet-list-query';

describe('fleet-list-query', () => {
  it('omite page=1, size=25 y el orden por nombre ascendente', () => {
    const query = buildFleetListQuery({ search: 'costa', status: '' }, 1, 25, 'name', 'asc');
    expect(fleetListQueryToParams(query)).toEqual({ q: 'costa' });
  });

  it('serializa customerId en la URL', () => {
    const query = buildFleetListQuery(
      { search: '', customerId: 'co-1', status: '' },
      1,
      25,
      'name',
      'asc',
    );
    expect(fleetListQueryToParams(query)).toEqual({ customer: 'co-1' });
    expect(fleetListQueryFromParams(convertToParamMap({ customer: 'co-1' }))).toEqual({
      page: 1,
      pageSize: 25,
      customerId: 'co-1',
    });
  });

  it('redondea tamaño y orden inválidos al default', () => {
    const query = fleetListQueryFromParams(
      convertToParamMap({ page: '0', size: '7', sort: 'placa', dir: 'sideways' }),
    );
    expect(query).toEqual({ page: 1, pageSize: 25 });
  });

  it('detecta cambio de criterio, no de página', () => {
    const a = { page: 2, pageSize: 25, search: 'a' };
    expect(queryCriteriaChanged(a, { ...a, page: 3 })).toBe(false);
    expect(queryCriteriaChanged(a, { ...a, pageSize: 10 })).toBe(true);
    expect(queryCriteriaChanged(a, { ...a, customerId: 'co-2' })).toBe(true);
    expect(sameFleetListQuery(a, { page: 2, pageSize: 25, search: 'a' })).toBe(true);
  });
});
