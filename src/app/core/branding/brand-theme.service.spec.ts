/**
 * Variables `--brand-*` en `<html>`, identidad visible, favicon y título.
 */
import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { BusinessBranding } from '../../data-access/models';
import { BrandAwareTitle, withBrand } from './brand-aware-title';
import { BrandThemeService } from './brand-theme.service';

const custom: BusinessBranding = {
  displayName: 'Lubricantes del Norte',
  primaryColor: '#1d4ed8',
  accentColor: '#fbbf24',
  logoUrl: null,
  symbolUrl: '/uploads/norte-symbol.png',
  isDefault: false,
  updatedAt: '2026-12-18T00:00:00.000Z',
};

describe('BrandThemeService', () => {
  let service: BrandThemeService;
  let favicon: HTMLLinkElement;
  const root = () => document.documentElement.style;

  beforeEach(() => {
    favicon = document.createElement('link');
    favicon.rel = 'icon';
    favicon.href = '/favicon.svg';
    document.head.appendChild(favicon);
    TestBed.configureTestingModule({});
    service = TestBed.inject(BrandThemeService);
  });

  afterEach(() => {
    service.reset();
    favicon.remove();
  });

  it('aplica paleta, identidad y favicon de una marca propia', () => {
    service.applyBranding(custom, 'Taller Norte SAS');

    expect(root().getPropertyValue('--brand-primary')).toBe('#1D4ED8');
    expect(root().getPropertyValue('--brand-accent')).toBe('#FBBF24');
    expect(service.identity()).toEqual({
      name: 'Lubricantes del Norte',
      logoUrl: null,
      symbolUrl: '/uploads/norte-symbol.png',
    });
    expect(favicon.getAttribute('href')).toBe('/uploads/norte-symbol.png');
  });

  it('sin nombre visible usa el nombre del negocio', () => {
    service.applyBranding({ ...custom, displayName: null }, 'Taller Norte SAS');
    expect(service.identity()?.name).toBe('Taller Norte SAS');
  });

  it('marca por defecto, null o colores inválidos vuelven a KONTI', () => {
    service.applyBranding(custom, 'Norte');
    service.applyBranding({ ...custom, isDefault: true }, 'Norte');
    expect(root().getPropertyValue('--brand-primary')).toBe('');
    expect(service.identity()).toBeNull();
    expect(favicon.getAttribute('href')).toBe('/favicon.svg');

    service.apply({ primaryColor: 'azul', accentColor: '#f59e0b' });
    expect(service.active()).toBeNull();
  });

  it('colores KONTI con nombre propio conservan la identidad sin variables inline', () => {
    service.applyBranding({ ...custom, primaryColor: '#0F5B5B', accentColor: '#19C3B1' }, 'Norte');
    expect(root().getPropertyValue('--brand-primary')).toBe('');
    expect(service.identity()?.name).toBe('Lubricantes del Norte');
  });

  it('el color de barra lateral se aplica a --brand-nav aunque primario y acento sean KONTI', () => {
    service.applyBranding(
      {
        ...custom,
        primaryColor: '#0F5B5B',
        accentColor: '#19C3B1',
        sidebarColor: '#000000',
      },
      'Norte',
    );
    expect(root().getPropertyValue('--brand-nav')).toBe('#000000');
    expect(service.active()?.sidebarColor).toBe('#000000');
  });

  it('sin sidebarColor definido la barra vuelve al tono KONTI', () => {
    service.applyBranding({ ...custom, sidebarColor: '#000000' }, 'Norte');
    expect(root().getPropertyValue('--brand-nav')).toBe('#000000');
    service.applyBranding(custom, 'Norte');
    expect(root().getPropertyValue('--brand-nav')).toBe('#0F172A');
  });
});

describe('BrandAwareTitle', () => {
  it('reemplaza KONTI por la marca activa y repinta al cambiar', () => {
    TestBed.configureTestingModule({ providers: [{ provide: Title, useClass: BrandAwareTitle }] });
    const title = TestBed.inject(Title);
    const brand = TestBed.inject(BrandThemeService);

    title.setTitle('Clientes · KONTI');
    expect(document.title).toBe('Clientes · KONTI');

    brand.applyBranding(custom, 'Norte');
    TestBed.tick();
    expect(document.title).toBe('Clientes · Lubricantes del Norte');

    brand.reset();
    TestBed.tick();
    expect(document.title).toBe('Clientes · KONTI');
  });

  it('withBrand no toca palabras que solo contienen KONTI', () => {
    expect(withBrand('KONTIX · KONTI', 'Norte')).toBe('KONTIX · Norte');
    expect(withBrand('Inicio · KONTI', null)).toBe('Inicio · KONTI');
  });
});
