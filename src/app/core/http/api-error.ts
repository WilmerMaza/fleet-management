/**
 * Traduce el cuerpo de error del API KONTI a un Error de UI.
 *
 * El cuerpo puede llegar como objeto (JSON), como texto (`responseType: 'text'`,
 * que entrega el JSON del error sin parsear) o como Blob (`responseType: 'blob'`).
 * Se usa el `message` del API cuando existe; si no, un mensaje por estado. Nunca
 * se muestra `HttpErrorResponse.message` («Http failure response for <url>…»):
 * expone la URL y no ayuda al usuario. El error HTTP original queda en `cause`
 * para diagnóstico.
 */
import { HttpErrorResponse } from '@angular/common/http';
import { AccountExistsError, BusinessSelectionRequiredError } from '../../data-access/models';

interface ApiErrorBody {
  code?: string;
  message?: string | string[];
  details?: { businesses?: { id: string; name: string }[] };
}

const OFFLINE_MESSAGE = 'No hay conexión con el servidor. Revisa tu red e inténtalo de nuevo.';
const SERVER_MESSAGE =
  'El servidor no pudo completar la operación. Inténtalo de nuevo en unos minutos.';
const GENERIC_MESSAGE = 'No se pudo completar la operación';

export function toApiError(error: unknown): Error {
  if (!(error instanceof HttpErrorResponse)) {
    return error instanceof Error ? error : new Error('Error de red');
  }
  const body = parseBody(error.error);
  if (error.status === 409 && body?.code === 'SELECT_BUSINESS') {
    return new BusinessSelectionRequiredError(body.details?.businesses ?? []);
  }
  if (error.status === 409 && body?.code === 'ACCOUNT_EXISTS') {
    return new AccountExistsError();
  }
  return new Error(bodyMessage(body) ?? fallbackMessage(error.status), { cause: error });
}

function parseBody(raw: unknown): ApiErrorBody | null {
  if (typeof raw === 'string') {
    try {
      const parsed: unknown = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? (parsed as ApiErrorBody) : null;
    } catch {
      return null;
    }
  }
  return raw && typeof raw === 'object' && !(raw instanceof Blob) ? (raw as ApiErrorBody) : null;
}

function bodyMessage(body: ApiErrorBody | null): string | null {
  const message = body?.message;
  const text = Array.isArray(message)
    ? message.filter((m) => typeof m === 'string').join('. ')
    : typeof message === 'string'
      ? message
      : '';
  return text.trim() || null;
}

function fallbackMessage(status: number): string {
  if (status === 0) return OFFLINE_MESSAGE;
  if (status >= 500) return SERVER_MESSAGE;
  return GENERIC_MESSAGE;
}
