/**
 * Resolución de estado activo / pertenencia a módulo para el sidenav.
 *
 * El sidenav marca el módulo con `routerLinkActive` (prefijo de ruta vía
 * Angular Router). Estos helpers cubren la matriz de URLs en tests y cualquier
 * lógica que deba saber si la URL pertenece a un módulo.
 */
import { APP_ROUTES } from './routes';
import { NavigationItem } from './navigation.types';

export interface ParsedNavUrl {
  readonly path: string;
  readonly tab: string | null;
}

export function parseNavUrl(url: string): ParsedNavUrl {
  const [pathPart, search = ''] = url.split(/[?#;]/, 2);
  const path = pathPart || '/';
  const params = new URLSearchParams(search);
  return { path, tab: params.get('tab') };
}

function pathMatchesPrefix(path: string, route: string): boolean {
  return path === route || path.startsWith(`${route}/`);
}

/** True si la URL pertenece al módulo Inventario (productos, movimientos, settings, catálogo). */
export function isInventoryModulePath(path: string): boolean {
  return pathMatchesPrefix(path, APP_ROUTES.inventory);
}

/** True si el ítem de sidenav debe verse activo ante la URL dada (prefijo de ruta). */
export function isNavItemActive(item: NavigationItem, url: string): boolean {
  const { path } = parseNavUrl(url);
  if (item.route.endsWith('/dashboard')) {
    return path === item.route;
  }
  return pathMatchesPrefix(path, item.route);
}
