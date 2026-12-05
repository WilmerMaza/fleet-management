/**
 * Escritura de flotas: alta, edición, (in)activar, asignar y desasignar.
 *
 * Los errores de guardar se propagan al formulario. Asignar cierra la
 * asignación previa del vehículo (regla del mock/contrato).
 *
 * Relacionados: fleet-form.page.ts, fleet-detail.page.ts.
 */
import { inject, Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { catchError, map, switchMap, tap } from 'rxjs/operators';
import { AuthService } from '../../../core/auth/auth.service';
import { EntityStatus, Fleet } from '../../../data-access/models';
import { FLEET_REPOSITORY } from '../../../data-access/tokens/repositories.tokens';
import { FleetDialogService } from '../../../shared/dialogs/fleet-dialog.service';
import { FleetToastService } from '../../../shared/toast/fleet-toast.service';
import {
  FLEET_ASSIGN_ERROR,
  FLEET_STATUS_ERROR,
  FLEET_TOASTS,
  FLEET_UNASSIGN_ERROR,
} from '../constants/fleet-form.constants';
import { FleetFormSubmit } from '../utils/fleet-form-payload';

export type FleetStatusChangeResult =
  { outcome: 'cancelled' } | { outcome: 'failed' } | { outcome: 'updated'; fleet: Fleet };

@Injectable({ providedIn: 'root' })
export class FleetActionsService {
  private readonly dialogs = inject(FleetDialogService);
  private readonly repo = inject(FLEET_REPOSITORY);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(FleetToastService);

  save(existing: Fleet | null, submit: FleetFormSubmit): Observable<Fleet> {
    const businessId = this.auth.businessId();
    const request$ = existing
      ? this.repo.update(businessId, existing.id, {
          name: submit.fields.name,
          description: submit.fields.description,
        })
      : this.repo.create(businessId, {
          customerId: submit.fields.customerId,
          name: submit.fields.name,
          description: submit.fields.description,
          status: 'ACTIVE',
        });
    return request$.pipe(
      tap(() => this.toast.success(existing ? FLEET_TOASTS.updated : FLEET_TOASTS.created)),
    );
  }

  changeStatus(fleet: Fleet): Observable<FleetStatusChangeResult> {
    const next: EntityStatus = fleet.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    const confirmed$ =
      next === 'INACTIVE'
        ? this.dialogs
            .confirm({
              title: '¿Inactivar flota?',
              message: `${fleet.name} quedará inactiva. Podrás activarla de nuevo cuando quieras.`,
              confirmLabel: 'Inactivar',
              tone: 'warning',
            })
            .pipe(map((ok) => ok === true))
        : of(true);

    return confirmed$.pipe(
      switchMap((ok): Observable<FleetStatusChangeResult> => {
        if (!ok) {
          return of({ outcome: 'cancelled' });
        }
        return this.repo.update(this.auth.businessId(), fleet.id, { status: next }).pipe(
          tap(() =>
            this.toast.success(
              next === 'INACTIVE' ? FLEET_TOASTS.deactivated : FLEET_TOASTS.activated,
            ),
          ),
          map((updated): FleetStatusChangeResult => ({ outcome: 'updated', fleet: updated })),
          catchError(() => {
            this.toast.error(FLEET_STATUS_ERROR);
            return of<FleetStatusChangeResult>({ outcome: 'failed' });
          }),
        );
      }),
    );
  }

  assign(fleetId: string, vehicleId: string): Observable<boolean> {
    return this.repo.assignVehicle(this.auth.businessId(), fleetId, vehicleId).pipe(
      tap(() => this.toast.success(FLEET_TOASTS.assigned)),
      map(() => true),
      catchError((err: unknown) => {
        this.toast.error(err instanceof Error && err.message ? err.message : FLEET_ASSIGN_ERROR);
        return of(false);
      }),
    );
  }

  unassign(fleet: Fleet, plate: string, vehicleId: string): Observable<boolean> {
    return this.dialogs
      .confirm({
        title: '¿Quitar vehículo de la flota?',
        message: `${plate} dejará de pertenecer a ${fleet.name}. Podrás asignarlo de nuevo después.`,
        confirmLabel: 'Quitar',
        tone: 'warning',
      })
      .pipe(
        switchMap((ok) => {
          if (!ok) {
            return of(false);
          }
          return this.repo.unassignVehicle(this.auth.businessId(), fleet.id, vehicleId).pipe(
            tap(() => this.toast.success(FLEET_TOASTS.unassigned)),
            map(() => true),
            catchError((err: unknown) => {
              this.toast.error(
                err instanceof Error && err.message ? err.message : FLEET_UNASSIGN_ERROR,
              );
              return of(false);
            }),
          );
        }),
      );
  }
}
