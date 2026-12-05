/**
 * Acciones de escritura sobre vehículos compartidas por listado, hoja de vida
 * y formulario.
 *
 * `save` crea (con flota nula y estado ACTIVE) o actualiza solo los campos
 * del formulario (el estado no se envía en la edición). Por defecto avisa con
 * toast; el formulario usa `{ notify: false }` y muestra `dialogs.result`.
 * Los errores se propagan para el mensaje en línea sin perder lo escrito.
 *
 * `changeStatus` inactiva (con confirmación) o activa (sin ella) mediante
 * `update(..., { status })`: no hay borrado físico (n.º 18).
 *
 * Relacionados: vehicle-form.page.ts, constants/vehicle-form.constants.ts.
 */
import { inject, Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { catchError, map, switchMap, tap } from 'rxjs/operators';
import { AuthService } from '../../../core/auth/auth.service';
import { EntityStatus, Vehicle } from '../../../data-access/models';
import { VEHICLE_REPOSITORY } from '../../../data-access/tokens/repositories.tokens';
import { FleetDialogService } from '../../../shared/dialogs/fleet-dialog.service';
import { FleetToastService } from '../../../shared/toast/fleet-toast.service';
import { VEHICLE_STATUS_ERROR, VEHICLE_TOASTS } from '../constants/vehicle-form.constants';
import { buildVehicleCreatePayload, VehicleFormSubmit } from '../utils/vehicle-form-payload';

export type VehicleStatusChangeResult =
  { outcome: 'cancelled' } | { outcome: 'failed' } | { outcome: 'updated'; vehicle: Vehicle };

@Injectable({ providedIn: 'root' })
export class VehicleActionsService {
  private readonly dialogs = inject(FleetDialogService);
  private readonly repo = inject(VEHICLE_REPOSITORY);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(FleetToastService);

  /**
   * Alta si `existing` es `null`; edición en otro caso. Emite el vehículo guardado.
   * @param options.notify `false` cuando la página muestra diálogo de resultado.
   */
  save(
    existing: Vehicle | null,
    submit: VehicleFormSubmit,
    options: { notify?: boolean } = {},
  ): Observable<Vehicle> {
    const notify = options.notify !== false;
    const businessId = this.auth.businessId();
    const request$ = existing
      ? this.repo.update(businessId, existing.id, submit.fields)
      : this.repo.create(businessId, buildVehicleCreatePayload(submit.fields));
    return request$.pipe(
      tap(() => {
        if (notify) {
          this.toast.success(existing ? VEHICLE_TOASTS.updated : VEHICLE_TOASTS.created);
        }
      }),
    );
  }

  changeStatus(vehicle: Vehicle): Observable<VehicleStatusChangeResult> {
    const next: EntityStatus = vehicle.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    const confirmed$ =
      next === 'INACTIVE'
        ? this.dialogs
            .confirm({
              title: '¿Inactivar vehículo?',
              message: `${vehicle.plate} quedará inactivo. Podrás activarlo de nuevo cuando quieras.`,
              confirmLabel: 'Inactivar',
              tone: 'warning',
            })
            .pipe(map((ok) => ok === true))
        : of(true);

    return confirmed$.pipe(
      switchMap((ok): Observable<VehicleStatusChangeResult> => {
        if (!ok) {
          return of({ outcome: 'cancelled' });
        }
        return this.repo.update(this.auth.businessId(), vehicle.id, { status: next }).pipe(
          tap(() =>
            this.toast.success(
              next === 'INACTIVE' ? VEHICLE_TOASTS.deactivated : VEHICLE_TOASTS.activated,
            ),
          ),
          map((updated): VehicleStatusChangeResult => ({ outcome: 'updated', vehicle: updated })),
          catchError(() => {
            this.toast.error(VEHICLE_STATUS_ERROR);
            return of<VehicleStatusChangeResult>({ outcome: 'failed' });
          }),
        );
      }),
    );
  }
}
