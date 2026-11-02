/**
 * Mock de ventas directas.
 *
 * Confirmar valida todo el stock y después escribe. Si una salida falla a
 * mitad, compensa con entradas y deja la venta en borrador. Eso no es una
 * transacción de base de datos: el hilo es uno solo y otro caso de uso puede
 * mover el mismo producto entre medias. El backend deberá bloquear la fila.
 *
 * Relacionados: docs/api-contracts/17-sales.md, sale-money.ts.
 */
import { Injectable } from '@angular/core';
import { delay, Observable, of, throwError } from 'rxjs';
import {
  AuditLog,
  BusinessCommercialProfile,
  Customer,
  InventoryMovement,
  Paginated,
  Product,
  Sale,
  SaleCustomerSnapshot,
  SaleLine,
  SalePayment,
  SaleView,
  customerDisplayName,
} from '../models';
import {
  CancelSalePayload,
  CreateSalePayload,
  RegisterSalePaymentPayload,
  SaleActor,
  SaleLineInput,
  SaleListQuery,
  SaleRepository,
  UpdateSaleLinePayload,
} from '../repositories/sale.repository';
import { SalePermission, SalePermissionCode, salePermissionsFor } from '../sales/sale-access';
import {
  assertMinor,
  decimalToMillis,
  millisToDecimal,
  numberToMillis,
  priceLine,
  sumMinor,
} from '../sales/sale-money';
import { mockDb } from './mock-db';

@Injectable()
export class SaleMockRepository extends SaleRepository {
  list(businessId: string, query: SaleListQuery, actor: SaleActor): Observable<Paginated<Sale>> {
    return this.guard(actor, SalePermission.Read, () => {
      let items = mockDb.sales.filter((sale) => sale.businessId === businessId);
      if (query.status) {
        items = items.filter((sale) => sale.status === query.status);
      }
      if (query.paymentStatus) {
        items = items.filter((sale) => sale.paymentStatus === query.paymentStatus);
      }
      if (query.customerId) {
        items = items.filter((sale) => sale.customerId === query.customerId);
      }
      if (query.dateFrom) {
        items = items.filter((sale) => sale.createdAt.slice(0, 10) >= query.dateFrom!);
      }
      if (query.dateTo) {
        items = items.filter((sale) => sale.createdAt.slice(0, 10) <= query.dateTo!);
      }
      const search = query.search?.trim().toLowerCase();
      if (search) {
        items = items.filter((sale) =>
          [sale.saleNumber, sale.customer.displayName, sale.customer.identificationNumber]
            .filter(Boolean)
            .some((value) => value!.toLowerCase().includes(search)),
        );
      }
      const sortBy = query.sortBy ?? 'openedAt';
      const dir = query.sortDir === 'asc' ? 1 : -1;
      items = [...items].sort((a, b) => {
        const left =
          sortBy === 'totalMinor'
            ? a.totalMinor
            : sortBy === 'status'
              ? a.status
              : sortBy === 'saleNumber'
                ? a.saleNumber
                : a.createdAt;
        const right =
          sortBy === 'totalMinor'
            ? b.totalMinor
            : sortBy === 'status'
              ? b.status
              : sortBy === 'saleNumber'
                ? b.saleNumber
                : b.createdAt;
        return left < right ? -dir : left > right ? dir : 0;
      });
      const page = query.page ?? 1;
      const pageSize = query.pageSize ?? 25;
      const start = (page - 1) * pageSize;
      return {
        items: items.slice(start, start + pageSize).map((sale) => this.present(sale, actor)),
        total: items.length,
        page,
        pageSize,
      };
    });
  }

  getById(businessId: string, id: string, actor: SaleActor): Observable<SaleView> {
    return this.guard(actor, SalePermission.Read, () =>
      this.view(this.requireSale(businessId, id), actor),
    );
  }

  sellerProfile(
    businessId: string,
    actor: SaleActor,
  ): Observable<BusinessCommercialProfile | null> {
    return this.guard(actor, SalePermission.Read, () => {
      void businessId;
      return null;
    });
  }

  createDraft(businessId: string, payload: CreateSalePayload, actor: SaleActor): Observable<Sale> {
    return this.guard(actor, SalePermission.Create, () => {
      const who = this.who(actor);
      const sale = this.blank(businessId, payload, who.userId);
      for (const input of payload.lines) {
        this.mergeLine(sale, input, who.userId);
      }
      this.reprice(sale);
      mockDb.sales.unshift(sale);
      this.audit(sale, who, 'SALE_DRAFT_CREATED', { toStatus: sale.status });
      return this.present(sale, actor);
    });
  }

