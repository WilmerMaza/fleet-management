/**
 * Definición de breadcrumbs por ruta.
 *
 * Cada ruta declara en `data.breadcrumbs` su rastro completo por debajo de
 * "Inicio" (que se antepone siempre). Un paso puede apuntar a un ítem de
 * `NAVIGATION_CONFIG` (`navId`) para reutilizar su etiqueta y su ruta: así el
 * rastro no duplica strings ni URLs y solo enlaza si el usuario tiene el
 * permiso de ese ítem. El último paso es la página actual; las páginas de
 * detalle sustituyen su etiqueta genérica por el nombre real del registro con
 * `BreadcrumbService.setCurrentLabel`.
 *
 * Relacionados: breadcrumb.service.ts, shared/breadcrumbs/fleet-breadcrumbs.ts,
 * app.routes.ts.
 */
import { NAVIGATION_CONFIG } from './navigation.config';

export const BREADCRUMB_DATA_KEY = 'breadcrumbs';

export interface BreadcrumbDef {
  readonly label: string;
  /** Ítem de `NAVIGATION_CONFIG` del que sale la ruta (y el permiso) del enlace. */
  readonly navId?: string;
  /**
   * Ruta explícita (p. ej. Configuración de inventario). Tiene prioridad sobre
   * `navId` cuando ambas existen; usar cuando el paso no es un módulo del sidenav.
   */
  readonly route?: string;
}

/** Paso enlazado a un módulo del menú, con su misma etiqueta. */
export function navCrumb(navId: string): BreadcrumbDef {
  const item = NAVIGATION_CONFIG.find((nav) => nav.id === navId);
  return { label: item?.label ?? navId, navId };
}

export const HOME_CRUMB: BreadcrumbDef = navCrumb('dashboard');

/** `data` de una ruta con su rastro: `{ breadcrumbs: [...] }`. */
export function breadcrumbData(...defs: BreadcrumbDef[]): Record<string, readonly BreadcrumbDef[]> {
  return { [BREADCRUMB_DATA_KEY]: defs };
}
