/**
 * Almacenamiento del token CSRF (no es el refresh; solo anti-CSRF D4).
 *
 * `sessionStorage` sobrevive F5 / reload de `ng serve` en la misma pestaña.
 */
export const CSRF_STORAGE_KEY = 'konti.csrfToken';

export function persistCsrfToken(token: string | undefined): void {
  try {
    if (token) {
      sessionStorage.setItem(CSRF_STORAGE_KEY, token);
    } else {
      sessionStorage.removeItem(CSRF_STORAGE_KEY);
    }
  } catch {
    /* ignore quota / private mode */
  }
}

export function clearCsrfToken(): void {
  persistCsrfToken(undefined);
}

export function readCsrfToken(): string {
  try {
    return sessionStorage.getItem(CSRF_STORAGE_KEY) ?? '';
  } catch {
    return '';
  }
}