  addLine(
    businessId: string,
    saleId: string,
    line: SaleLineInput,
    actor: SaleActor,
  ): Observable<Sale> {
    return this.guard(actor, SalePermission.DraftWrite, () => {
      const sale = this.editable(businessId, saleId);
      const who = this.who(actor);
      this.mergeLine(sale, line, who.userId);
      this.reprice(sale);
      sale.updatedBy = who.userId;
      this.audit(sale, who, 'SALE_LINE_CHANGED', { productId: line.productId });
      return this.present(sale, actor);
    });
  }

  updateLine(
    businessId: string,
    saleId: string,
    lineId: string,
    patch: UpdateSaleLinePayload,
    actor: SaleActor,
  ): Observable<Sale> {
    return this.guard(actor, SalePermission.DraftWrite, () => {
      const sale = this.editable(businessId, saleId);
      const line = sale.lines.find((item) => item.id === lineId);
      if (!line) {
        throw new Error('Línea no encontrada');
      }
      const who = this.who(actor);
      if (patch.quantity != null) {
        line.quantityMillis = decimalToMillis(patch.quantity);
      }
      if (patch.discountMinor != null) {
        this.require(who, SalePermission.Discount);
        line.discountMinor = assertMinor(patch.discountMinor, 'El descuento');
      }
      if (patch.unitPriceMinor != null && patch.unitPriceMinor !== line.unitPriceMinor) {
        this.require(who, SalePermission.PriceOverride);
        line.unitPriceMinor = assertMinor(patch.unitPriceMinor, 'El precio');
        line.priceOverridden = line.unitPriceMinor !== line.catalogUnitPriceMinor;
        line.priceOverriddenByUserId = line.priceOverridden ? who.userId : undefined;
        this.audit(sale, who, 'PRICE_OVERRIDDEN', {
          productId: line.productId,
          productName: line.productName,
        });
      }
      this.applyAmounts(line);
      this.reprice(sale);
      sale.updatedBy = who.userId;
      this.audit(sale, who, 'SALE_LINE_CHANGED', {
        productId: line.productId,
        productName: line.productName,
      });
      return this.present(sale, actor);
    });
  }

  removeLine(
    businessId: string,
    saleId: string,
    lineId: string,
    actor: SaleActor,
  ): Observable<Sale> {
    return this.guard(actor, SalePermission.DraftWrite, () => {
      const sale = this.editable(businessId, saleId);
      const line = sale.lines.find((item) => item.id === lineId);
      if (!line) {
        throw new Error('Línea no encontrada');
      }
      sale.lines = sale.lines.filter((item) => item.id !== lineId);
      this.reprice(sale);
      const who = this.who(actor);
      sale.updatedBy = who.userId;
      this.audit(sale, who, 'SALE_LINE_CHANGED', {
        productId: line.productId,
        productName: line.productName,
      });
      return this.present(sale, actor);
    });
  }

  confirm(
    businessId: string,
    saleId: string,
    actor: SaleActor,
    operationId?: string,
  ): Observable<Sale> {
    return this.guard(actor, SalePermission.Confirm, () => {
      const sale = this.requireSale(businessId, saleId);
      if (sale.status === 'CONFIRMED') {
        if (operationId && sale.confirmOperationId === operationId) {
          return this.present(sale, actor);
        }
        throw new Error('La venta ya está confirmada');
      }
      if (sale.status !== 'DRAFT') {
        throw new Error('Solo un borrador puede confirmarse');
      }
      if (!sale.lines.length) {
        throw new Error('La venta no tiene productos');
      }
      const who = this.who(actor);
      const demand = new Map<string, { millis: number; name: string }>();
      for (const line of sale.lines) {
        const product = this.activeProduct(businessId, line.productId);
        const current = demand.get(product.id);
        demand.set(product.id, {
          millis: (current?.millis ?? 0) + line.quantityMillis,
          name: product.name,
        });
      }
      for (const [productId, needed] of demand) {
        const product = mockDb.products.find((item) => item.id === productId)!;
        if (numberToMillis(product.stock) < needed.millis) {
          throw new Error(`Stock insuficiente de ${needed.name}`);
        }
      }
      const written: InventoryMovement[] = [];
      try {
        for (const line of sale.lines) {
          written.push(
            mockDb.applyInventoryMovement(businessId, {
              productId: line.productId,
              type: 'EXIT',
              quantity: Number(millisToDecimal(line.quantityMillis)),
              reason: `Venta ${sale.saleNumber}`,
              relatedEntityType: 'SALE',
              relatedEntityId: sale.id,
              operationKey: `sale:${sale.id}:exit:${line.id}`,
              createdBy: who.userId,
            }),
          );
        }
      } catch (error) {
        for (const movement of written) {
          mockDb.applyInventoryMovement(businessId, {
            productId: movement.productId,
            type: 'RETURN',
            quantity: movement.quantity,
            reason: `Compensación de una confirmación incompleta ${sale.saleNumber}`,
            relatedEntityType: 'SALE',
            relatedEntityId: sale.id,
            reversesMovementId: movement.id,
            operationKey: `sale:${sale.id}:compensate:${movement.id}`,
            createdBy: who.userId,
          });
        }
        throw error;
      }
      const stamp = mockDb.stamp();
      sale.status = 'CONFIRMED';
      sale.confirmedAt = stamp;
      sale.confirmedByUserId = who.userId;
      sale.confirmedByName = who.name;
      sale.confirmOperationId = operationId;
      sale.updatedAt = stamp;
      sale.updatedBy = who.userId;
      this.audit(sale, who, 'SALE_CONFIRMED', { toStatus: 'CONFIRMED' });
      return this.present(sale, actor);
    });
  }

