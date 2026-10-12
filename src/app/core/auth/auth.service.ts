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

  login(request: LoginRequest): Observable<AuthSession> {
    return this.authRepo.login(request).pipe(
      tap((session) => {
        this.persist(session);
        this.sessionSignal.set(session);
      }),
    );
  }

  logout(): void {
    localStorage.removeItem(STORAGE_KEY);
    this.sessionSignal.set(null);
    void this.router.navigate(['/auth/login']);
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

  private persist(session: AuthSession): void {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  }

  private readSession(): AuthSession | null {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as AuthSession) : null;
    } catch {
      return null;
    }
  }
}
