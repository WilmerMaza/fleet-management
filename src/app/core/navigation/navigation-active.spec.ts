/**
 * Matriz de URLs → estado activo del sidenav de Inventario (módulo único).
 */
import { describe, expect, it } from 'vitest';
import { isInventoryModulePath, isNavItemActive, parseNavUrl } from './navigation-active';
import { NAVIGATION_CONFIG } from './navigation.config';
import { APP_ROUTES } from './routes';

const inventory = NAVIGATION_CONFIG.find((item) => item.id === 'inventory')!;
const dashboard = NAVIGATION_CONFIG.find((item) => item.id === 'dashboard')!;

describe('navigation-active (Inventario)', () => {
  it('parsea path y tab', () => {
    expect(parseNavUrl('/app/inventory?tab=movements')).toEqual({
      path: '/app/inventory',
      tab: 'movements',
    });
  });

  it('Inventario activo en productos, movimientos, settings, categorías y marcas', () => {
    const urls = [
      APP_ROUTES.inventory,
      `${APP_ROUTES.inventory}?tab=movements`,
      `${APP_ROUTES.inventory}/new`,
      `${APP_ROUTES.inventory}/p1`,
      APP_ROUTES.inventorySettings,
      APP_ROUTES.inventoryCategories,
      APP_ROUTES.inventoryBrands,
      APP_ROUTES.inventoryEntry,
    ];
    for (const url of urls) {
      expect(isNavItemActive(inventory, url), url).toBe(true);
      expect(isInventoryModulePath(parseNavUrl(url).path), url).toBe(true);
    }
  });

  it('Inventario no activo fuera del módulo', () => {
    expect(isNavItemActive(inventory, APP_ROUTES.dashboard)).toBe(false);
    expect(isNavItemActive(inventory, APP_ROUTES.customers)).toBe(false);
    expect(isInventoryModulePath(APP_ROUTES.orders)).toBe(false);
  });

  it('Inicio solo con ruta exacta', () => {
    expect(isNavItemActive(dashboard, APP_ROUTES.dashboard)).toBe(true);
    expect(isNavItemActive(dashboard, `${APP_ROUTES.dashboard}/extra`)).toBe(false);
  });
});
