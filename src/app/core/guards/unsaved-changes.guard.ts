/**
 * Guard de salida para páginas con formularios editables.
 *
 * La página decide: `canLeave()` devuelve `true` si no hay cambios reales (o
 * ya se guardaron) y, si los hay, un observable con la respuesta del usuario a
 * la confirmación de descarte. El guard no abre diálogos por su cuenta para
 * que cada formulario tenga un único punto de confirmación (Cancelar, enlaces,
 * breadcrumbs y "Atrás" del navegador pasan todos por aquí).
 *
 * Recarga y cierre de pestaña no pasan por el router: cada página los cubre
 * con `beforeunload`.
 *
 * Relacionados: features/customers/customer-form.page.ts, app.routes.ts.
 */
import { CanDeactivateFn } from '@angular/router';
import { Observable } from 'rxjs';

export interface UnsavedChangesAware {
  canLeave(): boolean | Observable<boolean>;
}

export const unsavedChangesGuard: CanDeactivateFn<UnsavedChangesAware> = (component) =>
  component?.canLeave() ?? true;
