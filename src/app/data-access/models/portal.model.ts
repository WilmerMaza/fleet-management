/**
 * Modelos del portal cliente (contrato 13: placa + documento).
 */
import { BusinessBranding } from './branding.model';

export interface PortalSessionVehicleSummary {
  id: string;
  businessId: string;
  businessName: string;
  plate: string;
  brand: string;
  line: string;
}

export interface PortalMatchOption {
  businessId: string;
  businessName: string;
  vehicleId: string;
  plate: string;
  brand: string;
  line: string;
}

export interface PortalSession {
  accessToken: string;
  expiresIn: number;
  vehicle: PortalSessionVehicleSummary;
  /** Marca del taller (contrato 27). Opcional: sesiones guardadas antes del cambio. */
  branding?: BusinessBranding | null;
}

export type PortalSessionResponse = PortalSession | { matches: PortalMatchOption[] };

export function isPortalSession(value: PortalSessionResponse): value is PortalSession {
  return 'accessToken' in value && typeof value.accessToken === 'string';
}

export interface PortalMileageSummary {
  mileage: number;
  recordedAt: string | null;
  source: string;
  sourceLabel: string;
  relatedOrderNumber: string | null;
  relatedServiceName: string | null;
}

export interface PortalVehicleView {
  id: string;
  businessId: string;
  businessName: string;
  plate: string;
  brand: string;
  line: string;
  model?: string;
  year?: number;
  customerDisplayName: string;
  customerType: 'PERSON' | 'COMPANY';
  lastMileage: PortalMileageSummary | null;
}

export interface PortalServiceItem {
  serviceTypeCode: string;
  serviceTypeName: string;
}

export interface PortalCompletedService {
  id: string;
  orderNumber: string;
  closedAt: string;
  mileage: number;
  status: 'COMPLETED';
  businessName: string;
  primaryServiceName: string;
  items: PortalServiceItem[];
}

export interface PortalProductSnapshot {
  productName: string;
  sku: string | null;
  quantity: number;
  unit: string;
}

export interface PortalServiceDetail extends PortalCompletedService {
  plate: string;
  products: PortalProductSnapshot[];
  observations: string | null;
  evidencesAvailable: boolean;
  evidences: unknown[];
}

export interface PortalMileageRow {
  id: string;
  mileage: number;
  recordedAt: string;
  source: string;
  sourceLabel: string;
  businessName: string;
  relatedOrderId: string | null;
  relatedOrderNumber: string | null;
  relatedServiceName: string | null;
}

export interface PortalMaintenanceRow {
  id: string;
  serviceTypeCode: string;
  serviceTypeName: string;
  status: string;
  nextDueMileage: number | null;
  nextDueDate: string | null;
  everyKm: number | null;
  everyMonths: number | null;
}

export interface PortalDocumentsResponse {
  available: boolean;
  data: unknown[];
}
