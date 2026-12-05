/**
 * Página de alta (`/app/customers/new`) y edición (`/app/customers/:id/edit`).
 *
 * Una sola página para los dos modos: sin `:id` es alta; con `:id` carga el
 * cliente con `getById` (skeleton mientras carga, estado de página si falla).
 * El formulario es `app-customer-form`; aquí viven la llamada a
 * `CustomerActionsService.save`, el estado de guardado y la navegación.
 *
 * Flujo:
 * - Alta/edición correcta → diálogo de resultado → ficha del cliente.
 * - Sin cambios reales no se llama a `update` (AU-F5): se vuelve a la ficha.
 * - Error al guardar → se queda en el formulario con el mensaje en línea y
 *   los valores intactos. `saving` bloquea envíos duplicados.
 * - Cancelar → listado (alta) o consulta (edición).
 *
 * Protección de datos (AU-F4): `unsavedChangesGuard` llama a `canLeave()` en
 * cualquier navegación interna (Cancelar, menú, breadcrumbs, "Atrás") y
 * muestra la única confirmación "¿Descartar cambios?" solo si hay cambios
 * reales. Una navegación repetida mientras la confirmación está abierta
 * reutiliza la misma. Recarga y cierre de pestaña usan `beforeunload`. No se
 * guardan borradores: contienen datos personales.
 *
 * Relacionados: components/customer-form, core/guards/unsaved-changes.guard.ts,
 * services/customer-actions.service.ts, CUSTOMERS_CRUD_AUDIT.md.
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
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, Router } from '@angular/router';
import { Observable } from 'rxjs';
import { finalize, map, shareReplay, switchMap } from 'rxjs/operators';
import { AuthService } from '../../core/auth/auth.service';
import { UnsavedChangesAware } from '../../core/guards/unsaved-changes.guard';
import { BreadcrumbService } from '../../core/navigation/breadcrumb.service';
import { APP_ROUTES, customerDetailPath } from '../../core/navigation/routes';
import { Customer, customerDisplayName } from '../../data-access/models';
import { CUSTOMER_REPOSITORY } from '../../data-access/tokens/repositories.tokens';
import { FleetDialogService } from '../../shared/dialogs/fleet-dialog.service';
import { FleetPageHeaderComponent } from '../../shared/page-header/fleet-page-header';
import { FleetSkeletonComponent } from '../../shared/skeleton/fleet-skeleton';
import { CustomerFormComponent } from './components/customer-form/customer-form';
import { CustomerLoadErrorComponent } from './components/customer-load-error/customer-load-error';
import {
  CUSTOMER_DISCARD_CONFIRM,
  CUSTOMER_FORM_PAGE_COPY,
  CUSTOMER_LOAD_ERROR,
  CUSTOMER_NOT_FOUND_LABEL,
  CUSTOMER_NOT_FOUND_TITLE,
  CUSTOMER_SAVE_ERROR,
  CUSTOMER_SAVE_RESULT,
} from './constants/customer-form.constants';
import { CustomerActionsService } from './services/customer-actions.service';
import { customerDocumentLabel } from './utils/customer-format';
import { CustomerFormSubmit } from './utils/customer-form-payload';

@Component({
  selector: 'app-customer-form-page',
  imports: [
    FleetPageHeaderComponent,
    FleetSkeletonComponent,
    CustomerFormComponent,
    CustomerLoadErrorComponent,
  ],
  templateUrl: './customer-form.page.html',
  styleUrl: './customer-form.page.scss',
})
export class CustomerFormPage implements UnsavedChangesAware {
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  private readonly repo = inject(CUSTOMER_REPOSITORY);
  private readonly actions = inject(CustomerActionsService);
  private readonly dialogs = inject(FleetDialogService);
  private readonly breadcrumbs = inject(BreadcrumbService);
  private readonly documentTitle = inject(Title);
  private readonly destroyRef = inject(DestroyRef);
  private readonly form = viewChild(CustomerFormComponent);

  /** `null` en el alta. */
  private readonly customerId = inject(ActivatedRoute).snapshot.paramMap.get('id');
  /** Tras guardar, la navegación a la consulta no pregunta. */
  private leaveAllowed = false;
  private leavePrompt$: Observable<boolean> | null = null;

  readonly editing = this.customerId !== null;
  readonly copy = this.editing ? CUSTOMER_FORM_PAGE_COPY.edit : CUSTOMER_FORM_PAGE_COPY.create;

  readonly customer = signal<Customer | null>(null);
  readonly loading = signal(this.editing);
  readonly loadError = signal<string | null>(null);
  readonly saving = signal(false);
  readonly serverError = signal<string | null>(null);

  /** Alta: propósito de la pantalla. Edición: qué cliente se edita (AU-F8). */
  readonly description = computed(() => {
    if (!this.editing) {
      return CUSTOMER_FORM_PAGE_COPY.create.description;
    }
    const c = this.customer();
    return c ? `${customerDisplayName(c)} · ${customerDocumentLabel(c)}` : null;
  });

  constructor() {
    if (this.customerId) {
      this.load(this.customerId);
    }
  }

  @HostListener('window:beforeunload', ['$event'])
  onBeforeUnload(event: BeforeUnloadEvent): void {
    if (this.hasUnsavedChanges()) {
      event.preventDefault();
      // Chrome < 119 y Safari solo muestran el aviso si `returnValue` tiene valor.
      event.returnValue = '';
    }
  }

  canLeave(): boolean | Observable<boolean> {
    // Sin sesión (logout ya ejecutado) la salida no se puede cancelar.
    if (!this.hasUnsavedChanges() || !this.auth.user()) {
      return true;
    }
    this.leavePrompt$ ??= this.dialogs.confirm(CUSTOMER_DISCARD_CONFIRM).pipe(
      map((discard) => discard === true),
      finalize(() => (this.leavePrompt$ = null)),
      shareReplay({ bufferSize: 1, refCount: false }),
    );
    return this.leavePrompt$;
  }

  retry(): void {
    if (this.customerId) {
      this.load(this.customerId);
    }
  }

  onSubmit(submit: CustomerFormSubmit): void {
    if (this.saving()) {
      return;
    }
    const current = this.customer();
    if (current && !submit.changed) {
      void this.router.navigateByUrl(customerDetailPath(current.id));
      return;
    }

    this.serverError.set(null);
    this.saving.set(true);
    const isCreate = !current;
    this.actions
      .save(current, submit, { notify: false })
      .pipe(
        switchMap((saved) => {
          this.leaveAllowed = true;
          this.saving.set(false);
          return this.dialogs
            .result(isCreate ? CUSTOMER_SAVE_RESULT.created : CUSTOMER_SAVE_RESULT.updated)
            .pipe(map(() => saved));
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (saved) => {
          // `replaceUrl`: "Atrás" desde la consulta no vuelve a abrir el formulario ya enviado.
          void this.router.navigateByUrl(customerDetailPath(saved.id), { replaceUrl: true });
        },
        error: (err: unknown) => {
          this.saving.set(false);
          this.serverError.set(
            err instanceof Error && err.message ? err.message : CUSTOMER_SAVE_ERROR,
          );
        },
      });
  }

  cancel(): void {
    const current = this.customer();
    void this.router.navigateByUrl(current ? customerDetailPath(current.id) : APP_ROUTES.customers);
  }

  private hasUnsavedChanges(): boolean {
    return !this.leaveAllowed && (this.form()?.hasChanges() ?? false);
  }

  private load(id: string): void {
    this.loading.set(true);
    this.loadError.set(null);
    this.repo
      .getById(this.auth.businessId(), id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (customer) => {
          this.customer.set(customer);
          this.loading.set(false);
        },
        error: (err: unknown) => {
          this.loadError.set(
            err instanceof Error && err.message ? err.message : CUSTOMER_LOAD_ERROR,
          );
          this.breadcrumbs.setCurrentLabel(CUSTOMER_NOT_FOUND_LABEL);
          this.documentTitle.setTitle(CUSTOMER_NOT_FOUND_TITLE);
          this.loading.set(false);
        },
      });
  }
}
