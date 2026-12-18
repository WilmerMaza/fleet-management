/**
 * Contrato del directorio de empresas de plataforma (consola SUPER_ADMIN).
 */
import { Observable } from 'rxjs';
import {
  BusinessModuleOverrideChange,
  CreatePlatformBusinessPayload,
  CreatePlatformBusinessResult,
  PlatformBusiness,
  PlatformBusinessDetail,
  PlatformBusinessMember,
  PlatformInvitation,
  PlatformInvitationCreated,
  PlatformPlansCatalogResponse,
  UpdatePlatformBusinessPayload,
} from '../models/platform-business.model';

export abstract class PlatformBusinessRepository {
  abstract list(): Observable<PlatformBusiness[]>;
  abstract listPlans(): Observable<PlatformPlansCatalogResponse>;
  abstract getById(id: string): Observable<PlatformBusinessDetail>;
  abstract create(payload: CreatePlatformBusinessPayload): Observable<CreatePlatformBusinessResult>;
  abstract update(
    id: string,
    payload: UpdatePlatformBusinessPayload,
  ): Observable<PlatformBusinessDetail>;
  abstract updatePlan(id: string, planCode: string): Observable<PlatformBusinessDetail>;
  abstract updateModules(
    id: string,
    overrides: BusinessModuleOverrideChange[],
  ): Observable<PlatformBusinessDetail>;
  abstract listMembers(businessId: string): Observable<PlatformBusinessMember[]>;
  abstract listInvitations(businessId: string): Observable<PlatformInvitation[]>;
  abstract createInvitation(
    businessId: string,
    email: string,
    roleCode: string,
  ): Observable<PlatformInvitationCreated>;
}
