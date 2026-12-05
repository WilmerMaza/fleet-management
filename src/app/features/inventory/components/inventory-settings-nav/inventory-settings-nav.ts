/**
 * Navegación contextual compacta entre catálogos de Configuración de inventario
 * (Categorías ↔ Marcas). Respeta permisos de lectura de cada catálogo.
 */
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { APP_ROUTES } from '../../../../core/navigation/routes';
import { PermissionService } from '../../../../core/permissions/permission.service';
import { FleetPermission } from '../../../../core/permissions/permissions';

@Component({
  selector: 'app-inventory-settings-nav',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './inventory-settings-nav.html',
  styleUrl: './inventory-settings-nav.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InventorySettingsNavComponent {
  private readonly permissions = inject(PermissionService);

  readonly categoriesPath = APP_ROUTES.inventoryCategories;
  readonly brandsPath = APP_ROUTES.inventoryBrands;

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

  readonly visible = computed(() => this.canCategories() || this.canBrands());
}
