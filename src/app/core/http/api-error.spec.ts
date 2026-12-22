/**
 * `toApiError`: mensajes de UI sin URL ni detalle técnico, con el error HTTP
 * original en `cause` y los errores de dominio (409) intactos.
 */
import { HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { AccountExistsError, BusinessSelectionRequiredError } from '../../data-access/models';
import { toApiError } from './api-error';

const URL = 'http://localhost:3000/api/v1/businesses/b1/loyalty/programs/p1/pass-design/preview';

function httpError(status: number, error: unknown): HttpErrorResponse {
  return new HttpErrorResponse({
    status,
    statusText: 'Error',
    url: URL,
    error,
    headers: new HttpHeaders(),
  });
}

describe('toApiError', () => {
  it('usa el message de un cuerpo JSON', () => {
    const err = toApiError(httpError(400, { code: 'VALIDATION', message: 'Nombre requerido' }));
    expect(err.message).toBe('Nombre requerido');
  });

  it('une los mensajes de validación en arreglo', () => {
    const err = toApiError(httpError(400, { message: ['Nombre requerido', 'Color inválido'] }));
    expect(err.message).toBe('Nombre requerido. Color inválido');
  });

  it('parsea el JSON de un cuerpo en texto (responseType: text)', () => {
    const body = JSON.stringify({ code: 'CONFLICT', message: 'El diseño cambió' });
    expect(toApiError(httpError(409, body)).message).toBe('El diseño cambió');
  });

  it('detecta SELECT_BUSINESS aunque el cuerpo llegue como texto', () => {
    const body = JSON.stringify({
      code: 'SELECT_BUSINESS',
      details: { businesses: [{ id: 'b1', name: 'Taller' }] },
    });
    expect(toApiError(httpError(409, body))).toBeInstanceOf(BusinessSelectionRequiredError);
  });

  it('conserva ACCOUNT_EXISTS', () => {
    expect(toApiError(httpError(409, { code: 'ACCOUNT_EXISTS' }))).toBeInstanceOf(
      AccountExistsError,
    );
  });

  it.each([
    ['texto no JSON', 400, '<html>Bad Request</html>'],
    ['Blob', 404, new Blob(['{}'])],
    ['sin cuerpo', 404, null],
    ['message vacío', 422, { message: '   ' }],
  ])('nunca expone la URL ni el detalle técnico (%s)', (_label, status, body) => {
    const err = toApiError(httpError(status as number, body));
    expect(err.message).toBe('No se pudo completar la operación');
    expect(err.message).not.toContain('http');
  });

  it('sin conexión (status 0) da un mensaje accionable', () => {
    const err = toApiError(httpError(0, new ProgressEvent('error')));
    expect(err.message).toMatch(/conexión/);
    expect(err.message).not.toContain(URL);
  });

  it('5xx sin mensaje usa un texto de servidor; con mensaje del API lo respeta', () => {
    expect(toApiError(httpError(502, 'Bad Gateway')).message).toMatch(/servidor/);
    expect(toApiError(httpError(500, { message: 'Error interno.' })).message).toBe(
      'Error interno.',
    );
  });

  it('guarda el error HTTP original en cause para diagnóstico', () => {
    const original = httpError(500, null);
    expect(toApiError(original).cause).toBe(original);
  });

  it('deja pasar errores que no son HTTP', () => {
    const plain = new Error('x');
    expect(toApiError(plain)).toBe(plain);
    expect(toApiError('raro').message).toBe('Error de red');
  });
});
