/**
 * Panel compacto de operaciones de inventario por intención.
 *
 * Agrupa ingresar / retirar / corregir; el alta de catálogo vive en el header.
 * Solo navega a rutas existentes — sin formularios ni lógica de stock.
 */
import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { INVENTORY_OPS } from '../../constants/inventory-ops.constants';

@Component({
  selector: 'app-inventory-ops-panel',
  imports: [RouterLink, MatButtonModule, MatIconModule, MatMenuModule],
  templateUrl: './inventory-ops-panel.html',
  styleUrl: './inventory-ops-panel.scss',
})
export class InventoryOpsPanelComponent {
  readonly canWrite = input(false);
  readonly canAdjust = input(false);
  readonly entryPath = input.required<string>();
  readonly exitPath = input.required<string>();
  readonly adjustPath = input.required<string>();
  readonly purchasePath = input.required<string>();

  readonly copy = INVENTORY_OPS;
}
