/**
 * Tabla densa config-driven sobre MatTable.
 *
 * Material aporta a11y/paginación; estilos Fleet definen la identidad.
 *
 * Los anchos mínimos por columna (`FleetTableColumn.minWidth`) y
 * `hidePageSize` son opcionales: sin ellos la tabla conserva el layout fijo al
 * 100 % y el selector de tamaño de página que usan todas las pantallas.
 *
 * Navegación desde filas (DECISIONS.md n.º 22, opción A): la vía accesible es
 * el enlace de la celda principal (`FleetTableColumn.link`). `clickableRows`
 * solo añade el clic de ratón en toda la fila; la fila no es foco ni botón,
 * porque contiene otros controles (enlace, acciones) y un `role="button"` no
 * puede anidarlos (WCAG 4.1.2).
 *
 * Los textos en español del paginador se proveen aquí y no en `app.config.ts`:
 * así `MatPaginatorIntl` no entra en el bundle inicial.
 *
 * Acciones de fila: `rowLabel` nombra el menú por fila ("Acciones de Juan
 * Pérez") y `focusRowActions()` devuelve el foco a su disparador cuando una
 * acción abre un diálogo desde `mat-menu` (el ítem se destruye al cerrarse y
 * MatDialog no puede restaurar el foco solo). Si `FleetTableAction.icon` está
 * definido, se pinta un `mat-icon` decorativo (`aria-hidden`) junto a la
 * etiqueta visible.
 *
 * `FleetTableColumn.sticky` fija columnas al scroll horizontal (`start` /
 * `end`). La sombra del borde solo aparece al desplazar.
 *
 * Layout híbrido: debajo de 640 px, si alguna columna declara `card`, se
 * renderizan cards en lugar de la tabla; en tablet/desktop se mantiene la
 * tabla con scroll horizontal y affordance de bordes.
 *
 * Texto recortado: `fleetOverflowTooltip` muestra el valor completo al pasar
 * el puntero, solo si la celda desborda.
 *
 * Shared element (KMDS): `FleetTableColumn.viewTransitionName` se aplica solo
 * a la fila que el usuario activa, justo antes de navegar.
 *
 * Orden: solo columnas con `ord`. La tabla no reordena `data`; emite
 * `sortChange` para que el repositorio ordene el conjunto y pagine.
 */
