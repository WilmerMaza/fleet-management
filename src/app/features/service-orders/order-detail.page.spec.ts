/**
 * Ficha de orden: transiciones, evidencias e historial persistido.
 */
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { BreadcrumbService } from '../../core/navigation/breadcrumb.service';
import { PermissionService } from '../../core/permissions/permission.service';
import { FleetPermission } from '../../core/permissions/permissions';
import { Attachment, AuditLog, ServiceOrder, Vehicle } from '../../data-access/models';
import {
  ATTACHMENT_REPOSITORY,
  INVENTORY_REPOSITORY,
  SERVICE_CATALOG_REPOSITORY,
  SERVICE_ORDER_REPOSITORY,
  SERVICE_SUGGESTION_REPOSITORY,
  VEHICLE_REPOSITORY,
} from '../../data-access/tokens/repositories.tokens';
import { FleetDialogService } from '../../shared/dialogs/fleet-dialog.service';
import { FleetToastService } from '../../shared/toast/fleet-toast.service';
import { OrderDetailPage } from './order-detail.page';

const BUSINESS_ID = 'biz-test';

const openOrder: ServiceOrder = {
  id: 'ord-open',
  businessId: BUSINESS_ID,
  orderNumber: '000200',
  customerId: 'c-1',
  vehicleId: 'v-1',
  status: 'OPEN',
  openedAt: '2026-03-01T15:00:00Z',
  mileage: 12000,
  customerName: 'Juan Pérez',
  vehicleLabel: 'ABC123 · Toyota Corolla',
  technicianName: 'Carlos Pérez',
  items: [
    {
      id: 'i-1',
      serviceTypeId: 'st-oil',
      serviceTypeCode: 'CAMBIO_ACEITE',
      serviceTypeName: 'Cambio de aceite',
      productUsages: [],
    },
    {
      id: 'i-2',
      serviceTypeId: 'st-brakes',
      serviceTypeCode: 'REVISION_FRENOS',
      serviceTypeName: 'Revisión de frenos',
      notes: 'Chirrido',
      productUsages: [],
    },
  ],
  createdAt: '2026-03-01T15:00:00Z',
  updatedAt: '2026-03-01T15:00:00Z',
};

const vehicle: Vehicle = {
  id: 'v-1',
  businessId: BUSINESS_ID,
  customerId: 'c-1',
  plate: 'ABC123',
  brand: 'Toyota',
  line: 'Corolla',
  currentMileage: 15000,
  status: 'ACTIVE',
  createdAt: '2026-03-01T15:00:00Z',
  updatedAt: '2026-03-01T15:00:00Z',
};

