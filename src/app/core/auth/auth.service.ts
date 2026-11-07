/**
 * Sesión del usuario y negocio activo (un tenant por sesión).
 *
 * `availableBusinesses` alimenta el selector de login y el cambio de negocio
 * en el shell. El directorio de usuarios sigue filtrado por `businessId`.
 */
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { AUTH_REPOSITORY } from '../../data-access/tokens/repositories.tokens';
import { AuthSession, LoginRequest, RoleCode, User } from '../../data-access/models';

const STORAGE_KEY = 'fleet.auth.session';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly authRepo = inject(AUTH_REPOSITORY);
  private readonly router = inject(Router);

  private readonly sessionSignal = signal<AuthSession | null>(this.readSession());

  readonly session = this.sessionSignal.asReadonly();
  readonly isAuthenticated = computed(() => !!this.sessionSignal());
  readonly user = computed(() => this.sessionSignal()?.user ?? null);
  readonly business = computed(() => this.sessionSignal()?.business ?? null);
  readonly businessId = computed(() => this.sessionSignal()?.business.id ?? '');
  readonly availableBusinesses = computed(() => this.sessionSignal()?.availableBusinesses ?? []);
  readonly canSwitchBusiness = computed(() => this.availableBusinesses().length > 1);

  login(request: LoginRequest): Observable<AuthSession> {
    return this.authRepo.login(request).pipe(tap((session) => this.setSession(session)));
  }

  switchBusiness(businessId: string): Observable<AuthSession> {
    const userId = this.user()?.id;
    if (!userId) {
      throw new Error('Usuario no autenticado');
    }
    return this.authRepo
      .switchBusiness(userId, businessId)
      .pipe(tap((session) => this.setSession(session)));
  }

  logout(): void {
    localStorage.removeItem(STORAGE_KEY);
    this.sessionSignal.set(null);
    void this.router.navigate(['/auth/login']);
  }

  /** Si se edita el usuario de la sesión, actualiza el shell y el storage. */
  replaceSessionUser(user: User): void {
    const session = this.sessionSignal();
    if (!session || session.user.id !== user.id) {
      return;
    }
    const next = { ...session, user: { ...user, roleCodes: [...user.roleCodes] } };
    this.setSession(next);
  }

  hasRole(...roles: RoleCode[]): boolean {
    const user = this.user();
    if (!user) {
      return false;
    }
    return roles.some((r) => user.roleCodes.includes(r));
  }

  requireUser(): User {
    const user = this.user();
    if (!user) {
      throw new Error('Usuario no autenticado');
    }
    return user;
  }

  private setSession(session: AuthSession): void {
    this.persist(session);
    this.sessionSignal.set(session);
  }

  private persist(session: AuthSession): void {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  }

  private readSession(): AuthSession | null {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return null;
      }
      const session = JSON.parse(raw) as AuthSession;
      if (!session.availableBusinesses?.length && session.business) {
        session.availableBusinesses = [{ id: session.business.id, name: session.business.name }];
      }
      return session;
    } catch {
      return null;
    }
  }
}
