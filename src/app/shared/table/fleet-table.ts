/**
 * Tabla densa config-driven sobre MatTable.
 *
 * Material aporta a11y/paginación; estilos Fleet definen la identidad.
 */
import { NgClass } from '@angular/common';
import { Component, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatTableModule } from '@angular/material/table';
import {
  FleetTableAction,
  FleetTableColumn,
  FleetTablePageEvent,
} from './fleet-table.models';

@Component({
  selector: 'fleet-table',
  imports: [
    NgClass,
    MatTableModule,
    MatPaginatorModule,
    MatMenuModule,
    MatButtonModule,
    MatIconModule,
  ],
  templateUrl: './fleet-table.html',
  styleUrl: './fleet-table.scss',
})
export class FleetTableComponent<T extends object = Record<string, unknown>> {
  readonly columns = input.required<FleetTableColumn<T>[]>();
  readonly data = input.required<T[]>();
  readonly actions = input<FleetTableAction<T>[]>([]);
  readonly total = input(0);
  readonly pageSize = input(10);
  readonly pageIndex = input(0);
  readonly trackByKey = input<keyof T | string>('id');
  readonly showPaginator = input(true);
  /** When true, rows are keyboard-focusable and emit rowClick on Enter/Space. */
  readonly clickableRows = input(false);

  readonly actionClick = output<{ action: FleetTableAction<T>; row: T }>();
  readonly pageChange = output<FleetTablePageEvent>();
  readonly rowClick = output<T>();

  displayedColumns(): string[] {
    const keys = this.columns().map((c) => c.key);
    if (this.actions().length) {
      keys.push('_actions');
    }
    return keys;
  }

  cellValue(row: T, col: FleetTableColumn<T>): unknown {
    if (col.value) {
      return col.value(row);
    }
    return (row as Record<string, unknown>)[col.key];
  }

  visibleActions(row: T): FleetTableAction<T>[] {
    return this.actions().filter((a) => (a.visible ? a.visible(row) : true));
  }

  onRowActivate(row: T): void {
    if (this.clickableRows()) {
      this.rowClick.emit(row);
    }
  }

  onRowKeydown(event: KeyboardEvent, row: T): void {
    if (!this.clickableRows()) {
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      this.rowClick.emit(row);
    }
  }

  onPage(event: PageEvent): void {
    this.pageChange.emit({
      pageIndex: event.pageIndex,
      pageSize: event.pageSize,
    });
  }
}
