/**
 * Pruebas del listado de mantenimientos (MAINTENANCE_SPEC.md).
 *
 * No hay alta. La placa enlaza a la hoja de vida y «Hoja de vida» es un botón.
 */
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { MaintenanceSchedule, Paginated, Vehicle } from '../../data-access/models';
import {
  MAINTENANCE_REPOSITORY,
  SERVICE_CATALOG_REPOSITORY,
  VEHICLE_REPOSITORY,
} from '../../data-access/tokens/repositories.tokens';
import { MaintenancePage } from './maintenance.page';

const BUSINESS_ID = 'biz-test';

function schedule(index: number): MaintenanceSchedule {
  return {
    id: `m-${index}`,
    businessId: BUSINESS_ID,
    vehicleId: `v-${index}`,
    serviceTypeId: 'st-1',
    serviceTypeCode: 'CAMBIO_ACEITE',
    ruleType: 'WHICHEVER_FIRST',
    nextDueMileage: 20000,
    nextDueDate: '2026-06-15',
    status: index === 1 ? 'OVERDUE' : 'SCHEDULED',
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
  };
}

function vehicle(index: number): Vehicle {
  return {
    id: `v-${index}`,
    businessId: BUSINESS_ID,
    customerId: 'c-1',
    plate: `PLT${index}`,
    brand: 'Kia',
    line: 'Rio',
    currentMileage: 1000,
    status: 'ACTIVE',
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
  };
}

describe('MaintenancePage', () => {
  let fixture: ComponentFixture<MaintenancePage>;
  let host: HTMLElement;

  async function setup(count = 1): Promise<void> {
    const vehicles: Paginated<Vehicle> = {
      items: Array.from({ length: count }, (_, i) => vehicle(i + 1)),
      total: count,
      page: 1,
      pageSize: 20,
    };
    await TestBed.configureTestingModule({
      imports: [MaintenancePage],
      providers: [
        provideRouter([]),
        {
          provide: MAINTENANCE_REPOSITORY,
          useValue: {
            evaluate: () => of(Array.from({ length: count }, (_, i) => schedule(i + 1))),
          },
        },
        { provide: VEHICLE_REPOSITORY, useValue: { list: () => of(vehicles) } },
        {
          provide: SERVICE_CATALOG_REPOSITORY,
          useValue: {
            list: () => of([{ id: 'st-1', code: 'CAMBIO_ACEITE', name: 'Cambio de aceite' }]),
          },
        },
        { provide: AuthService, useValue: { businessId: () => BUSINESS_ID } },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(MaintenancePage);
    host = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  }

  const buttonText = (button: HTMLElement) => {
    const clone = button.cloneNode(true) as HTMLElement;
    clone.querySelectorAll('mat-icon').forEach((icon) => icon.remove());
    return clone.textContent?.trim();
  };

  it('no hay CTA y el resumen usa el singular', async () => {
    await setup(1);
    expect(host.querySelector('fleet-page-header button, fleet-page-header a')).toBeNull();
    expect(host.querySelector('.filter-summary')?.textContent?.trim()).toBe('1 mantenimiento');
    expect(host.querySelector('.create-card')).toBeNull();
  });

  it('la placa enlaza a la hoja y la fila no es un botón', async () => {
    await setup();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const link = host.querySelector<HTMLAnchorElement>('a.cell-link')!;
    expect(link.getAttribute('href')).toBe('/app/vehicles/v-1');
    expect(link.textContent?.trim()).toBe('PLT1');
    const row = host.querySelector('tr.mat-mdc-row')!;
    expect(row.getAttribute('role')).not.toBe('button');
    expect(row.hasAttribute('tabindex')).toBe(false);
    expect([...host.querySelectorAll('button')].some((b) => buttonText(b) === 'Hoja de vida')).toBe(
      true,
    );
    expect(host.querySelector('mat-menu')).toBeNull();
    expect(host.querySelector('.fleet-chip')?.className).toContain('tone-danger');
    expect(host.textContent).toContain('Cambio de aceite');
    expect(host.textContent).not.toContain('CAMBIO_ACEITE');
    row.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(navigate).toHaveBeenCalledWith(['/app/vehicles', 'v-1'], {
      state: { vehiclePreview: { id: 'v-1', title: 'Kia Rio · PLT1' } },
    });
  });

  it('más de 10 filas ocultan el tamaño de página', async () => {
    await setup(11);
    expect(host.querySelector('.filter-summary')?.textContent?.trim()).toBe('11 mantenimientos');
    expect(host.querySelector('.mat-mdc-paginator-page-size')).toBeNull();
  });
});
