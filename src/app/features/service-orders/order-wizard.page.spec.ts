/**
 * Pruebas del asistente de órdenes (ORDERS_SPEC.md).
 *
 * Los controles son nativos con `.fleet-field-label`. Avanzar sin cliente ni
 * vehículo no llama a crear la orden.
 */
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import {
  CUSTOMER_REPOSITORY,
  INVENTORY_REPOSITORY,
  SERVICE_CATALOG_REPOSITORY,
  SERVICE_ORDER_REPOSITORY,
  SERVICE_SUGGESTION_REPOSITORY,
  VEHICLE_REPOSITORY,
} from '../../data-access/tokens/repositories.tokens';
import { OrderWizardPage } from './order-wizard.page';

const BUSINESS_ID = 'biz-test';

describe('OrderWizardPage', () => {
  let fixture: ComponentFixture<OrderWizardPage>;
  let host: HTMLElement;
  let create: ReturnType<typeof vi.fn>;

  async function setup(): Promise<void> {
    create = vi.fn();
    await TestBed.configureTestingModule({
      imports: [OrderWizardPage],
      providers: [
        provideRouter([]),
        {
          provide: CUSTOMER_REPOSITORY,
          useValue: { list: () => of({ items: [], total: 0, page: 1, pageSize: 20 }) },
        },
        {
          provide: VEHICLE_REPOSITORY,
          useValue: { list: () => of({ items: [], total: 0, page: 1, pageSize: 20 }) },
        },
        { provide: SERVICE_CATALOG_REPOSITORY, useValue: { list: () => of([]) } },
        { provide: SERVICE_SUGGESTION_REPOSITORY, useValue: { resolve: () => of([]) } },
        {
          provide: INVENTORY_REPOSITORY,
          useValue: { listProducts: () => of({ items: [], total: 0, page: 1, pageSize: 20 }) },
        },
        { provide: SERVICE_ORDER_REPOSITORY, useValue: { create, complete: vi.fn() } },
        {
          provide: AuthService,
          useValue: {
            businessId: () => BUSINESS_ID,
            requireUser: () => ({ id: 'u-1', fullName: 'Test' }),
            hasRole: () => false,
          },
        },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(OrderWizardPage);
    host = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  }

  it('pinta etiquetas nativas y no usa mat-form-field', async () => {
    await setup();
    expect(host.querySelector('mat-form-field')).toBeNull();
    expect(host.querySelector('label.fleet-field-label')?.textContent).toContain('Cliente');
    expect(host.querySelector('select#order-customer')).not.toBeNull();
    expect(host.querySelector('h2')?.textContent).toContain('1. Cliente y vehículo');
  });

  it('siguiente sin cliente ni vehículo no crea la orden', async () => {
    await setup();
    const next = [...host.querySelectorAll('button')].find(
      (b) => b.textContent?.trim() === 'Siguiente',
    )!;
    next.click();
    fixture.detectChanges();
    expect(host.querySelector('[role="alert"]')?.textContent).toContain(
      'Selecciona cliente y vehículo',
    );
    expect(create).not.toHaveBeenCalled();
  });

  it('el paso 2 exige al menos un servicio del catálogo', async () => {
    await setup();
    const page = fixture.componentInstance;
    page.step.set(2);
    fixture.detectChanges();
    const next = [...host.querySelectorAll('button')].find(
      (b) => b.textContent?.trim() === 'Siguiente',
    )!;
    next.click();
    fixture.detectChanges();
    expect(host.querySelector('[role="alert"]')?.textContent).toContain(
      'Selecciona al menos un tipo de servicio',
    );
    expect(create).not.toHaveBeenCalled();
  });
});
