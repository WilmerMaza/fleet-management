/**
 * Sesión del portal cliente (token separado de la cabina del taller).
 *
 * Aplica la marca del taller del vehículo mientras hay sesión de portal.
 */
import { DOCUMENT, Injectable, computed, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import {
  PortalMatchOption,
  PortalSession,
  PortalSessionResponse,
  isPortalSession,
} from '../../data-access/models/portal.model';
import { PORTAL_REPOSITORY } from '../../data-access/tokens/repositories.tokens';
import { BrandThemeService } from '../branding/brand-theme.service';

const STORAGE_KEY = 'konti.portal.session';

@Injectable({ providedIn: 'root' })
export class PortalSessionService {
  private readonly repo = inject(PORTAL_REPOSITORY);
  private readonly brandTheme = inject(BrandThemeService);
  private readonly sessionSignal = signal<PortalSession | null>(this.readStorage());

  readonly session = this.sessionSignal.asReadonly();
  readonly isAuthenticated = computed(() => Boolean(this.sessionSignal()?.accessToken));
  readonly accessToken = computed(() => this.sessionSignal()?.accessToken ?? null);

  /** Matches pendientes cuando hay varios talleres (sin token aún). */
  readonly pendingMatches = signal<PortalMatchOption[] | null>(null);
  readonly pendingCredentials = signal<{ plate: string; documentNumber: string } | null>(null);

  constructor() {
    const path = inject(DOCUMENT).location?.pathname ?? '';
    if (path === '/portal' || path.startsWith('/portal/')) {
      this.applyBranding();
    }
  }

  login(plate: string, documentNumber: string): Observable<PortalSessionResponse> {
    return this.repo.createSession(plate, documentNumber).pipe(
      tap((res) => {
        if (isPortalSession(res)) {
          this.setSession(res);
          this.pendingMatches.set(null);
          this.pendingCredentials.set(null);
        } else {
          this.clearSession();
          this.pendingMatches.set(res.matches);
          this.pendingCredentials.set({ plate, documentNumber });
        }
      }),
    );
  }

  selectMatch(businessId: string, vehicleId: string): Observable<PortalSession> {
    const creds = this.pendingCredentials();
    if (!creds) {
      throw new Error('No hay credenciales pendientes de selección');
    }
    return this.repo.selectSession(creds.plate, creds.documentNumber, businessId, vehicleId).pipe(
      tap((session) => {
        this.setSession(session);
        this.pendingMatches.set(null);
        this.pendingCredentials.set(null);
      }),
    );
  }

  logout(): void {
    this.clearSession();
    this.pendingMatches.set(null);
    this.pendingCredentials.set(null);
  }

  /** Reaplica la marca del portal (p. ej. al entrar a `/portal/**`). */
  applyBranding(): void {
    const session = this.sessionSignal();
    if (session) {
      this.brandTheme.applyBranding(session.branding, session.vehicle.businessName);
    }
  }

  private setSession(session: PortalSession): void {
    this.sessionSignal.set(session);
    this.brandTheme.applyBranding(session.branding, session.vehicle.businessName);
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
      }
    } catch {
      /* ignore quota */
    }
  }

  private clearSession(): void {
    this.sessionSignal.set(null);
    this.brandTheme.reset();
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      /* ignore */
    }
  }

  private readStorage(): PortalSession | null {
    try {
      if (typeof localStorage === 'undefined') {
        return null;
      }
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return null;
      }
      const parsed = JSON.parse(raw) as PortalSession;
      if (!parsed?.accessToken || !parsed.vehicle?.id) {
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  }
}
