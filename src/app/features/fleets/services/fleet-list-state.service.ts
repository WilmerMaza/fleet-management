/**
 * Última consulta del listado de flotas en la sesión.
 *
 * El guard la usa al volver al listado sin query params. No se persiste en
 * storage: la URL es la copia durable.
 *
 * Relacionados: fleets.page.ts, guards/fleet-list-context.guard.ts.
 */
import { Injectable } from '@angular/core';
import { FleetListQuery } from '../models/fleet-list.models';

@Injectable({ providedIn: 'root' })
export class FleetListStateService {
  private lastQuery: FleetListQuery | null = null;

  get query(): FleetListQuery | null {
    return this.lastQuery;
  }

  save(query: FleetListQuery): void {
    this.lastQuery = query;
  }
}
