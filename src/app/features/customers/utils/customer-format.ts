/**
 * Etiquetas de presentación de un cliente compartidas por listado y detalle.
 *
 * El documento lleva su tipo delante ("CC 1234567890", "NIT 800999888-1")
 * porque la unicidad es por (tipo, número) y sin el prefijo dos documentos
 * iguales de distinto tipo no se distinguen (CUSTOMERS_SPEC.md → Listado).
 * "Inactivo" es neutro y "Activo" usa el par AA de éxito (D3, D11).
 */
import { Customer } from '../../../data-access/models';
import { FleetBadgeTone } from '../../../shared/status/fleet-status-labels';

export const CUSTOMER_EMPTY_VALUE = '—';

export function customerTypeLabel(customer: Pick<Customer, 'type'>): string {
  return customer.type === 'PERSON' ? 'Persona' : 'Empresa';
}

export function customerDocumentLabel(customer: Customer): string {
  if (customer.type === 'COMPANY') {
    return customer.nit ? `NIT ${customer.nit}` : CUSTOMER_EMPTY_VALUE;
  }
  if (!customer.documentNumber) {
    return CUSTOMER_EMPTY_VALUE;
  }
  return [customer.documentType, customer.documentNumber].filter(Boolean).join(' ');
}

export function customerStatusLabel(customer: Pick<Customer, 'status'>): string {
  return customer.status === 'ACTIVE' ? 'Activo' : 'Inactivo';
}

export function customerStatusTone(customer: Pick<Customer, 'status'>): FleetBadgeTone {
  return customer.status === 'ACTIVE' ? 'ok' : 'muted';
}
