/**
 * Lógica pura del registro ágil de visitas (QR o cédula escrita).
 *
 * Normaliza el código igual que el API (`card-scan-code.ts`) y decide qué hacer
 * tras la búsqueda: registrar solo, pedir confirmación, elegir tarjeta o afiliar.
 *
 * Se mantiene fuera del componente para probar sin DOM ni cámara y para que la
 * regla de auto-registro (una sola tarjeta activa, sin visita reciente) sea explícita.
 */
import { LoyaltyCard, LoyaltyCardLookup, LoyaltyWalletProvider } from '../../../data-access/models';

export const SCAN_CODE_MAX_LENGTH = 40;

/** Ventana en la que una visita previa obliga a confirmar (evita doble escaneo del mismo cliente). */
export const RECENT_VISIT_WINDOW_MS = 5 * 60 * 1000;

export type ScanCustomer = LoyaltyCardLookup['customer'];

export interface ScanOption {
  customer: ScanCustomer;
  card: LoyaltyCard;
}

export type ScanDecision =
  | { kind: 'not-found' }
  | { kind: 'auto'; option: ScanOption }
  | { kind: 'confirm-recent'; option: ScanOption }
  | { kind: 'pick'; options: ScanOption[] }
  | { kind: 'no-cards'; customers: ScanCustomer[] };

/** Mayúsculas y solo `[0-9A-Z]`; vacío si no queda nada útil. */
export function normalizeScanCode(raw: string | null | undefined): string {
  return (raw ?? '')
    .toUpperCase()
    .replace(/[^0-9A-Z]/g, '')
    .slice(0, SCAN_CODE_MAX_LENGTH);
}

/** Últimos 4 caracteres visibles; el resto oculto (pantallas compartidas en cabina). */
export function maskScanCode(normalized: string): string {
  if (!normalized) return '';
  return normalized.length > 4 ? `•••• ${normalized.slice(-4)}` : '••••';
}

function isRecent(lastVisitAt: string | null, now: number): boolean {
  if (!lastVisitAt) return false;
  const at = Date.parse(lastVisitAt);
  return Number.isFinite(at) && now - at >= 0 && now - at < RECENT_VISIT_WINDOW_MS;
}

/**
 * Decide la acción tras buscar por documento.
 *
 * `auto` solo con escaneo, un único cliente y una única tarjeta de programa activo
 * sin visita en los últimos minutos. Escribir el documento nunca registra solo.
 */
export function decideScanAction(
  lookups: readonly LoyaltyCardLookup[],
  options: { fromScan: boolean; now?: number },
): ScanDecision {
  if (lookups.length === 0) {
    return { kind: 'not-found' };
  }
  const now = options.now ?? Date.now();
  const usable: ScanOption[] = lookups.flatMap((row) =>
    row.cards
      .filter((card) => card.programStatus === 'ACTIVE')
      .map((card) => ({ customer: row.customer, card })),
  );

  if (usable.length === 0) {
    return { kind: 'no-cards', customers: lookups.map((row) => row.customer) };
  }
  if (usable.length > 1) {
    return { kind: 'pick', options: usable };
  }
  const [only] = usable;
  if (isRecent(only.card.lastVisitAt, now)) {
    return { kind: 'confirm-recent', option: only };
  }
  return options.fromScan ? { kind: 'auto', option: only } : { kind: 'pick', options: usable };
}

/**
 * Orden de proveedores Wallet para emitir el pase: primero el del teléfono del
 * cliente (Apple en iPhone/iPad), luego el otro si también está configurado.
 * Vacío si Wallet no está configurado en el API.
 */
export function orderWalletProviders(
  status: { apple: boolean; google: boolean },
  prefersApple: boolean,
): LoyaltyWalletProvider[] {
  const preferred: LoyaltyWalletProvider = prefersApple ? 'APPLE' : 'GOOGLE';
  const secondary: LoyaltyWalletProvider = prefersApple ? 'GOOGLE' : 'APPLE';
  const enabled = (provider: LoyaltyWalletProvider): boolean =>
    provider === 'APPLE' ? status.apple : status.google;
  return [preferred, secondary].filter(enabled);
}

/** Clave única por intento: el API la usa para no duplicar si la red reintenta. */
export function scanIdempotencyKey(cardId: string, fromScan: boolean): string {
  return `${fromScan ? 'scan' : 'desk'}-${cardId}-${crypto.randomUUID()}`;
}
