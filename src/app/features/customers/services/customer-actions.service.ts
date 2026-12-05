/**
 * Acciones de escritura sobre clientes compartidas por listado, consulta y
 * formulario.
 *
 * `save` crea (con estado ACTIVE) o actualiza solo los campos del formulario
 * (el tipo y el estado no se envían en la edición, DC-9/DC-12). Por defecto
 * avisa con toast; el formulario usa `{ notify: false }` y `dialogs.result`.
 * Los errores se propagan para el mensaje en línea sin perder lo escrito.
 *
 * `changeStatus` inactiva (con confirmación, DC-10) o activa (sin ella,
 * DC-11) mediante `update(..., { status })`: no hay borrado físico (n.º 18).
 * El resultado distingue cancelado / actualizado / fallido para que quien
 * llama decida dónde devolver el foco.
 *
 * Relacionados: customer-form.page.ts, constants/customer-form.constants.ts.
 */
import { inject, Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { catchError, map, switchMap, tap } from 'rxjs/operators';
import { AuthService } from '../../../core/auth/auth.service';
import { Customer, customerDisplayName, EntityStatus } from '../../../data-access/models';
import { CUSTOMER_REPOSITORY } from '../../../data-access/tokens/repositories.tokens';
import { FleetDialogService } from '../../../shared/dialogs/fleet-dialog.service';
import { FleetToastService } from '../../../shared/toast/fleet-toast.service';
import { CUSTOMER_STATUS_ERROR, CUSTOMER_TOASTS } from '../constants/customer-form.constants';
import { CustomerFormSubmit } from '../utils/customer-form-payload';

export type CustomerStatusChangeResult =
  { outcome: 'cancelled' } | { outcome: 'failed' } | { outcome: 'updated'; customer: Customer };

@Injectable({ providedIn: 'root' })
export class CustomerActionsService {
  private readonly dialogs = inject(FleetDialogService);
  private readonly repo = inject(CUSTOMER_REPOSITORY);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(FleetToastService);

  /**
   * Alta si `existing` es `null`; edición en otro caso. Emite el cliente guardado.
   * @param options.notify `false` cuando la página muestra diálogo de resultado.
   */
  save(
    existing: Customer | null,
    submit: CustomerFormSubmit,
    options: { notify?: boolean } = {},
  ): Observable<Customer> {
    const notify = options.notify !== false;
    const businessId = this.auth.businessId();
    const request$ = existing
      ? this.repo.update(businessId, existing.id, submit.fields)
      : this.repo.create(businessId, { ...submit.fields, type: submit.type, status: 'ACTIVE' });
    return request$.pipe(
      tap(() => {
        if (notify) {
          this.toast.success(existing ? CUSTOMER_TOASTS.updated : CUSTOMER_TOASTS.created);
        }
      }),
    );
  }

  changeStatus(customer: Customer): Observable<CustomerStatusChangeResult> {
    const next: EntityStatus = customer.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    const confirmed$ =
      next === 'INACTIVE'
        ? this.dialogs
            .confirm({
              title: '¿Inactivar cliente?',
              message: `${customerDisplayName(customer)} quedará inactivo. Podrás activarlo de nuevo cuando quieras.`,
              confirmLabel: 'Inactivar',
              tone: 'warning',
            })
            .pipe(map((ok) => ok === true))
        : of(true);

    return confirmed$.pipe(
      switchMap((ok): Observable<CustomerStatusChangeResult> => {
        if (!ok) {
          return of({ outcome: 'cancelled' });
        }
        return this.repo.update(this.auth.businessId(), customer.id, { status: next }).pipe(
          tap(() =>
            this.toast.success(
              next === 'INACTIVE' ? CUSTOMER_TOASTS.deactivated : CUSTOMER_TOASTS.activated,
            ),
          ),
          map((updated): CustomerStatusChangeResult => ({ outcome: 'updated', customer: updated })),
          catchError(() => {
            this.toast.error(CUSTOMER_STATUS_ERROR);
            return of<CustomerStatusChangeResult>({ outcome: 'failed' });
          }),
        );
      }),
    );
  }
}
