/**
 * Página de alta (`/app/vehicles/new`) y edición (`/app/vehicles/:id/edit`).
 *
 * Una sola página para los dos modos: sin `:id` es alta; con `:id` carga el
 * vehículo con `getById`. El formulario es `app-vehicle-form`; aquí viven la
 * llamada a `VehicleActionsService.save`, el estado de guardado y la
 * navegación.
 *
 * Flujo:
 * - Alta/edición correcta → diálogo de resultado → hoja de vida.
 * - Alta desde cliente (`?customerId=`) → precarga el select de cliente;
 *   Cancelar vuelve a la ficha del cliente.
 * - Sin cambios reales no se llama a `update`: se vuelve a la hoja.
 * - Error al guardar → se queda en el formulario con el mensaje en línea.
 * - Cancelar → listado (alta) o hoja de vida (edición).
 *
 * Protección de datos: `unsavedChangesGuard` llama a `canLeave()` y muestra
 * "¿Descartar cambios?" solo si hay cambios reales. Recarga y cierre de
 * pestaña usan `beforeunload`.
 *
 * Relacionados: components/vehicle-form, core/guards/unsaved-changes.guard.ts,
 * services/vehicle-actions.service.ts, VEHICLES_SPEC.md.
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
import { APP_ROUTES, customerDetailPath, vehicleLifePath } from '../../core/navigation/routes';
import { Customer, Vehicle } from '../../data-access/models';
import {
  CUSTOMER_REPOSITORY,
  VEHICLE_REPOSITORY,
} from '../../data-access/tokens/repositories.tokens';
import { FleetDialogService } from '../../shared/dialogs/fleet-dialog.service';
import { FleetPageHeaderComponent } from '../../shared/page-header/fleet-page-header';
import { FleetSkeletonComponent } from '../../shared/skeleton/fleet-skeleton';
import { VehicleFormComponent } from './components/vehicle-form/vehicle-form';
import { VehicleLoadErrorComponent } from './components/vehicle-load-error/vehicle-load-error';
import {
  VEHICLE_DISCARD_CONFIRM,
  VEHICLE_FORM_PAGE_COPY,
  VEHICLE_LOAD_ERROR,
  VEHICLE_NOT_FOUND_LABEL,
  VEHICLE_NOT_FOUND_TITLE,
  VEHICLE_SAVE_ERROR,
  VEHICLE_SAVE_RESULT,
} from './constants/vehicle-form.constants';
import { VehicleActionsService } from './services/vehicle-actions.service';
import { VehicleFormSubmit } from './utils/vehicle-form-payload';

@Component({
  selector: 'app-vehicle-form-page',
  imports: [
    FleetPageHeaderComponent,
    FleetSkeletonComponent,
    VehicleFormComponent,
    VehicleLoadErrorComponent,
  ],
  templateUrl: './vehicle-form.page.html',
  styleUrl: './vehicle-form.page.scss',
})
export class VehicleFormPage implements UnsavedChangesAware {
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  private readonly repo = inject(VEHICLE_REPOSITORY);
  private readonly customersRepo = inject(CUSTOMER_REPOSITORY);
  private readonly actions = inject(VehicleActionsService);
  private readonly dialogs = inject(FleetDialogService);
  private readonly breadcrumbs = inject(BreadcrumbService);
  private readonly documentTitle = inject(Title);
  private readonly destroyRef = inject(DestroyRef);
  private readonly form = viewChild(VehicleFormComponent);
  private readonly route = inject(ActivatedRoute);

  /** `null` en el alta. */
  private readonly vehicleId = this.route.snapshot.paramMap.get('id');
  /** Cliente de origen (`?customerId=`) solo en alta. */
  readonly presetCustomerId = this.vehicleId
    ? null
    : this.route.snapshot.queryParamMap.get('customerId');
  private leaveAllowed = false;
  private leavePrompt$: Observable<boolean> | null = null;

  readonly editing = this.vehicleId !== null;
  readonly copy = this.editing ? VEHICLE_FORM_PAGE_COPY.edit : VEHICLE_FORM_PAGE_COPY.create;

  readonly vehicle = signal<Vehicle | null>(null);
  readonly customers = signal<Customer[]>([]);
  readonly loading = signal(this.editing);
  readonly loadError = signal<string | null>(null);
  readonly saving = signal(false);
  readonly serverError = signal<string | null>(null);

  readonly description = computed(() => {
    if (!this.editing) {
      return VEHICLE_FORM_PAGE_COPY.create.description;
    }
    const v = this.vehicle();
    return v ? `${v.brand} ${v.line} · ${v.plate}` : null;
  });

  constructor() {
    this.customersRepo
      .list(this.auth.businessId())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((res) => this.customers.set(res.items));
    if (this.vehicleId) {
      this.load(this.vehicleId);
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
    this.leavePrompt$ ??= this.dialogs.confirm(VEHICLE_DISCARD_CONFIRM).pipe(
      map((discard) => discard === true),
      finalize(() => (this.leavePrompt$ = null)),
      shareReplay({ bufferSize: 1, refCount: false }),
    );
    return this.leavePrompt$;
  }

  retry(): void {
    if (this.vehicleId) {
      this.load(this.vehicleId);
    }
  }

  onSubmit(submit: VehicleFormSubmit): void {
    if (this.saving()) {
      return;
    }
    const current = this.vehicle();
    if (current && !submit.changed) {
      void this.router.navigateByUrl(vehicleLifePath(current.id));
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
            .result(isCreate ? VEHICLE_SAVE_RESULT.created : VEHICLE_SAVE_RESULT.updated)
            .pipe(map(() => saved));
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (saved) => {
          void this.router.navigateByUrl(vehicleLifePath(saved.id), { replaceUrl: true });
        },
        error: (err: unknown) => {
          this.saving.set(false);
          this.serverError.set(
            err instanceof Error && err.message ? err.message : VEHICLE_SAVE_ERROR,
          );
        },
      });
  }

  cancel(): void {
    const current = this.vehicle();
    if (current) {
      void this.router.navigateByUrl(vehicleLifePath(current.id));
      return;
    }
    // Si el alta vino desde un cliente, volver a su ficha.
    void this.router.navigateByUrl(
      this.presetCustomerId ? customerDetailPath(this.presetCustomerId) : APP_ROUTES.vehicles,
    );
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
        next: (vehicle) => {
          this.vehicle.set(vehicle);
          this.loading.set(false);
        },
        error: (err: unknown) => {
          this.loadError.set(
            err instanceof Error && err.message ? err.message : VEHICLE_LOAD_ERROR,
          );
          this.breadcrumbs.setCurrentLabel(VEHICLE_NOT_FOUND_LABEL);
          this.documentTitle.setTitle(VEHICLE_NOT_FOUND_TITLE);
          this.loading.set(false);
        },
      });
  }
}
