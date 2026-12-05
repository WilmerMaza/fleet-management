/**
 * El login validó la identidad pero hay más de un negocio activo.
 *
 * El front muestra el selector y reintenta con `businessId`. El API real
 * responde 409 `SELECT_BUSINESS` con la misma lista.
 */
export class BusinessSelectionRequiredError extends Error {
  readonly code = 'SELECT_BUSINESS' as const;

  constructor(readonly businesses: readonly { id: string; name: string }[]) {
    super('Esta cuenta opera en más de un negocio. Elige a cuál entrar.');
    this.name = 'BusinessSelectionRequiredError';
  }
}

/**
 * Google reconoce el correo pero la cuenta KONTI ya existe con contraseña.
 * El login guarda el ID token y pide la contraseña para vincular (D3).
 */
export class AccountExistsError extends Error {
  readonly code = 'ACCOUNT_EXISTS' as const;

  constructor() {
    super('Esta cuenta ya tiene contraseña. Introdúcela abajo para vincular Google y entrar.');
    this.name = 'AccountExistsError';
  }
}

export function isBusinessSelectionRequired(
  error: unknown,
): error is BusinessSelectionRequiredError {
  if (error instanceof BusinessSelectionRequiredError) {
    return true;
  }
  if (typeof error !== 'object' || error === null) {
    return false;
  }
  const candidate = error as { code?: string; name?: string; businesses?: unknown };
  return (
    (candidate.code === 'SELECT_BUSINESS' || candidate.name === 'BusinessSelectionRequiredError') &&
    Array.isArray(candidate.businesses)
  );
}

export function isAccountExistsError(error: unknown): error is AccountExistsError {
  if (error instanceof AccountExistsError) {
    return true;
  }
  if (typeof error !== 'object' || error === null) {
    return false;
  }
  const candidate = error as { code?: string; name?: string };
  return candidate.code === 'ACCOUNT_EXISTS' || candidate.name === 'AccountExistsError';
}
