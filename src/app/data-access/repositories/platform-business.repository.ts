/**
 * Contrato del directorio de empresas de plataforma (consola SUPER_ADMIN).
 */
import { Observable } from 'rxjs';
import {
  CreatePlatformBusinessPayload,
  CreatePlatformBusinessResult,
  PlatformBusiness,
  PlatformBusinessDetail,
  PlatformBusinessMember,
  PlatformInvitation,
  PlatformInvitationCreated,
  UpdatePlatformBusinessPayload,
} from '../models/platform-business.model';

export abstract class PlatformBusinessRepository {
  abstract list(): Observable<PlatformBusiness[]>;
  abstract getById(id: string): Observable<PlatformBusinessDetail>;
  abstract create(payload: CreatePlatformBusinessPayload): Observable<CreatePlatformBusinessResult>;
  abstract update(
    id: string,
    payload: UpdatePlatformBusinessPayload,
  ): Observable<PlatformBusinessDetail>;
  abstract listMembers(businessId: string): Observable<PlatformBusinessMember[]>;
  abstract listInvitations(businessId: string): Observable<PlatformInvitation[]>;
  abstract createInvitation(
    businessId: string,
    email: string,
    roleCode: string,
  ): Observable<PlatformInvitationCreated>;
}
