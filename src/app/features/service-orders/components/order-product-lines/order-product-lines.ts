/**
 * Líneas de producto de un servicio: previsto, precio copiado y disponibilidad.
 *
 * Controles Material KONTI (`.fleet-field`). Outline con grosor fijo para no
 * saltar al foco; anillo suave vía overlay (sin borde verde grueso).
 *
 * Usado / sin usar queda opcional (`consumption`) para un flujo de cierre
 * futuro; no se muestra al editar la orden.
 */
import { Component, input, output } from '@angular/core';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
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
  imports: [MatFormFieldModule, MatInputModule, MatSelectModule],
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

  onReplaceSelect(line: ServiceOrderProductUsage, nextProductId: string): void {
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
