/**
 * Pruebas del módulo de inventario (vistas Productos / Movimientos).
 */
import { OverlayContainer } from '@angular/cdk/overlay';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MATERIAL_ANIMATIONS } from '@angular/material/core';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { AuthService } from '../../core/auth/auth.service';
import { APP_ROUTES } from '../../core/navigation/routes';
import { PermissionService } from '../../core/permissions/permission.service';
import { InventoryMovement, Paginated, Product } from '../../data-access/models';
import {
  INVENTORY_REPOSITORY,
  PRODUCT_CATALOG_REPOSITORY,
} from '../../data-access/tokens/repositories.tokens';
import { InventoryPage } from './inventory.page';

const BUSINESS_ID = 'biz-test';

function product(index: number, stock: number, minStock = 2, price?: number): Product {
  return {
    id: `p-${index}`,
    businessId: BUSINESS_ID,
    sku: `SKU-${index}`,
    name: `Filtro ${index}`,
    unit: 'UND',
    stock,
    minStock,
    price,
    status: 'ACTIVE',
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
  };
}

describe('InventoryPage', () => {
  let fixture: ComponentFixture<InventoryPage>;
  let host: HTMLElement;

  async function setup(canWrite = true): Promise<void> {
    const page: Paginated<Product> = {
      items: [product(1, 1, 2, 15000), product(2, 8, 2), product(3, 0, 1, undefined)],
      total: 3,
      page: 1,
      pageSize: 20,
    };
    const movements: InventoryMovement[] = [
      {
        id: 'm-1',
        businessId: BUSINESS_ID,
        productId: 'p-1',
        type: 'ENTRY',
        quantity: 4,
        balanceAfter: 5,
        reason: 'Compra',
        createdAt: '2026-01-02T10:00:00Z',
        createdBy: 'u-1',
      },
    ];
    await TestBed.configureTestingModule({
      imports: [InventoryPage],
      providers: [
        provideRouter([]),
        { provide: MATERIAL_ANIMATIONS, useValue: { animationsDisabled: true } },
        {
          provide: INVENTORY_REPOSITORY,
          useValue: {
            listProducts: () => of(page),
            listMovements: () => of(movements),
          },
        },
        {
          provide: PRODUCT_CATALOG_REPOSITORY,
          useValue: {
            listCategories: () => of([]),
            listBrands: () => of([]),
          },
        },
        {
          provide: AuthService,
          useValue: { businessId: () => BUSINESS_ID, user: () => ({ id: 'u-1' }) },
        },
        {
          provide: PermissionService,
          useValue: {
            can: (permission: string) => {
              if (permission === 'inventory.write' || permission === 'inventory.adjust') {
                return canWrite;
              }
              if (
                permission === 'inventory.categories.read' ||
                permission === 'inventory.brands.read'
              ) {
                return canWrite;
              }
              return canWrite;
            },
          },
        },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(InventoryPage);
    host = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  const linkByText = (text: string) =>
    [...host.querySelectorAll<HTMLAnchorElement>('a')].find((a) =>
      a.textContent?.replace(/\s+/g, ' ').includes(text),
    );

  it('abre en Productos con KPIs, catálogo y operaciones por intención', async () => {
    await setup(true);
    expect(fixture.componentInstance.view()).toBe('products');
    expect(host.querySelector('.inventory-kpis')?.textContent).toContain('3');
    expect(host.querySelector('.inventory-kpis')?.textContent).toContain('1'); // low or out
    expect(linkByText('Nuevo producto')?.getAttribute('href')).toBe(APP_ROUTES.inventoryNew);
    expect(host.querySelector('app-inventory-ops-panel')).toBeTruthy();
    expect(host.textContent).toContain('Operaciones de inventario');
    expect(host.textContent).toContain('Ingresar productos');
    expect(host.textContent).toContain('Retirar productos');
    expect(host.textContent).toContain('Corregir existencias');
    // Las cinco acciones ya no compiten en el header.
    expect(linkByText('Entrada')).toBeUndefined();
    expect(linkByText('Recepción')).toBeUndefined();
    expect(host.textContent).toContain('Sin definir');
    expect(host.querySelector('.entry-card')).toBeNull();
  });

  it('enlaza Entrada manual y Recepción desde el menú Ingresar', async () => {
    await setup(true);
    const enterTrigger = [...host.querySelectorAll('button')].find((button) =>
      button.textContent?.includes('Ingresar productos'),
    );
    expect(enterTrigger).toBeTruthy();
    enterTrigger!.click();
    await fixture.whenStable();
    const overlay = TestBed.inject(OverlayContainer).getContainerElement();
    const menuLinks = [...overlay.querySelectorAll<HTMLAnchorElement>('.inventory-ops-menu a')];
    expect(menuLinks.some((link) => link.textContent?.includes('Entrada manual'))).toBe(true);
    expect(menuLinks.some((link) => link.textContent?.includes('Recepción de compra'))).toBe(true);
    expect(
      menuLinks.find((link) => link.textContent?.includes('Entrada manual'))?.getAttribute('href'),
    ).toBe(APP_ROUTES.inventoryEntry);
    expect(
      menuLinks
        .find((link) => link.textContent?.includes('Recepción de compra'))
        ?.getAttribute('href'),
    ).toBe(APP_ROUTES.inventoryPurchaseReceipt);
  });

  it('Corregir existencias apunta al ajuste', async () => {
    await setup(true);
    expect(linkByText('Corregir existencias')?.getAttribute('href')).toBe(
      APP_ROUTES.inventoryAdjust,
    );
  });

  it('cambia a Movimientos y muestra historial', async () => {
    await setup();
    fixture.componentInstance.setView('movements');
    fixture.detectChanges();
    expect(fixture.componentInstance.view()).toBe('movements');
    expect(host.textContent).toContain('Entrada');
    expect(host.textContent).toContain('Compra');
  });

  it('sin permiso no muestra Nuevo producto ni Editar', async () => {
    await setup(false);
    expect(linkByText('Nuevo producto')).toBeUndefined();
    const actions = fixture.componentInstance.productActions.filter((a) =>
      a.visible ? a.visible(product(1, 1)) : true,
    );
    expect(actions.some((a) => a.id === 'edit')).toBe(false);
    expect(actions.some((a) => a.id === 'view')).toBe(true);
  });

  it('filtra stock bajo y agotados', async () => {
    await setup();
    fixture.componentInstance.applyStockFilter('out');
    fixture.detectChanges();
    expect(fixture.componentInstance.filteredProducts().map((p) => p.id)).toEqual(['p-3']);
    fixture.componentInstance.applyStockFilter('low');
    fixture.detectChanges();
    expect(fixture.componentInstance.filteredProducts().map((p) => p.id)).toEqual(['p-1']);
  });
});