  registerPayment(
    businessId: string,
    saleId: string,
    payload: RegisterSalePaymentPayload,
    actor: SaleActor,
  ): Observable<Sale> {
    return this.guard(actor, SalePermission.Payment, () => {
      const sale = this.requireSale(businessId, saleId);
      if (sale.status !== 'CONFIRMED') {
        throw new Error('Solo una venta confirmada puede recibir pagos');
      }
      if (payload.operationId) {
        const existing = mockDb.salePayments.find((item) => item.id === payload.operationId);
        if (existing) {
          return this.present(sale, actor);
        }
      }
      const amount = assertMinor(payload.amountMinor, 'El pago');
      if (amount <= 0) {
        throw new Error('El pago debe ser mayor que cero');
      }
      const paid = this.paidOf(sale.id);
      if (paid + amount > sale.totalMinor) {
        throw new Error('El pago supera el saldo de la venta');
      }
      const who = this.who(actor);
      const payment: SalePayment = {
        id: payload.operationId || mockDb.id('pay'),
        businessId,
        saleId: sale.id,
        amountMinor: amount,
        currencyCode: sale.currencyCode,
        method: payload.method,
        note: payload.note,
        paidAt: mockDb.stamp(),
        recordedByUserId: who.userId,
      };
      mockDb.salePayments.unshift(payment);
      sale.paymentStatus = paid + amount === sale.totalMinor ? 'PAID' : 'PARTIAL';
      sale.updatedAt = payment.paidAt;
      sale.updatedBy = who.userId;
      this.audit(sale, who, 'SALE_PAYMENT_RECORDED', { toStatus: sale.paymentStatus });
      return this.present(sale, actor);
    });
  }

  cancel(
    businessId: string,
    saleId: string,
    payload: CancelSalePayload,
    actor: SaleActor,
  ): Observable<Sale> {
    return this.guard(actor, SalePermission.Cancel, () => {
      const sale = this.requireSale(businessId, saleId);
      if (sale.status === 'CANCELLED') {
        if (payload.operationId && sale.cancelOperationId === payload.operationId) {
          return this.present(sale, actor);
        }
        throw new Error('La venta ya está cancelada');
      }
      const who = this.who(actor);
      if (sale.status === 'CONFIRMED' && payload.returnToStock) {
        const exits = mockDb.inventoryMovements.filter(
          (item) =>
            item.relatedEntityType === 'SALE' &&
            item.relatedEntityId === sale.id &&
            item.type === 'EXIT',
        );
        for (const exit of exits) {
          mockDb.applyInventoryMovement(businessId, {
            productId: exit.productId,
            type: 'RETURN',
            quantity: exit.quantity,
            reason: `Devolución por cancelación ${sale.saleNumber}`,
            relatedEntityType: 'SALE',
            relatedEntityId: sale.id,
            reversesMovementId: exit.id,
            operationKey: `sale:${sale.id}:return:${exit.id}`,
            createdBy: who.userId,
          });
        }
        sale.stockReturned = true;
      } else {
        sale.stockReturned = false;
      }
      const stamp = mockDb.stamp();
      sale.status = 'CANCELLED';
      sale.cancelledAt = stamp;
      sale.cancelledByUserId = who.userId;
      sale.cancellationNote = payload.note;
      sale.cancelOperationId = payload.operationId;
      sale.updatedAt = stamp;
      sale.updatedBy = who.userId;
      this.audit(sale, who, 'SALE_CANCELLED', {
        toStatus: 'CANCELLED',
        actorName: payload.returnToStock ? 'Mercancía devuelta' : 'Sin devolución de mercancía',
      });
      return this.present(sale, actor);
    });
  }