describe('OrderDetailPage', () => {
  let fixture: ComponentFixture<OrderDetailPage>;
  let host: HTMLElement;
  let changeStatus: ReturnType<typeof vi.fn>;
  let complete: ReturnType<typeof vi.fn>;
  let update: ReturnType<typeof vi.fn>;

  async function setup(
    order: ServiceOrder = openOrder,
    can: Partial<Record<FleetPermission, boolean>> = {},
  ): Promise<void> {
    changeStatus = vi.fn(() => of({ ...order, status: 'IN_PROGRESS' as const }));
    complete = vi.fn(() => of({ ...order, status: 'COMPLETED' as const }));
    update = vi.fn((_b: string, _id: string, payload: Partial<ServiceOrder>) =>
      of({ ...order, ...payload }),
    );
    const params = convertToParamMap({ id: order.id });
    await TestBed.configureTestingModule({
      imports: [OrderDetailPage],
      providers: [
        provideRouter([]),
        {
          provide: SERVICE_ORDER_REPOSITORY,
          useValue: {
            getById: () => of(order),
            update,
            changeStatus,
            complete,
            listAuthorizations: () => of([]),
            listActivity: () =>
              of([
                {
                  id: 'a1',
                  businessId: BUSINESS_ID,
                  actorUserId: 'u-1',
                  action: 'SERVICE_ORDER_CREATED',
                  entityType: 'SERVICE_ORDER',
                  entityId: order.id,
                  createdAt: order.createdAt,
                  metadata: { createdByName: 'Operador Demo' },
                } satisfies AuditLog,
              ]),
          },
        },
        {
          provide: VEHICLE_REPOSITORY,
          useValue: { getById: () => of(vehicle) },
        },
        {
          provide: INVENTORY_REPOSITORY,
          useValue: { listProducts: () => of({ items: [], total: 0, page: 1, pageSize: 20 }) },
        },
        { provide: SERVICE_CATALOG_REPOSITORY, useValue: { list: () => of([]) } },
        { provide: SERVICE_SUGGESTION_REPOSITORY, useValue: { resolve: () => of([]) } },
        {
          provide: MatDialog,
          useValue: { open: () => ({ afterClosed: () => of(16000) }) },
        },
        {
          provide: ATTACHMENT_REPOSITORY,
          useValue: {
            list: () => of([] as Attachment[]),
            upload: vi.fn(),
          },
        },
        {
          provide: AuthService,
          useValue: {
            businessId: () => BUSINESS_ID,
            requireUser: () => ({ id: 'u-1', fullName: 'Admin Demo' }),
          },
        },
        {
          provide: PermissionService,
          useValue: { can: (p: FleetPermission) => can[p] ?? true },
        },
        { provide: BreadcrumbService, useValue: { setCurrentLabel: vi.fn() } },
        { provide: FleetDialogService, useValue: { confirm: () => of(true) } },
        { provide: FleetToastService, useValue: { success: vi.fn(), error: vi.fn() } },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: params } },
        },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(OrderDetailPage);
    host = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  }

  const buttonText = (button: HTMLElement) => {
    const clone = button.cloneNode(true) as HTMLElement;
    clone.querySelectorAll('mat-icon').forEach((icon) => icon.remove());
    return clone.textContent?.trim();
  };

  it('muestra varios servicios y el historial persistido', async () => {
    await setup();
    expect(host.textContent).toContain('Orden #000200');
    expect(host.textContent).toContain('Cambio de aceite');
    expect(host.textContent).toContain('Revisión de frenos');
    expect(host.textContent).toContain('Chirrido');
    expect(host.textContent).toContain('Orden creada');
    expect(host.textContent).toContain('Operador Demo');
  });

  it('iniciar trabajo llama changeStatus y no complete', async () => {
    await setup();
    const start = [...host.querySelectorAll('button')].find(
      (b) => buttonText(b) === 'Iniciar trabajo',
    )!;
    start.click();
    fixture.detectChanges();
    expect(changeStatus).toHaveBeenCalledWith(BUSINESS_ID, 'ord-open', 'IN_PROGRESS');
    expect(complete).not.toHaveBeenCalled();
  });

  it('completar pide km, actualiza y llama complete', async () => {
    await setup();
    expect(host.textContent).toContain('Kilometraje');
    expect(host.textContent).toMatch(/12[.,]000 km/);
    expect(host.textContent).toMatch(/Vehículo: 15[.,]000 km/);
    const done = [...host.querySelectorAll('button')].find((b) => buttonText(b) === 'Completar')!;
    done.click();
    fixture.detectChanges();
    expect(update).toHaveBeenCalledWith(BUSINESS_ID, 'ord-open', { mileage: 16000 });
    expect(complete).toHaveBeenCalledWith(BUSINESS_ID, 'ord-open');
  });

  it('sin OrdersWrite no ofrece transiciones', async () => {
    await setup(openOrder, {
      [FleetPermission.OrdersWrite]: false,
      [FleetPermission.OrdersComplete]: false,
    });
    expect(host.textContent).not.toContain('Iniciar trabajo');
    expect(host.textContent).not.toContain('Completar');
  });

  it('una orden completada no ofrece captura de evidencias', async () => {
    await setup({ ...openOrder, status: 'COMPLETED' });
    expect(host.querySelector('#order-evidence-label')).toBeNull();
    expect(host.textContent).not.toContain('Tomar foto');
  });
});
