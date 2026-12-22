/**
 * Pruebas del listado de vehículos (VEHICLES_SPEC.md).
 *
 * Cubren el CTA a la página de alta, el resumen, el enlace de la placa, el
 * menú de fila (consulta / edición / inactivar) y la recarga con la tabla
 * montada. El formulario vive en `vehicle-form.page.spec.ts`.
 */
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of, Subject } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { APP_ROUTES, vehicleEditPath, vehicleLifePath } from '../../core/navigation/routes';
import { PermissionService } from '../../core/permissions/permission.service';
import { Customer, Paginated, Vehicle } from '../../data-access/models';
import {
  CUSTOMER_REPOSITORY,
  VEHICLE_REPOSITORY,
} from '../../data-access/tokens/repositories.tokens';
import { VehicleActionsService } from './services/vehicle-actions.service';
import { VehiclesPage } from './vehicles.page';
import { vehicleLifePreviewState } from './utils/vehicle-life-preview';

const BUSINESS_ID = 'biz-test';

function vehicle(index: number, status: Vehicle['status'] = 'ACTIVE'): Vehicle {
  return {
    id: `v-${index}`,
    businessId: BUSINESS_ID,
    customerId: 'cust-1',
    fleetId: null,
    plate: `ABC${index}`,
    brand: 'Mazda',
    line: '3',
    year: 2020,
    currentMileage: 1500,
    status,
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
  };
}

const CUSTOMER: Customer = {
  id: 'cust-1',
  businessId: BUSINESS_ID,
  type: 'PERSON',
  status: 'ACTIVE',
  firstName: 'Ana',
  lastName: 'Ríos',
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

describe('VehiclesPage', () => {
  let fixture: ComponentFixture<VehiclesPage>;
  let host: HTMLElement;
  const listResponses: Subject<Paginated<Vehicle>>[] = [];

  async function setup(canWrite = true, count = 1): Promise<void> {
    listResponses.length = 0;
    await TestBed.configureTestingModule({
      imports: [VehiclesPage],
      providers: [
        provideRouter([]),
        {
          provide: VEHICLE_REPOSITORY,
          useValue: {
            list: () => {
              const subject = new Subject<Paginated<Vehicle>>();
              listResponses.push(subject);
              return subject;
            },
          },
        },
        {
          provide: CUSTOMER_REPOSITORY,
          useValue: { list: () => of({ items: [CUSTOMER], total: 1, page: 1, pageSize: 20 }) },
        },
        { provide: AuthService, useValue: { businessId: () => BUSINESS_ID } },
        { provide: PermissionService, useValue: { can: () => canWrite } },
        {
          provide: VehicleActionsService,
          useValue: { changeStatus: vi.fn(() => of({ outcome: 'cancelled' })) },
        },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(VehiclesPage);
    host = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
    emitList(Array.from({ length: count }, (_, i) => vehicle(i + 1)));
  }

  function emitList(items: Vehicle[]): void {
    listResponses.at(-1)!.next({ items, total: items.length, page: 1, pageSize: 20 });
    fixture.detectChanges();
  }

  it('muestra el resumen, el CTA como enlace y oculta el tamaño de página', async () => {
    await setup(true, 11);
    expect(host.querySelector('.filter-summary')?.textContent?.trim()).toBe('11 vehículos');
    const cta = host.querySelector<HTMLAnchorElement>('a[mat-flat-button]')!;
    expect(cta.getAttribute('href')).toBe(APP_ROUTES.vehiclesNew);
    expect(cta.textContent).toContain('Nuevo vehículo');
    expect(cta.querySelector('mat-icon')?.textContent?.trim()).toBe('add');
    expect(host.querySelector('mat-paginator')).not.toBeNull();
    expect(host.querySelector('.mat-mdc-paginator-page-size')).toBeNull();
    expect(host.querySelector('.create-card')).toBeNull();
  });

  it('sin permiso no hay CTA', async () => {
    await setup(false);
    expect(host.querySelector('a[mat-flat-button]')).toBeNull();
    expect(host.querySelector('.filter-summary')?.textContent?.trim()).toBe('1 vehículo');
    expect(host.querySelector('[aria-haspopup="menu"]')).toBeNull();
  });

  it('la placa enlaza a la hoja y con escritura hay menú de fila', async () => {
    await setup();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    const link = host.querySelector<HTMLAnchorElement>('a.cell-link')!;
    expect(link.getAttribute('href')).toBe(vehicleLifePath('v-1'));
    expect(link.textContent?.trim()).toBe('ABC1');
    const row = host.querySelector('tr.mat-mdc-row')!;
    expect(row.getAttribute('role')).not.toBe('button');
    expect(row.hasAttribute('tabindex')).toBe(false);
    const trigger = host.querySelector<HTMLButtonElement>('[aria-haspopup="menu"]')!;
    expect(trigger.getAttribute('aria-label')).toBe('Acciones de ABC1');
    row.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(navigate).toHaveBeenCalledWith(vehicleLifePath('v-1'), {
      state: vehicleLifePreviewState(vehicle(1)),
    });
  });

  it('el enlace de la placa envía la vista previa del título (destino del morph)', async () => {
    await setup();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    host
      .querySelector<HTMLAnchorElement>('a.cell-link')!
      .dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 }));
    expect(navigate).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        state: { vehiclePreview: { id: 'v-1', title: 'Mazda 3 · ABC1' } },
      }),
    );
  });

  it('Editar en el menú navega a la página de edición', async () => {
    await setup();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    fixture.componentInstance.onAction({
      action: { id: 'edit', label: 'Editar' },
      row: vehicle(1),
    });
    expect(navigate).toHaveBeenCalledWith(vehicleEditPath('v-1'));
  });

  it('recarga con datos visibles deja la tabla y marca aria-busy', async () => {
    await setup();
    const results = host.querySelector('.list-results')!;
    expect(results.getAttribute('aria-busy')).toBe('false');
    expect(host.querySelector('fleet-skeleton')).toBeNull();

    const search = host.querySelector<HTMLInputElement>('input.filter-input')!;
    search.value = 'abc';
    search.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(results.getAttribute('aria-busy')).toBe('true');
    expect(host.querySelector('mat-progress-bar')).not.toBeNull();
    expect(host.querySelector('fleet-skeleton')).toBeNull();
    expect(host.querySelector('tr.mat-mdc-row')).not.toBeNull();
    emitList([]);
    expect(results.getAttribute('aria-busy')).toBe('false');
  });
});