  private guard<T>(actor: SaleActor, permission: SalePermissionCode, run: () => T): Observable<T> {
    try {
      this.require(this.who(actor), permission);
      return of(run()).pipe(delay(80));
    } catch (error) {
      return throwError(() => error);
    }
  }

  private who(actor: SaleActor): {
    userId: string;
    name: string;
    permissions: ReadonlySet<string>;
  } {
    const user = mockDb.users.find(
      (item) => item.id === actor.actorUserId && item.status === 'ACTIVE',
    );
    if (!user) {
      throw new Error('La sesión no corresponde a un usuario activo');
    }
    return {
      userId: user.id,
      name: user.fullName,
      permissions: salePermissionsFor(user.roleCodes),
    };
  }

  private require(who: { permissions: ReadonlySet<string> }, permission: SalePermissionCode): void {
    if (!who.permissions.has(permission)) {
      throw new Error('No tienes permiso para esta operación');
    }
  }

  private requireSale(businessId: string, id: string): Sale {
    const sale = mockDb.sales.find((item) => item.businessId === businessId && item.id === id);
    if (!sale) {
      throw new Error('Venta no encontrada');
    }
    return sale;
  }

  private editable(businessId: string, id: string): Sale {
    const sale = this.requireSale(businessId, id);
    if (sale.status !== 'DRAFT') {
      throw new Error('Una venta confirmada o cancelada no se edita como borrador');
    }
    return sale;
  }

  private blank(businessId: string, payload: CreateSalePayload, userId: string): Sale {
    const stamp = mockDb.stamp();
    const number = String(mockDb.nextSaleNumber).padStart(6, '0');
    mockDb.nextSaleNumber += 1;
    const currency = mockDb.commercialCurrency;
    return {
      id: mockDb.id('sale'),
      businessId,
      saleNumber: number,
      status: 'DRAFT',
      paymentStatus: 'PENDING',
      customerKind: payload.customerKind,
      customerId: payload.customerKind === 'REGISTERED' ? payload.customerId : undefined,
      customer: this.customerSnapshot(businessId, payload),
      currencyCode: currency.code,
      currencyScale: currency.scale,
      lines: [],
      grossMinor: 0,
      discountMinor: 0,
      taxableBaseMinor: 0,
      taxAmountMinor: 0,
      totalMinor: 0,
      taxConfigured: false,
      billing: { status: 'NOT_REQUESTED' },
      createdAt: stamp,
      updatedAt: stamp,
      createdBy: userId,
      updatedBy: userId,
      createdByName: this.who({ actorUserId: userId }).name,
    };
  }

  private customerSnapshot(businessId: string, payload: CreateSalePayload): SaleCustomerSnapshot {
    if (payload.customerKind === 'FINAL_CONSUMER') {
      return { displayName: 'Consumidor final' };
    }
    const customer = mockDb.customers.find(
      (item) =>
        item.businessId === businessId &&
        item.id === payload.customerId &&
        item.status === 'ACTIVE',
    );
    if (!customer) {
      throw new Error('Selecciona un cliente activo o consumidor final');
    }
    return snapshotOf(customer);
  }

  private activeProduct(businessId: string, productId: string): Product {
    const product = mockDb.products.find(
      (item) => item.businessId === businessId && item.id === productId,
    );
    if (!product || product.status !== 'ACTIVE') {
      throw new Error('El producto no está activo');
    }
    if (!Number.isSafeInteger(product.price)) {
      throw new Error(`${product.name} no tiene un precio entero de catálogo`);
    }
    return product;
  }

