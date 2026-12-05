/**
 * Pruebas de escritura de vehículos: el alta fija flota nula y estado activo.
 */
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { Vehicle } from '../../../data-access/models';
import { VEHICLE_REPOSITORY } from '../../../data-access/tokens/repositories.tokens';
import { FleetDialogService } from '../../../shared/dialogs/fleet-dialog.service';
import { FleetToastService } from '../../../shared/toast/fleet-toast.service';
import { VehicleActionsService } from './vehicle-actions.service';

const BUSINESS_ID = 'biz-test';

describe('VehicleActionsService', () => {
  it('create envía fleetId null y status ACTIVE', () => {
    const create = vi.fn(() =>
      of({
        id: 'v-1',
        businessId: BUSINESS_ID,
        customerId: 'cust-1',
        fleetId: null,
        plate: 'XYZ987',
        brand: 'Renault',
        line: 'Logan',
        year: 2020,
        currentMileage: 0,
        status: 'ACTIVE',
      } as Vehicle),
    );

    TestBed.configureTestingModule({
      providers: [
        VehicleActionsService,
        { provide: VEHICLE_REPOSITORY, useValue: { create, update: vi.fn() } },
        { provide: AuthService, useValue: { businessId: () => BUSINESS_ID } },
        { provide: FleetDialogService, useValue: { confirm: vi.fn() } },
        { provide: FleetToastService, useValue: { success: vi.fn(), error: vi.fn() } },
      ],
    });

    TestBed.inject(VehicleActionsService)
      .save(null, {
        changed: true,
        fields: {
          customerId: 'cust-1',
          plate: 'XYZ987',
          brand: 'Renault',
          line: 'Logan',
          year: 2020,
          fuelType: 'GASOLINA',
          currentMileage: 0,
        },
      })
      .subscribe();

    expect(create).toHaveBeenCalledWith(
      BUSINESS_ID,
      expect.objectContaining({
        customerId: 'cust-1',
        fleetId: null,
        plate: 'XYZ987',
        status: 'ACTIVE',
      }),
    );
  });

  it('changeStatus pide confirmación warning al inactivar', () => {
    const confirm = vi.fn(() => of(false));
    const update = vi.fn();

    TestBed.configureTestingModule({
      providers: [
        VehicleActionsService,
        { provide: VEHICLE_REPOSITORY, useValue: { create: vi.fn(), update } },
        { provide: AuthService, useValue: { businessId: () => BUSINESS_ID } },
        { provide: FleetDialogService, useValue: { confirm } },
        { provide: FleetToastService, useValue: { success: vi.fn(), error: vi.fn() } },
      ],
    });

    const vehicle = {
      id: 'v-1',
      businessId: BUSINESS_ID,
      customerId: 'cust-1',
      plate: 'ABC123',
      brand: 'Toyota',
      line: 'Corolla',
      year: 2020,
      currentMileage: 1000,
      status: 'ACTIVE',
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-01T00:00:00Z',
    } as Vehicle;

    let outcome: string | undefined;
    TestBed.inject(VehicleActionsService)
      .changeStatus(vehicle)
      .subscribe((result) => {
        outcome = result.outcome;
      });

    expect(confirm).toHaveBeenCalledWith(
      expect.objectContaining({
        title: '¿Inactivar vehículo?',
        tone: 'warning',
      }),
    );
    expect(update).not.toHaveBeenCalled();
    expect(outcome).toBe('cancelled');
  });
});
