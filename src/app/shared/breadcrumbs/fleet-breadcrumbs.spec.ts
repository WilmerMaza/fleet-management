/**
 * Pruebas del componente presentacional de breadcrumbs.
 *
 * Cubre la semántica accesible (nav con etiqueta, lista ordenada,
 * `aria-current` solo en el último paso, iconos decorativos), los enlaces,
 * los pasos sin permiso como texto y las clases que gobiernan el modo móvil.
 */
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { FleetBreadcrumb } from '../../core/navigation/breadcrumb.service';
import { FleetBreadcrumbsComponent } from './fleet-breadcrumbs';

describe('FleetBreadcrumbsComponent', () => {
  let fixture: ComponentFixture<FleetBreadcrumbsComponent>;

  async function render(items: FleetBreadcrumb[]): Promise<HTMLElement> {
    TestBed.configureTestingModule({
      imports: [FleetBreadcrumbsComponent],
      providers: [provideRouter([])],
    });
    fixture = TestBed.createComponent(FleetBreadcrumbsComponent);
    fixture.componentRef.setInput('items', items);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  const text = (el: Element | null | undefined) =>
    el?.querySelector('.breadcrumbs-text, .breadcrumbs-current')?.textContent?.trim();

  it('con menos de 2 pasos no se renderiza', async () => {
    const host = await render([{ label: 'Inicio', url: null }]);
    expect(host.querySelector('nav')).toBeNull();
  });

  it('nav etiquetada con lista ordenada; solo el último paso es la página actual', async () => {
    const host = await render([
      { label: 'Inicio', url: '/app/dashboard' },
      { label: 'Clientes', url: '/app/customers' },
      { label: 'Transportes Andinos', url: null },
    ]);

    const nav = host.querySelector('nav')!;
    expect(nav.getAttribute('aria-label')).toBe('Ruta de navegación');
    const items = [...nav.querySelectorAll('ol > li')];
    expect(items.map(text)).toEqual(['Inicio', 'Clientes', 'Transportes Andinos']);
    expect(nav.querySelectorAll('[aria-current="page"]').length).toBe(1);
    expect(items[2].querySelector('[aria-current="page"]')).not.toBeNull();
    expect(items[2].querySelector('a')).toBeNull();
  });

  it('los pasos anteriores enlazan a su ruta e "Inicio" lleva el icono de casa', async () => {
    const host = await render([
      { label: 'Inicio', url: '/app/dashboard' },
      { label: 'Clientes', url: '/app/customers' },
      { label: 'Cliente', url: null },
    ]);

    const links = [...host.querySelectorAll<HTMLAnchorElement>('a.breadcrumbs-link')];
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/app/dashboard',
      '/app/customers',
    ]);
    expect(links[0].querySelector('.breadcrumbs-home')).not.toBeNull();
    expect(links[1].querySelector('.breadcrumbs-home')).toBeNull();
  });

  it('separadores e iconos son decorativos', async () => {
    const host = await render([
      { label: 'Inicio', url: '/app/dashboard' },
      { label: 'Clientes', url: null },
    ]);
    const icons = [...host.querySelectorAll('mat-icon')];
    expect(icons.length).toBeGreaterThan(0);
    expect(icons.every((icon) => icon.getAttribute('aria-hidden') === 'true')).toBe(true);
  });

  it('un paso sin URL (sin permiso) se pinta como texto, no como enlace', async () => {
    const host = await render([
      { label: 'Inicio', url: '/app/dashboard' },
      { label: 'Clientes', url: null },
      { label: 'Cliente', url: null },
    ]);
    const parent = host.querySelectorAll('ol > li')[1];
    expect(parent.querySelector('a')).toBeNull();
    expect(parent.querySelector('.breadcrumbs-static')?.textContent?.trim()).toBe('Clientes');
  });

  it('marca el paso padre (retroceso en móvil) y el rastro de primer nivel', async () => {
    const shallow = await render([
      { label: 'Inicio', url: '/app/dashboard' },
      { label: 'Clientes', url: null },
    ]);
    expect(shallow.querySelector('nav')?.classList).toContain('is-shallow');

    fixture.componentRef.setInput('items', [
      { label: 'Inicio', url: '/app/dashboard' },
      { label: 'Clientes', url: '/app/customers' },
      { label: 'Cliente', url: null },
    ]);
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('nav')?.classList).not.toContain('is-shallow');
    expect(text(host.querySelector('li.is-parent'))).toBe('Clientes');
  });
});
