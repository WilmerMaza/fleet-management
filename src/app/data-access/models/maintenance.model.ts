import { Auditable } from './common.model';

export type MaintenanceRuleType = 'MILEAGE' | 'TIME' | 'WHICHEVER_FIRST' | 'CUSTOM';
export type MaintenanceScheduleStatus = 'SCHEDULED' | 'UPCOMING' | 'OVERDUE' | 'DONE' | 'CANCELLED';

export interface MaintenanceSchedule extends Auditable {
  id: string;
  businessId: string;
  vehicleId: string;
  serviceTypeId: string;
  serviceTypeCode: string;
  ruleType: MaintenanceRuleType;
  everyKm?: number | null;
  everyMonths?: number | null;
  nextDueMileage?: number | null;
  nextDueDate?: string | null;
  lastServiceMileage?: number | null;
  lastServiceDate?: string | null;
  status: MaintenanceScheduleStatus;
  sourceOrderId?: string;
}
