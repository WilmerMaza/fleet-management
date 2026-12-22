/**
 * Pruebas de la consulta de cliente (AU-T1).
 *
 * Cubren la carga de la ficha, el 404, el reintento, el vacío de vehículos,
 * la inactivación en sitio y el título de documento / breadcrumb de no
 * encontrado. Los repositorios y las acciones se sustituyen por stubs.
 *
 * Relacionados: customer-detail.page.ts, CUSTOMERS_CRUD_AUDIT.md.
 */
import { Location } from '@angular/common';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { NEVER, Observable, of, throwError } from 'rxjs';
import { entityPreviewState } from '../../shared/motion/fleet-entity-preview';
import { AuthService } from '../../core/auth/auth.service';
import { BreadcrumbService } from '../../core/navigation/breadcrumb.service';
import { PermissionService } from '../../core/permissions/permission.service';
import { Customer, Paginated, Vehicle } from '../../data-access/models';
import {
  CUSTOMER_REPOSITORY,
  VEHICLE_REPOSITORY,
} from '../../data-access/tokens/repositories.tokens';
import { CUSTOMER_LOAD_RETRY_LABEL } from './constants/customer-form.constants';
import { CustomerDetailPage } from './customer-detail.page';
import { CustomerActionsService } from './services/customer-actions.service';

const BUSINESS_ID = 'biz-test';

