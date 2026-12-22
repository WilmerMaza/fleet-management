/**
 * Consulta de flota: resumen, varios vehículos, asignación y contexto.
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
import { Fleet, FleetSummary, Paginated, Vehicle } from '../../data-access/models';
import { FLEET_REPOSITORY, VEHICLE_REPOSITORY } from '../../data-access/tokens/repositories.tokens';
import { FleetDetailPage } from './fleet-detail.page';
import { FleetActionsService } from './services/fleet-actions.service';

const BUSINESS_ID = 'biz-test';

const FLEET: Fleet = {
  id: 'fleet-1',
  businessId: BUSINESS_ID,
  customerId: 'co-1',
  name: 'Flota Cartagena',
  status: 'ACTIVE',
  customerName: 'ABC Flotas',
  vehicleCount: 2,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

const SUMMARY: FleetSummary = {
  fleet: FLEET,
  vehicleCount: 2,
  onTrack: 1,
  upcoming: 0,
  overdue: 1,
  vehicles: [
    { id: 'veh-1', plate: 'XYZ456', brand: 'Chevrolet', line: 'N300', status: 'ACTIVE' },
    { id: 'veh-2', plate: 'KLM789', brand: 'Chevrolet', line: 'NPR', status: 'ACTIVE' },
  ],
};

function vehicle(id: string, plate: string, extras: Partial<Vehicle> = {}): Vehicle {
  return {
    id,
    businessId: BUSINESS_ID,
    customerId: 'co-1',
    fleetId: 'fleet-1',
    plate,
    brand: 'Chevrolet',
    line: 'N300',
    currentMileage: 10,
    status: 'ACTIVE',
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
    ...extras,
  };
}

describe('FleetDetailPage', () => {
  let fixture: ComponentFixture<FleetDetailPage>;
  let host: HTMLElement;
  let getSummary: ReturnType<typeof vi.fn>;
  let listVehicles: ReturnType<typeof vi.fn>;
  let assign: ReturnType<typeof vi.fn>;
  let unassign: ReturnType<typeof vi.fn>;
  let changeStatus: ReturnType<typeof vi.fn>;

  async function createPage(options?: {
    summary?: FleetSummary;
    assigned?: Paginated<Vehicle>;
    eligible?: Paginated<Vehicle>;
    canWrite?: boolean;
    canViewVehicles?: boolean;
    failSummary?: boolean;
    failAssign?: boolean;
    pendingSummary?: boolean;
    navigationState?: unknown;
  }): Promise<void> {
    getSummary = vi.fn(() =>
      options?.pendingSummary
        ? NEVER
        : options?.failSummary
          ? throwError(() => new Error('Flota no encontrada'))
          : of(options?.summary ?? SUMMARY),
    );
    listVehicles = vi.fn((_b: string, query: { fleetId?: string; customerId?: string }) => {
      if (query.fleetId) {
        return of(
          options?.assigned ?? {
            items: [vehicle('veh-1', 'XYZ456'), vehicle('veh-2', 'KLM789')],
            total: 2,
            page: 1,
            pageSize: 25,
          },
        );
      }
      return of(
        options?.eligible ?? {
          items: [vehicle('veh-1', 'XYZ456'), vehicle('veh-9', 'RST654', { fleetId: null })],
          total: 2,
          page: 1,
          pageSize: 100,
        },
      );
    });
    assign = vi.fn(() => of(!options?.failAssign));
    unassign = vi.fn(() => of(true));
    changeStatus = vi.fn();

    await TestBed.configureTestingModule({
      imports: [FleetDetailPage],
      providers: [
        provideRouter([]),
        Title,
        { provide: FLEET_REPOSITORY, useValue: { getSummary } },
        { provide: VEHICLE_REPOSITORY, useValue: { list: listVehicles } },
        { provide: AuthService, useValue: { businessId: () => BUSINESS_ID } },
        {
          provide: PermissionService,
          useValue: {
            can: (key: string) => {
              if (key === 'fleets.write') {
                return options?.canWrite !== false;
              }
              if (key === 'nav.vehicles') {
                return options?.canViewVehicles !== false;
              }
              return true;
            },
          },
        },
        { provide: FleetActionsService, useValue: { assign, unassign, changeStatus } },
        { provide: BreadcrumbService, useValue: { setCurrentLabel: vi.fn() } },
        {
          provide: ActivatedRoute,
          useValue: {
            paramMap: of(convertToParamMap({ id: 'fleet-1' })),
            snapshot: { paramMap: convertToParamMap({ id: 'fleet-1' }) },
          },
        },
      ],
    }).compileComponents();

    if (options?.navigationState !== undefined) {
      vi.spyOn(TestBed.inject(Location), 'getState').mockReturnValue(options.navigationState);
    }
    fixture = TestBed.createComponent(FleetDetailPage);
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

  it('muestra nombre, cliente e indicadores de vehículos', async () => {
    await createPage();
    expect(host.textContent).toContain('Flota Cartagena');
    expect(host.textContent).toContain('ABC Flotas');
    expect(host.textContent).toContain('Asignados');
    expect(host.textContent).toContain('programaciones de mantenimiento');
    expect(host.querySelectorAll('tr.mat-mdc-row').length).toBe(2);
    expect(host.textContent).toContain('XYZ456');
    expect(host.textContent).toContain('KLM789');
  });

  it('pinta el encabezado provisional del listado mientras carga (destino del morph)', async () => {
    await createPage({
      pendingSummary: true,
      navigationState: entityPreviewState('fleet', 'fleet-1', 'Flota Cartagena'),
    });
    const h1 = host.querySelector<HTMLElement>('h1');
    expect(h1?.textContent).toContain('Flota Cartagena');
    expect(h1?.style.getPropertyValue('view-transition-name')).toBe('fleet-fleet-1');
  });

  it('ignora una vista previa de otra flota', async () => {
    await createPage({
      pendingSummary: true,
      navigationState: entityPreviewState('fleet', 'fleet-2', 'Flota Ajena'),
    });
    expect(host.textContent).not.toContain('Flota Ajena');
  });

  it('el encabezado final conserva el nombre de transición', async () => {
    await createPage();
    const h1 = host.querySelector<HTMLElement>('h1');
    expect(h1?.style.getPropertyValue('view-transition-name')).toBe('fleet-fleet-1');
  });

  it('flota sin vehículos muestra vacío y no tabla', async () => {
    await createPage({
      summary: { ...SUMMARY, vehicleCount: 0, onTrack: 0, overdue: 0, vehicles: [] },
      assigned: { items: [], total: 0, page: 1, pageSize: 25 },
    });
    expect(host.textContent).toContain('Sin vehículos');
    expect(host.querySelector('table')).toBeNull();
  });

  it('asignación exitosa refresca conteos y limpia el selector', async () => {
    await createPage({
      eligible: {
        items: [
          vehicle('veh-1', 'XYZ456'),
          vehicle('veh-8', 'OTR111', { fleetId: 'fleet-other' }),
          vehicle('veh-9', 'RST654', { fleetId: null }),
        ],
        total: 3,
        page: 1,
        pageSize: 100,
      },
    });
    const page = fixture.componentInstance;
    expect(host.querySelector('fleet-search-select')).not.toBeNull();
    expect(page.assignSelectOptions().some((o) => o.label.includes('RST654'))).toBe(true);
    expect(page.assignSelectOptions().some((o) => o.label.includes('XYZ456'))).toBe(false);
    expect(page.assignSelectOptions().some((o) => o.label.includes('OTR111'))).toBe(false);
    expect(page.assignSelectOptions().some((o) => o.label.includes('otra flota'))).toBe(false);
    page.assignForm.controls.vehicleId.setValue('veh-9');
    fixture.detectChanges();
    buttonByText('Asignar')!.click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(assign).toHaveBeenCalledWith('fleet-1', 'veh-9');
    expect(getSummary).toHaveBeenCalledTimes(2);
    expect(page.assignForm.controls.vehicleId.value).toBe('');
  });

  it('asignación fallida conserva la selección', async () => {
    await createPage({ failAssign: true });
    const page = fixture.componentInstance;
    page.assignForm.controls.vehicleId.setValue('veh-9');
    fixture.detectChanges();
    buttonByText('Asignar')!.click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(page.assignForm.controls.vehicleId.value).toBe('veh-9');
  });

  it('no envía dos asignaciones a la vez', async () => {
    await createPage();
    const page = fixture.componentInstance;
    assign.mockReturnValue(new Observable(() => undefined));
    page.assignForm.controls.vehicleId.setValue('veh-9');
    fixture.detectChanges();
    buttonByText('Asignar')!.click();
    fixture.detectChanges();
    buttonByText('Asignando…')?.click();
    expect(assign).toHaveBeenCalledTimes(1);
  });

  it('sin vehículos elegibles explica el vacío', async () => {
    await createPage({
      eligible: { items: [vehicle('veh-1', 'XYZ456')], total: 1, page: 1, pageSize: 100 },
    });
    expect(host.textContent).toContain('No hay vehículos activos de este cliente');
    expect(buttonByText('Asignar')?.disabled).toBe(true);
  });

  it('sin escritura no hay asignar ni quitar', async () => {
    await createPage({ canWrite: false });
    expect(host.querySelector('fleet-search-select')).toBeNull();
    expect(buttonByText('Quitar de la flota')).toBeUndefined();
    expect(buttonByText('Editar')).toBeUndefined();
  });

  it('error de consulta muestra reintento', async () => {
    await createPage({ failSummary: true });
    expect(host.textContent).toContain('Flota no encontrada');
    expect(host.textContent).toContain('Volver a flotas');
  });

  it('el listado de asignados pide fleetId, no todo el parque', async () => {
    await createPage();
    expect(listVehicles.mock.calls.some((call) => call[1]?.fleetId === 'fleet-1')).toBe(true);
  });
});
