/**
 * Pruebas de inventario (INVENTORY_SPEC.md).
 *
 * Alta e ingreso siguen en la página. No hay acciones de fila ni filas clicables.
 */
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { PermissionService } from '../../core/permissions/permission.service';
import { Paginated, Product } from '../../data-access/models';
import { INVENTORY_REPOSITORY } from '../../data-access/tokens/repositories.tokens';
import { CUSTOMER_DISCARD_CONFIRM } from '../customers/constants/customer-form.constants';
import { FleetDialogService } from '../../shared/dialogs/fleet-dialog.service';
import { InventoryPage } from './inventory.page';

const BUSINESS_ID = 'biz-test';

function product(index: number, stock = 5): Product {
  return {
    id: `p-${index}`,
    businessId: BUSINESS_ID,
    sku: `SKU-${index}`,
    name: `Filtro ${index}`,
    unit: 'UND',
    stock,
    minStock: 2,
    status: 'ACTIVE',
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
  };
}

describe('InventoryPage', () => {
  let fixture: ComponentFixture<InventoryPage>;
  let host: HTMLElement;
  let createProduct: ReturnType<typeof vi.fn>;
  let registerMovement: ReturnType<typeof vi.fn>;
  let confirm: ReturnType<typeof vi.fn>;

  async function setup(canWrite = true, count = 1): Promise<void> {
    createProduct = vi.fn(() => of(product(99)));
    registerMovement = vi.fn(() => of(undefined));
    confirm = vi.fn(() => of(true));
    const page: Paginated<Product> = {
      items: Array.from({ length: count }, (_, i) => product(i + 1, i === 0 ? 1 : 8)),
      total: count,
      page: 1,
      pageSize: 20,
    };
    await TestBed.configureTestingModule({
      imports: [InventoryPage],
      providers: [
        {
          provide: INVENTORY_REPOSITORY,
          useValue: {
            listProducts: () => of(page),
            listMovements: () => of([]),
            createProduct,
            registerMovement,
          },
        },
        {
          provide: AuthService,
          useValue: { businessId: () => BUSINESS_ID, user: () => ({ id: 'u-1' }) },
        },
        { provide: PermissionService, useValue: { can: () => canWrite } },
        { provide: FleetDialogService, useValue: { confirm } },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(InventoryPage);
    host = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  }

  const buttonText = (button: HTMLElement) => {
    const clone = button.cloneNode(true) as HTMLElement;
    clone.querySelectorAll('mat-icon').forEach((icon) => icon.remove());
    return clone.textContent?.trim();
  };
  const buttonByText = (text: string) =>
    [...host.querySelectorAll<HTMLButtonElement>('button')].find((b) => buttonText(b) === text);

  it('resumen y CTA; sin acciones ni filas clicables', async () => {
    await setup(true, 1);
    expect(host.querySelector('.filter-summary')?.textContent?.trim()).toBe('1 producto');
    expect(buttonByText('Nuevo producto')?.querySelector('mat-icon')?.textContent?.trim()).toBe(
      'add',
    );
    expect(host.querySelector('td.actions-cell')).toBeNull();
    expect(host.querySelector('tr.clickable')).toBeNull();
    expect(host.querySelector('.fleet-chip')?.className).toContain('tone-danger');
  });

  it('sin permiso no hay CTA ni ingreso rápido', async () => {
    await setup(false);
    expect(buttonByText('Nuevo producto')).toBeUndefined();
    expect(host.querySelector('.entry-card')).toBeNull();
  });

  it('alta inválida no crea; cancelar limpio no confirma; con cambios sí', async () => {
    await setup();
    buttonByText('Nuevo producto')!.click();
    fixture.detectChanges();
    buttonByText('Guardar')!.click();
    fixture.detectChanges();
    expect(createProduct).not.toHaveBeenCalled();
    expect(host.querySelector('[role="alert"]')?.textContent).toContain(
      'SKU, nombre y unidad son obligatorios.',
    );

    buttonByText('Cancelar')!.click();
    fixture.detectChanges();
    expect(confirm).not.toHaveBeenCalled();

    buttonByText('Nuevo producto')!.click();
    fixture.detectChanges();
    const sku = host.querySelector<HTMLInputElement>('#product-sku')!;
    sku.value = 'ABC';
    sku.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    buttonByText('Cancelar')!.click();
    fixture.detectChanges();
    expect(confirm).toHaveBeenCalledWith(CUSTOMER_DISCARD_CONFIRM);
    expect(createProduct).not.toHaveBeenCalled();
  });

  it('ingreso sin producto no registra el movimiento', async () => {
    await setup();
    buttonByText('Registrar entrada')!.click();
    fixture.detectChanges();
    expect(registerMovement).not.toHaveBeenCalled();
  });
});
