/**
 * Pruebas del shell autenticado: accesibilidad del drawer móvil, navegación
 * agrupada por secciones con iconos, grupo "Próximamente" (incluido su
 * despliegue cuando la ruta activa pertenece a él), rail contraíble, campana
 * sin contador, menú de usuario e identidad con roles legibles (n.º 9).
 *
 * Las del drawer verifican que el `aside` cerrado queda `inert` y oculto a tecnologías de
 * asistencia, que al abrir se comporta como diálogo modal con el foco en el
 * primer ítem, y que Escape, backdrop, navegación y cruce a escritorio
 * cierran el drawer dejando el foco y el estado del body coherentes.
 *
 * `matchMedia` se sustituye por un stub controlable porque jsdom no lo
 * implementa; AuthService y PermissionService se sustituyen por stubs para
 * no depender de la sesión persistida.
 *
 * Relacionados: admin-shell.ts, APP_SHELL_SPEC.md (criterios 4–6).
 */
import { OverlayContainer } from '@angular/cdk/overlay';
import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MATERIAL_ANIMATIONS } from '@angular/material/core';
import { MatTooltip } from '@angular/material/tooltip';
import { provideRouter, Router } from '@angular/router';
import { RoleCode } from '../../data-access/models';
import { FleetToastService } from '../../shared/toast/fleet-toast.service';
import { AuthService } from '../auth/auth.service';
import { PermissionService } from '../permissions/permission.service';
import { ROLE_PERMISSIONS } from '../permissions/role-permissions.map';
import { AdminShell } from './admin-shell';

@Component({ template: '' })
class EmptyRoute {}

interface MatchMediaStub {
  setMatches(matches: boolean): void;
  restore(): void;
}

function stubMatchMedia(initialMatches: boolean): MatchMediaStub {
  const original = window.matchMedia;
  const listeners = new Set<(event: MediaQueryListEvent) => void>();
  let matches = initialMatches;

  window.matchMedia = ((query: string) =>
    ({
      get matches() {
        return matches;
      },
      media: query,
      addEventListener: (_type: string, listener: (event: MediaQueryListEvent) => void) =>
        listeners.add(listener),
      removeEventListener: (_type: string, listener: (event: MediaQueryListEvent) => void) =>
        listeners.delete(listener),
      // API heredada de MediaQueryList: la usa el BreakpointObserver del CDK (MatTooltip).
      addListener: (listener: (event: MediaQueryListEvent) => void) => listeners.add(listener),
      removeListener: (listener: (event: MediaQueryListEvent) => void) =>
        listeners.delete(listener),
    }) as unknown as MediaQueryList) as typeof window.matchMedia;

  return {
    setMatches(next: boolean) {
      matches = next;
      listeners.forEach((listener) => listener({ matches: next } as MediaQueryListEvent));
    },
    restore() {
      window.matchMedia = original;
    },
  };
}

