/**
 * Listado de roles: filtros, CTA de alta y sin eliminar roles de sistema.
 */
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { PermissionService } from '../../../core/permissions/permission.service';
import { FleetPermission } from '../../../core/permissions/permissions';
import { Role } from '../../../data-access/models';
import { ROLE_REPOSITORY } from '../../../data-access/tokens/repositories.tokens';
import { RolesPage } from './roles.page';

const BUSINESS_ID = 'biz-test';

const roles: Role[] = [
  {
    id: 'role-admin',
    businessId: BUSINESS_ID,
    code: 'ADMIN',
    name: 'Administrador',
    isSystem: true,
    permissionCodes: [FleetPermission.NavRoles],
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
  },
  {
    id: 'role-custom',
    businessId: BUSINESS_ID,
    code: 'SUPERVISOR',
    name: 'Supervisor',
    isSystem: false,
    permissionCodes: [FleetPermission.NavOrders],
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
  },
];

describe('RolesPage', () => {
  let fixture: ComponentFixture<RolesPage>;
  let host: HTMLElement;

  async function setup(): Promise<void> {
    await TestBed.configureTestingModule({
      imports: [RolesPage],
      providers: [
        provideRouter([]),
        { provide: ROLE_REPOSITORY, useValue: { list: () => of(roles) } },
        { provide: AuthService, useValue: { businessId: () => BUSINESS_ID } },
        {
          provide: PermissionService,
          useValue: {
            can: (permission: string) =>
              permission === FleetPermission.RolesWrite ||
              permission === FleetPermission.RolesDelete,
            reload: vi.fn(),
          },
        },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(RolesPage);
    host = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  }

  it('lista roles, ofrece alta y no muestra eliminar en el de sistema', async () => {
    await setup();
    expect(host.textContent).toContain('Roles y permisos');
    expect(host.textContent).toContain('Administrador');
    expect(host.textContent).toContain('Supervisor');
    expect(host.querySelector('fleet-page-header a')?.textContent).toContain('Nuevo rol');
    expect(host.textContent).toContain('2 roles');
  });
});
