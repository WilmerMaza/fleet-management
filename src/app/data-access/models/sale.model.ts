/**
 * Venta directa. No es una orden de servicio ni una factura.
 *
 * La orden descuenta al cerrar el taller. La venta descuenta al confirmarse.
 * El documento tributario, cuando exista, leerá esta fotografía y no al revés.
 */
import { AuditLog } from './audit.model';
import { Auditable } from './common.model';
import { InventoryMovement } from './inventory.model';

export type SaleStatus = 'DRAFT' | 'CONFIRMED' | 'CANCELLED';
export type SalePaymentStatus = 'PENDING' | 'PARTIAL' | 'PAID';
export type SaleBillingStatus = 'NOT_REQUESTED';
export type SaleCustomerKind = 'REGISTERED' | 'FINAL_CONSUMER';
export type SalePaymentMethod = 'CASH' | 'TRANSFER' | 'OTHER';

/** Datos del cliente tal como se usaron. Un cambio posterior del cliente no los toca. */
export interface SaleCustomerSnapshot {
  displayName: string;
  identificationType?: string;
  identificationNumber?: string;
  address?: string;
  email?: string;
  phone?: string;
}

/**
 * Hueco para el documento tributario. Hoy solo registra que no se pidió.
 * No contiene CUFE ni una validación simulada.
 */
export interface SaleBillingRecord {
  status: SaleBillingStatus;
  documentKind?: string;
  series?: string;
  consecutive?: string;
  issuedAt?: string;
  technologyProviderId?: string;
  externalReference?: string;
  cufe?: string;
  validatedAt?: string;
  validationResponse?: string;
  relatedDocumentId?: string;
  adjustmentDocumentIds?: string[];
}

export interface SaleLine {
  id: string;
  productId: string;
  sku: string;
  productName: string;
  description?: string;
  unit: string;
  quantityMillis: number;
  catalogUnitPriceMinor: number;
  unitPriceMinor: number;
  priceOverridden: boolean;
  priceOverriddenByUserId?: string;
  discountMinor: number;
  taxableBaseMinor: number;
  /** Vacío hasta que exista una tarifa por producto. No se inventa un porcentaje. */
  taxRateBps?: number;
  taxAmountMinor: number;
  lineTotalMinor: number;
  currencyCode: string;
  /** Costo copiado. Solo se devuelve a quien puede ver datos sensibles. */
  costMinor?: number;
}

export interface Sale extends Auditable {
  id: string;
  businessId: string;
  saleNumber: string;
  status: SaleStatus;
  paymentStatus: SalePaymentStatus;
  customerKind: SaleCustomerKind;
  customerId?: string;
  customer: SaleCustomerSnapshot;
  currencyCode: string;
  currencyScale: number;
  lines: SaleLine[];
  grossMinor: number;
  discountMinor: number;
  taxableBaseMinor: number;
  taxAmountMinor: number;
  totalMinor: number;
  /** No hay configuración tributaria: el impuesto de la venta queda en cero a propósito. */
  taxConfigured: false;
  billing: SaleBillingRecord;
  confirmedAt?: string;
  confirmedByUserId?: string;
  cancelledAt?: string;
  cancelledByUserId?: string;
  cancellationNote?: string;
  /** True solo cuando la cancelación registró la entrada de la mercancía devuelta. */
  stockReturned?: boolean;
  confirmOperationId?: string;
  cancelOperationId?: string;
  createdByName?: string;
  confirmedByName?: string;
}

export interface SalePayment {
  id: string;
  businessId: string;
  saleId: string;
  amountMinor: number;
  currencyCode: string;
  method: SalePaymentMethod;
  note?: string;
  paidAt: string;
  recordedByUserId: string;
}

/**
 * Perfil fiscal de la empresa. No es obligatorio para vender.
 * El mock no lo tiene configurado.
 */
export interface BusinessCommercialProfile {
  legalName: string;
  taxIdType?: string;
  taxIdNumber?: string;
  verificationDigit?: string;
  fiscalAddress?: string;
  email?: string;
  phone?: string;
  taxResponsibilities?: string[];
  billingProvider?: string;
}

export interface SaleView {
  sale: Sale;
  payments: SalePayment[];
  movements: InventoryMovement[];
  activity: AuditLog[];
  sellerProfile: BusinessCommercialProfile | null;
  /** Suma de pagos, en la misma moneda de la venta. */
  paidMinor: number;
}