  private mergeLine(sale: Sale, input: SaleLineInput, userId: string): void {
    const product = this.activeProduct(sale.businessId, input.productId);
    const quantityMillis = decimalToMillis(input.quantity);
    const catalogUnitPriceMinor = product.price as number;
    let unitPriceMinor = catalogUnitPriceMinor;
    let priceOverridden = false;
    if (input.unitPriceMinor != null && input.unitPriceMinor !== catalogUnitPriceMinor) {
      this.require(this.who({ actorUserId: userId }), SalePermission.PriceOverride);
      unitPriceMinor = assertMinor(input.unitPriceMinor, 'El precio');
      priceOverridden = true;
      this.audit(sale, this.who({ actorUserId: userId }), 'PRICE_OVERRIDDEN', {
        productId: product.id,
        productName: product.name,
      });
    }
    const discountMinor = input.discountMinor ?? 0;
    if (discountMinor > 0) {
      this.require(this.who({ actorUserId: userId }), SalePermission.Discount);
    }
    const existing = sale.lines.find((item) => item.productId === product.id);
    if (existing) {
      existing.quantityMillis += quantityMillis;
      this.applyAmounts(existing);
      return;
    }
    const line: SaleLine = {
      id: mockDb.id('sl'),
      productId: product.id,
      sku: product.sku,
      productName: product.name,
      description: product.reference,
      unit: product.unit,
      quantityMillis,
      catalogUnitPriceMinor,
      unitPriceMinor,
      priceOverridden,
      priceOverriddenByUserId: priceOverridden ? userId : undefined,
      discountMinor: assertMinor(discountMinor, 'El descuento'),
      taxableBaseMinor: 0,
      taxAmountMinor: 0,
      lineTotalMinor: 0,
      currencyCode: sale.currencyCode,
      costMinor: Number.isSafeInteger(product.cost) ? product.cost : undefined,
    };
    this.applyAmounts(line);
    sale.lines.push(line);
  }

  private applyAmounts(line: SaleLine): void {
    const amounts = priceLine(line);
    line.discountMinor = amounts.discountMinor;
    line.taxableBaseMinor = amounts.taxableBaseMinor;
    line.taxAmountMinor = amounts.taxAmountMinor;
    line.lineTotalMinor = amounts.lineTotalMinor;
  }

  private reprice(sale: Sale): void {
    for (const line of sale.lines) {
      this.applyAmounts(line);
    }
    sale.grossMinor = sumMinor(
      sale.lines.map((line) => line.taxableBaseMinor + line.discountMinor),
    );
    sale.discountMinor = sumMinor(sale.lines.map((line) => line.discountMinor));
    sale.taxableBaseMinor = sumMinor(sale.lines.map((line) => line.taxableBaseMinor));
    sale.taxAmountMinor = 0;
    sale.totalMinor = sumMinor(sale.lines.map((line) => line.lineTotalMinor));
    sale.taxConfigured = false;
    sale.updatedAt = mockDb.stamp();
  }

  private paidOf(saleId: string): number {
    return sumMinor(
      mockDb.salePayments.filter((item) => item.saleId === saleId).map((item) => item.amountMinor),
    );
  }

  private present(sale: Sale, actor: SaleActor): Sale {
    const who = this.who(actor);
    if (who.permissions.has(SalePermission.Sensitive)) {
      return sale;
    }
    return {
      ...sale,
      lines: sale.lines.map((line) => {
        const copy = { ...line };
        delete copy.costMinor;
        return copy;
      }),
    };
  }

  private view(sale: Sale, actor: SaleActor): SaleView {
    const presented = this.present(sale, actor);
    return {
      sale: presented,
      payments: mockDb.salePayments.filter((item) => item.saleId === sale.id),
      movements: mockDb.inventoryMovements.filter(
        (item) => item.relatedEntityType === 'SALE' && item.relatedEntityId === sale.id,
      ),
      activity: mockDb.auditLogs.filter(
        (log) => log.entityType === 'SALE' && log.entityId === sale.id,
      ),
      sellerProfile: null,
      paidMinor: this.paidOf(sale.id),
    };
  }

  private audit(
    sale: Sale,
    who: { userId: string; name: string },
    action: AuditLog['action'],
    metadata: AuditLog['metadata'],
  ): void {
    mockDb.writeAudit({
      businessId: sale.businessId,
      actorUserId: who.userId,
      action,
      entityType: 'SALE',
      entityId: sale.id,
      metadata: { ...metadata, actorName: who.name, saleNumber: sale.saleNumber },
    });
  }
}

function snapshotOf(customer: Customer): SaleCustomerSnapshot {
  return {
    displayName: customerDisplayName(customer),
    identificationType: customer.type === 'COMPANY' ? 'NIT' : customer.documentType,
    identificationNumber: customer.type === 'COMPANY' ? customer.nit : customer.documentNumber,
    address: customer.address,
    email: customer.email,
    phone: customer.phone,
  };
}
