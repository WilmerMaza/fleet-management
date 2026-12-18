/**
 * Marca blanca del negocio (contrato 27-branding).
 *
 * `isDefault: true` = el negocio usa la marca KONTI. Logo e isotipo se
 * suben aparte (`PUT …/branding/assets/:kind`, multipart) y el API los
 * guarda como PNG en R2; el PUT de marca solo cambia colores y nombre.
 */
export interface BusinessBranding {
  displayName: string | null;
  /** `#RRGGBB`. Contraste AA con texto blanco. */
  primaryColor: string;
  /** `#RRGGBB`. Contraste AA con tinta `#0F172A`. */
  accentColor: string;
  /** `#RRGGBB`. Fondo de la barra lateral; contraste AA con texto blanco. */
  sidebarColor?: string | null;
  logoUrl: string | null;
  symbolUrl: string | null;
  isDefault: boolean;
  updatedAt: string | null;
}

/** `logo` = horizontal (portal); `symbol` = isotipo cuadrado (menú, favicon). */
export type BrandAssetKind = 'logo' | 'symbol';

export interface UpdateBusinessBrandingPayload {
  displayName?: string;
  primaryColor: string;
  accentColor: string;
  sidebarColor?: string;
}
