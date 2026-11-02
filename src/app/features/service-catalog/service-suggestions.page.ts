/**
 * Productos sugeridos de un tipo de servicio.
 *
 * La pantalla configura el catálogo. Guardar aquí no recorre las órdenes
 * ya creadas: cada orden conserva su copia de cantidad y precio.
 */
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { APP_ROUTES } from '../../core/navigation/routes';
import { PermissionService } from '../../core/permissions/permission.service';
import { FleetPermission } from '../../core/permissions/permissions';
import {
  INVENTORY_REPOSITORY,
  SERVICE_CATALOG_REPOSITORY,
  SERVICE_SUGGESTION_REPOSITORY,
} from '../../data-access/tokens/repositories.tokens';
import {
  Product,
  ServiceProductSuggestion,
  ServiceProductVehicleRule,
  ServiceType,
  SuggestionRuleEffect,
} from '../../data-access/models';
import { formatCatalogPrice } from '../../shared/format/catalog-price';
import { FleetBadgeComponent } from '../../shared/badge/fleet-badge';
import { FleetEmptyStateComponent } from '../../shared/empty-state/fleet-empty-state';
import { FleetErrorStateComponent } from '../../shared/error-state/fleet-error-state';
import { FleetPageHeaderComponent } from '../../shared/page-header/fleet-page-header';
import { FleetSkeletonComponent } from '../../shared/skeleton/fleet-skeleton';
import { BreadcrumbService } from '../../core/navigation/breadcrumb.service';