const PERSON: Customer = {
  id: 'cust-1',
  businessId: BUSINESS_ID,
  type: 'PERSON',
  status: 'ACTIVE',
  firstName: 'Juan',
  lastName: 'Pérez',
  documentType: 'CC',
  documentNumber: '123',
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

const VEHICLE: Vehicle = {
  id: 'veh-1',
  businessId: BUSINESS_ID,
  customerId: 'cust-1',
  plate: 'XYZ456',
  brand: 'Chevrolet',
  line: 'N300',
  year: 2020,
  currentMileage: 85430,
  status: 'ACTIVE',
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

function emptyVehicles(): Paginated<Vehicle> {
  return { items: [], total: 0, page: 1, pageSize: 20 };
}

describe('CustomerDetailPage', () => {
  let fixture: ComponentFixture<CustomerDetailPage>;
  let host: HTMLElement;
  let getById: ReturnType<typeof vi.fn>;
  let listVehicles: ReturnType<typeof vi.fn>;
  let changeStatus: ReturnType<typeof vi.fn>;
  let breadcrumbs: { setCurrentLabel: ReturnType<typeof vi.fn> };

  async function createPage(options?: {
    customer?: Observable<Customer>;
    vehicles?: Paginated<Vehicle>;
    canWrite?: boolean;
    id?: string;
    navigationState?: unknown;
  }): Promise<void> {
    getById = vi.fn(() => options?.customer ?? of(PERSON));
    listVehicles = vi.fn(() => of(options?.vehicles ?? emptyVehicles()));
    changeStatus = vi.fn();
    breadcrumbs = { setCurrentLabel: vi.fn() };

    await TestBed.configureTestingModule({
      imports: [CustomerDetailPage],
      providers: [
        provideRouter([]),
        Title,
        { provide: CUSTOMER_REPOSITORY, useValue: { getById } },
        { provide: VEHICLE_REPOSITORY, useValue: { list: listVehicles } },
        { provide: AuthService, useValue: { businessId: () => BUSINESS_ID } },
        { provide: PermissionService, useValue: { can: () => options?.canWrite !== false } },
        { provide: CustomerActionsService, useValue: { changeStatus } },
        { provide: BreadcrumbService, useValue: breadcrumbs },
        {
          provide: ActivatedRoute,
          useValue: {
            paramMap: of(convertToParamMap({ id: options?.id ?? 'cust-1' })),
            snapshot: { paramMap: convertToParamMap({ id: options?.id ?? 'cust-1' }) },
          },
        },
      ],
    }).compileComponents();

    if (options?.navigationState !== undefined) {
      vi.spyOn(TestBed.inject(Location), 'getState').mockReturnValue(options.navigationState);
    }
    fixture = TestBed.createComponent(CustomerDetailPage);
    host = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  const buttonText = (button: HTMLElement) => {
    const clone = button.cloneNode(true) as HTMLElement;
    clone.querySelectorAll('mat-icon').forEach((icon) => icon.remove());
    return clone.textContent?.trim();
  };
  const buttonByText = (text: string) =>
    [...host.querySelectorAll<HTMLButtonElement>('button')].find((b) => buttonText(b) === text);

  it('carga la ficha con nombre, documento y título de documento', async () => {
    await createPage();

    expect(host.querySelector('h1')!.textContent).toContain('Juan Pérez');
    expect(host.textContent).toContain('CC 123');
    expect(TestBed.inject(Title).getTitle()).toBe('Juan Pérez · KONTI');
    expect(breadcrumbs.setCurrentLabel).toHaveBeenCalledWith('Juan Pérez');
    expect(listVehicles).toHaveBeenCalledWith(BUSINESS_ID, { customerId: 'cust-1', page: 1 });
  });

  it('pinta el encabezado provisional del listado mientras carga (destino del morph)', async () => {
    await createPage({
      customer: NEVER,
      navigationState: entityPreviewState('customer', 'cust-1', 'Juan Pérez'),
    });

    const h1 = host.querySelector<HTMLElement>('h1');
    expect(h1?.textContent).toContain('Juan Pérez');
    expect(h1?.style.getPropertyValue('view-transition-name')).toBe('customer-cust-1');
  });

  it('ignora una vista previa de otro cliente', async () => {
    await createPage({
      customer: NEVER,
      navigationState: entityPreviewState('customer', 'cust-2', 'Otra persona'),
    });

    expect(host.textContent).not.toContain('Otra persona');
  });

  it('el encabezado final conserva el nombre de transición', async () => {
    await createPage();

    const h1 = host.querySelector<HTMLElement>('h1');
    expect(h1?.style.getPropertyValue('view-transition-name')).toBe('customer-cust-1');
  });

  it('cliente inexistente: H1, Volver primario, copy de reintento y breadcrumb', async () => {
    await createPage({ customer: throwError(() => new Error('Cliente no encontrado')) });

    expect(host.querySelector('h1')!.textContent).toContain('Cliente no disponible');
    expect(host.textContent).toContain('Volver a clientes');
    expect(host.textContent).toContain(CUSTOMER_LOAD_RETRY_LABEL);
    expect(host.textContent).toContain('Cliente no encontrado');
    expect(TestBed.inject(Title).getTitle()).toBe('Cliente no encontrado · KONTI');
    expect(breadcrumbs.setCurrentLabel).toHaveBeenCalledWith('No encontrado');
  });

  it('error de carga: Reintentar vuelve a pedir el cliente', async () => {
    let fail = true;
    await createPage({
      customer: new Observable((subscriber) => {
        if (fail) {
          subscriber.error(new Error('Servicio no disponible'));
        } else {
          subscriber.next(PERSON);
          subscriber.complete();
        }
      }),
    });

    fail = false;
    buttonByText(CUSTOMER_LOAD_RETRY_LABEL)!.click();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(getById).toHaveBeenCalledTimes(2);
    expect(host.querySelector('h1')!.textContent).toContain('Juan Pérez');
  });

  it('detalle sin vehículos muestra el vacío de la spec', async () => {
    await createPage();

    expect(host.textContent).toContain('Sin vehículos');
    expect(host.textContent).toContain('Este cliente no tiene vehículos registrados.');
    expect(host.querySelector('fleet-table')).toBeNull();
  });

  it('con VehiclesWrite muestra CTA Agregar vehículo hacia el alta con customerId', async () => {
    await createPage();

    const cta = [...host.querySelectorAll<HTMLAnchorElement>('a')].find((a) =>
      a.textContent?.includes('Agregar vehículo'),
    );
    expect(cta).toBeDefined();
    expect(cta!.getAttribute('href')).toContain('/app/vehicles/new');
    expect(cta!.getAttribute('href')).toContain('customerId=cust-1');
  });

  it('con vehículos pinta la placa', async () => {
    await createPage({
      vehicles: { items: [VEHICLE], total: 1, page: 1, pageSize: 20 },
    });

    expect(host.textContent).toContain('XYZ456');
    expect(host.textContent).toContain('1 vehículo');
  });

  it('inactivar actualiza el estado en la ficha', async () => {
    await createPage();
    changeStatus.mockReturnValue(
      of({ outcome: 'updated', customer: { ...PERSON, status: 'INACTIVE' } }),
    );

    buttonByText('Inactivar')!.click();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(changeStatus).toHaveBeenCalledWith(PERSON);
    expect(host.textContent).toContain('Inactivo');
    expect(buttonByText('Activar')).toBeDefined();
  });
});
