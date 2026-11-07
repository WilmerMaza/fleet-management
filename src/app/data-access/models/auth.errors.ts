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
