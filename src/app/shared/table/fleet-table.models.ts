/**
 * Contratos de columna y acción para `fleet-table`.
 *
 * Una columna puede declarar `link` para renderizar su celda como enlace de
 * router: es la vía accesible de navegar desde una fila (DECISIONS.md n.º 22,
 * opción A). La fila clicable queda como atajo de ratón sin rol de botón.
 *
 * `ord` marca si la columna ordena el conjunto consultable (no la página
 * visible). `true` usa `key` como `sortBy`; un string usa el campo del API.
 */
export type FleetTableColumnType = 'text' | 'number' | 'badge' | 'date' | 'custom';

/**
 * Rol de la columna en la card mobile (`layout: cards` bajo 640 px).
 * - `title`: enlace/identidad principal.
 * - `badge`: chip (tipo, estado).
 * - `meta`: texto secundario.
 * - `true`: meta genérico.
 */
export type FleetTableCardRole = true | 'title' | 'badge' | 'meta';

/** Destino de `routerLink`: ruta (`'/app/vehicles/v-1'`) o comandos (`['/app/vehicles', id]`). */
export type FleetTableLinkCommands = string | readonly (string | number)[];

export interface FleetTableColumn<T = unknown> {
  key: string;
  header: string;
  type?: FleetTableColumnType;
  /** Acceso a valor; por defecto usa (row as any)[key] */
  value?: (row: T) => unknown;
  className?: string;
  /** Clase por celda (p.ej. tono de badge) */
  cellClass?: (row: T) => string | undefined;
  /**
   * Ancho mínimo de la columna como longitud CSS (p. ej. `'13rem'`). Opcional.
   * Si alguna columna lo define, la tabla toma como `min-width` la suma de los
   * mínimos y hace scroll dentro de `.fleet-table-scroll`; conviene definirlo en
   * todas las columnas, porque con `table-layout: fixed` las columnas sin ancho
   * solo reciben el espacio sobrante.
   */
  minWidth?: string;
  /**
   * Fija la columna al hacer scroll horizontal en `.fleet-table-scroll`.
   * `start` = izquierda (p. ej. número de orden); `end` = derecha.
   * La sombra del borde solo aparece cuando hay desplazamiento.
   */
  sticky?: 'start' | 'end';
  /**
   * Convierte la celda en un enlace (`routerLink`) con el valor como texto.
   * Pensado para la celda principal (placa, número de orden, nombre). Si
   * devuelve `null`/`undefined` para una fila, esa celda se pinta como texto.
   * No aplica a columnas `badge`.
   */
  link?: (row: T) => FleetTableLinkCommands | null | undefined;
  /**
   * Estado de navegación del enlace (`routerLink [state]`). Útil para que el
   * destino pinte datos ya conocidos mientras carga (p. ej. el título que
   * recibe el shared element). Solo presentación: el destino no depende de él.
   */
  linkState?: (row: T) => Record<string, unknown> | undefined;
  /**
   * Si está definido, la cabecera es un control de orden. No ordena en el
   * cliente: emite `sortChange` para que el listado consulte de nuevo (página 1).
   */
  ord?: true | string;
  /**
   * Incluye la columna en la presentación mobile (cards). Sin `card` en ninguna
   * columna, el listado sigue en tabla también en mobile.
   */
  card?: FleetTableCardRole;
  /**
   * Shared element de navegación (KMDS-006) para la celda `link`. La tabla
   * solo lo asigna a la fila activada (clic en enlace o fila), nunca a todas,
   * para no generar colisiones ni capturas innecesarias.
   */
  viewTransitionName?: (row: T) => string;
}

export type FleetTableSortDir = 'asc' | 'desc';

export interface FleetTableSortEvent {
  sortBy: string;
  sortDir: FleetTableSortDir;
}

/** Campo `sortBy` de una columna, o `null` si no ordena. */
export function fleetTableSortField<T>(
  column: Pick<FleetTableColumn<T>, 'key' | 'ord'>,
): string | null {
  if (column.ord == null) {
    return null;
  }
  return column.ord === true ? column.key : column.ord;
}

export interface FleetTableAction<T = unknown> {
  id: string;
  /** Verbo visible. Obligatorio: el menú no es solo icono. */
  label: string;
  /**
   * Ligadura de Material Symbols Outlined (`edit`, `visibility`, `block`).
   * Opcional. El menú de fila lo pinta a 24 px; una sola acción, a 20 px.
   * Sin este campo el ítem es solo texto.
   */
  icon?: string;
  danger?: boolean;
  visible?: (row: T) => boolean;
}

export interface FleetTablePageEvent {
  pageIndex: number;
  pageSize: number;
}
