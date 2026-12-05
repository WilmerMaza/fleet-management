/**
 * Pruebas del rastro de navegación (`BreadcrumbService`).
 *
 * Usa los `data` reales de `app.routes.ts` (sin guards ni carga diferida) para
 * comprobar la jerarquía que verá el usuario: "Inicio" delante, módulos
 * enlazados desde `NAVIGATION_CONFIG` según permiso, página actual sin
 * enlace y etiqueta del registro en rutas con parámetros.
 */
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Route, Router, Routes } from '@angular/router';
import { routes as appRoutes } from '../../app.routes';
import { PermissionService } from '../permissions/permission.service';
import { FleetPermission } from '../permissions/permissions';
import { BREADCRUMB_DATA_KEY, BreadcrumbDef } from './breadcrumbs';
import { BreadcrumbService } from './breadcrumb.service';
import { NAVIGATION_CONFIG } from './navigation.config';
import { PLATFORM_NAVIGATION_CONFIG } from './platform-navigation.config';

@Component({ template: '' })
class EmptyRoute {}

const shellRoute = appRoutes.find((route) => route.path === 'app')!;

/** Árbol `app/*` con los mismos paths y `data`, pero sin guards ni lazy. */
function testRoutes(): Routes {
  const children = (shellRoute.children ?? []).map((child): Route =>
    child.redirectTo ? child : { path: child.path, data: child.data, component: EmptyRoute },
  );
  return [{ path: 'app', component: EmptyRoute, children }];
}

describe('BreadcrumbService', () => {
  let service: BreadcrumbService;
  let router: Router;

  function setup(denied: readonly FleetPermission[] = []): void {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(testRoutes()),
        {
          provide: PermissionService,
          useValue: {
            hasAny: (required: readonly FleetPermission[]) =>
              !required.length || required.some((p) => !denied.includes(p)),
          },
        },
      ],
    });
    router = TestBed.inject(Router);
    service = TestBed.inject(BreadcrumbService);
  }

  it('en Inicio no hay rastro', async () => {
    setup();
    await router.navigateByUrl('/app/dashboard');
    expect(service.items()).toEqual([]);
  });

  it('pantalla de primer nivel: "Inicio" enlazado y el módulo como página actual', async () => {
    setup();
    await router.navigateByUrl('/app/vehicles');
    expect(service.items()).toEqual([
      { label: 'Inicio', url: '/app/dashboard' },
      { label: 'Vehículos', url: null },
    ]);
  });

  it('listado de Clientes: mismo rastro de primer nivel que el resto de módulos', async () => {
    setup();
    await router.navigateByUrl('/app/customers');
    expect(service.items()).toEqual([
      { label: 'Inicio', url: '/app/dashboard' },
      { label: 'Clientes', url: null },
    ]);
  });

  it('alta y edición de cliente: módulo enlazado y la acción como página actual', async () => {
    setup();
    await router.navigateByUrl('/app/customers/new');
    expect(service.items().map((item) => item.label)).toEqual([
      'Inicio',
      'Clientes',
      'Nuevo cliente',
    ]);

    await router.navigateByUrl('/app/customers/c-1/edit');
    expect(service.items().map((item) => item.label)).toEqual([
      'Inicio',
      'Clientes',
      'Editar cliente',
    ]);
  });

  it('detalle con parámetro: módulo enlazado y etiqueta genérica hasta cargar el registro', async () => {
    setup();
    await router.navigateByUrl('/app/customers/c-1');
    expect(service.items()).toEqual([
      { label: 'Inicio', url: '/app/dashboard' },
      { label: 'Clientes', url: '/app/customers' },
      { label: 'Cliente', url: null },
    ]);

    service.setCurrentLabel('  Transportes Andinos  ');
    expect(service.items().at(-1)).toEqual({ label: 'Transportes Andinos', url: null });
  });

  it('la etiqueta del registro se descarta al navegar a otra pantalla', async () => {
    setup();
    await router.navigateByUrl('/app/customers/c-1');
    service.setCurrentLabel('Transportes Andinos');

    await router.navigateByUrl('/app/vehicles/v-1');
    expect(service.items().map((item) => item.label)).toEqual([
      'Inicio',
      'Vehículos',
      'Hoja de vida',
    ]);
  });

  it('sin permiso sobre el módulo padre, el paso se pinta como texto', async () => {
    setup([FleetPermission.NavCustomers]);
    await router.navigateByUrl('/app/customers/c-1');
    expect(service.items()[1]).toEqual({ label: 'Clientes', url: null });
  });

  it('cada paso con navId apunta a un ítem de navegación (operativa o plataforma)', () => {
    const navIds = new Set([
      ...NAVIGATION_CONFIG.map((item) => item.id),
      ...PLATFORM_NAVIGATION_CONFIG.map((item) => item.id),
    ]);
    const declared = (shellRoute.children ?? []).flatMap(
      (child) => (child.data?.[BREADCRUMB_DATA_KEY] as readonly BreadcrumbDef[] | undefined) ?? [],
    );

    expect(declared.length).toBeGreaterThan(0);
    for (const def of declared) {
      if (def.navId) {
        expect(navIds.has(def.navId), def.navId).toBe(true);
      }
    }
  });

  it('Inventario / Configuración / Categorías: Configuración enlaza al hub', async () => {
    setup();
    await router.navigateByUrl('/app/inventory/settings/categories');
    expect(service.items()).toEqual([
      { label: 'Inicio', url: '/app/dashboard' },
      { label: 'Inventario', url: '/app/inventory' },
      { label: 'Configuración', url: '/app/inventory/settings' },
      { label: 'Categorías', url: null },
    ]);
  });

  it('Inventario / Configuración / Marcas: Configuración enlaza al hub', async () => {
    setup();
    await router.navigateByUrl('/app/inventory/settings/brands');
    expect(service.items()).toEqual([
      { label: 'Inicio', url: '/app/dashboard' },
      { label: 'Inventario', url: '/app/inventory' },
      { label: 'Configuración', url: '/app/inventory/settings' },
      { label: 'Marcas', url: null },
    ]);
  });

  it('hub Configuración: Inicio > Inventario > Configuración', async () => {
    setup();
    await router.navigateByUrl('/app/inventory/settings');
    expect(service.items()).toEqual([
      { label: 'Inicio', url: '/app/dashboard' },
      { label: 'Inventario', url: '/app/inventory' },
      { label: 'Configuración', url: null },
    ]);
  });
});
