/**
 * Pruebas de la ruta de aterrizaje por rol.
 *
 * `permissionGuard` y `guestGuard` redirigen a la primera entrada de
 * `NAVIGATION_CONFIG` que el usuario puede ver, así que reordenar el menú
 * cambia a dónde llega cada rol. Esta tabla fija ese resultado para que un
 * cambio de orden en la navegación no altere el aterrizaje sin que se note.
 *
 * Se usa el `PermissionService` real (con `ROLE_PERMISSIONS`) y solo se
 * sustituye `AuthService` por un stub con el rol a probar (sin negocio activo,
 * es decir, sin filtro de módulos, y sin onboarding pendiente).
 *
 * Relacionados: permission.guard.ts, guards/auth.guard.ts,
 * navigation/navigation.config.ts, DECISIONS.md n.º 2h.
 */
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  provideRouter,
  Router,
  RouterStateSnapshot,
  UrlTree,
} from '@angular/router';
import { RoleCode } from '../../data-access/models';
import { AuthService } from '../auth/auth.service';
import { guestGuard } from '../guards/auth.guard';
import { APP_ROUTES } from '../navigation/routes';
import { permissionGuard } from './permission.guard';

const EXPECTED_LANDING: Readonly<Record<RoleCode, string>> = {
  ADMIN: APP_ROUTES.dashboard,
  OPERATOR: APP_ROUTES.dashboard,
  TECHNICIAN: APP_ROUTES.dashboard,
  INVENTORY: APP_ROUTES.dashboard,
  FLEET_MANAGER: APP_ROUTES.dashboard,
  CUSTOMER: APP_ROUTES.documents,
};

const ROLES = Object.keys(EXPECTED_LANDING) as RoleCode[];

/** Ruta que exige un permiso que ningún rol tiene, para forzar la redirección. */
const FORBIDDEN_ROUTE = {
  data: { permissions: ['test.unreachable'] },
} as unknown as ActivatedRouteSnapshot;
const ANY_STATE = {} as RouterStateSnapshot;

function configureFor(roleCodes: RoleCode[]): void {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      {
        provide: AuthService,
        useValue: {
          user: signal({ roleCodes }),
          isAuthenticated: signal(true),
          // Sin negocio activo: todos los módulos habilitados.
          business: signal(null),
          hasOnboarding: () => false,
        },
      },
    ],
  });
}

function landingOf(guardResult: unknown): string {
  expect(guardResult).toBeInstanceOf(UrlTree);
  return TestBed.inject(Router).serializeUrl(guardResult as UrlTree);
}

describe('Aterrizaje por rol (orden de NAVIGATION_CONFIG)', () => {
  for (const role of ROLES) {
    it(`${role}: permissionGuard redirige a ${EXPECTED_LANDING[role]}`, () => {
      configureFor([role]);
      const result = TestBed.runInInjectionContext(() =>
        permissionGuard(FORBIDDEN_ROUTE, ANY_STATE),
      );
      expect(landingOf(result)).toBe(EXPECTED_LANDING[role]);
    });

    it(`${role}: guestGuard (sesión activa) envía a ${EXPECTED_LANDING[role]}`, () => {
      configureFor([role]);
      const result = TestBed.runInInjectionContext(() => guestGuard(FORBIDDEN_ROUTE, ANY_STATE));
      expect(landingOf(result)).toBe(EXPECTED_LANDING[role]);
    });
  }

  it('sin roles: permissionGuard envía al login', () => {
    configureFor([]);
    const result = TestBed.runInInjectionContext(() => permissionGuard(FORBIDDEN_ROUTE, ANY_STATE));
    expect(landingOf(result)).toBe(APP_ROUTES.login);
  });
});
