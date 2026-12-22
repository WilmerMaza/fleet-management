/**
 * Pruebas de la hoja de vida: historial, evidencias por evento e indicadores.
 */
import { Location } from '@angular/common';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { NEVER, of, throwError } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { BreadcrumbService } from '../../core/navigation/breadcrumb.service';
import { PermissionService } from '../../core/permissions/permission.service';
import {
  Attachment,
  Customer,
  MaintenanceSchedule,
  Paginated,
  ServiceOrder,
  Vehicle,
  VehicleLifeHistory,
} from '../../data-access/models';
import {
  ATTACHMENT_REPOSITORY,
  CUSTOMER_REPOSITORY,
  MAINTENANCE_REPOSITORY,
  SERVICE_CATALOG_REPOSITORY,
  SERVICE_ORDER_REPOSITORY,
  VEHICLE_REPOSITORY,
} from '../../data-access/tokens/repositories.tokens';
import { serviceTypeDisplayName } from './constants/vehicle-life.constants';
import { VehicleActionsService } from './services/vehicle-actions.service';
import { VehicleLifePage } from './vehicle-life.page';
import { vehicleLifePreviewState } from './utils/vehicle-life-preview';

const BUSINESS_ID = 'biz-test';

const VEHICLE: Vehicle = {
  id: 'veh-1',
  businessId: BUSINESS_ID,
  customerId: 'cust-1',
  plate: 'ABC123',
  brand: 'Toyota',
  line: 'Corolla',
  year: 2020,
  vin: 'JTDBR32E720000001',
  currentMileage: 85430,
  status: 'ACTIVE',
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

const CUSTOMER: Customer = {
  id: 'cust-1',
  businessId: BUSINESS_ID,
  type: 'PERSON',
  status: 'ACTIVE',
  firstName: 'Juan',
  lastName: 'Pérez',
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

const HISTORY: VehicleLifeHistory = {
  vehicle: VEHICLE,
  items: [
    {
      id: 'ord-1',
      type: 'SERVICE',
      title: 'Orden 000124 — COMPLETED',
      description: 'Cambio de aceite',
      occurredAt: '2026-10-12T16:30:00Z',
      mileage: 84200,
      relatedEntityType: 'SERVICE_ORDER',
      relatedEntityId: 'ord-1',
      registeredAt: '2026-10-12T14:00:00Z',
      actorName: 'Operador Demo',
      operatorName: 'Operador Demo',
      technicianName: 'Carlos Pérez',
    },
    {
      id: 'ml-1',
      type: 'MILEAGE',
      title: 'Kilometraje 85.430 km',
      description: 'Fuente: MANUAL',
      occurredAt: '2026-10-13T00:00:00Z',
      mileage: 85430,
    },
  ],
};

const ORDER_FILE: Attachment = {
  id: 'att-1',
  businessId: BUSINESS_ID,
  entityType: 'SERVICE_ORDER',
  entityId: 'ord-1',
  fileName: 'tablero.svg',
  mimeType: 'image/svg+xml',
  sizeBytes: 100,
  url: '/mock/evidence-board.svg',
  uploadedAt: '2026-10-12T16:28:00Z',
  uploadedBy: 'user-tech',
  uploadedByName: 'Carlos Pérez',
  label: 'Tablero al cierre',
};

const SCHEDULE: MaintenanceSchedule = {
  id: 'ms-1',
  businessId: BUSINESS_ID,
  vehicleId: 'veh-1',
  serviceTypeId: 'st-oil',
  serviceTypeCode: 'CAMBIO_ACEITE',
  ruleType: 'WHICHEVER_FIRST',
  nextDueMileage: 94200,
  nextDueDate: '2026-04-12',
  lastServiceMileage: 84200,
  lastServiceDate: '2026-10-12',
  status: 'SCHEDULED',
  createdAt: '2026-10-12T16:30:00Z',
  updatedAt: '2026-10-12T16:30:00Z',
};

describe('VehicleLifePage', () => {
  let fixture: ComponentFixture<VehicleLifePage>;
  let host: HTMLElement;

  async function setup(options?: {
    historyError?: boolean;
    historyPending?: boolean;
    navigationState?: unknown;
  }): Promise<void> {
    const orders: Paginated<ServiceOrder> = {
      items: [
        {
          id: 'ord-1',
          businessId: BUSINESS_ID,
          orderNumber: '000124',
          customerId: 'cust-1',
          vehicleId: 'veh-1',
          status: 'COMPLETED',
          openedAt: '2026-10-12T14:00:00Z',
          mileage: 84200,
          items: [],
          createdAt: '2026-10-12T14:00:00Z',
          updatedAt: '2026-10-12T16:30:00Z',
        },
      ],
      total: 1,
      page: 1,
      pageSize: 20,
    };

    await TestBed.configureTestingModule({
      imports: [VehicleLifePage],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { businessId: () => BUSINESS_ID } },
        { provide: PermissionService, useValue: { can: () => true } },
        { provide: BreadcrumbService, useValue: { setCurrentLabel: vi.fn() } },
        { provide: VehicleActionsService, useValue: { changeStatus: vi.fn() } },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ id: 'veh-1' }) } },
        },
        {
          provide: VEHICLE_REPOSITORY,
          useValue: {
            getLifeHistory: () =>
              options?.historyPending
                ? NEVER
                : options?.historyError
                  ? throwError(() => new Error('Vehículo no encontrado'))
                  : of(HISTORY),
            listMileageLogs: () => of([]),
          },
        },
        { provide: CUSTOMER_REPOSITORY, useValue: { getById: () => of(CUSTOMER) } },
        { provide: MAINTENANCE_REPOSITORY, useValue: { list: () => of([SCHEDULE]) } },
        { provide: SERVICE_ORDER_REPOSITORY, useValue: { list: () => of(orders) } },
        {
          provide: SERVICE_CATALOG_REPOSITORY,
          useValue: {
            list: () =>
              of([
                {
                  id: 'st-oil',
                  businessId: BUSINESS_ID,
                  code: 'CAMBIO_ACEITE',
                  name: 'Cambio de aceite',
                  category: 'MANTENIMIENTO',
                  status: 'ACTIVE',
                  createdAt: '2026-01-01T00:00:00Z',
                  updatedAt: '2026-01-01T00:00:00Z',
                },
              ]),
          },
        },
        {
          provide: ATTACHMENT_REPOSITORY,
          useValue: {
            list: (_biz: string, type: string) => of(type === 'SERVICE_ORDER' ? [ORDER_FILE] : []),
          },
        },
      ],
    }).compileComponents();

    if (options?.navigationState !== undefined) {
      vi.spyOn(TestBed.inject(Location), 'getState').mockReturnValue(options.navigationState);
    }
    fixture = TestBed.createComponent(VehicleLifePage);
    host = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  it('muestra historial con evidencias en el evento de servicio y no en el de km', async () => {
    await setup();
    expect(host.querySelector('h1')?.textContent).toContain('ABC123');
    expect(host.textContent).toContain('Tablero al cierre');
    expect(host.textContent).toContain('Sin evidencias adjuntas');
    expect(host.textContent).toContain('Cambio de aceite');
    expect(host.textContent).not.toContain('CAMBIO_ACEITE');
    expect(host.textContent).toContain('Juan Pérez');
    expect(host.textContent).toContain('Registró');
    expect(host.textContent).toContain('Operó');
    expect(host.textContent).toContain('Adjuntó Carlos Pérez');
    expect(TestBed.inject(Title).getTitle()).toBe('ABC123 · KONTI');
  });

  it('abre identificación y mantenimientos; deja documentos colapsado', async () => {
    await setup();
    const page = fixture.componentInstance;
    expect(page.identityPanelOpen()).toBe(true);
    expect(page.maintenancePanelOpen()).toBe(true);
    expect(page.documentsPanelOpen()).toBe(false);
    expect(host.querySelector('mat-accordion.life-accordion')).toBeTruthy();
    expect(host.querySelector('#life-maintenance')).toBeTruthy();
  });

  it('resuelve etiquetas de mantenimiento desde el catálogo', () => {
    const catalog = new Map([['CAMBIO_ACEITE', 'Cambio de aceite']]);
    expect(serviceTypeDisplayName('CAMBIO_ACEITE', catalog)).toBe('Cambio de aceite');
    expect(serviceTypeDisplayName('REVISION_FRENOS', new Map())).toBe('Revision frenos');
  });

  it('filtra el historial por tipo', async () => {
    await setup();
    const chips = [...host.querySelectorAll<HTMLButtonElement>('.life-filter')];
    const mileage = chips.find((chip) => chip.textContent?.trim() === 'Kilometraje')!;
    mileage.click();
    fixture.detectChanges();
    expect(host.textContent).toContain('Kilometraje 85.430 km');
    expect(host.textContent).not.toContain('Orden 000124');
  });

  it('pinta el encabezado provisional del listado mientras carga (destino del morph)', async () => {
    await setup({
      historyPending: true,
      navigationState: vehicleLifePreviewState({
        id: 'veh-1',
        brand: 'Renault',
        line: 'Logan',
        plate: 'ABC123',
      }),
    });
    const h1 = host.querySelector<HTMLElement>('h1');
    expect(h1?.textContent).toBe('Renault Logan · ABC123');
    expect(h1?.style.getPropertyValue('view-transition-name')).toBe('vehicle-veh-1');
  });

  it('ignora una vista previa de otro vehículo', async () => {
    await setup({
      historyPending: true,
      navigationState: vehicleLifePreviewState({
        id: 'veh-2',
        brand: 'Renault',
        line: 'Logan',
        plate: 'XYZ999',
      }),
    });
    expect(host.querySelector('h1')).toBeNull();
  });

  it('muestra el estado de página si el vehículo no existe', async () => {
    await setup({ historyError: true });
    expect(host.querySelector('h1')?.textContent).toContain('Vehículo no disponible');
    expect(host.textContent).toContain('Vehículo no encontrado');
  });
});