import { BreakpointObserver } from '@angular/cdk/layout';
import { NgClass } from '@angular/common';
import {
  afterRenderEffect,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';
import { map } from 'rxjs/operators';
import { FleetViewTransitionNameDirective } from '../motion/fleet-view-transition-name.directive';
import { FleetOverflowTooltipDirective } from './fleet-overflow-tooltip';
import { provideFleetPaginatorIntl } from './fleet-paginator-intl';
import {
  FleetTableAction,
  FleetTableCardRole,
  FleetTableColumn,
  FleetTableLinkCommands,
  FleetTablePageEvent,
  FleetTableSortDir,
  FleetTableSortEvent,
  fleetTableSortField,
} from './fleet-table.models';

/** Alineado a `$bp-tablet` (640px): mobile = cards cuando hay columnas `card`. */
const FLEET_TABLE_MOBILE_QUERY = '(max-width: 639.98px)';

/**
 * Mínimo de la columna Acciones: la cabecera "Acciones" (12 px) más el padding
 * de celda (2 × 16 px) necesita ≈ 86 px; con menos se trunca a "Acci…".
 */
const FLEET_TABLE_ACTIONS_MIN_WIDTH = '6rem';

@Component({
  selector: 'fleet-table',
  imports: [
    NgClass,
    RouterLink,
    MatTableModule,
    MatPaginatorModule,
    MatMenuModule,
    MatButtonModule,
    MatIconModule,
    FleetOverflowTooltipDirective,
    FleetViewTransitionNameDirective,
  ],
  providers: [provideFleetPaginatorIntl()],
  templateUrl: './fleet-table.html',
  styleUrl: './fleet-table.scss',
})
export class FleetTableComponent<T extends object = Record<string, unknown>> {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly breakpoints = inject(BreakpointObserver);

  readonly columns = input.required<FleetTableColumn<T>[]>();
  readonly data = input.required<T[]>();
  readonly actions = input<FleetTableAction<T>[]>([]);
  readonly total = input(0);
  readonly pageSize = input(10);
  readonly pageIndex = input(0);
  readonly trackByKey = input<keyof T | string>('id');
  readonly showPaginator = input(true);
  /** Oculta el selector "Elementos por página" cuando el tamaño lo fija el servidor. */
  readonly hidePageSize = input(false);
  /** Tamaños del selector; por defecto el de Material histórico de la tabla. */
  readonly pageSizeOptions = input<readonly number[]>([5, 10, 25, 50]);
  /**
   * Atajo de ratón: clic en cualquier punto de la fila emite `rowClick`.
   * El acceso por teclado debe darlo un enlace (`FleetTableColumn.link`) o una
   * acción de fila con el mismo destino.
   */
  readonly clickableRows = input(false);
  /** Nombre visible de la fila para el `aria-label` de su menú de acciones. */
  readonly rowLabel = input<((row: T) => string) | null>(null);
  /** Hay desplazamiento horizontal: la sombra de sticky solo se pinta entonces. */
  readonly scrolledStart = signal(false);
  readonly scrolledEnd = signal(false);
  /** Hay overflow horizontal (para affordance aunque scrollLeft = 0). */
  readonly canScrollX = signal(false);
  /** Fila activada para navegar: la única que recibe `viewTransitionName`. */
  readonly transitionRowKey = signal<string | null>(null);

  private readonly isMobile = toSignal(
    this.breakpoints.observe(FLEET_TABLE_MOBILE_QUERY).pipe(map((state) => state.matches)),
    { initialValue: false },
  );

  readonly cardColumns = computed(() => this.columns().filter((column) => !!column.card));

  /** Cards solo si el listado declaró campos `card` y el viewport es mobile. */
  readonly useCards = computed(() => this.isMobile() && this.cardColumns().length > 0);

  /** Suma de los `minWidth` declarados, o `null` para no alterar el layout. */
  readonly tableMinWidth = computed(() => {
    const widths = this.columns()
      .map((c) => c.minWidth)
      .filter((w): w is string => !!w);
    if (!widths.length) {
      return null;
    }
    if (this.actions().length) {
      widths.push(FLEET_TABLE_ACTIONS_MIN_WIDTH);
    }
    return `calc(${widths.join(' + ')})`;
  });

  /** Ancho de la columna Acciones: solo cuando la tabla usa anchos mínimos. */
  readonly actionsColumnWidth = computed(() =>
    this.tableMinWidth() ? FLEET_TABLE_ACTIONS_MIN_WIDTH : null,
  );

  constructor() {
    afterRenderEffect(() => {
      if (this.useCards()) {
        this.canScrollX.set(false);
        this.scrolledStart.set(false);
        this.scrolledEnd.set(false);
        return;
      }
      // Dependencias: layout / datos / columnas cambian el overflow.
      this.data();
      this.columns();
      this.actions();
      const el = this.host.nativeElement.querySelector<HTMLElement>('.fleet-table-scroll');
      if (el) {
        this.syncScrollState(el);
      }
    });
  }

  readonly actionClick = output<{ action: FleetTableAction<T>; row: T }>();
  readonly pageChange = output<FleetTablePageEvent>();
  readonly rowClick = output<T>();
  /** Orden activo del conjunto (lo pinta la cabecera; no se aplica a `data`). */
  readonly sortBy = input<string | null>(null);
  readonly sortDir = input<FleetTableSortDir>('asc');
  readonly sortChange = output<FleetTableSortEvent>();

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

  cellLink(row: T, col: FleetTableColumn<T>): FleetTableLinkCommands | null {
    return col.link?.(row) ?? null;
  }

  cellLinkState(row: T, col: FleetTableColumn<T>): Record<string, unknown> | undefined {
    return col.linkState?.(row);
  }

  cellTooltip(row: T, col: FleetTableColumn<T>): string {
    const value = this.cellValue(row, col);
    if (value == null) {
      return '';
    }
    const text = String(value).trim();
    return text === '—' ? '' : text;
  }

  visibleActions(row: T): FleetTableAction<T>[] {
    return this.actions().filter((a) => (a.visible ? a.visible(row) : true));
  }

  rowKey(row: T): string {
    return String((row as Record<string, unknown>)[this.trackByKey() as string] ?? '');
  }

  actionsTriggerLabel(row: T): string {
    const label = this.rowLabel()?.(row);
    return label ? `Acciones de ${label}` : 'Más acciones de la fila';
  }

  /** Enfoca el disparador de acciones de la fila `key`; `false` si la fila ya no está. */
  focusRowActions(key: string): boolean {
    const trigger = [
      ...this.host.nativeElement.querySelectorAll<HTMLElement>('[data-row-actions]'),
    ].find((el) => el.dataset['rowActions'] === key);
    trigger?.focus();
    return !!trigger;
  }

  onTableScroll(event: Event): void {
    this.syncScrollState(event.currentTarget as HTMLElement);
  }

  cardRole(column: FleetTableColumn<T>): FleetTableCardRole {
    return column.card ?? true;
  }

  private syncScrollState(el: HTMLElement): void {
    const overflow = el.scrollWidth > el.clientWidth + 1;
    this.canScrollX.set(overflow);
    this.scrolledStart.set(el.scrollLeft > 1);
    this.scrolledEnd.set(overflow && el.scrollLeft + el.clientWidth < el.scrollWidth - 1);
  }

  onRowActivate(row: T): void {
    if (this.clickableRows()) {
      this.markTransitionRow(row);
      this.rowClick.emit(row);
    }
  }

  markTransitionRow(row: T): void {
    this.transitionRowKey.set(this.rowKey(row));
  }

  cellTransitionName(row: T, col: FleetTableColumn<T>): string | null {
    if (!col.viewTransitionName || this.transitionRowKey() !== this.rowKey(row)) {
      return null;
    }
    return col.viewTransitionName(row);
  }

  onPage(event: PageEvent): void {
    this.pageChange.emit({
      pageIndex: event.pageIndex,
      pageSize: event.pageSize,
    });
  }

  sortField(column: FleetTableColumn<T>): string | null {
    return fleetTableSortField(column);
  }

  ariaSort(column: FleetTableColumn<T>): 'ascending' | 'descending' | 'none' | null {
    const field = this.sortField(column);
    if (!field) {
      return null;
    }
    if (this.sortBy() !== field) {
      return 'none';
    }
    return this.sortDir() === 'desc' ? 'descending' : 'ascending';
  }

  sortIcon(column: FleetTableColumn<T>): string {
    const state = this.ariaSort(column);
    if (state === 'ascending') {
      return 'arrow_upward';
    }
    if (state === 'descending') {
      return 'arrow_downward';
    }
    return 'unfold_more';
  }

  onSort(column: FleetTableColumn<T>): void {
    const field = this.sortField(column);
    if (!field) {
      return;
    }
    const nextDir: FleetTableSortDir =
      this.sortBy() === field && this.sortDir() === 'asc' ? 'desc' : 'asc';
    this.sortChange.emit({ sortBy: field, sortDir: nextDir });
  }
}