describe('AdminShell (drawer móvil)', () => {
  let media: MatchMediaStub;
  let fixture: ComponentFixture<AdminShell>;

  async function createShell(
    mobile: boolean,
    roleCodes: string[] = ['ADMIN'],
  ): Promise<HTMLElement> {
    media = stubMatchMedia(mobile);
    await TestBed.configureTestingModule({
      imports: [AdminShell],
      providers: [
        provideRouter([{ path: '**', component: EmptyRoute }]),
        {
          provide: AuthService,
          useValue: {
            user: () => ({ fullName: 'Ana Admin', roleCodes }),
            business: () => ({ name: 'Taller Demo' }),
            businessId: () => 'biz-001',
            availableBusinesses: () => [{ id: 'biz-001', name: 'Taller Demo' }],
            logout: () => undefined,
            linkGoogle: () => ({ subscribe: () => undefined }),
          },
        },
        { provide: PermissionService, useValue: { hasAny: () => true } },
        {
          provide: FleetToastService,
          useValue: { success: vi.fn(), error: vi.fn(), toasts: () => [], dismiss: vi.fn() },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(AdminShell);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  async function settle(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
  }

  const aside = (host: HTMLElement) => host.querySelector<HTMLElement>('#app-nav')!;
  const toggle = (host: HTMLElement) => host.querySelector<HTMLButtonElement>('.menu-toggle')!;

  async function openDrawer(host: HTMLElement): Promise<void> {
    toggle(host).focus();
    toggle(host).click();
    await settle();
  }

  afterEach(() => {
    media.restore();
    document.body.classList.remove('nav-drawer-open');
  });

  it('cerrado en móvil: el aside es inert y aria-hidden, sin rol de diálogo', async () => {
    const host = await createShell(true);

    expect(aside(host).hasAttribute('inert')).toBe(true);
    expect(aside(host).getAttribute('aria-hidden')).toBe('true');
    expect(aside(host).hasAttribute('role')).toBe(false);
    expect(toggle(host).getAttribute('aria-expanded')).toBe('false');
  });

  it('al abrir: diálogo modal, sin inert y foco en el primer ítem', async () => {
    const host = await createShell(true);
    await openDrawer(host);

    const nav = aside(host);
    expect(nav.hasAttribute('inert')).toBe(false);
    expect(nav.hasAttribute('aria-hidden')).toBe(false);
    expect(nav.getAttribute('role')).toBe('dialog');
    expect(nav.getAttribute('aria-modal')).toBe('true');
    expect(nav.getAttribute('aria-label')).toBe('Menú principal');
    expect(document.activeElement).toBe(nav.querySelector('.sidebar-nav a[href]'));
    expect(document.body.classList.contains('nav-drawer-open')).toBe(true);
  });

  it('Escape cierra y devuelve el foco al toggle', async () => {
    const host = await createShell(true);
    await openDrawer(host);

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await settle();

    expect(aside(host).hasAttribute('inert')).toBe(true);
    expect(document.activeElement).toBe(toggle(host));
    expect(document.body.classList.contains('nav-drawer-open')).toBe(false);
  });

  it('el backdrop cierra y devuelve el foco al toggle', async () => {
    const host = await createShell(true);
    await openDrawer(host);

    host.querySelector<HTMLButtonElement>('.nav-backdrop')!.click();
    await settle();

    expect(aside(host).hasAttribute('inert')).toBe(true);
    expect(host.querySelector('.nav-backdrop')).toBeNull();
    expect(document.activeElement).toBe(toggle(host));
  });

  it('navegar desde el drawer lo cierra y enfoca #main-content', async () => {
    const host = await createShell(true);
    await openDrawer(host);

    await TestBed.inject(Router).navigateByUrl('/app/customers');
    await settle();

    expect(aside(host).hasAttribute('inert')).toBe(true);
    expect(document.activeElement?.id).toBe('main-content');
  });

  it('pulsar el enlace de la página actual (misma URL) también cierra el drawer', async () => {
    const host = await createShell(true);
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/app/customers');
    await openDrawer(host);

    const current = aside(host).querySelector<HTMLAnchorElement>('a[href="/app/customers"]')!;
    current.click();
    await settle();

    expect(router.url).toBe('/app/customers');
    expect(aside(host).hasAttribute('inert')).toBe(true);
    expect(document.body.classList.contains('nav-drawer-open')).toBe(false);
    expect(document.activeElement?.id).toBe('main-content');
  });

  it('el tooltip "Abrir menú" se desactiva con el drawer abierto', async () => {
    const host = await createShell(true);
    const tooltip = () =>
      fixture.debugElement
        .query((el) => el.nativeElement === toggle(host))
        .injector.get(MatTooltip);
    expect(tooltip().disabled).toBe(false);

    await openDrawer(host);
    expect(tooltip().disabled).toBe(true);
  });

  it('cruzar a escritorio con el drawer abierto lo cierra y limpia inert y body', async () => {
    const host = await createShell(true);
    await openDrawer(host);

    media.setMatches(false);
    await settle();

    const nav = aside(host);
    expect(nav.hasAttribute('inert')).toBe(false);
    expect(nav.hasAttribute('role')).toBe(false);
    expect(nav.hasAttribute('aria-modal')).toBe(false);
    expect(document.body.classList.contains('nav-drawer-open')).toBe(false);
    expect(host.querySelector('.menu-toggle')).toBeNull();
  });

  it('en escritorio el aside no es inert ni diálogo y no hay eslogan', async () => {
    const host = await createShell(false);

    const nav = aside(host);
    expect(nav.hasAttribute('inert')).toBe(false);
    expect(nav.hasAttribute('role')).toBe(false);
    expect(host.querySelector('.menu-toggle')).toBeNull();
    expect(host.textContent).not.toContain('Más que mantenimiento');
  });
});

describe('AdminShell (navegación e identidad)', () => {
  let media: MatchMediaStub;
  let fixture: ComponentFixture<AdminShell>;
  let logout: ReturnType<typeof vi.fn>;

  async function createShell(
    roleCodes: string[],
    platformRole?: 'SUPER_ADMIN',
  ): Promise<HTMLElement> {
    media = stubMatchMedia(false);
    logout = vi.fn();
    await TestBed.configureTestingModule({
      imports: [AdminShell],
      providers: [
        provideRouter([{ path: '**', component: EmptyRoute }]),
        // jsdom no emite animationend: sin animaciones el menú abre y cierra en el acto.
        { provide: MATERIAL_ANIMATIONS, useValue: { animationsDisabled: true } },
        {
          provide: AuthService,
          useValue: {
            user: () => ({
              fullName: 'Ana María Pérez Gómez',
              email: 'ana@fleet.local',
              roleCodes,
              platformRole,
            }),
            business: () => ({ name: 'Taller Demo' }),
            businessId: () => 'biz-001',
            availableBusinesses: () => [{ id: 'biz-001', name: 'Taller Demo' }],
            logout,
            linkGoogle: () => ({ subscribe: () => undefined }),
          },
        },
        { provide: PermissionService, useValue: permissionsFor(roleCodes) },
        {
          provide: FleetToastService,
          useValue: { success: vi.fn(), error: vi.fn(), toasts: () => [], dismiss: vi.fn() },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(AdminShell);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  /** Stub con los permisos reales de `ROLE_PERMISSIONS`; ignora códigos desconocidos. */
  function permissionsFor(roleCodes: string[]): Pick<PermissionService, 'hasAny'> {
    const granted = new Set<string>(
      roleCodes.flatMap((code) =>
        Object.hasOwn(ROLE_PERMISSIONS, code) ? ROLE_PERMISSIONS[code as RoleCode] : [],
      ),
    );
    return { hasAny: (required) => !required?.length || required.some((p) => granted.has(p)) };
  }

  async function settle(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
  }

  const labelsOf = (links: NodeListOf<HTMLAnchorElement>) =>
    [...links].map((link) => link.querySelector('span')?.textContent?.trim());
  /** Enlaces de módulos globales del sidenav (sin ítems de "Próximamente"). */
  const primaryLinks = (host: HTMLElement) =>
    host.querySelectorAll<HTMLAnchorElement>(
      '.sidebar-nav > .nav-section:not(.nav-section-secondary) > a',
    );
  const secondaryLinks = (host: HTMLElement) =>
    host.querySelectorAll<HTMLAnchorElement>('.nav-section-secondary a');
  const secondaryToggle = (host: HTMLElement) =>
    host.querySelector<HTMLButtonElement>('.nav-section-toggle');

  afterEach(() => media.restore());

  it('lista principal agrupada por secciones, sin "Plan del producto"', async () => {
    const host = await createShell(['ADMIN']);

    expect(labelsOf(primaryLinks(host))).toEqual([
      'Inicio',
      'Clientes',
      'Vehículos',
      'Flotas',
      'Órdenes',
      'Ventas',
      'Servicios',
      'Mantenimiento',
      'Fidelización',
      'Inventario',
      'Proveedores',
      'Usuarios',
      'Roles y permisos',
      'Marca',
    ]);
    const titles = host.querySelectorAll(
      '.sidebar-nav > .nav-section:not(.nav-section-secondary) .nav-section-title',
    );
    expect([...titles].map((t) => t.textContent?.trim())).toEqual([
      'General',
      'Operación',
      'Inventario',
      'Administración',
    ]);
    expect(host.textContent).not.toContain('Plan del producto');
  });

  it('Inventario es un único enlace global sin Productos/Movimientos/Configuración/Categorías/Marcas', async () => {
    const host = await createShell(['ADMIN']);
    const inventoryLinks = [...primaryLinks(host)].filter(
      (a) => a.querySelector('.nav-label')?.textContent?.trim() === 'Inventario',
    );
    expect(inventoryLinks).toHaveLength(1);
    const sidebarText = host.querySelector('.sidebar-nav')?.textContent ?? '';
    expect(sidebarText).not.toContain('Productos');
    expect(sidebarText).not.toContain('Movimientos');
    expect(sidebarText).not.toContain('Configuración');
    expect(sidebarText).not.toContain('Categorías');
    expect(sidebarText).not.toContain('Marcas');
    expect(host.querySelector('.nav-module-toggle')).toBeNull();
  });

  it('Inventario queda activo en rutas hijas del módulo', async () => {
    const host = await createShell(['ADMIN']);
    const router = TestBed.inject(Router);
    const inventoryLink = [...primaryLinks(host)].find(
      (a) => a.querySelector('.nav-label')?.textContent?.trim() === 'Inventario',
    )!;

    for (const url of [
      '/app/inventory',
      '/app/inventory?tab=movements',
      '/app/inventory/settings',
      '/app/inventory/settings/categories',
      '/app/inventory/settings/brands',
    ]) {
      await router.navigateByUrl(url);
      await settle();
      expect(inventoryLink.classList.contains('active'), url).toBe(true);
    }

    await router.navigateByUrl('/app/customers');
    await settle();
    expect(inventoryLink.classList.contains('active')).toBe(false);
  });

  it('el menú de usuario sustituye a la cápsula: disparador con chevron y sin logout suelto', async () => {
    const host = await createShell(['ADMIN']);
    const trigger = host.querySelector<HTMLButtonElement>('.user-trigger');

    expect(trigger?.getAttribute('aria-haspopup')).toBe('menu');
    expect(trigger?.querySelector('.user-chevron')?.textContent?.trim()).toBe('expand_more');
    expect(host.querySelector('.topbar [aria-label="Cerrar sesión"]')).toBeNull();
  });

  describe('menú de usuario', () => {
    const overlay = () => TestBed.inject(OverlayContainer).getContainerElement();
    const trigger = (host: HTMLElement) => host.querySelector<HTMLButtonElement>('.user-trigger')!;
    const menuItems = () =>
      [...overlay().querySelectorAll<HTMLButtonElement>('.mat-mdc-menu-item')].map((item) =>
        item.textContent?.replace('logout', '').trim(),
      );

    async function openMenu(host: HTMLElement): Promise<void> {
      trigger(host).click();
      await settle();
    }

    /** Sin animaciones, MatMenu retira el panel en un `setTimeout` que `whenStable` no espera. */
    async function afterMenuTransition(): Promise<void> {
      await new Promise((resolve) => setTimeout(resolve));
      await settle();
    }

    it('abre con cabecera (nombre, correo, rol) y acciones de cuenta + Cerrar sesión', async () => {
      const host = await createShell(['ADMIN']);
      expect(trigger(host).getAttribute('aria-expanded')).toBe('false');

      await openMenu(host);

      expect(trigger(host).getAttribute('aria-expanded')).toBe('true');
      const header = overlay().querySelector('.user-menu-header')!;
      expect(header.textContent).toContain('Ana María Pérez Gómez');
      expect(header.textContent).toContain('ana@fleet.local');
      expect(header.textContent).toContain('Administrador');
      const items = menuItems().join(' ');
      expect(items).toContain('Mi perfil');
      expect(items).toContain('Seguridad y acceso');
      expect(items).toContain('Notificaciones');
      expect(items).toContain('Cerrar sesión');
      expect(overlay().textContent).not.toMatch(/Vincular Google/);
    });

    it('Escape cierra el menú y devuelve el foco al disparador', async () => {
      const host = await createShell(['ADMIN']);
      await openMenu(host);

      overlay()
        .querySelector('.mat-mdc-menu-panel')!
        .dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', keyCode: 27, bubbles: true }));
      await afterMenuTransition();

      expect(overlay().querySelector('.mat-mdc-menu-panel')).toBeNull();
      expect(trigger(host).getAttribute('aria-expanded')).toBe('false');
      expect(document.activeElement).toBe(trigger(host));
    });

    it('el clic en la cabecera no cierra el menú', async () => {
      const host = await createShell(['ADMIN']);
      await openMenu(host);

      overlay().querySelector<HTMLElement>('.user-menu-header')!.click();
      await settle();

      expect(overlay().querySelector('.mat-mdc-menu-panel')).not.toBeNull();
    });

    it('"Cerrar sesión" pide confirmación antes de llamar al logout real', async () => {
      const host = await createShell(['ADMIN']);
      await openMenu(host);

      const logoutItem = [
        ...overlay().querySelectorAll<HTMLButtonElement>('.mat-mdc-menu-item'),
      ].find((item) => item.textContent?.includes('Cerrar sesión'));
      logoutItem!.click();
      await afterMenuTransition();

      expect(logout).not.toHaveBeenCalled();
      expect(overlay().querySelector('.mat-mdc-menu-panel')).toBeNull();

      const confirmBtn = [
        ...overlay().querySelectorAll<HTMLButtonElement>('.fleet-confirm-dialog-panel button'),
      ].find((btn) => btn.textContent?.includes('Cerrar sesión'));
      expect(confirmBtn).toBeDefined();
      confirmBtn!.click();
      await settle();

      expect(logout).toHaveBeenCalledTimes(1);
    });
  });

  it('la campana solo aparece con permiso de notificaciones y sin contador', async () => {
    const admin = await createShell(['ADMIN']);
    const bell = admin.querySelector('.topbar a[aria-label="Notificaciones"]');
    expect(bell).not.toBeNull();
    expect(bell?.querySelector('.badge, [class*="badge"]')).toBeNull();
  });

  it('contraer el sidebar lo deja en rail y persiste la preferencia', async () => {
    localStorage.removeItem('konti.sidebarState');
    const host = await createShell(['ADMIN']);
    const collapse = host.querySelector<HTMLButtonElement>('.sidebar-toggle')!;

    expect(collapse.getAttribute('aria-label')).toBe('Contraer menú lateral');
    collapse.click();
    await settle();

    expect(host.querySelector('.shell')?.classList).toContain('is-collapsed');
    expect(collapse.getAttribute('aria-label')).toBe('Expandir menú lateral');
    expect(localStorage.getItem('konti.sidebarState')).toBe('collapsed');
    expect(primaryLinks(host)[1].getAttribute('aria-label')).toBe('Clientes');
    localStorage.removeItem('konti.sidebarState');
  });

  it('en el rail, pulsar un icono navega y no expande el sidebar', async () => {
    localStorage.setItem('konti.sidebarState', 'collapsed');
    const host = await createShell(['ADMIN']);

    primaryLinks(host)[1].click();
    await settle();

    expect(TestBed.inject(Router).url).toBe('/app/customers');
    expect(host.querySelector('.shell')?.classList).toContain('is-collapsed');
    expect(primaryLinks(host)[1].getAttribute('aria-current')).toBe('page');
    localStorage.removeItem('konti.sidebarState');
  });

  it('oculta "Próximamente" para clientes sin rol SUPER_ADMIN', async () => {
    const host = await createShell(['ADMIN']);
    expect(secondaryToggle(host)).toBeNull();
    expect(secondaryLinks(host).length).toBe(0);
  });

  it('los placeholders y los portales van en "Próximamente" solo para SUPER_ADMIN, plegado por defecto', async () => {
    const host = await createShell(['ADMIN'], 'SUPER_ADMIN');
    expect(secondaryLinks(host).length).toBe(0);

    secondaryToggle(host)!.click();
    await settle();

    expect(labelsOf(secondaryLinks(host))).toEqual([
      'Documentos',
      'Notificaciones',
      'Reportes',
      'Portal particular',
      'Portal empresa',
    ]);
  });

  it('CUSTOMER sin SUPER_ADMIN no ve el toggle de próximos módulos', async () => {
    const host = await createShell(['CUSTOMER']);

    expect(primaryLinks(host).length).toBe(0);
    expect(secondaryToggle(host)).toBeNull();
  });

  it('con la ruta activa dentro del grupo (SUPER_ADMIN), este se despliega y el ítem activo es visible', async () => {
    const host = await createShell(['ADMIN'], 'SUPER_ADMIN');

    await TestBed.inject(Router).navigateByUrl('/app/portal-fleet');
    await settle();

    expect(secondaryToggle(host)?.getAttribute('aria-expanded')).toBe('true');
    const active = host.querySelector('.nav-section-secondary a.active');
    expect(active?.querySelector('span')?.textContent?.trim()).toBe('Portal empresa');
    expect(active?.getAttribute('aria-current')).toBe('page');

    secondaryToggle(host)!.click();
    await settle();
    expect(secondaryLinks(host).length).toBe(0);
  });

  it('una ruta de la lista principal no despliega el grupo', async () => {
    const host = await createShell(['ADMIN'], 'SUPER_ADMIN');

    await TestBed.inject(Router).navigateByUrl('/app/customers');
    await settle();

    expect(secondaryToggle(host)?.getAttribute('aria-expanded')).toBe('false');
  });

  it('cada ítem lleva un icono Material Symbols decorativo', async () => {
    const host = await createShell(['ADMIN']);
    const icons = host.querySelectorAll<HTMLElement>('.sidebar-nav a .nav-icon');

    expect(icons.length).toBe(14);
    icons.forEach((icon) => {
      expect(icon.classList).toContain('material-symbols-outlined');
      expect(icon.getAttribute('aria-hidden')).toBe('true');
    });
    expect(icons[0].textContent?.trim()).toBe('home');
  });

  it('muestra roles legibles unidos con " · " y el código si no tiene etiqueta', async () => {
    const host = await createShell(['ADMIN', 'TECHNICIAN', 'AUDITOR']);

    expect(host.querySelector('fleet-user-identity .role')?.textContent?.trim()).toBe(
      'Administrador · Técnico · AUDITOR',
    );
    expect(host.querySelector('fleet-user-identity .avatar')?.textContent?.trim()).toBe('AP');
  });
});
