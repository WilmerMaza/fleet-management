/**
 * Pruebas de los inputs opcionales de `fleet-table` y del paginador en español.
 *
 * Fijan la retrocompatibilidad (sin `minWidth` ni `hidePageSize` la tabla no
 * recibe estilos en línea y conserva el selector de tamaño de página), el
 * cálculo del ancho mínimo de la tabla, los textos de `FleetPaginatorIntl` y
 * la navegación de filas de la decisión n.º 22 A: enlace en la celda
 * principal (`FleetTableColumn.link`) y fila clicable sin rol de botón.
 * También cubre las acciones por fila: botón directo con una sola acción y
 * `MatMenu` (apertura, elección, Escape) con varias, columnas `sticky`,
 * la clase de sombra al hacer scroll horizontal y el tooltip de celdas
 * recortadas.
 *
 * Relacionados: fleet-table.ts, fleet-table.models.ts, fleet-paginator-intl.ts.
 */
import { OverlayContainer } from '@angular/cdk/overlay';
import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MATERIAL_ANIMATIONS } from '@angular/material/core';
import { MatTooltip } from '@angular/material/tooltip';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { FleetPaginatorIntl } from './fleet-paginator-intl';
import { FleetTableComponent } from './fleet-table';
import { FleetTableAction, FleetTableColumn, FleetTableSortEvent } from './fleet-table.models';

interface Row {
  id: string;
  name: string;
  code: string;
}

@Component({
  imports: [FleetTableComponent],
  template: `
    <fleet-table
      [columns]="columns()"
      [data]="rows"
      [actions]="actions()"
      [total]="30"
      [hidePageSize]="hidePageSize()"
      [clickableRows]="clickableRows()"
      (rowClick)="clickedRows.push($event)"
      (actionClick)="actionClicks.push($event)"
      [sortBy]="sortBy()"
      [sortDir]="sortDir()"
      (sortChange)="sorts.push($event)"
    />
  `,
})
class TableHost {
  readonly columns = signal<FleetTableColumn<Row>[]>([
    { key: 'name', header: 'Nombre' },
    { key: 'code', header: 'Código' },
  ]);
  readonly actions = signal<FleetTableAction<Row>[]>([]);
  readonly hidePageSize = signal(false);
  readonly clickableRows = signal(false);
  readonly rows: Row[] = [{ id: '1', name: 'Uno', code: 'A1' }];
  readonly clickedRows: Row[] = [];
  readonly actionClicks: { action: FleetTableAction<Row>; row: Row }[] = [];
  readonly sortBy = signal<string | null>(null);
  readonly sortDir = signal<'asc' | 'desc'>('asc');
  readonly sorts: FleetTableSortEvent[] = [];
}

