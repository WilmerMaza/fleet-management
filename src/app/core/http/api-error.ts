/**
 * Traduce el cuerpo de error del API KONTI a un Error de UI.
 */
import { HttpErrorResponse } from '@angular/common/http';
import { BusinessSelectionRequiredError } from '../../data-access/models';

export function toApiError(error: unknown): Error {
  if (!(error instanceof HttpErrorResponse)) {
    return error instanceof Error ? error : new Error('Error de red');
  }
  const body = error.error as {
    code?: string;
    message?: string;
    details?: { businesses?: { id: string; name: string }[] };
  };
  if (error.status === 409 && body?.code === 'SELECT_BUSINESS') {
    return new BusinessSelectionRequiredError(body.details?.businesses ?? []);
  }
  return new Error(body?.message || error.message || 'No se pudo completar la operación');
}
