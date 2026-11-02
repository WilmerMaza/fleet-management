/**
 * Textos en español de `MatPaginator` para las tablas Fleet.
 *
 * Sustituye las etiquetas en inglés de Material ("Items per page", "of",
 * "Next page") por el copy aprobado en IT-1(a) de `design-system/screens/DECISIONS.md`,
 * incluido el rango "1 – 20 de 25" y "0 de 0" cuando no hay elementos.
 *
 * Se registra en los `providers` de `FleetTableComponent`, único consumidor de
 * `mat-paginator`, para no arrastrar el módulo del paginador al bundle inicial.
 * No depende de `LOCALE_ID` (decisión pendiente n.º 21).
 *
 * Relacionados: fleet-table.html (único consumidor de `mat-paginator`).
 */
import { Injectable, Provider } from '@angular/core';
import { MatPaginatorIntl } from '@angular/material/paginator';

@Injectable()
export class FleetPaginatorIntl extends MatPaginatorIntl {
  override itemsPerPageLabel = 'Elementos por página';
  override firstPageLabel = 'Primera página';
  override previousPageLabel = 'Página anterior';
  override nextPageLabel = 'Página siguiente';
  override lastPageLabel = 'Última página';

  /** Misma aritmética que Material; solo cambia "of" por "de". */
  override getRangeLabel = (page: number, pageSize: number, length: number): string => {
    if (length === 0 || pageSize === 0) {
      return `0 de ${length}`;
    }
    const total = Math.max(length, 0);
    const startIndex = page * pageSize;
    const endIndex =
      startIndex < total ? Math.min(startIndex + pageSize, total) : startIndex + pageSize;
    return `${startIndex + 1} – ${endIndex} de ${total}`;
  };
}

export function provideFleetPaginatorIntl(): Provider {
  return { provide: MatPaginatorIntl, useClass: FleetPaginatorIntl };
}