describe('FleetTableComponent', () => {
  let fixture: ComponentFixture<TableHost>;
  let host: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TableHost],
      providers: [
        provideRouter([{ path: '**', children: [] }]),
        { provide: MATERIAL_ANIMATIONS, useValue: { animationsDisabled: true } },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(TableHost);
    host = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  });

  const table = () => host.querySelector<HTMLTableElement>('table.fleet-table')!;
  const headers = () => [...host.querySelectorAll<HTMLElement>('th.mat-mdc-header-cell')];

  it('sin minWidth ni hidePageSize no añade estilos y mantiene el selector de tamaño', () => {
    expect(table().style.minWidth).toBe('');
    expect(headers().every((th) => th.style.width === '')).toBe(true);
    expect(host.querySelector('.mat-mdc-paginator-page-size')).not.toBeNull();
  });

  it('con minWidth fija el ancho de cada cabecera y el min-width de la tabla', () => {
    fixture.componentInstance.columns.set([
      { key: 'name', header: 'Nombre', minWidth: '13rem' },
      { key: 'code', header: 'Código', minWidth: '7rem' },
    ]);
    fixture.detectChanges();

    expect(headers().map((th) => th.style.width)).toEqual(['13rem', '7rem']);
    expect(table().style.minWidth).toBe('calc(20rem)');
  });

  it('con minWidth y acciones suma 6rem para la columna Acciones (cabecera sin truncar)', () => {
    const instance = fixture.componentInstance;
    instance.columns.set([{ key: 'name', header: 'Nombre', minWidth: '13rem' }]);
    instance.actions.set([{ id: 'ver', label: 'Ver' }]);
    fixture.detectChanges();

    expect(headers().map((th) => th.style.width)).toEqual(['13rem', '6rem']);
    expect(table().style.minWidth).toBe('calc(19rem)');
    expect(headers()[1].classList).toContain('actions-cell');
    expect(headers()[1].classList.contains('col-sticky-end')).toBe(false);
  });

  it('sticky start/end marca las celdas y activa sticky de Material', () => {
    fixture.componentInstance.columns.set([
      { key: 'name', header: 'Nombre', sticky: 'start' },
      { key: 'code', header: 'Código', sticky: 'end' },
    ]);
    fixture.detectChanges();

    expect(headers()[0].classList).toContain('col-sticky-start');
    expect(headers()[1].classList).toContain('col-sticky-end');
    expect(headers()[0].classList).toContain('mat-mdc-table-sticky');
    expect(headers()[1].classList).toContain('mat-mdc-table-sticky');
    const cells = [...host.querySelectorAll<HTMLElement>('td.mat-mdc-cell')];
    expect(cells[0].classList).toContain('col-sticky-start');
    expect(cells[1].classList).toContain('col-sticky-end');
  });

  it('la sombra de sticky solo se marca al hacer scroll horizontal', () => {
    fixture.componentInstance.columns.set([
      { key: 'name', header: 'Nombre', sticky: 'start', minWidth: '20rem' },
      { key: 'code', header: 'Código', minWidth: '20rem' },
    ]);
    fixture.detectChanges();
    const scroll = host.querySelector('.fleet-table-scroll')!;
    expect(scroll.classList.contains('is-scrolled-start')).toBe(false);

    Object.defineProperty(scroll, 'scrollLeft', { configurable: true, value: 40 });
    Object.defineProperty(scroll, 'scrollWidth', { configurable: true, value: 800 });
    Object.defineProperty(scroll, 'clientWidth', { configurable: true, value: 400 });
    scroll.dispatchEvent(new Event('scroll'));
    fixture.detectChanges();

    expect(scroll.classList.contains('is-scrolled-start')).toBe(true);
    expect(scroll.classList.contains('is-scrolled-end')).toBe(true);
  });

  it('el paginador queda dentro del marco pero fuera del área con scroll', () => {
    const wrap = host.querySelector('.fleet-table-wrap')!;
    const scroll = host.querySelector('.fleet-table-scroll')!;
    const paginator = host.querySelector('mat-paginator')!;

    expect(scroll.contains(table())).toBe(true);
    expect(scroll.contains(paginator)).toBe(false);
    expect(paginator.parentElement).toBe(wrap);
  });

  it('hidePageSize oculta "Elementos por página"', () => {
    fixture.componentInstance.hidePageSize.set(true);
    fixture.detectChanges();

    expect(host.querySelector('.mat-mdc-paginator-page-size')).toBeNull();
  });

  it('el paginador sale en español sin provider en la raíz', () => {
    expect(host.querySelector('.mat-mdc-paginator-page-size-label')!.textContent!.trim()).toBe(
      'Elementos por página',
    );
    expect(host.querySelector('.mat-mdc-paginator-range-label')!.textContent!.trim()).toBe(
      '1 – 10 de 30',
    );
    expect(
      host.querySelector('.mat-mdc-paginator-navigation-next')!.getAttribute('aria-label'),
    ).toBe('Página siguiente');
  });

  describe('acciones por fila', () => {
    const overlay = () => TestBed.inject(OverlayContainer).getContainerElement();
    const trigger = () => host.querySelector<HTMLButtonElement>('td.actions-cell button')!;

    function setActions(actions: FleetTableAction<Row>[]): void {
      fixture.componentInstance.actions.set(actions);
      fixture.detectChanges();
    }

    /** Sin animaciones, MatMenu retira el panel en un `setTimeout` que `whenStable` no espera. */
    async function afterMenuTransition(): Promise<void> {
      await new Promise((resolve) => setTimeout(resolve));
      await fixture.whenStable();
    }

    it('con una sola acción visible se pinta como botón directo', () => {
      setActions([
        { id: 'edit', label: 'Editar' },
        { id: 'deactivate', label: 'Inactivar', visible: () => false },
      ]);
      trigger().click();

      expect(trigger().textContent?.trim()).toBe('Editar');
      expect(fixture.componentInstance.actionClicks.map((c) => c.action.id)).toEqual(['edit']);
      expect(fixture.componentInstance.clickedRows).toEqual([]);
    });

    it('con varias acciones abre un MatMenu, emite la elegida y no activa la fila', async () => {
      fixture.componentInstance.clickableRows.set(true);
      setActions([
        { id: 'edit', label: 'Editar' },
        { id: 'deactivate', label: 'Inactivar', danger: true },
      ]);

      expect(trigger().getAttribute('aria-label')).toBe('Más acciones de la fila');
      expect(trigger().getAttribute('aria-haspopup')).toBe('menu');
      trigger().click();
      await fixture.whenStable();

      const items = [...overlay().querySelectorAll<HTMLButtonElement>('.mat-mdc-menu-item')];
      expect(items.map((item) => item.textContent?.trim())).toEqual(['Editar', 'Inactivar']);
      expect(items[1].classList).toContain('danger');
      expect(items.map((item) => item.querySelector('mat-icon'))).toEqual([null, null]);
      items[1].click();
      await afterMenuTransition();

      expect(fixture.componentInstance.actionClicks.map((c) => c.action.id)).toEqual([
        'deactivate',
      ]);
      expect(fixture.componentInstance.clickedRows).toEqual([]);
      expect(overlay().querySelector('.mat-mdc-menu-panel')).toBeNull();
    });

    it('pinta el icono de la acción con aria-hidden y deja la etiqueta visible', async () => {
      setActions([
        { id: 'edit', label: 'Editar', icon: 'edit' },
        { id: 'deactivate', label: 'Inactivar', icon: 'block' },
      ]);
      trigger().click();
      await fixture.whenStable();

      const items = [...overlay().querySelectorAll<HTMLButtonElement>('.mat-mdc-menu-item')];
      const icon = items[0].querySelector('mat-icon')!;
      expect(icon.getAttribute('aria-hidden')).toBe('true');
      expect(icon.textContent?.trim()).toBe('edit');
      expect(items[0].textContent).toContain('Editar');
    });

    it('Escape cierra el menú de la fila sin emitir acción', async () => {
      setActions([
        { id: 'edit', label: 'Editar' },
        { id: 'deactivate', label: 'Inactivar' },
      ]);
      trigger().click();
      await fixture.whenStable();

      overlay()
        .querySelector('.mat-mdc-menu-panel')!
        .dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', keyCode: 27, bubbles: true }));
      await afterMenuTransition();

      expect(overlay().querySelector('.mat-mdc-menu-panel')).toBeNull();
      expect(fixture.componentInstance.actionClicks).toEqual([]);
    });
  });

  describe('orden por columna (ord)', () => {
    const sortButton = (header: string) =>
      [...host.querySelectorAll<HTMLButtonElement>('th .col-sort')].find((button) =>
        button.textContent?.includes(header),
      );

    beforeEach(() => {
      fixture.componentInstance.columns.set([
        { key: 'name', header: 'Nombre', ord: true },
        { key: 'code', header: 'Código', ord: 'sku' },
      ]);
      fixture.detectChanges();
    });

    it('sin ord la cabecera no es botón', () => {
      fixture.componentInstance.columns.set([{ key: 'name', header: 'Nombre' }]);
      fixture.detectChanges();
      expect(host.querySelector('th .col-sort')).toBeNull();
      expect(host.querySelector('th')?.getAttribute('aria-sort')).toBeNull();
    });

    it('emite sortBy del key o del alias y no reordena data', () => {
      sortButton('Nombre')!.click();
      fixture.detectChanges();
      expect(fixture.componentInstance.sorts).toEqual([{ sortBy: 'name', sortDir: 'asc' }]);
      expect(host.querySelector('td')!.textContent?.trim()).toBe('Uno');

      fixture.componentInstance.sortBy.set('name');
      fixture.componentInstance.sortDir.set('asc');
      fixture.detectChanges();
      sortButton('Nombre')!.click();
      expect(fixture.componentInstance.sorts.at(-1)).toEqual({ sortBy: 'name', sortDir: 'desc' });

      sortButton('Código')!.click();
      expect(fixture.componentInstance.sorts.at(-1)).toEqual({ sortBy: 'sku', sortDir: 'asc' });
    });

    it('marca aria-sort en la columna activa', () => {
      fixture.componentInstance.sortBy.set('sku');
      fixture.componentInstance.sortDir.set('desc');
      fixture.detectChanges();
      const headers = [...host.querySelectorAll('th')];
      expect(headers[0].getAttribute('aria-sort')).toBe('none');
      expect(headers[1].getAttribute('aria-sort')).toBe('descending');
    });
  });

  describe('enlace en la celda principal (n.º 22 A)', () => {
    const dataRow = () => host.querySelector<HTMLElement>('tr.mat-mdc-row')!;
    const cellLink = () => host.querySelector<HTMLAnchorElement>('td a.cell-link');

    beforeEach(() => {
      fixture.componentInstance.columns.set([
        { key: 'name', header: 'Nombre', link: (row) => ['/app/items', row.id] },
        { key: 'code', header: 'Código' },
      ]);
      fixture.detectChanges();
    });

    it('con `link` la celda es un enlace con href y el valor como texto', () => {
      const link = cellLink()!;
      expect(link.getAttribute('href')).toBe('/app/items/1');
      expect(link.textContent!.trim()).toBe('Uno');
      expect(host.querySelectorAll('td a').length).toBe(1);
    });

    it('si `link` devuelve null la celda se pinta como texto', () => {
      fixture.componentInstance.columns.set([{ key: 'name', header: 'Nombre', link: () => null }]);
      fixture.detectChanges();

      expect(cellLink()).toBeNull();
      expect(host.querySelector('td .cell-text')!.textContent!.trim()).toBe('Uno');
    });

    it('la fila clicable no es botón ni foco, y el clic de ratón emite rowClick', () => {
      fixture.componentInstance.clickableRows.set(true);
      fixture.detectChanges();

      const row = dataRow();
      expect(row.getAttribute('role')).not.toBe('button');
      expect(row.hasAttribute('tabindex')).toBe(false);
      expect(row.classList.contains('clickable')).toBe(true);

      row.querySelectorAll<HTMLElement>('td')[1].click();
      expect(fixture.componentInstance.clickedRows).toEqual([fixture.componentInstance.rows[0]]);
    });

    it('el clic en el enlace no dispara además rowClick', () => {
      fixture.componentInstance.clickableRows.set(true);
      fixture.detectChanges();

      cellLink()!.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
      expect(fixture.componentInstance.clickedRows).toEqual([]);
    });

    it('sin clickableRows el clic en la fila no emite', () => {
      dataRow().querySelectorAll<HTMLElement>('td')[1].click();
      expect(fixture.componentInstance.clickedRows).toEqual([]);
    });
  });

  describe('tooltip de texto recortado', () => {
    const nameCell = () => fixture.debugElement.query(By.css('td.mat-column-name'));

    it('se habilita solo cuando la celda desborda y llama show', () => {
      const cell = nameCell();
      const tooltip = cell.injector.get(MatTooltip);
      const el = cell.nativeElement as HTMLElement;
      const text = el.querySelector('.cell-text') as HTMLElement;
      const show = vi.spyOn(tooltip, 'show');
      expect(tooltip.message).toBe('Uno');
      expect(tooltip.disabled).toBe(true);

      Object.defineProperty(text, 'clientWidth', { configurable: true, get: () => 80 });
      Object.defineProperty(text, 'scrollWidth', { configurable: true, get: () => 80 });
      el.dispatchEvent(new Event('mouseenter'));
      expect(tooltip.disabled).toBe(true);
      expect(show).not.toHaveBeenCalled();

      Object.defineProperty(text, 'scrollWidth', { configurable: true, get: () => 160 });
      el.dispatchEvent(new Event('mouseenter'));
      expect(tooltip.disabled).toBe(false);
      expect(show).toHaveBeenCalledWith(0);
    });
  });
});

describe('FleetPaginatorIntl', () => {
  const intl = new FleetPaginatorIntl();

  it('etiquetas en español', () => {
    expect([
      intl.itemsPerPageLabel,
      intl.firstPageLabel,
      intl.previousPageLabel,
      intl.nextPageLabel,
      intl.lastPageLabel,
    ]).toEqual([
      'Elementos por página',
      'Primera página',
      'Página anterior',
      'Página siguiente',
      'Última página',
    ]);
  });

  it('rango "1 – 20 de 25", "21 – 25 de 25" y "0 de 0"', () => {
    expect(intl.getRangeLabel(0, 20, 25)).toBe('1 – 20 de 25');
    expect(intl.getRangeLabel(1, 20, 25)).toBe('21 – 25 de 25');
    expect(intl.getRangeLabel(0, 20, 0)).toBe('0 de 0');
  });
});