@Component({
  selector: 'app-service-suggestions-page',
  imports: [
    FormsModule,
    MatButtonModule,
    RouterLink,
    FleetPageHeaderComponent,
    FleetSkeletonComponent,
    FleetEmptyStateComponent,
    FleetErrorStateComponent,
    FleetBadgeComponent,
  ],
  templateUrl: './service-suggestions.page.html',
  styleUrl: './service-suggestions.page.scss',
})
export class ServiceSuggestionsPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly auth = inject(AuthService);
  private readonly permissions = inject(PermissionService);
  private readonly catalog = inject(SERVICE_CATALOG_REPOSITORY);
  private readonly suggestions = inject(SERVICE_SUGGESTION_REPOSITORY);
  private readonly inventory = inject(INVENTORY_REPOSITORY);
  private readonly breadcrumbs = inject(BreadcrumbService);

  readonly catalogPath = APP_ROUTES.serviceCatalog;
  readonly price = formatCatalogPrice;
  readonly canWrite = computed(() => this.permissions.can(FleetPermission.ServiceCatalogWrite));

  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly formError = signal<string | null>(null);
  readonly service = signal<ServiceType | null>(null);
  readonly products = signal<Product[]>([]);
  readonly items = signal<ServiceProductSuggestion[]>([]);
  readonly rules = signal<ServiceProductVehicleRule[]>([]);
  readonly openRuleFor = signal<string | null>(null);

  productId = '';
  quantity = 1;
  ruleBrand = '';
  ruleLine = '';
  ruleYear: number | null = null;
  ruleEngine = '';
  ruleVersion = '';
  ruleEffect: SuggestionRuleEffect = 'ADJUST_QUANTITY';
  ruleQuantity = 1;
  ruleSubstituteId = '';

  readonly activeProducts = computed(() =>
    this.products().filter((product) => product.status === 'ACTIVE'),
  );

  ngOnInit(): void {
    this.reload();
  }

  reload(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.loadError.set('No se indicó el tipo de servicio.');
      this.loading.set(false);
      return;
    }
    this.loading.set(true);
    this.loadError.set(null);
    const businessId = this.auth.businessId();
    forkJoin({
      types: this.catalog.list(businessId),
      products: this.inventory.listProducts(businessId, { pageSize: 200 }),
      items: this.suggestions.list(businessId, id),
      rules: this.suggestions.listRules(businessId),
    }).subscribe({
      next: ({ types, products, items, rules }) => {
        const service = types.find((item) => item.id === id) ?? null;
        if (!service) {
          this.loadError.set('No se encontró el tipo de servicio.');
          this.loading.set(false);
          return;
        }
        this.service.set(service);
        this.breadcrumbs.setCurrentLabel(service.name);
        this.products.set(products.items);
        this.items.set(items);
        const ids = new Set(items.map((item) => item.id));
        this.rules.set(rules.filter((rule) => ids.has(rule.suggestionId)));
        this.loading.set(false);
      },
      error: (err: Error) => {
        this.loadError.set(err.message || 'No se pudieron cargar las sugerencias.');
        this.loading.set(false);
      },
    });
  }

  productOf(id: string): Product | undefined {
    return this.products().find((product) => product.id === id);
  }

  rulesOf(suggestionId: string): ServiceProductVehicleRule[] {
    return this.rules().filter((rule) => rule.suggestionId === suggestionId);
  }

  ruleLabel(rule: ServiceProductVehicleRule): string {
    const parts = [rule.brand, rule.line, rule.year, rule.engineCapacity, rule.version].filter(
      (part) => part != null && String(part).trim() !== '',
    );
    return parts.length ? parts.join(' · ') : 'Sin criterios';
  }

  addSuggestion(): void {
    const service = this.service();
    const product = this.productOf(this.productId);
    if (!service || !product) {
      this.formError.set('Elige un producto activo.');
      return;
    }
    this.formError.set(null);
    this.suggestions
      .create(this.auth.businessId(), {
        serviceTypeId: service.id,
        productId: product.id,
        defaultQuantity: Number(this.quantity),
        unit: product.unit,
        status: 'ACTIVE',
      })
      .subscribe({
        next: () => {
          this.productId = '';
          this.quantity = 1;
          this.reload();
        },
        error: (err: Error) =>
          this.formError.set(err.message || 'No se pudo agregar la sugerencia'),
      });
  }

  setStatus(item: ServiceProductSuggestion, status: 'ACTIVE' | 'INACTIVE'): void {
    this.suggestions.update(this.auth.businessId(), item.id, { status }).subscribe({
      next: () => this.reload(),
      error: (err: Error) =>
        this.formError.set(err.message || 'No se pudo actualizar la sugerencia'),
    });
  }

  toggleRule(suggestionId: string): void {
    this.formError.set(null);
    this.openRuleFor.set(this.openRuleFor() === suggestionId ? null : suggestionId);
  }

  addRule(suggestion: ServiceProductSuggestion): void {
    this.formError.set(null);
    this.suggestions
      .createRule(this.auth.businessId(), {
        suggestionId: suggestion.id,
        serviceTypeId: suggestion.serviceTypeId,
        brand: this.ruleBrand.trim() || undefined,
        line: this.ruleLine.trim() || undefined,
        year: this.ruleYear || undefined,
        engineCapacity: this.ruleEngine.trim() || undefined,
        version: this.ruleVersion.trim() || undefined,
        effect: this.ruleEffect,
        quantity: Number(this.ruleQuantity),
        substituteProductId: this.ruleEffect === 'SUBSTITUTE' ? this.ruleSubstituteId : undefined,
        status: 'ACTIVE',
      })
      .subscribe({
        next: () => {
          this.openRuleFor.set(null);
          this.ruleBrand = '';
          this.ruleLine = '';
          this.ruleYear = null;
          this.ruleEngine = '';
          this.ruleVersion = '';
          this.ruleSubstituteId = '';
          this.reload();
        },
        error: (err: Error) => this.formError.set(err.message || 'No se pudo guardar la regla'),
      });
  }

  deactivateRule(rule: ServiceProductVehicleRule): void {
    this.suggestions.updateRule(this.auth.businessId(), rule.id, { status: 'INACTIVE' }).subscribe({
      next: () => this.reload(),
      error: (err: Error) => this.formError.set(err.message || 'No se pudo desactivar la regla'),
    });
  }
}
