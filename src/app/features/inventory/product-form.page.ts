/**
 * Página de alta (`/app/inventory/new`) y edición (`/app/inventory/:id/edit`).
 *
 * El formulario es `app-product-form`; aquí viven carga, `ProductActionsService`,
 * estado de guardado y navegación. Precio comercial = `price` → API `salePrice`.
 *
 * Relacionados: components/product-form, services/product-actions.service.ts.
 */
import {
  Component,
  computed,
  DestroyRef,
  HostListener,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Observable } from 'rxjs';
import { finalize, map, shareReplay, switchMap } from 'rxjs/operators';
import { AuthService } from '../../core/auth/auth.service';
import { UnsavedChangesAware } from '../../core/guards/unsaved-changes.guard';
import { BreadcrumbService } from '../../core/navigation/breadcrumb.service';
import { APP_ROUTES } from '../../core/navigation/routes';
import { Product } from '../../data-access/models';
import { INVENTORY_REPOSITORY } from '../../data-access/tokens/repositories.tokens';
import { FleetDialogService } from '../../shared/dialogs/fleet-dialog.service';
import { FleetPageHeaderComponent } from '../../shared/page-header/fleet-page-header';
import { FleetSkeletonComponent } from '../../shared/skeleton/fleet-skeleton';
import { ProductFormComponent } from './components/product-form/product-form';
import {
  PRODUCT_DISCARD_CONFIRM,
  PRODUCT_FORM_PAGE_COPY,
  PRODUCT_LOAD_ERROR,
  PRODUCT_NOT_FOUND_LABEL,
  PRODUCT_NOT_FOUND_TITLE,
  PRODUCT_SAVE_ERROR,
  PRODUCT_SAVE_RESULT,
} from './constants/product-form.constants';
import { ProductActionsService } from './services/product-actions.service';
import { ProductFormSubmit } from './utils/product-form-payload';

@Component({
  selector: 'app-product-form-page',
  imports: [
    FleetPageHeaderComponent,
    FleetSkeletonComponent,
    ProductFormComponent,
    MatButtonModule,
    RouterLink,
  ],
  templateUrl: './product-form.page.html',
  styleUrl: './product-form.page.scss',
})
export class ProductFormPage implements UnsavedChangesAware {
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  private readonly repo = inject(INVENTORY_REPOSITORY);
  private readonly actions = inject(ProductActionsService);
  private readonly dialogs = inject(FleetDialogService);
  private readonly breadcrumbs = inject(BreadcrumbService);
  private readonly documentTitle = inject(Title);
  private readonly destroyRef = inject(DestroyRef);
  private readonly form = viewChild(ProductFormComponent);

  private readonly productId = inject(ActivatedRoute).snapshot.paramMap.get('id');
  private leaveAllowed = false;
  private leavePrompt$: Observable<boolean> | null = null;

  readonly editing = this.productId !== null;
  readonly copy = this.editing ? PRODUCT_FORM_PAGE_COPY.edit : PRODUCT_FORM_PAGE_COPY.create;

  readonly product = signal<Product | null>(null);
  readonly loading = signal(this.editing);
  readonly loadError = signal<string | null>(null);
  readonly saving = signal(false);
  readonly serverError = signal<string | null>(null);

  readonly description = computed(() => {
    const p = this.product();
    if (!this.editing || !p) {
      return this.copy.description;
    }
    return `${p.sku} · ${this.copy.description}`;
  });

  constructor() {
    if (this.editing && this.productId) {
      this.load(this.productId);
    }
  }

  @HostListener('window:beforeunload', ['$event'])
  onBeforeUnload(event: BeforeUnloadEvent): void {
    if (this.hasUnsavedChanges()) {
      event.preventDefault();
      event.returnValue = '';
    }
  }

  canLeave(): boolean | Observable<boolean> {
    if (!this.hasUnsavedChanges() || !this.auth.user()) {
      return true;
    }
    this.leavePrompt$ ??= this.dialogs.confirm(PRODUCT_DISCARD_CONFIRM).pipe(
      map((discard) => discard === true),
      finalize(() => (this.leavePrompt$ = null)),
      shareReplay({ bufferSize: 1, refCount: false }),
    );
    return this.leavePrompt$;
  }

  retry(): void {
    if (this.productId) {
      this.load(this.productId);
    }
  }

  onSubmit(submit: ProductFormSubmit): void {
    if (this.saving()) {
      return;
    }
    if (this.editing && !submit.changed) {
      this.leaveAllowed = true;
      void this.router.navigateByUrl(APP_ROUTES.inventory);
      return;
    }

    this.serverError.set(null);
    this.saving.set(true);
    const request$ = this.editing
      ? this.actions.update(this.productId!, submit, { notify: false })
      : this.actions.save(submit, { notify: false });
    const resultCopy = this.editing ? PRODUCT_SAVE_RESULT.updated : PRODUCT_SAVE_RESULT.created;

    request$
      .pipe(
        switchMap((saved) => {
          this.leaveAllowed = true;
          this.saving.set(false);
          return this.dialogs.result(resultCopy).pipe(map(() => saved));
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          void this.router.navigateByUrl(APP_ROUTES.inventory, { replaceUrl: true });
        },
        error: (err: unknown) => {
          this.saving.set(false);
          this.serverError.set(
            err instanceof Error && err.message ? err.message : PRODUCT_SAVE_ERROR,
          );
        },
      });
  }

  cancel(): void {
    void this.router.navigateByUrl(APP_ROUTES.inventory);
  }

  private load(id: string): void {
    this.loading.set(true);
    this.loadError.set(null);
    this.repo
      .getProduct(this.auth.businessId(), id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (product) => {
          this.product.set(product);
          this.loading.set(false);
          this.breadcrumbs.setCurrentLabel(product.name);
          this.documentTitle.setTitle(`${product.name} · Editar · KONTI`);
        },
        error: () => {
          this.loading.set(false);
          this.loadError.set(PRODUCT_LOAD_ERROR);
          this.breadcrumbs.setCurrentLabel(PRODUCT_NOT_FOUND_TITLE);
        },
      });
  }

  private hasUnsavedChanges(): boolean {
    return !this.leaveAllowed && (this.form()?.hasChanges() ?? false);
  }

  readonly notFoundTitle = PRODUCT_NOT_FOUND_TITLE;
  readonly notFoundLabel = PRODUCT_NOT_FOUND_LABEL;
  readonly inventoryPath = APP_ROUTES.inventory;
}
