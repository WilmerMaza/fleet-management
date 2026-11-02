/**
 * Asociación de evidencias al historial y próximo mantenimiento.
 */
import {
  Attachment,
  MaintenanceSchedule,
  VehicleLifeHistoryItem,
  VehicleMileageLog,
} from '../../../data-access/models';
import {
  attachmentsForHistoryItem,
  evidenceCount,
  nextOpenSchedule,
  previousMileageFor,
  toLifeEventViews,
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
});
