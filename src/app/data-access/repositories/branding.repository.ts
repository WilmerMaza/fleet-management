import { Observable } from 'rxjs';
import {
  BrandAssetKind,
  BusinessBranding,
  UpdateBusinessBrandingPayload,
} from '../models/branding.model';

export abstract class BrandingRepository {
  abstract get(businessId: string): Observable<BusinessBranding>;
  abstract update(
    businessId: string,
    payload: UpdateBusinessBrandingPayload,
  ): Observable<BusinessBranding>;
  /** Vuelve a la marca KONTI; responde la vista por defecto. */
  abstract reset(businessId: string): Observable<BusinessBranding>;
  /** PNG/JPG/WebP/SVG ≤ 512 KB; el API lo normaliza a PNG. */
  abstract uploadAsset(
    businessId: string,
    kind: BrandAssetKind,
    file: File,
  ): Observable<BusinessBranding>;
  abstract removeAsset(businessId: string, kind: BrandAssetKind): Observable<BusinessBranding>;
}
