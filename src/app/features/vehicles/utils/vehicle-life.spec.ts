/**
 * Asociación de evidencias al historial, próximo mantenimiento e identificación.
 */
import {
  Attachment,
  Customer,
  MaintenanceSchedule,
  Vehicle,
  VehicleLifeHistoryItem,
  VehicleMileageLog,
} from '../../../data-access/models';
import {
  attachmentsForHistoryItem,
  buildVehicleIdentityFields,
  evidenceCount,
  fuelTypeLabel,
  nextOpenSchedule,
  previousMileageFor,
  toLifeEventViews,
  vehicleColorSwatch,
} from './vehicle-life';

const file = (id: string, entityType: Attachment['entityType'], entityId: string): Attachment => ({
  id,
  businessId: 'biz',
  entityType,
  entityId,
  fileName: `${id}.jpg`,
  mimeType: 'image/jpeg',
  sizeBytes: 10,
  url: `/${id}.jpg`,
  uploadedAt: '2026-10-12T00:00:00Z',
});

describe('vehicle-life utils', () => {
  it('asocia evidencias de orden al evento SERVICE y no al de kilometraje', () => {
    const orderFile = file('a1', 'SERVICE_ORDER', 'ord-1');
    const service: VehicleLifeHistoryItem = {
      id: 'ord-1',
      type: 'SERVICE',
      title: 'Orden',
      occurredAt: '2026-10-12T00:00:00Z',
      relatedEntityType: 'SERVICE_ORDER',
      relatedEntityId: 'ord-1',
    };
    const mileage: VehicleLifeHistoryItem = {
      id: 'ml-1',
      type: 'MILEAGE',
      title: 'Km',
      occurredAt: '2026-10-13T00:00:00Z',
    };

    expect(attachmentsForHistoryItem(service, [orderFile])).toEqual([orderFile]);
    expect(attachmentsForHistoryItem(mileage, [orderFile])).toEqual([]);
    expect(evidenceCount(toLifeEventViews([service, mileage], [orderFile], [], false))).toBe(1);
  });

  it('calcula el kilometraje anterior con los logs ordenados', () => {
    const logs: VehicleMileageLog[] = [
      {
        id: 'ml-2',
        businessId: 'biz',
        vehicleId: 'v1',
        mileage: 90000,
        recordedAt: '2026-10-20T00:00:00Z',
        source: 'MANUAL',
      },
      {
        id: 'ml-1',
        businessId: 'biz',
        vehicleId: 'v1',
        mileage: 80000,
        recordedAt: '2026-10-01T00:00:00Z',
        source: 'SERVICE_ORDER',
      },
    ];
    const item: VehicleLifeHistoryItem = {
      id: 'ml-2',
      type: 'MILEAGE',
      title: 'Km',
      occurredAt: '2026-10-20T00:00:00Z',
      mileage: 90000,
    };
    expect(previousMileageFor(item, logs)).toBe(80000);
  });

  it('elige el mantenimiento abierto más urgente', () => {
    const schedules: MaintenanceSchedule[] = [
      {
        id: 'done',
        businessId: 'biz',
        vehicleId: 'v1',
        serviceTypeId: 'st',
        serviceTypeCode: 'X',
        ruleType: 'MILEAGE',
        status: 'DONE',
        createdAt: '',
        updatedAt: '',
      },
      {
        id: 'soon',
        businessId: 'biz',
        vehicleId: 'v1',
        serviceTypeId: 'st',
        serviceTypeCode: 'ACEITE',
        ruleType: 'MILEAGE',
        status: 'SCHEDULED',
        nextDueDate: '2026-04-12',
        createdAt: '',
        updatedAt: '',
      },
    ];
    expect(nextOpenSchedule(schedules)?.id).toBe('soon');
  });

  it('humaniza combustible y arma la ficha de identificación', () => {
    expect(fuelTypeLabel('GASOLINA')).toBe('Gasolina');
    expect(vehicleColorSwatch('Blanco')).toBe('#f5f5f4');
    expect(vehicleColorSwatch('Fucsia')).toBeUndefined();

    const vehicle = {
      id: 'v1',
      businessId: 'biz',
      customerId: 'c1',
      fleetId: null,
      plate: 'ABC123',
      brand: 'Mazda',
      line: '3',
      year: 2011,
      color: 'Blanco',
      fuelType: 'GASOLINA',
      currentMileage: 10,
      status: 'ACTIVE',
      createdAt: '',
      updatedAt: '',
    } as Vehicle;
    const customer = {
      id: 'c1',
      businessId: 'biz',
      type: 'PERSON',
      status: 'ACTIVE',
      firstName: 'Wilmer',
      lastName: 'Maza',
      createdAt: '',
      updatedAt: '',
    } as Customer;

    const fields = buildVehicleIdentityFields(vehicle, customer, { customerHref: true });
    expect(fields.map((f) => f.id)).toEqual(['customer', 'year', 'color', 'fuel']);
    expect(fields[0].href).toContain('/customers/c1');
    expect(fields[0].primary).toBe(true);
    expect(fields.find((f) => f.id === 'fuel')?.value).toBe('Gasolina');
    expect(fields.find((f) => f.id === 'color')?.swatch).toBe('#f5f5f4');
  });
});
