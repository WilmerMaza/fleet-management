/**
 * Contrato de la venta directa.
 *
 * Confirmar, cobrar y cancelar son operaciones del repositorio: la pantalla
 * no registra el movimiento de inventario. Un HttpRepository futuro traduce
 * estos métodos sin cambiar las páginas.
 */
import { Observable } from 'rxjs';
import {
  BusinessCommercialProfile,
  ListSortDir,
  Paginated,
  Sale,
  SalePaymentMethod,
  SaleView,
} from '../models';

export interface SaleActor {
  actorUserId: string;
  /** Roles de la sesión (autorización / auditoría en API). */
  roleCodes?: readonly string[];
  actorName?: string;
}

export interface SaleListQuery {
  search?: string;
  status?: Sale['status'];
  paymentStatus?: Sale['paymentStatus'];
  customerId?: string;
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  pageSize?: number;
  sortBy?: 'saleNumber' | 'openedAt' | 'totalMinor' | 'status';
  sortDir?: ListSortDir;
}

export interface SaleLineInput {
  productId: string;
  quantity: string;
  /** Si difiere del catálogo, exige permiso de cambiar precio. */
  unitPriceMinor?: number;
  discountMinor?: number;
}

export interface CreateSalePayload {
  customerKind: Sale['customerKind'];
  customerId?: string;
  lines: SaleLineInput[];
}

export interface UpdateSaleLinePayload {
  quantity?: string;
  unitPriceMinor?: number;
  discountMinor?: number;
}

export interface RegisterSalePaymentPayload {
  amountMinor: number;
  method: SalePaymentMethod;
  note?: string;
  operationId?: string;
}

export interface CancelSalePayload {
  /** Solo si la mercancía volvió físicamente. No se asume en toda cancelación. */
  returnToStock: boolean;
  note?: string;
  operationId?: string;
}

export abstract class SaleRepository {
  abstract list(
    businessId: string,
    query: SaleListQuery,
    actor: SaleActor,
  ): Observable<Paginated<Sale>>;
  abstract getById(businessId: string, id: string, actor: SaleActor): Observable<SaleView>;
  abstract sellerProfile(
    businessId: string,
    actor: SaleActor,
  ): Observable<BusinessCommercialProfile | null>;
  abstract createDraft(
    businessId: string,
    payload: CreateSalePayload,
    actor: SaleActor,
  ): Observable<Sale>;
  abstract addLine(
    businessId: string,
    saleId: string,
    line: SaleLineInput,
    actor: SaleActor,
  ): Observable<Sale>;
  abstract updateLine(
    businessId: string,
    saleId: string,
    lineId: string,
    patch: UpdateSaleLinePayload,
    actor: SaleActor,
  ): Observable<Sale>;
  abstract removeLine(
    businessId: string,
    saleId: string,
    lineId: string,
    actor: SaleActor,
  ): Observable<Sale>;
  abstract confirm(
    businessId: string,
    saleId: string,
    actor: SaleActor,
    operationId?: string,
  ): Observable<Sale>;
  abstract registerPayment(
    businessId: string,
    saleId: string,
    payload: RegisterSalePaymentPayload,
    actor: SaleActor,
  ): Observable<Sale>;
  abstract cancel(
    businessId: string,
    saleId: string,
    payload: CancelSalePayload,
    actor: SaleActor,
  ): Observable<Sale>;
}
