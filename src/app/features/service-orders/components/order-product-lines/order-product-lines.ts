/**
 * Líneas de producto de un servicio: previsto, precio copiado y disponibilidad.
 *
 * La cantidad prevista se edita aquí. El consumo solo se guarda con el botón,
 * para no registrar un uso a medias. No mueve inventario.
 */
import { Component, input, output } from '@angular/core';
import {
  Product,
  ServiceOrderProductUsage,
  plannedQuantityOf,
} from '../../../../data-access/models';
import { formatCatalogPrice } from '../../../../shared/format/catalog-price';

export interface PlannedEdit {
  productId: string;
  quantity: number;
}

export interface ProductSwap {
  productId: string;
  nextProductId: string;
}

export interface ConsumptionEdit {
  productId: string;
  consumedQuantity: number;
  unusedQuantity: number;
}

@Component({
  selector: 'app-order-product-lines',
  templateUrl: './order-product-lines.html',
  styleUrl: './order-product-lines.scss',
})
export class OrderProductLinesComponent {
  private readonly fieldScope = `ln-${Math.random().toString(36).slice(2, 8)}`;
  readonly lines = input.required<ServiceOrderProductUsage[]>();
  readonly products = input<Product[]>([]);
  readonly editable = input(false);
  readonly consumption = input(false);

  readonly plannedChange = output<PlannedEdit>();
  readonly remove = output<string>();
  readonly replace = output<ProductSwap>();
  readonly consumptionSave = output<ConsumptionEdit>();

  readonly price = formatCatalogPrice;
  readonly planned = plannedQuantityOf;

  activeProducts(): Product[] {
    return this.products().filter((product) => product.status === 'ACTIVE');
  }

  stockOf(productId: string): number | null {
    const product = this.products().find((item) => item.id === productId);
    return product ? product.stock : null;
  }

  fieldId(line: ServiceOrderProductUsage, name: string): string {
    return `${this.fieldScope}-${name}-${line.productId}`;
  }

  sourceLabel(line: ServiceOrderProductUsage): string {
    if (line.source === 'SUGGESTED_VEHICLE') {
      return 'Según el vehículo';
    }
    if (line.source === 'SUGGESTED_GENERAL') {
      return 'Sugerencia general';
    }
    if (line.source === 'MANUAL') {
      return 'Agregado a mano';
    }
    return 'En la orden';
  }

  lineTotal(line: ServiceOrderProductUsage): number | null {
    if (line.unitPrice == null) {
      return null;
    }
    return plannedQuantityOf(line) * line.unitPrice;
  }

  onPlanned(line: ServiceOrderProductUsage, event: Event): void {
    const value = Number((event.target as HTMLInputElement).value);
    if (!Number.isFinite(value) || value <= 0) {
      return;
    }
    this.plannedChange.emit({ productId: line.productId, quantity: value });
  }

  onReplace(line: ServiceOrderProductUsage, event: Event): void {
    const nextProductId = (event.target as HTMLSelectElement).value;
    if (!nextProductId || nextProductId === line.productId) {
      return;
    }
    this.replace.emit({ productId: line.productId, nextProductId });
  }

  saveConsumption(
    line: ServiceOrderProductUsage,
    consumedInput: HTMLInputElement,
    unusedInput: HTMLInputElement,
  ): void {
    const consumedQuantity = Number(consumedInput.value);
    const unusedQuantity = Number(unusedInput.value);
    if (!Number.isFinite(consumedQuantity) || !Number.isFinite(unusedQuantity)) {
      return;
    }
    this.consumptionSave.emit({ productId: line.productId, consumedQuantity, unusedQuantity });
  }
}
