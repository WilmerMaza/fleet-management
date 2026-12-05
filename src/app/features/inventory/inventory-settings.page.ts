/**
 * Hub de configuración de inventario: categorías y marcas.
 */
import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { APP_ROUTES } from '../../core/navigation/routes';
import { PermissionService } from '../../core/permissions/permission.service';
import { FleetPermission } from '../../core/permissions/permissions';
import { FleetPageHeaderComponent } from '../../shared/page-header/fleet-page-header';

@Component({
  selector: 'app-inventory-settings-page',
  imports: [RouterLink, MatIconModule, FleetPageHeaderComponent],
  templateUrl: './inventory-settings.page.html',
  styleUrl: './inventory-settings.page.scss',
})
export class InventorySettingsPage {
  private readonly permissions = inject(PermissionService);

  readonly canCategories = computed(
    () =>
      this.permissions.can(FleetPermission.InventoryCategoriesRead) ||
      this.permissions.can(FleetPermission.InventoryCategoriesWrite),
  );
  readonly canBrands = computed(
    () =>
      this.permissions.can(FleetPermission.InventoryBrandsRead) ||
      this.permissions.can(FleetPermission.InventoryBrandsWrite),
  );

  readonly categoriesPath = APP_ROUTES.inventoryCategories;
  readonly brandsPath = APP_ROUTES.inventoryBrands;
}
